import {Puzzle96} from './Puzzle96'
import {makeFen as fen95} from 'chessops/fen'
import {read93,latest93} from './resume93'
import {useEffect} from 'react'
type Snapshot93={theme:string,size:number,pack:Puzzle[],index:number,ply:number,shown:boolean,turned:boolean,review:boolean}
import {PuzzleActions,useErrors} from './Puzzle80'
import {upgrade} from './pro'
import {useState} from 'react'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {parseUci,parseSquare} from 'chessops/util'
import {MiniBoard} from './Practice'
type Puzzle=[string,string,string]
const themes={mateIn1:'Mate in 1',mateIn2:'Mate in 2',fork:'Forks',pin:'Pins'}
export function PuzzlePacks({pro,style,back}:{pro:boolean;style:string;back?:React.ReactNode}){
  const [theme,select]=useState('mateIn1'),[size,resize]=useState(50)
  const key='training-pack:'+theme+':'+size
  const [pack,setPack]=useState<Puzzle[]>([]),[index,setIndex]=useState(0),[ply,setPly]=useState(1)
  const [from,setFrom]=useState(''),[promo,setPromo]=useState(''),[message,status]=useState(''),[busy,setBusy]=useState(false)
  const {errors,remember}=useErrors()
  const [review,revise]=useState(false),[turned,turn]=useState(false),[shown,assist]=useState(false)
  useEffect(()=>{
   if(localStorage.puzzleType93!=='starter')return
   const last=read93<Snapshot93>('starter93')
   if(!last?.pack?.[last.index])return
   select(last.theme);resize(last.size);setPack(last.pack);setIndex(last.index);setPly(last.ply);assist(last.shown);turn(last.turned);revise(last.review)
  },[])
  function reset(i:number){setIndex(i);setPly(1);setFrom('');setPromo('');status('');assist(false);turn(false)}
  async function load(){
    setBusy(true);status('')
    try{
      const cache=localStorage.getItem(key)
      let data:Puzzle[]
      if(cache)data=JSON.parse(cache)
      else {const response=await fetch('./packs/'+theme+'.json');if(!response.ok)throw Error('Pack unavailable.');data=(await response.json()).slice(0,size);localStorage.setItem(key,JSON.stringify(data))}
      reset((Number(localStorage.getItem(key+':progress'))||0)%data.length);setPack(data);revise(false)
    }catch(e){status(String(e))}finally{setBusy(false)}
  }
  const row=pack[index],line=row?.[2].split(' ')||[]
  useEffect(()=>{
   if(!row)return
   try{
    localStorage.puzzleType93='starter'
    localStorage.starter93=JSON.stringify({theme,size,pack,index,ply,shown,turned,review})
    localStorage.puzzle95=fen95(pos.toSetup())
    latest93('Puzzle',themes[theme as keyof typeof themes]+' · '+(index+1)+' / '+pack.length)
   }catch{status('Could not save the puzzle position.')}
  },[row,ply,shown,turned])
  const pos=row?Chess.fromSetup(parseFen(row[1]).unwrap()).unwrap():Chess.default()
  for(const uci of line.slice(0,ply))pos.play(parseUci(uci)!)
  const flip=row?row[1].split(' ')[1]==='w':false
  function play(a:string,b:string,suffix=''){
    if(!row||ply>=line.length||promo&&!suffix)return
    if(!suffix&&pos.board.getRole(parseSquare(a as 'a1')!)==='pawn'&&/[18]$/.test(b)){setPromo(a+b);return}
    const m=parseUci(a+b+suffix);setFrom('');setPromo('')
    if(!m||!pos.isLegal(m)){status('Choose a legal move.');return}
    const test=pos.clone();test.play(m)
    if(a+b+suffix!==line[ply]&&!test.isCheckmate()){remember(row[0]);status('Try again.');return}
    if(test.isCheckmate()||ply+1>=line.length){
      if(!review)localStorage.setItem(key+':progress',String(index+1))
      if(!shown)remember(row[0],false)
      if(a+b+suffix!==line[ply]){const updated=[...line.slice(0,ply),a+b+suffix];setPack(pack.map((r,i)=>i===index?[r[0],r[1],updated.join(' ')]:r))}
      setPly(ply+1);status(shown?'Practice complete':'Solved')
    }else{setPly(ply+2);status('Find the continuation.')}
  }
  const extras=<>  {pack.some(r=>errors.includes(r[0]))&&<button onClick={()=>{setPack(pack.filter(r=>errors.includes(r[0])));revise(true);reset(0)}}>Retry mistakes</button>}
  <button onClick={()=>{setPack([]);setFrom('');setPromo('');status('')}}>Choose pack</button></>
  return <>{!pack.length?<><label>Theme<select value={theme} disabled={busy} onChange={e=>!pro&&e.target.value!=='mateIn1'?upgrade():select(e.target.value)}>{Object.entries(themes).map(([k,v])=><option key={k} value={k}>{v}{!pro&&k!=='mateIn1'?' · Pro':''}</option>)}</select></label><label>Pack size<select value={size} disabled={busy} onChange={e=>!pro&&+e.target.value>50?upgrade():resize(+e.target.value)}><option>50</option><option value={100}>100{pro?'':' · Pro'}</option></select></label>
  <button disabled={busy} onClick={load}>{localStorage.getItem(key)?'Open offline pack':'Load pack'} · {size} puzzles</button><small>Lichess CC0 · included offline</small></>:<>
  {row&&<Puzzle96 key={row[0]} start={row[1]} line={line} ply={ply} title={themes[theme as keyof typeof themes]+' · '+(index+1)+' / '+pack.length} flip={flip!==turned} change={()=>turn(!turned)} board={<MiniBoard style={style} pos={pos} flip={flip!==turned} from={from} locked={ply>=line.length||!!promo} drop={play} pick={s=>{if(promo||ply>=line.length)return;if(pos.board.getColor(parseSquare(s as 'a1')!)===pos.turn)setFrom(s);else if(from)play(from,s)}}/>}>
  {promo&&['q','r','b','n'].map(p=><button key={p} onClick={()=>play(promo.slice(0,2),promo.slice(2),p)}>{p.toUpperCase()}</button>)}
  <p role="status">{message}</p>
  <button className="primary" onClick={()=>reset(index+1)}>{ply>=line.length?'Next puzzle':'Skip'}</button>
  <PuzzleActions start={row[1]} line={line} ply={ply} flip={flip!==turned} change={()=>turn(!turned)} shown={shown}
  retry={()=>reset(index)} hint={()=>{assist(true);remember(row[0]);status('Move from '+line[ply].slice(0,2))}}
  answer={()=>{assist(true);remember(row[0]);setPromo('');setFrom('');setPly(line.length);status('Solution shown')}}/>{extras}{back}</Puzzle96>}
</>}{!row&&<>{pack.length>0&&extras}<p role="status">{message}</p>{back}</>}</>
}
