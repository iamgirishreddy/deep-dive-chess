import {useEffect,useState,useRef} from 'react'
import {lc,leela,type LeelaState} from './leela'
export function LeelaDownload({ready,add,remove}:{ready:boolean;add:()=>void;remove:()=>void}){
 const [state,set]=useState<LeelaState>()
 const [error,report]=useState('')
 const [pending,wait]=useState(false)
 const actions=useRef({add,remove,ready})
 actions.current={add,remove,ready}
 useEffect(()=>{
   let live=true,t:number
   async function read(){
    try{
     const s=await leela.status()
     if(!live)return
     set(s)
     if(s.busy)t=window.setTimeout(read,500)
     else if(s.installed&&s.available&&!actions.current.ready&&!pending)actions.current.add()
    }catch{if(live)report('Leela is unavailable on this device.')}
   }
   void read()
   return ()=>{live=false;clearTimeout(t)}
 },[pending,ready])
 async function install(){
   report('');wait(true)
   try{await leela.install();actions.current.add()}
   catch(e){report(e instanceof Error?e.message:'Download failed. Please retry.')}
   finally{wait(false)}
 }
 async function erase(){
  report('')
  if(!window.confirm('Remove Leela’s network from this device? Your saved games will stay.'))return
  try{await leela.remove();set(undefined);remove()}catch{report('Could not remove Leela. Try again.')}
 }
 if(!state&&!error)return null
 return <div className="engine-entry">
  <strong>{lc.name}</strong>
  {state&&!state.available?<small>Leela needs a compatible ARM device. Stockfish remains available.</small>:
   pending||state?.busy?<><progress style={{width:'100%'}} value={state?.percent??0} max={100}/><button onClick={()=>void leela.cancel().catch(()=>report('Could not cancel.'))}>Cancel download · {state?.percent??0}%</button></>:
   ready?<><small>Ready offline</small>
    <details><summary>Manage download</summary><small>Version 0.32.1 · Network 791556</small><button onClick={()=>void erase()}>Remove Leela data · 18.6 MB</button></details></>:
   state&&<><small>Board analysis only · May be slower on phones.</small>
   <button onClick={()=>void install()}>Download Leela · 18.6 MB</button></>}
  {error&&<small role="status">{error}</small>}
 </div>
}
