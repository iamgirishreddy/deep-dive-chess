import {parsePgn,startingPosition} from 'chessops/pgn'
import {parseSan,makeSan} from 'chessops/san'
import {INITIAL_FEN,makeFen} from 'chessops/fen'

export type SampleSource={gameKey:string;players:string;file:string;ply:number;previousCapture?:number|null}
export type Sample={source:SampleSource;fen:string;san:string;reply:string}
export const boardKey=(fen:string)=>fen.split(' ').slice(0,4).join(' ')
// The same main line gets the same starting choice even if comments, results or names change.
async function digest(text:string){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))
 return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}
export async function sampleGames(text:string,file:string,seen:Set<string>,usedGames:Set<string>){
 const samples:Sample[]=[]
 let skipped=0
 for(const game of parsePgn(text)){
  if(samples.length===50)break
  const start=startingPosition(game.headers)
  if(!start.isOk||!['','standard','chess','from position'].includes((game.headers.get('Variant')||'').toLowerCase())){skipped++;continue}
  const position=start.value,initial=makeFen(position.toSetup())
  let previousCapture:number|null|undefined=game.headers.has('FEN')?undefined:null
  const decisions:{fen:string;san:string;previousCapture?:number|null}[]=[]
  let legal=true
  for(const node of game.moves.mainline()){
   const move=parseSan(position,node.san)
   if(!move){legal=false;break}
   decisions.push({fen:makeFen(position.toSetup()),san:makeSan(position,move),previousCapture})
   previousCapture=makeSan(position,move).includes('x')?move.to:null
   position.play(move)
  }
  if(!legal||!decisions.length){skipped++;continue}
  const gameKey=await digest(JSON.stringify([initial,decisions.map(d=>d.san)]))
  if(usedGames.has(gameKey)){skipped++;continue}
  const candidates=decisions.map((d,i)=>({d,i})).filter(({d})=>!(d.fen===INITIAL_FEN&&d.san==='e4')&&!seen.has(boardKey(d.fen)))
  if(!candidates.length){skipped++;continue}
  const {d,i}=candidates[parseInt(gameKey.slice(0,8),16)%candidates.length]
  const players=['White','Black'].map(k=>game.headers.get(k)||'?').join(' – ')
  samples.push({...d,reply:decisions[i+1]?.san||'',source:{gameKey,players,file,ply:i+1,previousCapture:d.previousCapture}})
  usedGames.add(gameKey);seen.add(boardKey(d.fen))
 }
 return {samples,skipped}
}
