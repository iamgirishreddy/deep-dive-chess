import {useEffect,useRef} from 'react'

export function Divider(){
 const grip=useRef<HTMLDivElement>(null)
 useEffect(()=>{
   const el=grip.current!,main=el.parentElement!,wide=matchMedia('(min-width:641px)')
   let id:number|undefined,origin=0,initial=0
   const property=()=>wide.matches?'--notation-width':'--board-height'
   const key=()=>wide.matches?'notationWidth':'boardHeight'
   const clamp=(n:number)=>Math.min(wide.matches?65:58,Math.max(wide.matches?25:23,n))
   function apply(n:number,save:boolean){
     n=clamp(n);main.style.setProperty(property(),n+(wide.matches?'%':'dvh'))
     el.setAttribute('aria-valuenow',String(Math.round(n)))
     if(save)localStorage.setItem(key(),String(n))
   }
   function restore(){
     el.setAttribute('aria-orientation',wide.matches?'vertical':'horizontal')
     el.setAttribute('aria-valuemin',wide.matches?'25':'23');el.setAttribute('aria-valuemax',wide.matches?'65':'58')
     apply(Number(localStorage.getItem(key())) || (wide.matches?42:46),false)
   }
   function down(e:PointerEvent){
     if(!e.isPrimary || e.button!==0)return
     id=e.pointerId;el.setPointerCapture(id);origin=wide.matches?e.clientX:e.clientY
     initial=parseFloat(main.style.getPropertyValue(property()));e.preventDefault()
   }
   const direction=()=>wide.matches && main.dataset.panelSide==='right' && matchMedia('(min-width:641px) and (min-height:500px), (min-width:1000px)').matches?-1:1
   function move(e:PointerEvent){if(e.pointerId===id)apply(initial+direction()*100*((wide.matches?e.clientX:e.clientY)-origin)/(wide.matches?main.clientWidth:window.innerHeight),false)}
   function end(e:PointerEvent){if(e.pointerId===id){id=undefined;apply(parseFloat(main.style.getPropertyValue(property())),true)}}
   function keyboard(e:KeyboardEvent){const step={ArrowLeft:-2,ArrowUp:-2,ArrowRight:2,ArrowDown:2}[e.key];if(step){e.preventDefault();apply(parseFloat(main.style.getPropertyValue(property()))+direction()*step,true)}}
   restore();wide.addEventListener('change',restore);el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('lostpointercapture',end);el.addEventListener('keydown',keyboard)
   return ()=>{wide.removeEventListener('change',restore);el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('lostpointercapture',end);el.removeEventListener('keydown',keyboard)}
 },[])
 return <div ref={grip} className="study-divider" role="separator" tabIndex={0} aria-label="Resize board and notation"/>
}
