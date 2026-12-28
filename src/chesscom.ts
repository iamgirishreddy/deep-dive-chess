import {openDB} from 'idb'
const cache=openDB('chesscom-months',1,{upgrade:d=>d.createObjectStore('months')})
type ArchiveGame={rules:string;time_class:string;rated:boolean;url:string;pgn:string;end_time:number}
export async function downloadPlayer(user:string,max:number,speed:string,rated:boolean,signal:AbortSignal,tell:(s:string)=>void,from=0,to=Date.now()){
 const base='https://api.chess.com/pub/player/'+encodeURIComponent(user.toLowerCase())+'/games/'
 async function get(url:string){
  if(Date.now()<Number(localStorage.getItem('chesscom-backoff')))throw Error('Chess.com requested a pause. Try again in a minute.')
  const r=await fetch(url,{signal,headers:{Accept:'application/json'}})
  if(r.status===429){localStorage.setItem('chesscom-backoff',String(Date.now()+1000*Math.max(60,Number(r.headers.get('Retry-After'))||60)));throw Error('Chess.com asked for a pause. Retry later.')}
  if(!r.ok)throw Error('Chess.com returned '+r.status+'. Check the username.')
  return r.json()
 }
 const list=await get(base+'archives'),store=await cache,selected=new Map<string,string>()
 for(const url of [...list.archives].sort().reverse()){
  if(typeof url!=='string'||!url.toLowerCase().startsWith(base)||!/^\d{4}\/\d{2}$/.test(url.slice(base.length)))continue
  const month=url.slice(-7),current=month===new Date().toISOString().slice(0,7).replace('-','/')
  if(month<new Date(from).toISOString().slice(0,7).replace('-','/')||month>new Date(to).toISOString().slice(0,7).replace('-','/'))continue
  tell('Reading '+month+' · '+selected.size+' of '+max+' games')
  let entry=await store.get('months',url)
  if(!entry||current||Date.now()-entry.time>7*86400000){entry={time:Date.now(),games:(await get(url)).games};if(!current)await store.put('months',entry,url)}
  if(signal.aborted)throw Error('Cancelled')
  for(const g of (entry.games as ArchiveGame[]).slice().sort((a,b)=>b.end_time-a.end_time)){
   if(g.end_time*1000>=from&&g.end_time*1000<=to&&g.rules==='chess'&&g.pgn&&(!speed||g.time_class===speed)&&(!rated||g.rated))selected.set(g.url,g.pgn.replace(/^(\[Event "[^"]*"\])/m,'$1\n[DeepDiveFormat "'+g.time_class+'"]'))
   if(selected.size>=max)break
  }
  if(selected.size>=max)break
 }
 return [...selected.values()].join('\n\n')
}
