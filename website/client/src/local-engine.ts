import {launch,type EnginePack,type EnginePort} from './engines'

export interface Analysis {uci:string;score:number;mate?:number;pv:string}
export function localEngine(signal:AbortSignal,fullUrl?:string,skill=20,pack?:EnginePack,onFallback?:()=>void){
  let engine=startEngine(signal,fullUrl,skill,pack)
  let fallback=false,closed=false
  async function search(...args:Parameters<typeof engine.search>){
    try{return await engine.search(...args)}
    catch(error){
      if(closed||signal.aborted||pack||!fullUrl||fallback||engine.started())throw error
      engine.close()
      fallback=true
      engine=startEngine(signal,undefined,skill)
      onFallback?.()
      return engine.search(...args)
    }
  }
  return {search,close(){closed=true;engine.close()}}
}

function startEngine(signal:AbortSignal,fullUrl?:string,skill=20,pack?:EnginePack){
  let started=false
  let port:EnginePort|undefined
  let receive:(s:string)=>void=()=>{}
  let rejectPending:(reason:Error)=>void=()=>{}
  let ended=false
  function stop(reason:string){
    if(ended)return
    ended=true
    port?.close()
    rejectPending(Error(signal.aborted?'Stopped':reason))
    signal.removeEventListener('abort',close)
  }
  function close(){stop('Stockfish closed')}
  signal.addEventListener('abort',close,{once:true})
  function command<T>(send:()=>void,read:(s:string,done:(v:T)=>void)=>void){
    return new Promise<T>((resolve,reject)=>{
      if(ended || signal.aborted){reject(Error('Stopped'));return}
      const timer=setTimeout(()=>stop('Stockfish timed out waiting for a response'),40000)
      rejectPending=e=>{clearTimeout(timer);reject(e)}
      receive=s=>read(s,v=>{clearTimeout(timer);receive=()=>{};resolve(v)})
      try{send()}catch(e){stop(String(e))}
    })
  }
  const ready=command<void>(()=>{
    port=launch(pack,s=>receive(s),reason=>stop(reason||'Stockfish startup failed'),!!fullUrl,fullUrl)
    port.send('uci')
  },(s,done)=>{
    if(s==='uciok'){port!.send('setoption name Skill Level value '+skill);port!.send('isready')}
    if(s==='readyok'){started=true;done()}
  })
  void ready.catch(()=>{}) // The first search observes startup failure, even if closed before use.
  async function search(fen:string,limit:string,only='',position='position fen '+fen){
    await ready
    let answer:Analysis|undefined
    return command<Analysis>(()=>{port!.send(position);port!.send('go '+limit+(only?' searchmoves '+only:''))},(s,done)=>{
      const info=s.match(/ score (cp|mate) (-?\d+).*? pv (.+)$/)
      if(info && !/upperbound|lowerbound/.test(s)){
        const mate=info[1]==='mate'?Number(info[2]):undefined
        answer={uci:'',pv:info[3],mate,score:mate===undefined?Number(info[2]):Math.sign(mate)*(100000-Math.abs(mate))}
      }
      if(s.startsWith('bestmove ')){
        const uci=s.split(' ')[1]
        if(!answer){rejectPending(Error('Engine returned no evaluation'));return}
        done({...answer,uci})
      }
    })
  }
  return {search,close,started:()=>started}
}
