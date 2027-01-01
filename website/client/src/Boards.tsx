import {useEffect,useRef} from 'react'
import {Piece} from './Piece'
import './boards.css'
export type BoardPreview={positions:string[];index:number;databaseMoves?:string[];databaseGame?:string;names?:string[];id?:number;source?:string;origin?:string;flipped?:boolean}
export function nameAt(b:BoardPreview,i:number){
 if(!i)return 'Start'
 const fields=b.positions[i-1].split(' ')
 return fields[5]+(fields[1]==='w'?'. ':'… ')+(b.names?.[i-1]??'')
}
export function BoardPicker({boards,active,style,choose,remove,dismiss,replacing}:{boards:BoardPreview[];active?:number;style:string;choose:(id:number)=>void;remove:(id:number)=>void;dismiss:()=>void;replacing:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const dialog=ref.current!;dialog.showModal();return()=>dialog.close()},[])
 return <dialog ref={ref} className="picker78" aria-label="Open boards" onCancel={e=>{e.preventDefault();dismiss()}} onClick={e=>{if(e.target===ref.current)dismiss()}}>
 <div><div className="top78"><strong>{replacing?'Replace a preview?':'Open boards'}</strong><button onClick={dismiss}>{replacing?'Cancel':'Done'}</button></div>
 {replacing&&<p>Both previews are in use. Choose one to replace. Its place and unsaved moves will be lost.</p>}
 {boards.map((b,j)=>{
 if(b.id!<0)return <div className="entry78" key={b.id} data-current={active===b.id}><button aria-current={active===b.id} onClick={()=>choose(b.id!)}><span aria-hidden style={{fontSize:30,textAlign:'center'}}>{b.id===-1?'♞':'♛'}</span><span><small>Practice</small><b>{b.databaseGame}</b></span>{active===b.id&&<span>✓</span>}</button><button aria-label={'Close '+b.databaseGame} onClick={()=>remove(b.id!)}>×</button></div>
 const cells=b.positions[b.index].split(' ')[0].replaceAll('/','').replace(/[1-8]/g,n=>'.'.repeat(+n)).split('')
 return <div className="entry78" key={b.id} data-current={active===b.id}>
 <button disabled={replacing&&!j} aria-current={active===b.id} onClick={()=>choose(b.id!)}>
 <span className="mini78" aria-hidden>{(b.flipped?cells.reverse():cells).map((p,i)=><span key={i} style={{background:(i%8+(i>>3))%2?'#829cb5':'#e0edf6'}}>{p!=='.'&&<Piece code={p} style={['Blindfold','Checkers','Classic type'].includes(style)?'Standard':style}/>}</span>)}</span>
 <span><small>{!j?'My study':b.databaseGame?'Example game':'Database line'} · {j?nameAt(b,b.index):b.origin}</small><b>{b.databaseGame||b.names?.slice(0,6).join(' ')||'Line'}</b></span>
 {active===b.id&&<span>✓</span>}</button>
 {!!j&&!replacing&&<button aria-label={'Close preview '+j} onClick={()=>remove(b.id!)}>×</button>}</div>})}
 <small>Previews stay here while you study this game.</small></div></dialog>
}
