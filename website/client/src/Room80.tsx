import {createContext,useContext,useState,type ReactNode} from 'react'
import {Exports} from './Export80'
import {BoardDrawings,type CommentShape} from './BoardDrawings'
import './room80.css'
export const playRoom='Play against computer'
export const puzzleRooms=['The Great Escape','Up to the Castle!','Puzzle collection','Knight’s Tour','Eight Queens']
export const RoomActions=createContext({review:(_p:string,_id:string)=>{},edit:(_f:string)=>{},play:(_fen:string)=>{},colour:(_s:string)=>{},theme:'Blue'})
export function Room({name,back,boards,count,full,toggle,children}:{name:string;count:number;back:()=>void;boards:()=>void;full:boolean;toggle:()=>void;children:ReactNode}){
 const puzzle=name==='Puzzle collection'
 return <section className="room80" aria-label={name} data-focus={full}>
 <div className="bar80"><button onClick={e=>{if(full){toggle();return}const previous=e.currentTarget.closest('.room80')?.querySelector<HTMLButtonElement>('[data-return100]');if(previous)previous.click();else back()}} aria-label="Back to previous board">‹</button><strong>{name===playRoom?'Computer':name==='Puzzle collection'?'Puzzles':name}</strong><button className="switch101" aria-label={"Boards · "+count} onClick={boards}><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="6" y="2" width="12" height="12" rx="2"/><path d="M3 6H2v12h12v-1"/></svg><span>Boards · </span>{count}</button>{puzzle&&<button className="more100" aria-label="Puzzle menu" onClick={e=>{
 const dialog=e.currentTarget.closest('.room80')?.querySelector<HTMLDialogElement>('dialog.tools100')
 if(!dialog||dialog.open)return
 dialog.showModal()
 if(!dialog.getClientRects().length)dialog.close()
 }}>⋮</button>}<button data-full-toggle="" className={puzzle?'full100':''} aria-label={full?'Exit practice full screen':'Practice full screen'} onClick={toggle}>{full?'↙':'⛶'}</button></div>
 <div className="body80">{children}</div>
 </section>
}
export function BoardOptions({children,fen,pgn,flip,change,allowPlay=false}:{children?:ReactNode;fen?:string;pgn?:string;flip?:boolean;change?:()=>void;allowPlay?:boolean}){
 const {play,colour,theme}=useContext(RoomActions)
 return <details className="options80"><summary>Board tools</summary><div className="actions80">
 <button className="teach100" onClick={()=>window.dispatchEvent(new Event('teach100'))}>Teaching tools</button>{change&&<button onClick={change}>Flip board</button>}{children}
 <label>Board colour<select value={theme} onChange={e=>colour(e.target.value)}>{Array.from(new Set([theme,'Blue','Sage','Walnut','Marble'])).map(s=><option key={s}>{s}</option>)}</select></label>
 </div>{fen&&<Exports fen={fen} flip={!!flip} pgn={pgn} play={allowPlay?()=>play(fen):undefined}/>}</details>
}
export function Marks({flip,enabled}:{flip:boolean;enabled:boolean}){
 const [shapes,set]=useState<CommentShape[]>([])
 return <BoardDrawings transient flipped={flip} shapes={shapes} enabled={enabled} change={set}/>
}
