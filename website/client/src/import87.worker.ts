import {PgnParser,makePgn,startingPosition} from 'chessops/pgn'
import {parseSan} from 'chessops/san'
import {INITIAL_FEN,makeFen} from 'chessops/fen'
import {newId,type Line} from './review86'
self.onmessage=async({data:{file,side}})=>{
 try{
 const bytes=await file.arrayBuffer()
 let text=''
 try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{text=new TextDecoder('windows-1252').decode(bytes)}
 let skipped=0,total=0
 const rows:Line[]=[]
 const parser=new PgnParser((game,err)=>{
 total++
 try{
 const pos=startingPosition(game.headers).unwrap()
 if(err||!game.moves.children.length||makeFen(pos.toSetup())!==INITIAL_FEN)throw Error()
 const stack=[{pos,node:game.moves}]
 while(stack.length){
 const {pos,node}=stack.pop()!
 for(const n of node.children){
 const m=parseSan(pos,n.data.san)
 if(!m)throw Error()
 const next=pos.clone();next.play(m);stack.push({pos:next,node:n})
 }}
 const name=['Opening','Event','White'].map(k=>game.headers.get(k)).find(s=>s&&s!=='?')||game.moves.children[0].data.san
 rows.push({name:total+' · '+name.slice(0,75),pgn:makePgn(game),id:newId(),side,misses:{white:[],black:[]}})
 }catch{skipped++}
 },undefined,100000000)
 for(let i=0;i<text.length;i+=32768){
 parser.parse(text.slice(i,i+32768),{stream:true})
 self.postMessage({percent:Math.floor(100*Math.min(i+32768,text.length)/text.length)})
 }
 parser.parse('')
 self.postMessage({rows,skipped})
 }catch{self.postMessage({error:'Could not read the file. Check that it is a PGN.'})}
}
