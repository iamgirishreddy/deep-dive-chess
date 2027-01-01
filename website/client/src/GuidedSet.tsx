import {useState} from 'react'
import {Piece} from './Piece'
export function GuidedSet({cells,image,done,back}:{cells:string[];image:string;done:(fen:string)=>void;back:()=>void}){
 const [board,set]=useState<string[]>(cells.map(x=>x==='p'?'●':x==='P'?'○':'.'))
 const [brush,pick]=useState('P')
 const count=board.filter(c=>c==='●'||c==='○').length
 return <><div className="dialog-heading"><h2>Check pieces</h2><button onClick={back}>Back</button></div>
 <div className="dialog-body scan74">
 <p>{count} markers left. Circles suggest colour only. Choose a piece, then tap squares to replace circles or add missing pieces. Erase incorrect markers.</p>
 <details><summary>View photo</summary><img src={image} alt="Board photo" style={{width:'100%'}}/></details>
 <div className="read74 guided76">{board.map((p,i)=><button key={i} aria-label={'Square '+'abcdefgh'[i%8]+(8-(i>>3))} style={{background:(i%8+(i>>3))%2?'#879fb7':'#e1edf5'}} onClick={()=>set(board.map((c,j)=>j===i?brush:c))}>{p==='●'||p==='○'?p:p!=='.'&&<Piece code={p} style="Standard"/>}</button>)}</div>
 <div className="brush76">{'KQRBNPkqrbnp'.split('').map(p=><button key={p} aria-pressed={brush===p} onClick={()=>pick(p)} aria-label={'Choose '+p}><Piece code={p} style="Standard"/></button>)}</div>
 <div className="sources74"><button aria-pressed={brush==='.'} onClick={()=>pick('.')}>Erase</button><button onClick={()=>set([...board].reverse())}>Rotate 180°</button></div>
 <button disabled={!!count} className="dialog-primary" onClick={()=>done(board.join('').match(/.{8}/g)!.join('/').replace(/\.+/g,s=>String(s.length))+' w - - 0 1')}>Check position</button>
 </div></>
}
