import {BoardOptions} from './Room80'
import {useEffect,useRef,useState} from 'react'
import {Piece} from './Piece'
import {Confetti} from './Confetti'

export function KnightTour(){
  const [size,setSize]=useState(8)
  const [routes,setRoutes]=useState<Record<number,number[]>>({5:[],6:[],8:[]})
  const [replay,setReplay]=useState<number|null>(null)
  const [hint,setHint]=useState('')
  const [message,setMessage]=useState('')
  const [searching,setSearching]=useState(false)
  const worker=useRef<Worker|null>(null)
  const path=routes[size], total=size*size
  const solved=path.length===total
  const name=(i:number)=>'abcdefgh'[i%size]+(size-Math.floor(i/size))
  const route=replay===null?path:path.slice(0,replay+1)
  const current=route.at(-1)
  function legal(i:number){
    return !path.includes(i) && (current===undefined ||
      Math.abs(current%size-i%size)*Math.abs(Math.floor(current/size)-Math.floor(i/size))===2)
  }
  useEffect(()=>{setSearching(false);return ()=>{worker.current?.terminate();worker.current=null}},[])
  useEffect(()=>{
    if(replay===null)return
    const timer=setTimeout(()=>setReplay(replay+1<path.length?replay+1:null),380)
    return ()=>clearTimeout(timer)
  },[replay,path])
  function clearTransient(){
    worker.current?.terminate();worker.current=null
    setSearching(false);setHint('');setMessage('');setReplay(null)
  }
  function update(next:number[]){
    clearTransient();setRoutes(previous=>({...previous,[size]:next}))
  }
  function findHint(){
    clearTransient()
    try{
      const task=new Worker(new URL('./tour-hint.worker.js',import.meta.url))
      worker.current=task;setSearching(true)
      function finish(){
        task.terminate();worker.current=null;setSearching(false)
      }
      task.onmessage=({data})=>{
        if(worker.current!==task)return
        finish()
        if(data.result==='found'){setHint(data.next);setMessage('Try '+data.next+' next.')}
        else setMessage(data.result==='impossible'?'This route cannot be completed. Try undoing a move.':'The search reached its limit. Try another route.')
      }
      task.onerror=()=>{if(worker.current===task){finish();setMessage('The hint could not be calculated. You can keep playing.')}}
      task.postMessage({size,path:path.map(name),nodeLimit:250000,timeLimit:1200})
    }catch{clearTransient();setMessage('Hints are unavailable on this device.')}
  }
  return <>
    <div className="controls tour-sizes" aria-label="Tour board size">{[5,6,8].map(n=><button key={n} aria-pressed={size===n} onClick={()=>{clearTransient();setSize(n)}}>{n}×{n}</button>)}</div>
    <p role="status">{message || (replay!==null?'Replaying your route…':solved?'Tour complete!':!path.length?'Choose a starting square. Visit every square once with your knight.':!Array.from({length:total},(_,i)=>i).some(legal)?'No moves left. Undo a move to try another route.':'Move the knight to a marked square.')}</p>
    <strong>{route.length} / {total} squares</strong>
    <div className="practice-board tour-board" style={{gridTemplateColumns:'repeat('+size+',minmax(0,1fr))'}}>{Array.from({length:total},(_,i)=>{
      const index=route.indexOf(i)
      return <button key={i} aria-label={name(i)} className={'square '+((i%size+Math.floor(i/size))%2?'dark':'light')} data-hint={name(i)===hint} onClick={()=>{
        if(replay===null && legal(i))update([...path,i])
      }}>{i===current?<Piece code="N" style="Cburnett" board/>:index>=0?<span className="tour-step">{index+1}</span>:path.length>0 && replay===null && legal(i)?<span className="legal-dot"/>:null}</button>
    })}</div>
    <div className="controls"><button disabled={!path.length} onClick={()=>update(path.slice(0,-1))}>Undo</button>
    {path.length>0 && !solved && <button disabled={searching || replay!==null} onClick={findHint}>{searching?'Searching…':'Hint'}</button>}
    <button disabled={path.length<2} onClick={()=>{const playing=replay!==null;clearTransient();if(!playing)setReplay(0)}}>{replay===null?'Replay':'Stop replay'}</button>
    <button disabled={!path.length} onClick={()=>update([])}>{solved?'Play again':'Reset'}</button></div>
    {!!path.length && <details><summary>Tour route</summary><p className="tour-route">{path.map(name).join(' → ')}</p><button onClick={async()=>{
      try{await navigator.clipboard.writeText(path.map(name).join(' → '));setMessage('Route copied.')}catch{setMessage('Select the route to copy it.')}
    }}>Copy route</button></details>}
    <BoardOptions/>
    {solved && <Confetti/>}
  </>
}
