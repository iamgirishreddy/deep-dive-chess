import {Chess} from 'chessops/chess'
import {makeFen} from 'chessops/fen'
import {parsePgn,startingPosition,type Game,type PgnNodeData} from 'chessops/pgn'
import {parseSan} from 'chessops/san'
import {fileGames,library,type GameRow} from './library'
import {personalKey} from './personal-games'
import {phase,ending} from './review-core'

export function facts(game:Game<PgnNodeData>){
 if(!['','standard','chess','from position'].includes((game.headers.get('Variant')||'').toLowerCase()))return
 const pos=startingPosition(game.headers)
 if(!pos.isOk||makeFen(pos.value.toSetup(),{epd:true})!==makeFen(Chess.default().toSetup(),{epd:true})||!game.moves.children.length)return
 let endgame=false,rook=false
 const low={white:false,black:false}
 const clocks={white:0,black:0}
 for(const node of game.moves.mainline()){
  const move=parseSan(pos.value,node.san)
  if(!move)return
  const stamp=node.comments?.join(' ').match(/\[%clk (\d+):(\d+):([\d.]+)\]/)
  if(stamp){clocks[pos.value.turn]++;if(+stamp[1]===0&&+stamp[2]===0&&+stamp[3]<30)low[pos.value.turn]=true}
  pos.value.play(move)
  const fen=makeFen(pos.value.toSetup())
  if(phase(fen)==='Endgame'){endgame=true;rook ||= ending(fen)==='Rook ending'}
 }
 return {endgame,rook,clocks,low,date:[game.headers.get('UTCDate')||game.headers.get('Date')||'',game.headers.get('UTCTime')||''].join(' '),opening:game.headers.get('Opening')||game.headers.get('ECO')||''}
}
export async function eligibleGames(collection:string,scope:string){
 const [folder,file]=JSON.parse(collection),db=await library
 const batch=scope==='import'?await db.get('importBatches',collection):undefined
 const rows=batch?(await Promise.all(batch.ids.map(id=>db.get('catalog',id)))).filter((r):r is GameRow=>!!r):scope==='profile'?await db.getAllFromIndex('catalog','folder',folder):await fileGames(file,folder)
 const seen=new Set<string>()
 const picked=[]
 for(const row of rows){
  if(row.folder!==folder||!['white','black'].includes(row.personalSide||''))continue
  const pgn=await db.get('games',row.id)
  if(!pgn)continue
  const [g]=parsePgn(pgn)
  if(!g)continue
  const data=facts(g)
  if(!data)continue
  const key=personalKey(g)
  if(seen.has(key))continue
  seen.add(key);picked.push({...row,...data})
 }
 return picked.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100)
}
