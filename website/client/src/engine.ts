import {useEffect,useState,useRef} from 'react'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {parseUci} from 'chessops/util'
import {makeSan} from 'chessops/san'
import {whiteShare} from './study-input'
import type {SearchSettings} from './search-settings'
import {launch,type EnginePack,type EnginePort} from './engines'

export function notation(fen:string,pv:string){
  const pos=Chess.fromSetup(parseFen(fen).unwrap()).unwrap()
  const moves:string[]=[]
  for(const token of pv.trim().split(/\s+/).slice(0,8)){
    const move=parseUci(token)
    if(!move || !pos.isLegal(move))break
    const prefix=pos.turn==='white'?pos.fullmoves+'. ':moves.length?'':pos.fullmoves+'… '
    moves.push(prefix+makeSan(pos,move));pos.play(move)
  }
  return moves.join(' ')
}
export function evaluation(kind:string,value:number,white:boolean){
  const score=white?value:-value
  if(kind==='mate')return (score>=0?'White':'Black')+' mates in '+Math.abs(score)
  return (score>0?'+':'')+(score/100).toFixed(2)
}
type Result={variation?:string[],fen:string;text:string;share?:number;best?:string;onlyStrongMove?:boolean;moves?:string[];depth?:number;done?:boolean}
export function useEngine(fen:string,enabled:boolean,count:number,settings:SearchSettings,pack?:EnginePack,fullUrl?:string,compare=false){
  const [output,setOutput]=useState<Result>()
  const [fallback,setFallback]=useState(false)
  useEffect(()=>{if(!enabled||settings.lite||pack)setFallback(false)},[enabled,settings.lite,pack])
  const [visible,setVisible]=useState(!document.hidden)
  const wanted=useRef(fen)
  const change=useRef<((value:string)=>void)|undefined>(undefined)
  const resume=useRef<(()=>void)|undefined>(undefined)
  useEffect(()=>{
    const update=()=>setVisible(!document.hidden)
    document.addEventListener('visibilitychange',update)
    return ()=>document.removeEventListener('visibilitychange',update)
  },[])
  useEffect(()=>{
    setOutput(undefined)
    if(!enabled || !visible)return
    let fen=wanted.current,requested=fen,ready=false,searching=false,stopping=false
    let live=true
    let worker:EnginePort|undefined
    const full=!pack && !settings.lite && !fallback
    let timer:ReturnType<typeof setTimeout>
    function failed(){
      if(!live)return
      live=false
      clearTimeout(timer)
      worker?.close()
      if(full)setFallback(true)
      else setOutput({fen,text:'Engine unavailable. Open Engine settings to choose another engine.'})
    }
    const lines=new Map<number,string>()
    const moves=new Map<number,string>()
    const scores=new Map<number,{kind:'cp'|'mate';value:number;depth:number}>()
    let share:number|undefined
    let white=true
    function begin(){
      if(!live || !ready || !worker || !requested || searching)return
      fen=requested
      white=fen.split(' ')[1]==='w'
      lines.clear();moves.clear();scores.clear();share=undefined
      searching=true
      worker.send('position fen '+fen)
      worker.send(settings.mode==='time'?'go movetime '+settings.seconds*1000:settings.mode==='depth'?'go depth '+settings.depth:'go infinite')
    }
    change.current=value=>{
      requested=value
      resume.current=undefined
      if(searching && !stopping){stopping=true;worker?.send('stop')}
      else if(!searching)begin()
    }
    let hashMax=0,threadMax=1
    function start(){try{
      worker=launch(pack,s=>{
        if(!live || !worker)return
        const spin=s.match(/^option name (Hash|Threads) type spin .* max (\d+)/i)
        if(spin?.[1]==='Hash')hashMax=Number(spin[2])
        if(spin?.[1]==='Threads')threadMax=Number(spin[2])
        if(s==='uciok'){
          const requestedLines=compare && !pack ? Math.max(count,2) : count
          if(requestedLines>1)worker.send('setoption name MultiPV value '+requestedLines)
          if(hashMax)worker.send('setoption name Hash value '+Math.min(hashMax,settings.hash))
          if(threadMax>1)worker.send('setoption name Threads value '+Math.min(threadMax,settings.threads))
          worker.send('isready')
        }
        if(s==='readyok'){
          clearTimeout(timer)
          ready=true;begin()
        }
        if(s.startsWith('bestmove ')){
          searching=false
          if(stopping){stopping=false;begin();return}
          const finishedFen=fen
          setOutput(old=>(old?.fen===finishedFen?{...old,done:true}:{fen:finishedFen,text:'No legal moves.',done:true}))
          resume.current=()=>{searching=true;resume.current=undefined;setOutput(old=>old && {...old,done:false});worker?.send('go infinite')}
        }
        if(!searching || stopping || requested!==fen)return
        const info=s.match(/^info depth (\d+).*? score (cp|mate) (-?\d+).*? pv (.+)$/)
        if(!info || /(?:upperbound|lowerbound)/.test(s))return
        const pv=notation(fen,info[4])
        if(!pv)return
        const rank=Number(s.match(/ multipv (\d+)/)?.[1]??1)
        const depth=Number(info[1]),value=Number(info[3]),kind=info[2] as 'cp'|'mate'
        moves.set(rank,info[4].trim().split(/\s+/)[0])
        scores.set(rank,{kind,value,depth})
        lines.set(rank,evaluation(kind,value,white)+' · '+pv)
        if(rank===1)share=whiteShare(kind,value*(white?1:-1))
        const ranks=[...lines.keys()].filter(i=>i<=count).sort((a,b)=>a-b)
        // Publish paired scores together to avoid flashing the previous depth's arrow.
        if(compare && !pack && rank===1 && scores.has(2) && scores.get(2)?.depth!==depth && moves.get(1))return
        const first=scores.get(1),second=scores.get(2)
        const sameDepth=!!first&&!!second&&first.depth===second.depth
        const onlyStrongMove=compare && sameDepth && first!.depth>=8 && moves.get(1)!==moves.get(2)&&(
          first!.kind==='cp'&&second!.kind==='cp'&&first!.value-second!.value>=150 ||
          first!.kind==='mate'&&first!.value>0&&(second!.kind==='cp'?second!.value<=0:second!.value<0) ||
          first!.kind==='cp'&&first!.value>=0&&second!.kind==='mate'&&second!.value<0
        )
        setOutput({fen,variation:info[4].trim().split(/\s+/).slice(0,8),depth,share,best:moves.get(1),onlyStrongMove,moves:ranks.map(n=>moves.get(n)!),text:ranks.map(n=>lines.get(n)).join('\n')})
      },failed,full,fullUrl)
      timer=setTimeout(failed,30000)
      worker.send('uci')
    }catch{failed()}}
    start()
    return ()=>{live=false;change.current=undefined;clearTimeout(timer);resume.current=undefined;worker?.close()}
  },[enabled,count,compare,settings,pack,visible,fallback,fullUrl])
  useEffect(()=>{
    if(wanted.current!==fen){wanted.current=fen;setOutput(undefined);change.current?.(fen)}
  },[fen])
  return {result:enabled && visible && output?.fen===fen?output:undefined,fallback:fallback&&!pack&&!settings.lite,lite:settings.lite||fallback,deeper:()=>resume.current?.()}
}
