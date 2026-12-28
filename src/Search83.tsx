import {useState,useEffect} from 'react'
import type {GameRow} from './library'
export function Search83({files,starters,choose,play}:{files:string[],starters:{key:string}[],choose:(s:string)=>void,play:(r:GameRow)=>void}){
 const [q,set]=useState(''),[extra,include]=useState(false),[page,go]=useState(0)
 const [result,show]=useState<{matches:string[],rows:GameRow[],error?:boolean}>()
 const keys=extra?JSON.stringify(starters.map(b=>b.key)):'[]'
 const valid=/[\p{L}\p{N}]/u.test(q)
 useEffect(()=>{
  show(undefined)
  if(!valid)return
  let worker:Worker|undefined
  const fail=()=>{show({matches:[],rows:[],error:true});worker?.terminate()}
  const timer=setTimeout(()=>{
   try{
    worker=new Worker(new URL('./search83.worker.ts',import.meta.url),{type:'module'})
    worker.onmessage=e=>{show(e.data);worker?.terminate()}
    worker.onerror=fail
    worker.postMessage({q,files,extra:JSON.parse(keys),page})
   }catch{fail()}
  },260)
  return ()=>{clearTimeout(timer);worker?.terminate()}
 },[q,keys,page,files,valid])
 return <div className="find83">
 <input type="search" value={q} maxLength={90} aria-label="Search files and games" placeholder="PGN file, folder, player or event" onChange={e=>{set(e.target.value);go(0)}}/>
 <label><input type="checkbox" checked={extra} onChange={e=>{include(e.target.checked);go(0)}}/> Include Starter Library</label>
 {!valid?<small>Search your saved collections. Try a player’s surname or part of a filename.</small>:!result?<small role="status">Searching…</small>:result.error?<small>Search unavailable. Reopen and try again.</small>:<>
 {result.matches.length>0&&<><strong>PGN files</strong>{result.matches.slice(0,15).map(key=><button key={key} onClick={()=>choose(key)}>{JSON.parse(key).filter(Boolean).join(' / ')}</button>)}</>}
 {result.rows.length>0&&<><strong>Games and positions</strong>{result.rows.slice(0,30).map(r=><button key={r.id} onClick={()=>play(r)}><span>{r.white==='?'&&r.black==='?'?r.event:r.white+' vs '+r.black}</span><small>{[r.folder,r.source].filter(Boolean).join(' / ')} · {r.result}</small></button>)}</>}
 {!result.matches.length&&!result.rows.length&&<small>No matches found.</small>}
 {page>0&&<button onClick={()=>go(page-1)}>Previous results</button>}
 {(result.matches.length>15||result.rows.length>30)&&<button onClick={()=>go(page+1)}>More results</button>}
 </>}
 </div>
}
