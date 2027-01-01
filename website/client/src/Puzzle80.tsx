import {useContext,useState} from 'react'
import {Chess} from 'chessops/chess'
import {parseFen,makeFen} from 'chessops/fen'
import {parseUci} from 'chessops/util'
import {makeSan} from 'chessops/san'
import {BoardOptions,RoomActions} from './Room80'
import {positionPGN} from './Export80'
export function useErrors(){
 const [errors,update]=useState<string[]>(()=>{try{const ids=JSON.parse(localStorage.getItem('tryAgain80')||'[]');return Array.isArray(ids)?ids:[]}catch{return []}})
 function remember(id:string,wrong=true){
   const next=errors.filter(x=>x!==id);if(wrong)next.push(id)
   update(next);try{localStorage.setItem('tryAgain80',JSON.stringify(next))}catch{}
 }
 return {errors,remember}
}
export function PuzzleActions({start,line,ply,retry,hint,answer,flip,change,shown}:{start:string;line:string[];ply:number;retry:()=>void;hint:()=>void;answer:()=>void;flip:boolean;change:()=>void;shown:boolean}){
 const {play}=useContext(RoomActions)
 const b=Chess.fromSetup(parseFen(start).unwrap()).unwrap()
 b.play(parseUci(line[0])!)
 const origin=makeFen(b.toSetup())
 const names=line.slice(1,ply).map(s=>{const m=parseUci(s)!;const san=makeSan(b,m);b.play(m);return san})
 const done=ply>=line.length
 return <><div className="actions80">
 {!done&&<button onClick={hint}>Hint</button>}
 <button onClick={retry}>Retry</button>
 {!done&&<button onClick={answer}>Solution</button>}</div>
 {done&&<small>{shown?'Practice line':'Solution'} · {names.join(' ')}</small>}
 <BoardOptions fen={makeFen(b.toSetup())} pgn={positionPGN(origin,names)} flip={flip} change={change} allowPlay={done&&!b.isEnd()}>{done&&<button onClick={()=>play(origin)}>Play from puzzle start</button>}</BoardOptions>
 </>
}
