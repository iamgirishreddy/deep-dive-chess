import {useEffect,useRef} from 'react'

export function Divider({opening=false,locked=false}={}){
 const grip=useRef<HTMLDivElement>(null)
 useEffect(()=>{
   const el=grip.current!,main=el.parentElement!,wide=matchMedia('(min-width:641px)')
   let id:number|undefined,origin=0,initial=0,frame=0,next=0,limit=66
   const property=()=>wide.matches?'--notation-width':'--board-height'
   const key=()=>(opening?'prep92':'')+(wide.matches?'notationWidth':'boardHeight')
   const clamp=(n:number)=>Math.min(wide.matches?100:70,Math.max(0,n))
   function apply(n:number,save:boolean){
     n=clamp(n)
     const reading=wide.matches?n>=85:n<=14, focus=wide.matches?n<=14:n>=limit
     const split=locked?'':reading?'read':focus?'board':''
     if(main.dataset.split!==split)main.dataset.split=split
     if(locked&&(reading||focus))n=wide.matches?42:46
     main.style.setProperty(property(),n+(wide.matches?'%':'dvh'))
     el.setAttribute('aria-valuenow',String(Math.round(n)))
     if(save)localStorage.setItem(key(),String(n))
   }
   function restore(){
     el.setAttribute('aria-orientation',wide.matches?'vertical':'horizontal')
     el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax',wide.matches?'100':'70')
     const saved=localStorage.getItem(key())
     apply(saved===null?(wide.matches?42:46):Number(saved),false)
   }
   function down(e:PointerEvent){
     if(locked||!e.isPrimary || e.button!==0)return
     id=e.pointerId;el.setPointerCapture(id);origin=wide.matches?e.clientX:e.clientY
     initial=parseFloat(main.style.getPropertyValue(property()))
     if(!wide.matches){
       const board=main.querySelector<HTMLElement>('.workspace .board')
       limit=Math.min(66,100*(main.clientWidth+14)/innerHeight)
       if(main.dataset.split==='board')initial=limit
       else if(main.dataset.split==='read')initial=14
       else if(board)initial=100*board.getBoundingClientRect().height/innerHeight
     }
     next=initial
     e.preventDefault()
   }
   const direction=()=>wide.matches && (opening||main.dataset.panelSide==='right' && matchMedia('(min-width:641px) and (min-height:500px), (min-width:1000px)').matches)?-1:1
   function move(e:PointerEvent){
     if(e.pointerId!==id)return
     next=initial+direction()*100*((wide.matches?e.clientX:e.clientY)-origin)/(wide.matches?main.clientWidth:window.innerHeight)
     if(!frame)frame=requestAnimationFrame(()=>{frame=0;apply(next,false)})
   }
   function end(e:PointerEvent){
     if(e.pointerId!==id)return
     id=undefined
     cancelAnimationFrame(frame);frame=0
     apply(!wide.matches&&next>=limit?70:next,true)
     limit=66
   }
   function keyboard(e:KeyboardEvent){const step={ArrowLeft:-2,ArrowUp:-2,ArrowRight:2,ArrowDown:2}[e.key];if(step&&!locked){e.stopPropagation();e.preventDefault();apply(parseFloat(main.style.getPropertyValue(property()))+direction()*step,true)}}
   let tap=0
   const reset=()=>{if(!locked)apply(wide.matches?42:46,true)}
   function up(e:PointerEvent){if(id===e.pointerId&&Math.abs((wide.matches?e.clientX:e.clientY)-origin)<5){id=undefined;cancelAnimationFrame(frame);frame=0;limit=66;const now=Date.now();if(now-tap<350||main.dataset.split)reset();else focus();tap=now}else if(id===e.pointerId){move(e);end(e)}}
   const focus=()=>{if(main.dataset.split==='board')reset();else apply(wide.matches?0:70,true)}
   el.addEventListener('focus92',focus)
   el.addEventListener('pointerup',up)
   const keyboardTap=(e:MouseEvent)=>{if(!e.detail&&!locked)main.dataset.split?reset():focus()}
   el.addEventListener('click',keyboardTap)
   restore();wide.addEventListener('change',restore);el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('lostpointercapture',end);el.addEventListener('keydown',keyboard)
   return ()=>{cancelAnimationFrame(frame);el.removeEventListener('click',keyboardTap);delete main.dataset.split;el.removeEventListener('focus92',focus);el.removeEventListener('pointerup',up);wide.removeEventListener('change',restore);el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('lostpointercapture',end);el.removeEventListener('keydown',keyboard)}
 },[opening,locked])
 return <div ref={grip} className="study-divider" role="separator" tabIndex={0} aria-label="Resize board and notation"/>
}
