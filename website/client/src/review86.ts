import {makePgn,parsePgn} from 'chessops/pgn'
import {INITIAL_FEN} from 'chessops/fen'
import {positionAt,type Path} from './chess'
export type Side='white'|'black'
export type Line={both?:boolean,id?:string,side:Side,name:string,pgn:string,misses:Record<Side,Path[]>}
type Card={path:Path,due:number,step:number}
export type Progress={cards:Record<string,Card>,resume?:Path}
export function progressKey(line:Line,side:Side){return 'revision86/'+line.id+'/'+side}
export function readProgress(line:Line|undefined,side:Side):Progress{
 if(!line)return {cards:{}}
 try{
  const raw=line.id&&localStorage.getItem(progressKey(line,side))
  if(raw)return JSON.parse(raw)
 }catch{}
 return {cards:Object.fromEntries(line.misses[side].map(path=>[path.join(),{path,due:0,step:0}]))}
}
export function grade(p:Progress,path:Path,success:boolean):Progress{
 const key=path.join()
 const prev=p.cards[key]
 const now=Date.now()
 // Early practice must not advance a future review.
 if(success&&prev&&prev.due>now)return p
 const step=success?Math.min(5,(prev?.step??0)+1):0
 const due=step?now+[0,1,3,7,14,30][step]*86400000:0
 return {...p,cards:{...p.cards,[key]:{path,step,due}}}
}
export const newId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
export async function chapters(file:File,side:Side,existing:Line[]){
 if(file.size>512000)throw Error('Choose a PGN under 500 KB. Split larger files into smaller lessons.')
 const text=await file.text()
 const games=parsePgn(text)
 if(games.length>60)throw Error('Choose a file with at most 60 games.')
 const rows:Line[]=[]
 const seen=new Set(existing.map(l=>l.pgn))
 for(const [index,g] of games.entries()){
  try{
   if(!g.moves.children.length||positionAt(g,[]).fen!==INITIAL_FEN||g.headers.get('DeepDiveMode')==='Free')continue
   const pgn=makePgn(g)
   if(seen.has(pgn))continue
   const title=['Opening','Event','White'].map(k=>g.headers.get(k)).find(v=>v&&v!=='?')||g.moves.children[0].data.san
   rows.push({id:newId(),name:file.name.replace(/\.pgn$/i,'').slice(0,35)+' · '+(index+1)+' · '+title.slice(0,55),pgn,side,misses:{white:[],black:[]}})
   seen.add(pgn)
  }catch{continue}
 }
 if(!rows.length)throw Error('No new playable chapters found. Check for duplicates or games without opening moves.')
 return {rows,skipped:games.length-rows.length}
}
