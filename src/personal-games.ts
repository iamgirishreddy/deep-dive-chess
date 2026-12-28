import {makePgn,type Game,type PgnNodeData} from 'chessops/pgn'
import {library,recordNewFile,words} from './library'
import {sha256} from '@noble/hashes/sha2.js'
import {bytesToHex} from '@noble/hashes/utils.js'
export type PersonalGame=Game<PgnNodeData>
export const formats=['Bullet','Blitz','Rapid','Classical','Correspondence','Unspecified']
export function formatOf(g:PersonalGame){
 const tag=g.headers.get('DeepDiveFormat');if(tag==='daily')return 'Correspondence'
 const known=formats.find(f=>f.toLowerCase()===tag);if(known)return known
 const event=g.headers.get('Event')||''
 for(const f of formats.slice(0,5))if(new RegExp('\\b'+f+'\\b','i').test(event))return f
 const time=g.headers.get('TimeControl')?.match(/^(\d+)(?:\+(\d+))?$/)
 if(!time)return 'Unspecified'
 const secs=+time[1]+40*Number(time[2]||0)
 return secs<180?'Bullet':secs<480?'Blitz':secs<1500?'Rapid':secs>=86400?'Correspondence':'Classical'
}
export function personalKey(g:PersonalGame){
 const tags=g.headers
 const url=[tags.get('Link'),tags.get('Site')].find(s=>s&&/^https?:\/\/(?:www\.)?(?:lichess\.org\/(?:game\/)?[a-z0-9]{8}(?:$|[/?#])|chess\.com\/game\/(?:live|daily)\/\d+)/i.test(s))
 const key=url?url.toLowerCase().replace(/^http:/,'https:').replace('www.','').split(/[?#]/)[0].replace('lichess.org/game/','lichess.org/').replace(/\/(?:white|black)\/?$|\/$/,'') : JSON.stringify(['White','Black','Date','Round','Event','FEN'].map(k=>(tags.get(k)||'').trim().toLowerCase()).concat(Array.from(g.moves.mainline(),m=>m.san)))
 return bytesToHex(sha256(new TextEncoder().encode(key)))
}
export async function savePersonal(profile:string,player:string,entries:{game:PersonalGame;format:string}[],requested:number,found:number){
 const folder='Personal games · '+profile.trim(),db=await library,tx=db.transaction(['games','catalog','fileDates','importBatches'],'readwrite')
 const ids:string[]=[]
 let added=0,first=''
 try{
  for(const {game,format} of entries){
   const source=format+'.pgn',id=JSON.stringify([folder.toLowerCase(),personalKey(game)])
   ids.push(id)
   const existing=await tx.objectStore('catalog').get(id)
   if(existing){first ||=JSON.stringify([existing.folder,existing.source]);continue}
   const white=game.headers.get('White')||'?',black=game.headers.get('Black')||'?',event=game.headers.get('Event')||'?'
   const personalSide=white.toLowerCase()===player.toLowerCase()?'white':'black'
   const row={id,folder,source,white,black,event,personalSide,result:game.headers.get('Result')||'*',terms:words([white,black,event,source,profile].join(' '))}
   await recordNewFile(tx.objectStore('catalog').index('collection'),tx.objectStore('fileDates'),folder,source);await tx.objectStore('catalog').add(row);await tx.objectStore('games').add(makePgn(game),id);added++
   first ||=JSON.stringify([folder,source])
  }
  await tx.objectStore('importBatches').put({id:crypto.randomUUID(),ids,requested,found,added},first)
  await tx.done
 }catch(e){try{tx.abort()}catch{}throw e}
 return {added,first}
}
