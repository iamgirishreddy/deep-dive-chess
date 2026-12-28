import {PageReview,type ScanItem,type ScanActions} from './PageReview'
import {GuidedSet} from './GuidedSet'
import {flipPlacement} from './scan/fen'
import {occupancy} from './scan/physical'
import {useEffect,useRef,useState} from 'react'
import {Capacitor,registerPlugin} from '@capacitor/core'
import {flatten,physical,samples,type Point} from './scan/physical'
import {Piece} from './Piece'
import './scan.css'
type Page={image?:string;pages?:number}
const native=registerPlugin<{camera():Promise<Page>;pick():Promise<Page>;page(o:{number:number}):Promise<Page>;clear():Promise<void>}>('BoardScan')
const android=Capacitor.getPlatform()==='android'
type Draft={fen:string;uncertain:number[]}
const rightsKey='ddc.diagramRights.1'
const key='ddc.set.1'
export function Photo({actions,read,close,style}:{actions:ScanActions;read:(fen:string)=>void;close:()=>void;style:string}){
 const [accepted,accept]=useState(()=>localStorage.getItem(rightsKey)==='yes')
 const [msg,tell]=useState(''),[busy,wait]=useState(false),worker=useRef<Worker|null>(null)
 const [mode,choose]=useState('Book'),[image,show]=useState(''),[pages,total]=useState(0),[page,num]=useState('1')
 const [points,mark]=useState<Point[]>([]),[draft,preview]=useState<Draft>(),[side,turn]=useState('w')
 const [known,remember]=useState(!!localStorage.getItem(key))
 const camera=useRef<HTMLInputElement>(null),file=useRef<HTMLInputElement>(null),img=useRef<HTMLImageElement>(null)
 const mounted=useRef(true)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;worker.current?.terminate();if(android)void native.clear().catch(()=>{})}},[])
 useEffect(()=>()=>{if(image.startsWith('blob:'))URL.revokeObjectURL(image)},[image])
 const [items,set]=useState<ScanItem[]>([]),[crop,target]=useState(-1),[review,display]=useState(false)
 const [bottom,orient]=useState('White'),[guided,assist]=useState<string[]>()
 const [loaded,current]=useState(1)
 const batch=mode==='Book page',help=mode==='Guided setup'
 const real=mode==='Real set'||mode==='Teach set'||help
 async function source(load:()=>Promise<Page>,n=1){
  wait(true);tell('')
  try{
   const r=await load()
   if(!r?.image)return
   current(n);set([]);target(-1);show(r.image);total(r.pages||0);num(String(n));mark([]);preview(undefined)
  }catch(e){tell(String(e))}finally{wait(false)}
 }
 function picked(f?:File){if(f)void source(async()=>({image:URL.createObjectURL(f)}))}
 function scan(){
  if(batch&&!accepted)return
  const photo=img.current
  if(!photo?.naturalWidth)return tell('Choose a clear photo first.')
  tell('');wait(true)
  try{
   const scale=Math.min(1,2100/Math.max(photo.naturalWidth,photo.naturalHeight))
   const canvas=document.createElement('canvas')
   canvas.width=Math.round(photo.naturalWidth*scale);canvas.height=Math.round(photo.naturalHeight*scale)
   const ctx=canvas.getContext('2d')!;ctx.drawImage(photo,0,0,canvas.width,canvas.height)
   const raw=ctx.getImageData(0,0,canvas.width,canvas.height)
   const data=points.length?flatten(raw,points.map(([x,y])=>[x*canvas.width,y*canvas.height])):raw
   if(help){const cells=occupancy(data);assist(bottom==='Black'?cells.reverse():cells);wait(false);return}
   if(mode==='Teach set'){
    localStorage.setItem(key,JSON.stringify(samples(data)));remember(true);choose('Real set');show('');total(0);mark([]);wait(false)
    tell('Reference saved on this device. Now photograph a different position from the same angle.');return
   }
   if(real){
    const r=physical(data,JSON.parse(localStorage.getItem(key)!))
    if(bottom==='Black'){r.fen=flipPlacement(r.fen.split(' ')[0])+' w - - 0 1';r.uncertain=r.uncertain.map(i=>63-i)}
    preview(r);wait(false);return
   }
   const w=new Worker(new URL('./scan/scan.worker.ts',import.meta.url),{type:'module'});worker.current=w
   const finish=(message:string)=>{w.terminate();worker.current=null;if(mounted.current){tell(message);wait(false)}}
   w.onmessage=({data})=>{if(data.progress){tell(data.progress);return}
    if(data.items){set(data.items);display(true)}
    else if(data.fen&&batch){
     const next=[...items],xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
     next[crop]={...data,box:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}
     if(crop===items.length)next.sort((a,b)=>Math.abs(a.box[1]-b.box[1])<(a.box[3]-a.box[1])*.35?a.box[0]-b.box[0]:a.box[1]-b.box[1])
     set(next);target(-1);mark([]);display(true)
    }else if(data.fen)preview(data);finish(data.error||'')}
   w.onerror=()=>finish('Scan failed. Try a smaller image.')
   w.postMessage({image:data,manual:!!points.length,batch:batch&&crop<0,print:batch||mode==='Book',root:document.baseURI},[data.data.buffer])
  }catch(e){tell(String(e));wait(false)}
 }
 if(guided)return <GuidedSet cells={guided} image={image} done={fen=>{assist(undefined);preview({fen,uncertain:[]})}} back={()=>assist(undefined)}/>
 if(review)return <PageReview actions={actions} page={loaded} items={items} set={set} image={image} style={style} manual={i=>{target(i);mark([]);display(false)}} back={()=>display(false)}/>
 return <><div className="dialog-heading"><h2>Scan board</h2><button onClick={()=>{if(busy&&worker.current){worker.current.terminate();worker.current=null;wait(false);tell('Scan cancelled.');return}if(crop<0)close();else{target(-1);mark([]);tell('');display(!!items.length)}}}>{busy&&worker.current?'Cancel':'Back'}</button></div>
 <div className="dialog-body scan74">
 {draft?<>
 <strong>Check the position</strong>
 <div className="read74">{draft.fen.split(' ')[0].replaceAll('/','').replace(/[1-8]/g,n=>'.'.repeat(+n)).split('').map((p,i)=><span key={i} className={draft.uncertain.includes(i)?'check74':''} style={{background:(i%8+(i>>3))%2?'#879fb7':'#e1edf5'}}>{p!=='.'&&<Piece code={p} style={style==="Blindfold"||style==="Checkers"?"Standard":style}/>}</span>)}</div>
 <p>{real?'Experimental match. Verify every square. ':''}{draft.uncertain.length?'Check the orange outlines first. ':''}White is at the bottom. Correct pieces, rotation and castling in Edit board.</p>
 <label>Side to move <select value={side} onChange={e=>turn(e.target.value)}><option value="w">White</option><option value="b">Black</option></select></label>
 <button className="dialog-primary" onClick={()=>read(draft.fen.replace(' w ',' '+side+' '))}>Use in editor</button>
 <button onClick={()=>preview(undefined)}>Rescan</button></>:<>
 {crop<0&&<><label>Source <select disabled={busy} value={mode} onChange={e=>{choose(e.target.value);mark([]);set([]);orient('White');tell('')}}>{['Book','Book page','Screenshot','Guided setup','Real set','Teach set'].map(m=><option key={m} value={m}>{m==='Book'?'Single diagram':m==='Book page'?'Multiple diagrams':m}</option>)}</select></label>
  {batch&&!accepted?<><div className="rights76"><strong>Respect authors and creators</strong><p>Scan only material you own the rights to, have permission to use, or are legally allowed to process.</p><p>Deep Dive Chess converts positions for study. Conversion gives no permission to reproduce, share or sell copyrighted material.</p></div>
  <button className="dialog-primary" onClick={()=>{try{localStorage.setItem(rightsKey,'yes')}catch{}accept(true)}}>I understand and agree</button></>:(mode==='Book'||batch)&&<p className="rights76">Scan only material you have the right to use. This reads positions only, without text or solutions. Don’t copy or share protected collections without permission.</p>}
 {(!batch||accepted)&&<>
 {batch&&<p>One page at a time, processed on this device. Use a straight, clear image. Review each diagram before saving.</p>}
 {real&&mode!=='Teach set'&&<label>Nearest side<select disabled={busy} value={bottom} onChange={e=>orient(e.target.value)}><option>White</option><option>Black</option></select></label>}
 {help&&<p>Experimental · Photograph from above. Mark the four corners. Check colour suggestions and assign each piece yourself.</p>}
 {real&&!help&&<p>Experimental · Photograph from directly above. Teach with White nearest. {mode==='Teach set'?'Use the standard starting position. Saving replaces the previous reference.':known?'Use the same set, lighting and angle.':'Select Teach set first and photograph the starting position.'}</p>}
 {known&&real&&!help&&<button disabled={busy} onClick={()=>{localStorage.removeItem(key);remember(false);tell('Reference removed.')}}>Forget reference</button>}
 <input hidden ref={camera} type="file" accept="image/*" capture="environment" onChange={e=>{picked(e.target.files?.[0]);e.target.value=''}}/>
 <input hidden ref={file} aria-label="Board photo" type="file" accept="image/*" onChange={e=>{picked(e.target.files?.[0]);e.target.value=''}}/>
 <div className="sources74"><button disabled={busy} onClick={()=>android?source(()=>native.camera()):camera.current?.click()}>Camera</button><button disabled={busy} onClick={()=>file.current?.click()}>Image</button>
 {android&&<button disabled={busy} onClick={()=>source(()=>native.pick())}>PDF</button>}</div>
 {pages>0&&<div className="sources74"><input disabled={busy} aria-label="Page" type="number" min="1" max={pages} value={page} onChange={e=>num(e.target.value)}/> of {pages}<button disabled={busy||!Number.isInteger(+page)||+page<1||+page>pages} onClick={()=>source(()=>native.page({number:+page}),+page)}>Go</button></div>}
 </>}</>}
 {(!batch||accepted)&&(image?<>{batch&&crop<0?<p>Page {loaded} · Find all diagrams</p>:<p>{points.length===4?'Check the corners.':(!points.length&&!real&&!batch?'Scan directly, or tap the top left corner to crop.':'Tap '+['top left','top right','bottom right','bottom left'][points.length]+' of the playing area.')} Exclude the border.</p>}
 <div className="frame74"><img ref={img} src={image} alt="Selected board" onError={()=>tell('Cannot display this image.')} onClick={e=>{
  if(busy||(batch&&crop<0)||points.length===4)return
  const b=e.currentTarget.getBoundingClientRect();mark([...points,[(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]])
 }}/><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={[...points,...(points.length===4?[points[0]]:[])].map(([x,y])=>[x*100,y*100].join(',')).join(' ')} fill="none" stroke="#ff8125" strokeWidth=".6"/>{points.map(([x,y],i)=><circle key={i} cx={100*x} cy={100*y} r="1.3" fill="#ff8125" stroke="white" strokeWidth=".4"/>)}</svg></div>
 <div className="sources74">{!!points.length&&<button disabled={busy} onClick={()=>mark(points.slice(0,-1))}>Undo</button>}
 <button className="dialog-primary" disabled={busy||(pages>0&&+page!==loaded)||((real||crop>=0||!!points.length)&&points.length!==4)||(mode==='Real set'&&!known)} onClick={scan}>{batch?(crop>=0?'Read marked board':'Scan page'):mode==='Teach set'?'Save reference':'Scan position'}</button></div>
 {batch&&crop<0&&!busy&&<button onClick={()=>{tell('');if(items.length)display(true);else target(0)}}>{items.length?'Return to review':'Mark diagram manually'}</button>}
 {pages>0&&+page!==loaded&&<small>Tap Go to load the selected page.</small>}</>:<p>Choose a clear diagram. Images are processed on your device.</p>)}
 {busy&&<p role="status">{msg||'Reading…'}</p>}{!busy&&msg&&<p role="alert">{msg}</p>}</>}
 </div></>
}
