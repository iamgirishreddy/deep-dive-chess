import {useEffect,useState,useRef} from 'react'
import {readLevel,store,verify,type Row} from './packs83'
import catalog from './pack-index.json'
import './solo.css'

async function collect(fetchMissing:boolean,signal:AbortSignal,status:(s:string)=>void){
 const rows:Row[]=[]
 for(let i=0;i<catalog.length;i++){
  if(signal.aborted)return
  let data:Row[]
  try{data=await readLevel(i)}
  catch{
   if(!fetchMissing)return
   const info=catalog[i]
   status('Downloading pack '+(i+1)+' of '+catalog.length+'…')
   const stop=new AbortController(),cancel=()=>stop.abort()
   signal.addEventListener('abort',cancel)
   const timeout=setTimeout(cancel,60000)
   try{
    const res=await fetch('https://deepdivechess.com/puzzles/v1/'+info.file,{signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer'})
    if(!res.ok)throw Error()
    const bytes=await res.arrayBuffer()
    if(bytes.byteLength!==info.size)throw Error()
    data=JSON.parse(new TextDecoder().decode(bytes))
    await verify(i,data)
    const db=await store()
    try{await db.put('packs',data,info.sha)}finally{db.close()}
   }finally{clearTimeout(timeout);signal.removeEventListener('abort',cancel)}
  }
  rows.push(...data)
 }
 if(rows.length!==10000)throw Error()
 return rows
}

export function SoloActivity({castle}:{castle:boolean}){
 const [cards,setCards]=useState<Row[]|null>(null)
 const [attempt,setAttempt]=useState(0)
 const [message,setMessage]=useState('Checking saved puzzles…')
 const [waiting,setWaiting]=useState(false)
 const frame=useRef<HTMLIFrameElement>(null)
 useEffect(()=>{
  if(!castle||cards)return
  const c=new AbortController()
  setWaiting(false)
  setMessage(attempt?'Preparing puzzles…':'Checking saved puzzles…')
  collect(attempt>0,c.signal,setMessage).then(data=>{
   if(c.signal.aborted)return
   if(data)setCards(data)
   else{setMessage('Download all 10,000 Lichess puzzles to play offline. Only missing packs will be downloaded.');setWaiting(true)}
  }).catch(()=>{if(!c.signal.aborted){setMessage('Download interrupted. Check your connection and available storage. Saved packs are kept.');setWaiting(true)}})
  return ()=>c.abort()
 },[attempt,castle,cards])
 useEffect(()=>{
  const target=frame.current
  return ()=>target?.contentWindow?.postMessage('pause-game',location.origin)
 },[cards])
 if(castle&&!cards)return <div className="pack84"><strong>Up to the Castle!</strong><p>{message}</p>{waiting&&<button onClick={()=>setAttempt(n=>n+1)}>{attempt?'Retry download':'Download puzzles · 1.4 MB'}</button>}<small>Random positions from the Lichess puzzle database · CC0</small></div>
 return <iframe className="solo84" ref={frame} title={castle?'Up to the Castle!':'The Great Escape'} src={castle?'./activities/castle/index.html':'./activities/escape.html'} onLoad={e=>{if(cards)e.currentTarget.contentWindow?.postMessage({cards},location.origin)}}/>
}
