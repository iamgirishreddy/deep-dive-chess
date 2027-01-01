import {downloaded,readLevel,serialize} from './packs83'
import {parsePgn,makePgn} from 'chessops/pgn'
import manifest from '../public/starter/counts.json'
import {words,type GameRow} from './library'
export const bundles=Object.entries(manifest).map(([slug,o])=>({...o,slug,key:JSON.stringify([null,o.name+'.pgn'])}))
export const bundleFor=(key:string)=>[...bundles,...downloaded].find(b=>b.key===key)
type Entry={row:GameRow,pgn:string,topic:string,level:string}
const cache=new Map<string,Promise<Entry[]>>()
export function entries(key:string){
 const b=bundleFor(key)
 if(!b)throw Error('Unknown starter PGN')
 let list=cache.get(key)
 if(!list){
 const levelIndex=downloaded.indexOf(b)
 if(levelIndex>=0){
   for(const other of downloaded)cache.delete(other.key)
   list=readLevel(levelIndex).then(rows=>rows.map((r,i)=>{
     const id=b.slug+'/'+i, event='Puzzle '+(i+1)+' · '+r[3]+' · '+r[0]
     return {row:{id:'starter:'+id,white:'?',black:'?',event,source:b.name+'.pgn',result:'*',terms:words(event+' '+r[4]+' '+b.name)},topic:r[4],level:b.name,
       get pgn(){return '[StarterEntry "'+id+'"]\n'+serialize(r,levelIndex)}}
   })).catch(e=>{cache.delete(key);throw e})
   cache.set(key,list)
 }else list=fetch(new URL('starter/'+b.slug+'.pgn',typeof document==='undefined'?new URL('../',self.location.href):document.baseURI)).then(async res=>{
  if(!res.ok)throw Error('Starter PGN could not be opened.')
  const list=parsePgn(await res.text()).map((g,i)=>{
   const h=g.headers,id=b.slug+'/'+i,white=h.get('White')||'?',black=h.get('Black')||'?',event=(h.get('Event')||b.name)+(b.slug==='worlds'?' · Round '+h.get('Round'):''),topic=h.get('Event')==='World Chess Championship 2026'?'Geneva 2026':h.get('Theme')||'',level=h.get('Level')||''
   h.set('StarterEntry',id)
   return {row:{id:'starter:'+id,white,black,event,date:h.get('Date'),round:h.get('Round'),source:b.name+'.pgn',result:h.get('Result')||'*',terms:words([white,black,event,topic,level,h.get('Opening')].join(' '))},topic,level,pgn:makePgn(g),round:Number(h.get('Round'))}
  })
  // Sort only after assigning stable IDs. The pre-existing fifth game stays worlds/24.
  if(b.slug==='worlds')list.sort((a,b)=>Number(a.topic==='Geneva 2026')-Number(b.topic==='Geneva 2026')||(a.topic==='Geneva 2026'?a.round-b.round:0))
  return list
 }).catch(e=>{cache.delete(key);throw e});cache.set(key,list)
 }
 return list
}
export async function getEntry(id:string,step=0){
 const [slug]=id.split('/'),b=[...bundles,...downloaded].find(o=>o.slug===slug)
 if(b){
   const rows=await entries(b.key),i=rows.findIndex(x=>x.row.id==='starter:'+id)
   if(i>=0)return rows[i+step]
 }
}
export function hiddenBundles():string[]{
 try{const v=JSON.parse(localStorage.getItem('hiddenStarters')||'[]');return Array.isArray(v)?v:[]}catch{return []}
}
