import {Chess} from 'chessops/chess'
import {parseFen,makeFen} from 'chessops/fen'
import {parseUci} from 'chessops/util'
import {makeSan} from 'chessops/san'
import catalog from './pack-index.json'
import {openDB} from 'idb'
export type Row=[string,string,string,number,string]
export const store=()=>openDB('deep-dive-tactics-v1',1,{upgrade(db){db.createObjectStore('packs')}})
const start=(r:Row)=>Chess.fromSetup(parseFen(r[1]).unwrap()).unwrap()
export const serialize=(r:Row,i:number)=>{
 const b=start(r),moves=r[2].split(' ')
 b.play(parseUci(moves.shift()!)!)
 const fen=makeFen(b.toSetup()),turn=b.turn
 const line=moves.map((s,k)=>{
   const m=parseUci(s)!,san=makeSan(b,m),prefix=b.turn==='white'?b.fullmoves+'. ':k===0?b.fullmoves+'... ':''
   b.play(m);return prefix+san
 })
 return '[Event "Lichess '+r[0]+' · '+turn+' to move"]\n[Site "https://lichess.org/training/'+r[0]+'"]\n[Date "????.??.??"]\n[Round "?"]\n[White "?"]\n[Black "?"]\n[Result "*"]\n[SetUp "1"]\n[FEN "'+fen+'"]\n[Level "'+catalog[i].name+'"]\n[PuzzleRating "'+r[3]+'"]\n[Theme "'+r[4]+'"]\n\n'+line.join(' ')+' *\n\n'
}
export async function verify(i:number,rows:Row[]){
 const bytes=new TextEncoder().encode(JSON.stringify(rows))
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
 if(digest!==catalog[i].sha||rows.length!==catalog[i].count)throw Error('Unexpected pack')
}

export const downloaded=catalog.map((x,i)=>({slug:'lichess'+i,name:'Lichess · '+x.name,count:x.count,key:JSON.stringify([null,'Lichess · '+x.name+'.pgn'])}))
export async function installed(){
 const db=await store()
 try{const keys=await db.getAllKeys('packs');return downloaded.filter((_,i)=>keys.includes(catalog[i].sha))}
 finally{db.close()}
}
export async function readLevel(i:number){
 const db=await store()
 try{const rows:Row[]=await db.get('packs',catalog[i].sha);if(!rows)throw Error('Download this level in Starter Library first.');await verify(i,rows);return rows}
 finally{db.close()}
}
