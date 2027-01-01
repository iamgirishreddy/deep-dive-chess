import {sharedPGN} from './shared89'
import {useState} from 'react'
import {isAndroid,pgnFiles,saveAndroid} from './android'
import {readGame} from './chess'
import {makePgn,ChildNode} from 'chessops/pgn'
export function positionPGN(fen:string,names:string[]=[]){
 const g=readGame('*')
 g.headers.set('Event','Deep Dive Chess');g.headers.set('SetUp','1');g.headers.set('FEN',fen);g.headers.set('Result','*')
 let node=g.moves
 for(const san of names){const child=new ChildNode({san});node.children.push(child);node=child}
 return makePgn(g)
}
export async function deliver(name:string,blob:Blob,save=false){
 if(!save&&name.endsWith(".pgn"))blob=new Blob([sharedPGN(await blob.text())],{type:blob.type})
 if(isAndroid){
   if(save)return saveAndroid(name,blob)
   const content=name.endsWith('.pgn')?await blob.text():await new Promise<string>((ok,fail)=>{
     const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=fail;r.readAsDataURL(blob)
   })
   return pgnFiles.share({name,content})
 }
 const files=[new File([blob],name,{type:blob.type})]
 if(!save&&navigator.canShare?.({files}))return navigator.share({files})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function Exports({fen,flip,pgn,play,compact=false}:{fen:string;flip:boolean;pgn?:string;play?:()=>void;compact?:boolean}){
 const [status,say]=useState(''),[busy,set]=useState(false)
 async function run(fn:()=>Promise<unknown>,success=''){
   say('');set(true);try{await fn();say(success)}catch{say('Cancelled or unavailable. Try again.')}finally{set(false)}
 }
 const game=pgn||positionPGN(fen)
 return <div className="actions80 exports98">
 {play&&<button onClick={play}>Play from this position</button>}
 {!compact&&<><button onClick={()=>run(()=>navigator.clipboard.writeText(fen),'FEN copied')}>Copy FEN</button>
 <button onClick={()=>run(()=>navigator.clipboard.writeText(game),'PGN copied')}>Copy PGN</button></>}
 <button disabled={busy} onClick={()=>run(()=>deliver('Deep-Dive.pgn',new Blob([game],{type:'application/x-chess-pgn'})))}>Share PGN</button>
 {status&&<small role="status">{status}</small>}</div>
}
