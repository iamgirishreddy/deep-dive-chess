import {createContext,useContext,useState,type ReactNode} from 'react'
import {Exports} from './Export80'
import {BoardDrawings,type CommentShape} from './BoardDrawings'
import './room80.css'
export const playRoom='Play against computer'
export const puzzleRooms=['The Great Escape','Up to the Castle!','Puzzle collection','Knight’s Tour','Eight Queens']
export const RoomActions=createContext({play:(_fen:string)=>{},colour:(_s:string)=>{},theme:'Blue'})
export function Room({name,back,boards,full,toggle,children}:{name:string;back:()=>void;boards:()=>void;full:boolean;toggle:()=>void;children:ReactNode}){
 return <section className="room80" aria-label={name} data-focus={full}>
 <div className="bar80"><button onClick={back} aria-label="Back to previous board">‹</button><strong>{name===playRoom?'Computer':name==='Puzzle collection'?'Puzzles':name}</strong><button onClick={boards}>Boards</button><button aria-label={full?'Exit practice full screen':'Practice full screen'} onClick={toggle}>{full?'↙':'⛶'}</button></div>
 <div className="body80">{children}</div>
 </section>
}
export function BoardOptions({children,fen,pgn,flip,change,allowPlay=false}:{children?:ReactNode;fen?:string;pgn?:string;flip?:boolean;change?:()=>void;allowPlay?:boolean}){
 const {play,colour,theme}=useContext(RoomActions)
 return <details className="options80"><summary>Board tools</summary><div className="actions80">
 {change&&<button onClick={change}>Flip board</button>}{children}
 <label>Board colour<select value={theme} onChange={e=>colour(e.target.value)}>{Array.from(new Set([theme,'Blue','Sage','Walnut','Marble'])).map(s=><option key={s}>{s}</option>)}</select></label>
 </div>{fen&&<Exports fen={fen} flip={!!flip} pgn={pgn} play={allowPlay?()=>play(fen):undefined}/>}</details>
}
export function Marks({flip,enabled}:{flip:boolean;enabled:boolean}){
 const [shapes,set]=useState<CommentShape[]>([])
 return <BoardDrawings flipped={flip} shapes={shapes} enabled={enabled} change={set}/>
}
