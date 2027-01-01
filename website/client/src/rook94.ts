import {Chess} from 'chessops/chess'
import {parseFen,makeFen,INITIAL_FEN} from 'chessops/fen'
import {read93} from './resume93'
import {readGame,positionAt} from './chess'
import {openDB} from 'idb'
export {lessons as drills} from "./lessons95"
export function playable(text:string){
 try{const s=text.trim().split(/\s+/);if(s.length!==6&&s.length!==4)return
 const setup=parseFen(s.join(' ')).unwrap(),p=Chess.fromSetup(setup).unwrap()
 if(!p.isEnd()&&p.halfmoves<100)return makeFen(p.toSetup())
 }catch{}
}
export async function previousOpening(){
 const r=read93<{id:string,path:number[],side:string}>('study91')
 if(!r)return
 const db=await openDB('practice87',1,{upgrade(d){d.createObjectStore('books')}})
 try{
 const lines=await db.get('books','chapters'),chapter=lines?.find((l:any)=>l.id===r.id&&(l.both||l.side===r.side))
 if(chapter){const at=positionAt(readGame(chapter.pgn),r.path)
 if(!at.blocked&&at.fen!==INITIAL_FEN&&playable(at.fen))return {name:chapter.name,side:r.side,fen:at.fen}}
 }finally{db.close()}
}
export type Run94={start:string,side:string,level:number,full:boolean,turns:string[],clock:string,left:number[],history:number[][],drill:number}
export function forget94(){
 localStorage.removeItem('run94')
 if(read93<{kind:string}>('last93')?.kind==='Computer game')localStorage.removeItem('last93')
}
