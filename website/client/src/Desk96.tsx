import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ControlIcon} from './ControlIcon'
import {Divider} from './Divider'
import {BoardAxes} from './BoardAxes'
import './desk96.css'

type Props={floating?:ReactNode;name:string;title:string;meta:string;board:ReactNode;children:ReactNode;flip:boolean;black:boolean;at:number;max:number;jump:(n:number)=>void;change:()=>void;menu?:()=>void;auto?:boolean;toggle?:()=>void;tabs?:string;coordinates?:string;locked?:boolean}
export function Desk96({floating,name,title,meta,board,children,flip,black,at,max,jump,change,menu,auto,toggle,tabs='Practice',coordinates=localStorage.coordinates||'Four sides',locked}:Props){
 const box=useRef<HTMLElement>(null),timer=useRef<number>(0),held=useRef(false)
 const [play,set]=useState(false),[section,tab]=useState(name.includes('ending97')||name==='puzzle96'?1:0)
 function view(n:number){
   tab(n)
   const panel=box.current?.querySelector<HTMLElement>('.scroll98')
   if(!panel)return
   panel.scrollTop=0
   if(menu){
     const options=panel.querySelector('details')
     if(options)options.open=!!n
   }
 }
 useEffect(()=>{
   const panel=box.current?.querySelector<HTMLElement>('.scroll98')
   const current=panel?.querySelector<HTMLElement>('.score80 [aria-current=true],.tree92 [aria-current=step],.record88 [aria-current=step]')
   if(!panel||!current||!current.offsetHeight)return
   const y=current.getBoundingClientRect().top-panel.getBoundingClientRect().top
   if(y<0||y>panel.clientHeight-35)panel.scrollTop+=y-panel.clientHeight/2
 },[at,section,max])
 const active=auto??play
 function stop(){if(auto)toggle?.();set(false)}
 function seek(n:number){stop();jump(Math.max(0,Math.min(max,n)))}
 function run(){if(!max||locked)return
 if(toggle){toggle();return}
 if(!play&&at===max)jump(0)
 set(!play)}
 useEffect(()=>{if(!play)return
 if(at===max){set(false);return}
 const id=setTimeout(()=>jump(at+1),850)
 return ()=>clearTimeout(id)
 },[at,max,play])
 function tools(){
   if(menu){menu();return}
   const el=box.current!,options=el.querySelector<HTMLDetailsElement>('.options80')
   if(el.closest('[data-focus=true]'))el.closest('.room80')?.querySelector<HTMLButtonElement>('[data-full-toggle]')?.click()
   if(el.dataset.split)el.querySelector<HTMLElement>('.study-divider')?.click()
   if(options){view(1);options.open=!options.open||!options.getClientRects().length;if(options.open)requestAnimationFrame(()=>options.scrollIntoView({block:'nearest'}))}
 }
 useEffect(()=>{
 const el=box.current!
 function key(e:KeyboardEvent){
 if(e.isComposing||e.target instanceof HTMLElement&&e.target.closest('select,input,textarea,[contenteditable=true],summary,[role=separator]')||document.querySelector('.sheet92,.picker78,.overlay:not(.welcome84) .toolbox'))return
 if(el.closest('[hidden]')||!el.getClientRects().length||document.querySelector('dialog[open]'))return
 if(name==='desk87'&&e.key!==' ')return
 const k=e.key
 const key=k.toLowerCase(),room=el.closest('.room80')
 const click=(q:string)=>el.querySelector<HTMLButtonElement>(q)?.click()
 if((e.ctrlKey||e.metaKey||e.altKey)&&key==='n'){if(!e.repeat)window.dispatchEvent(new Event('new100'))}
 else if((e.ctrlKey||e.metaKey)&&key==='s'){if(!e.repeat)click('[data-save100]')}
 else if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
 else if(key==='x')change()
 else if(key==='n'||key==='p'){
  if(!e.repeat)click(key==='n'?'[data-next100]':'[data-prev100]')
 }
 else if(key==='s')click('[data-edit100]')
 else if(key==='f')room?.querySelector<HTMLButtonElement>('[data-full-toggle]')?.click()
 else if(k==='Escape'){
 const o=el.querySelector<HTMLDetailsElement>('.options80[open]')
 if(o)o.open=false
 else if(el.closest('[data-focus=true]'))return
 else if(el.dataset.split)el.querySelector<HTMLElement>('.study-divider')?.click()
 else return
 }else if(k===' '){if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&!e.target.closest('.board'))return;run()}
 else if(['Home','End','ArrowLeft','ArrowRight'].includes(k))seek(k==='Home'?0:k==='End'?max:at+(k==='ArrowLeft'?-1:1))
 else return
 e.preventDefault();e.stopImmediatePropagation()
 }
 window.addEventListener('keydown',key,true)
 return ()=>window.removeEventListener('keydown',key,true)
 })
 useEffect(()=>()=>clearTimeout(timer.current),[])
 function step(d:number){return {onPointerDown:()=>{held.current=false;timer.current=window.setTimeout(()=>{held.current=true;seek(d<0?0:max)},510)},onPointerCancel:()=>clearTimeout(timer.current),onPointerLeave:()=>clearTimeout(timer.current),onPointerUp:()=>clearTimeout(timer.current),onClick:()=>{if(!held.current)seek(at+d);held.current=false}}}
 return <section ref={box} data-view={section} className={'desk96 '+name} data-tab="study" data-layout="0" data-panel-side={localStorage.studyPanelSide==='left'?'left':'right'}>
 <section className="workspace">
 <div className="section-heading board-title"><div><small>{meta}</small><h2>{title}</h2></div></div>
 <div className="board-stage">{menu?board:<div className="board shell96" data-coordinates={coordinates}><BoardAxes coordinates={coordinates} flipped={flip}/>{board}</div>}</div>
 <div className="controls navigation">
 <button aria-label="Board tools" onClick={tools}><ControlIcon name="tools"/></button>
 <div className="playback-buttons">
 <button aria-label="Previous move" title="Hold for start" disabled={!at} {...step(-1)}><ControlIcon name="previous"/></button>
 <button aria-label={active?'Pause moves':'Play moves'} disabled={!max||locked} onClick={run}><ControlIcon name={active?'pause':'play'}/></button>
 <button aria-label="Next move" title="Hold for last move" disabled={at===max} {...step(1)}><ControlIcon name="next"/></button>
 </div>
 <button className="board-shortcut" aria-label="Flip board orientation" onClick={change}><ControlIcon name="Flip board"/></button>
 <span className={'turn '+(black?'black':'white')} title={black?'Black to move':'White to move'}/>
 </div></section>
 {floating}
 <Divider/>
 <section className={'card study panel96 '+(menu?'right87':'')}>
 <div className="strip96"><button aria-pressed={!section} onClick={()=>view(0)}>Moves</button>
 <button aria-pressed={!!section} onClick={()=>view(1)}>{tabs}</button>
 <button aria-label="More board options" onClick={tools}><ControlIcon name="menu"/></button></div>
 <div className="scroll98">{children}</div>
 </section></section>
}
