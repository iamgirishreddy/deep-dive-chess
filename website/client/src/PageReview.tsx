import {useState} from 'react'
import {PositionEditor,positionIssue,diagramCells} from './PositionEditor'
import {Piece} from './Piece'

export type ScanItem={fen:string;uncertain:number[];box:number[];side?:string;skip?:boolean}
export type ScanActions={library:(file:File)=>void;save:(name:string,text:string)=>Promise<void>}
function entries(item:ScanItem){
 if(item.skip||!item.side)return []
 return (item.side==='both'?['w','b']:[item.side]).map(c=>item.fen.replace(/ [wb] /,' '+c+' '))
}
function issue(item:ScanItem){
 for(const fen of entries(item)){
  const why=positionIssue(fen)
  if(why)return why.reason
 }
}
export function PageReview({items,set,style,image,page,manual,back,actions}:{items:ScanItem[];set:(items:ScanItem[])=>void;style:string;image:string;page:number;manual:(index:number)=>void;back:()=>void;actions:ScanActions}){
 const [editing,edit]=useState(-1),[message,tell]=useState(''),[saving,wait]=useState(false)
 function update(i:number,change:Partial<ScanItem>){
  tell('');set(items.map((x,j)=>i===j?{...x,...change}:x))
 }
 if(editing>=0){
  const item=items[editing]
  return <PositionEditor review coordinates="Inside" initialFlipped={false} pro={false} initial={entries(item)[0]||item.fen} pieceStyle={style} message="" close={()=>edit(-1)} analyze={fen=>{
   update(editing,{fen,side:item.side==='both'?'both':item.side?fen.split(' ')[1]:undefined,uncertain:[]});edit(-1)
  }}/>
 }
 const pending=items.filter(x=>!x.skip&&(!x.side||issue(x))).length
 const chosen=items.filter(x=>!x.skip).length
 const games=items.flatMap((item,i)=>entries(item).map(fen=>{
  const label='Page '+page+' · Diagram '+(i+1)
  return ['[Event "'+label+'"]','[Site "?"]','[Date "????.??.??"]','[Round "'+(i+1)+'"]','[White "'+label+'"]','[Black "'+(fen.includes(' w ')?'White':'Black')+' to move"]','[Result "*"]','[SetUp "1"]','[FEN "'+fen+'"]','','*'].join('\n')
 }))
 const filename='Scanned-page-'+page+'-'+Date.now()+'.pgn',text=games.join('\n\n')+'\n'
 const disabled=saving||!!pending||!games.length
 return <><div className="dialog-heading"><h2>Review page {page}</h2><button disabled={saving} onClick={back}>Back</button></div>
 <div className="dialog-body scan74">
 <strong role="status">{items.length} diagrams · {chosen} selected · {pending?pending+' to check':games.length+' PGN entries'}</strong>
 <p>Compare each board with the page. Check orange squares and choose who moves. Both creates two entries. Castling and en passant start off.</p>
 <details><summary>View original page</summary><img src={image} alt="Original page" style={{width:'100%'}}/></details>
 <div className="grid76">{items.map((item,i)=><div key={i} className="card76">
 <label><input type="checkbox" checked={!item.skip} onChange={()=>update(i,{skip:!item.skip})}/> Diagram {i+1}</label>
 <button aria-label={'Edit diagram '+(i+1)} className="read74" onClick={()=>edit(i)}>{diagramCells(item.fen).map((p,j)=><span key={j} style={{background:(j%8+(j>>3))%2?'#879fb7':'#e1edf5'}} className={item.uncertain.includes(j)?'check74':''}>{p!=='.'&&<Piece code={p} style={['Blindfold','Checkers'].includes(style)?'Standard':style}/>}</span>)}</button>
 <details><summary>Compare original</summary><div style={{aspectRatio:'1',overflow:'hidden',position:'relative'}}><img alt="Original diagram" src={image} style={{position:'absolute',maxWidth:'none',width:100/(item.box[2]-item.box[0])+'%',height:100/(item.box[3]-item.box[1])+'%',transform:'translate('+(-100*item.box[0])+'%,'+(-100*item.box[1])+'%)'}}/></div></details>
 {!item.skip&&<><select aria-label={'Turn '+(i+1)} value={item.side||''} onChange={e=>update(i,{side:e.target.value})}><option value="">Who moves?</option><option value="w">White</option><option value="b">Black</option><option value="both">Both</option></select>
 {issue(item)&&<small role="alert">{issue(item)}</small>}
 <div className="sources74"><button onClick={()=>edit(i)}>Edit</button><button onClick={()=>manual(i)}>Crop</button></div></>}
 </div>)}</div>
 <button onClick={()=>manual(items.length)}>Add missed diagram</button>
 <p>Only convert material you have the right to use. Conversion gives no permission to share or publish it.</p>
 {message&&<p role="status">{message}</p>}
 <strong>{pending?pending+' still need review':games.length+' entries in one PGN file'}</strong>
 <button className="dialog-primary" disabled={disabled} onClick={()=>actions.library(new File([text],filename,{type:'application/x-chess-pgn'}))}>Preview in Library</button>
 <button disabled={disabled} onClick={async()=>{wait(true);try{await actions.save(filename,text);tell('PGN export requested.')}catch(e){tell(String(e))}finally{wait(false)}}}>Export PGN</button>
 </div></>
}
