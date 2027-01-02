import {useState,useEffect,useRef} from 'react'
import './rc100.css'
const tools=['Move','Arrow','Circle','Box','Pen','Text','Erase']
const icons=['☝','↗','○','□','✎','T','⌫']
type Point=[number,number]
type Stroke={points:Point[],tool:string,color:string,text?:string;font?:number;width?:number}
const wide=()=>innerWidth>=740&&(!matchMedia('(pointer:coarse)').matches||innerHeight>=540)
function fits(s:Stroke,[u,v]:Point){
 const [x,y]=s.points[0],f=s.font||26
 return u>=x-6&&u<=x+(s.width||40)+6&&v>=y-6&&v<=y+f*1.25*(s.text?.split('\n').length||1)+6
}
export function teach(){window.dispatchEvent(new Event('teach100'))}
export function Teach100({board,visible}:{board:string;visible:boolean}){
 const [on,toggle]=useState(false),[expanded,expand]=useState(false),[tool,select]=useState('Move'),[color,ink]=useState('#e13b42')
 const [large,size]=useState(wide),[hide,mask]=useState(false)
 const canvas=useRef<HTMLCanvasElement>(null),bar=useRef<HTMLDivElement>(null)
 const drag=useRef<Point|null>(null),stack=useRef<Stroke[]>([]),redo=useRef<Stroke[]>([]),live=useRef<Stroke|null>(null)
 const active=on&&large&&visible
 const [note,edit]=useState<Stroke|null>(null)
 const [mode,setMode]=useState<'normal'|'large'|'folded'>('normal')
 const previous=useRef<'normal'|'large'>('normal')
 const [viewport,updateViewport]=useState([innerWidth,innerHeight])
 const [box,resizeBox]=useState<Point>([410,250])
 const resizing=useRef<number[]|null>(null)
 const folded=mode==='folded'
 const width=Math.min(viewport[0]-16,folded?185:mode==='large'?Math.max(box[0],viewport[0]*.72):box[0])
 const height=Math.min(viewport[1]-16,folded?48:mode==='large'?Math.max(box[1],viewport[1]*.68):box[1])
 function fold(){
  if(mode==='folded')setMode(previous.current)
  else{previous.current=mode;setMode('folded')}
 }
 const moving=useRef<Point|null>(null),anchor=useRef<Point>([innerWidth-12,80])
 const font=useRef(26),input=useRef<HTMLTextAreaElement>(null)
 function commit(){
  if(!note)return
  if(note.text?.trim()){stack.current.push(note);redo.current=[]}
  edit(null);redraw()
 }
 function collapse(){if(!folded)commit();select('Move');expand(false)}
 const frame=useRef(0)
 useEffect(()=>()=>cancelAnimationFrame(frame.current),[])
 function schedule(){
  if(!frame.current)frame.current=requestAnimationFrame(()=>{frame.current=0;redraw()})
 }
 function redraw(){
  const c=canvas.current,ctx=c?.getContext('2d')
  if(!ctx||!c)return
  ctx.clearRect(0,0,c.width,c.height)
  for(const item of [...stack.current,live.current]){
   if(!item)continue
   const {points,tool:t,color}=item,[x,y]=points[0],[a,b]=points.at(-1)!
   ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=4;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath()
   if(t==='Circle')ctx.ellipse(x,y,Math.hypot(a-x,b-y)||18,Math.hypot(a-x,b-y)||18,0,0,Math.PI*2)
   if(t==='Box')ctx.rect(x,y,a-x,b-y)
   if(t==='Text'){
    const f=item.font||26
    ctx.font='bold '+f+'px sans-serif';ctx.textBaseline='top'
    const lines=(item.text||'').split('\n')
    item.width=Math.max(...lines.map(l=>ctx.measureText(l).width))
    const left=Math.max(0,Math.min(x,c.width-item.width-4)),top=Math.max(0,Math.min(y,c.height-lines.length*f*1.25))
    item.points[0]=[left,top]
    lines.forEach((l,i)=>ctx.fillText(l,left,top+i*f*1.25,c.width-left))
   }
   if(t==='Pen'){ctx.moveTo(x,y);for(const [u,v] of points)ctx.lineTo(u,v)}
   if(t==='Arrow'){ctx.moveTo(x,y);ctx.lineTo(a,b);const angle=Math.atan2(b-y,a-x);for(const i of [-.52,.52]){ctx.moveTo(a,b);ctx.lineTo(a-17*Math.cos(angle+i),b-17*Math.sin(angle+i))}}
   ctx.stroke()
  }
 }
 function place(x:number,y:number){
  const el=bar.current;if(!el)return
  anchor.current=[x,y]
  const edge=x<55?'left':x>innerWidth-55?'right':y<55?'top':y>innerHeight-55?'bottom':'float'
  if(el.dataset.edge!==edge)el.dataset.edge=edge
  const w=el.offsetWidth,h=el.offsetHeight
  el.style.left=Math.max(4,Math.min(innerWidth-w-5,edge==='left'?4:edge==='right'?innerWidth-w-5:edge==='top'||edge==='bottom'?x-w/2:x-20))+'px'
  el.style.top=Math.max(4,Math.min(innerHeight-h-5,edge==='top'?4:edge==='bottom'?innerHeight-h-5:y-20))+'px'
 }
 useEffect(()=>{
  function enable(){toggle(true);expand(true)}
  function resize(){if(active)updateViewport([innerWidth,innerHeight]);if(!input.current)size(wide());if(canvas.current){canvas.current.width=innerWidth;canvas.current.height=innerHeight;redraw()}if(bar.current)place(...anchor.current)}
  function esc(e:KeyboardEvent){if(e.key==='Escape'&&active&&expanded&&!input.current){e.preventDefault();e.stopImmediatePropagation();collapse()}}
  window.addEventListener('teach100',enable);window.addEventListener('resize',resize);window.addEventListener('keydown',esc,true)
  resize()
  return ()=>{window.removeEventListener('teach100',enable);window.removeEventListener('resize',resize);window.removeEventListener('keydown',esc,true)}
 },[active,expanded])
 useEffect(()=>{edit(null);stack.current=[];redo.current=[];live.current=null;redraw();select('Move')},[board,on])
 useEffect(()=>{if(!active)return;let x=innerWidth-12,y=80;try{[x,y]=JSON.parse(localStorage.teachPlace101||'null')}catch{}place(x,y)},[active,expanded])
 useEffect(()=>{document.body.classList.toggle('hide100',active&&hide);return ()=>document.body.classList.remove('hide100')},[active,hide])
 useEffect(()=>{if(note&&!folded)input.current?.focus()},[!!note,mode])
 useEffect(()=>{if(!active){edit(null);select('Move');live.current=null}},[active])
 if(!active)return null
 return <><canvas ref={canvas} className="ink100" onContextMenu={e=>e.preventDefault()} style={{pointerEvents:tool==='Move'?'none':'auto'}}
 onPointerDown={e=>{
  if(!e.isPrimary||e.button!==0)return
  if(note&&!folded){input.current?.focus();return}
  if(note&&tool==='Text')return
  const pt:Point=[e.clientX,e.clientY]
  if(tool==='Erase'){
   const i=stack.current.map(s=>{
    const [[x,y]]=s.points,[a,b]=s.points.at(-1)!,[u,v]=pt
    if(s.tool==='Circle')return Math.abs(Math.hypot(u-x,v-y)-(Math.hypot(a-x,b-y)||18))<16
    if(s.tool==='Text')return fits(s,pt)
    if(s.tool==='Box')return u>=Math.min(a,x)-12&&u<=Math.max(a,x)+12&&v>=Math.min(b,y)-12&&v<=Math.max(b,y)+12&&Math.min(Math.abs(u-x),Math.abs(u-a),Math.abs(v-y),Math.abs(v-b))<12
    if(s.tool==='Arrow'){const dx=a-x,dy=b-y,t=Math.min(1,Math.max(0,((u-x)*dx+(v-y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(u-x-t*dx,v-y-t*dy)<16}
    return s.points.some(([i,j])=>Math.hypot(i-u,j-v)<18)
   }).lastIndexOf(true)
   if(i>=0){redo.current.push(...stack.current.splice(i,1));redraw()}return
  }
  if(tool==='Text'){
   const i=stack.current.map(s=>s.tool==='Text'&&fits(s,pt)).lastIndexOf(true)
   const next=i<0?{points:[pt],tool,color,text:'',font:font.current}:stack.current.splice(i,1)[0]
   setMode('normal');edit(next);redraw();return
  }
  e.currentTarget.setPointerCapture(e.pointerId);live.current={points:[pt],tool,color}
 }} onPointerMove={e=>{if(live.current&&e.isPrimary){const pts=live.current.points
   if(live.current.tool!=='Pen')pts.length=1
   pts.push([e.clientX,e.clientY]);schedule()}}}
 onPointerCancel={()=>{live.current=null;redraw()}} onPointerUp={e=>{if(live.current&&e.isPrimary){live.current.points.push([e.clientX,e.clientY]);stack.current.push(live.current);redo.current=[];live.current=null;redraw()}}}/>
 {note&&<div className="note101" data-folded={folded} role="group" aria-label="Teaching notepad"
 style={{width,height,left:Math.max(8,Math.min(viewport[0]-width-8,note.points[0][0])),top:Math.max(8,Math.min(viewport[1]-height-8,note.points[0][1]))}}>
 <div className="noteHead">
 <button aria-label="Move text" title="Drag to move" onPointerDown={e=>{
  const panel=e.currentTarget.closest<HTMLElement>('.note101')!
  moving.current=[e.clientX-panel.offsetLeft,e.clientY-panel.offsetTop]
  e.currentTarget.setPointerCapture(e.pointerId)
 }} onPointerMove={e=>{if(moving.current)edit({...note,points:[[Math.max(0,e.clientX-moving.current[0]),Math.max(0,e.clientY-moving.current[1])]]})}}
 onPointerUp={()=>moving.current=null} onPointerCancel={()=>moving.current=null}>⠿</button>
 {folded?<button className="noteTitle" onClick={fold}>{note.text?.split('\n')[0]||'Note'}</button>:<>
 <input type="range" aria-label="Text size" min={12} max={120} value={note.font} onChange={e=>{font.current=Number(e.target.value);edit({...note,font:font.current})}}/>
 <small>{note.font}</small></>}
 <button aria-label={folded?'Restore note':'Collapse note'} title={folded?'Restore note':'Collapse note'} onClick={fold}>{folded?'＋':'−'}</button>
 {!folded&&<>
 <button aria-label={mode==='large'?'Restore size':'Expand note'} title={mode==='large'?'Restore size':'Expand note'} onClick={()=>setMode(mode==='large'?'normal':'large')}>{mode==='large'?'❐':'⛶'}</button>
 <button aria-label="Remove text" title="Remove note" onClick={()=>edit(null)}>×</button>
 <button aria-label="Apply text" title="Place note (Ctrl+Enter)" onClick={commit}>✓</button></>}
 </div>
 <textarea hidden={folded} aria-label="Teaching note" ref={input} value={note.text} wrap="off" placeholder="Type here…" style={{color:note.color,fontSize:note.font}}
 onChange={e=>edit({...note,text:e.target.value})} onKeyDown={e=>{
  e.stopPropagation()
  if(e.nativeEvent.isComposing)return
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();commit()}
  else if(e.key==='Escape'){e.preventDefault();fold()}
 }}/>
 {!folded&&<div className="noteFoot"><span>Enter for a new line · ✓ to place</span>
 <button aria-label="Resize note" title="Drag to resize" onPointerDown={e=>{
  const panel=e.currentTarget.closest<HTMLElement>('.note101')!
  resizing.current=[e.clientX,e.clientY,width,height,panel.offsetLeft,panel.offsetTop]
  e.currentTarget.setPointerCapture(e.pointerId)
 }} onPointerMove={e=>{
  if(!resizing.current)return
  const [x,y,w,h,left,top]=resizing.current
  setMode('normal')
  resizeBox([Math.max(354,Math.min(innerWidth-left-8,w+e.clientX-x)),Math.max(152,Math.min(innerHeight-top-8,h+e.clientY-y))])
 }} onPointerUp={()=>resizing.current=null} onPointerCancel={()=>resizing.current=null}>◢</button></div>}
 </div>}
 <div className="teacher100" ref={bar} onPointerDownCapture={()=>{if(note&&!folded)commit()}}>
 <button aria-label="Drag tools" onPointerDown={e=>{drag.current=[0,0];e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(drag.current)place(e.clientX,e.clientY)}} onPointerCancel={()=>drag.current=null} onPointerUp={()=>{drag.current=null;try{localStorage.teachPlace101=JSON.stringify(anchor.current)}catch{}}}>⠿</button>
 <button title="Teaching tools" onClick={()=>expanded?collapse():expand(true)}>{expanded?'−':'✎'}</button>
 {expanded&&<>{tools.map((t,i)=><button key={t} title={t} aria-label={t} aria-pressed={t===tool} onClick={()=>select(t)}>{icons[i]}</button>)}
 <input type="color" title="Ink colour" value={color} onChange={e=>ink(e.target.value)}/>
 <button title="Undo" onClick={()=>{const v=stack.current.pop();if(v)redo.current.push(v);redraw()}}>↶</button>
 <button title="Redo" onClick={()=>{const v=redo.current.pop();if(v)stack.current.push(v);redraw()}}>↷</button>
 <button onClick={()=>{stack.current=[];redo.current=[];redraw()}}>Clear</button>
 <button onClick={()=>mask(!hide)}>{hide?'Reveal':'Hide analysis'}</button>
 <button aria-label="Exit teaching" onClick={()=>{toggle(false);collapse();mask(false)}}>×</button></>}
 </div></>
}
