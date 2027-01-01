import {useEffect,useRef,useState} from 'react'
import {Capacitor,registerPlugin} from '@capacitor/core'
import {mentorIndex,normalize,type MentorRow} from './mentor-index'
import {pgnFiles,isAndroid} from './android'
const service=registerPlugin<{request(p:{path:string,id:string}):Promise<{path?:string,html?:string}>;cancel(p:{id:string}):Promise<void>}>('PgnMentor')
let saved:MentorRow[]=[]
const groups=['All','Players','Openings','Events']
export function MentorSearch({receive}:{receive:(file:File)=>void}){
 const [rows,setRows]=useState(saved),[query,search]=useState(''),[group,filter]=useState('All'),[limit,expand]=useState(16)
 const [busy,setBusy]=useState(''),[message,status]=useState('')
 const token=useRef('')
 function cancel(){
   const id=token.current;token.current=''
   if(id)void service.cancel({id}).catch(()=>{})
 }
 async function request(path='files.html'){
   if(token.current||!isAndroid)return
   const id=crypto.randomUUID()
   token.current=id;setBusy(path);status('')
   let local=''
   try{
     const response=await service.request({path,id})
     local=response.path||''
     if(token.current!==id)return
     if(response.html){
       saved=mentorIndex(response.html);setRows(saved);return
     }
     if(!local)throw Error('The file is missing. Please retry.')
     const res=await fetch(Capacitor.convertFileSrc(local))
     if(!res.ok)throw Error('Unable to open the downloaded file.')
     const blob=await res.blob()
     if(token.current!==id)return
     const file=new File([blob],path.split('/')[1].replace(/\.zip$/i,'.pgn'))
     receive(file)
   }catch(e){if(token.current===id)status(e instanceof Error?e.message:'Could not connect to PGN Mentor.')}
   finally{
     if(local)void pgnFiles.release({path:local}).catch(()=>{})
     if(token.current===id){token.current='';setBusy('')}
   }
 }
 useEffect(()=>{const timer=setTimeout(()=>{if(!saved.length)void request()},60);return ()=>{clearTimeout(timer);cancel()}},[])
 const terms=query.trim().split(/\s+/).map(normalize).filter(Boolean)
 const matches=rows.filter(r=>(group==='All'||r.path.startsWith(group.toLowerCase()+'/'))&&terms.every(t=>r.words.includes(t)))
 if(terms.length)matches.sort((a,b)=>Number(normalize(b.title).includes(terms.join('')))-Number(normalize(a.title).includes(terms.join(''))))
 return <div className="mentor-search">
  <label>Player, opening or event<input type="search" maxLength={90} placeholder="Anand, Sicilian, Linares 2010" value={query} onChange={e=>{search(e.target.value);expand(16)}}/></label>
  <small>Try a year or a variation. Events include tournaments, Candidates, Interzonals and World Championships.</small>
  {isAndroid&&<><div className="mentor-tools"><select aria-label="PGN category" value={group} onChange={e=>{filter(e.target.value);expand(16)}}>{groups.map(x=><option key={x}>{x}</option>)}</select><button disabled={!!busy} onClick={()=>void request()}>{rows.length?'Refresh':'Retry'}</button></div>
  {busy&&<div className="mentor-tools" role="status"><span>{busy==='files.html'?'Loading PGN Mentor…':'Downloading '+busy.split('/')[1]+'…'}</span><button onClick={()=>{cancel();setBusy('');status('Cancelled.')}}>Cancel</button></div>}
  {message&&<small role="status">{message}</small>}
  {rows.length>0&&<><small>{matches.length?matches.length.toLocaleString()+(matches.length===1?' file':' files')+' · Download adds games to your Library.':'No matches. Try a surname, opening or year.'}</small>
  {matches.slice(0,limit).map(r=><div className="mentor-row" key={r.path}>
    <strong>{r.title}</strong>{r.extra&&<span>{r.extra}</span>}
    <small>{r.type}{r.count?' · '+r.count.toLocaleString('en-US')+' games listed':''}</small>
    <div className="mentor-tools"><small>{r.path.split('/')[1]}</small><button aria-label={'Download '+r.title} disabled={!!busy} onClick={()=>void request(r.path)}>{busy===r.path?'Downloading…':'Download'}</button></div>
  </div>)}
  {matches.length>limit&&<button onClick={()=>expand(n=>n+16)}>Show more</button>}</>}
  </>}
  <a href="https://www.pgnmentor.com/files.html" rel="noopener noreferrer" target="_blank" onClick={e=>{if(isAndroid){e.preventDefault();void pgnFiles.openPgnMentor().catch(()=>status('Unable to open browser.'))}}}>Visit PGN Mentor</a>
  <small>Independent site by 64 Squares. The catalogue and selected files come from PGN Mentor. Listed counts can change. Searches stay on this device. ZIP files open automatically.</small>
 </div>
}
