import {Children,isValidElement,cloneElement,useState,type ReactElement,type ReactNode} from 'react'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {parseUci} from 'chessops/util'
import {makeSan} from 'chessops/san'
import {Desk96} from './Desk96'
export function Puzzle96({board,start,line,ply,title,rating,flip,change,children}:{board:ReactElement<any>;start:string;line:string[];ply:number;title:string;rating?:number;flip:boolean;change:()=>void;children:ReactNode}){
 const [cursor,go]=useState(-1)
 const max=Math.max(0,ply-1),at=cursor>=0&&cursor<max?cursor:max
 const p=Chess.fromSetup(parseFen(start).unwrap()).unwrap()
 const moves:string[]=[]
 let pos=p.clone()
 for(let i=0;i<ply;i++){
 const m=parseUci(line[i])!
 if(i)moves.push(makeSan(p,m))
 p.play(m)
 if(i===at)pos=p.clone()
 }
 const nodes=Children.toArray(children),isMenu=(item:ReactNode)=>isValidElement(item)&&item.type==="dialog"
 return <Desk96 floating={nodes.filter(isMenu)} name="puzzle96" meta={(pos.turn==='white'?'White':'Black')+' to move'+(rating?' · Rating '+rating:'')} title={title}
 board={at===max?board:cloneElement(board,{pos,locked:true,from:'',drop:undefined,pick:undefined})} black={pos.turn==='black'} flip={flip} change={change} max={max} at={at} jump={n=>go(n<max?n:-1)} tabs="Puzzle">
 {!moves.length&&<small className="empty100">Play a move to see the notation.</small>}
 {moves.length>0&&<div className="score80">{moves.map((m,i)=><button aria-current={i+1===at} key={i} onClick={()=>go(i+1)}>{m}</button>)}</div>}
 {at<max&&<button onClick={()=>go(-1)}>Return to puzzle</button>}
 <div hidden={at<max} className="puzzleActions96">{nodes.filter(item=>!isMenu(item))}</div>
 </Desk96>
}
