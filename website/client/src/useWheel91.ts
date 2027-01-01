import {useEffect,useRef} from 'react'
export function useWheel91(step:(delta:number)=>void){
 const el=useRef<HTMLDivElement>(null),last=useRef(-1000)
 useEffect(()=>{
  const board=el.current
  if(!board)return
  function scroll(e:WheelEvent){
   if(e.ctrlKey||e.metaKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
   e.preventDefault()
   const now=performance.now()
   if(now-last.current<115)return
   last.current=now;step(Math.sign(e.deltaY))
  }
  board.addEventListener('wheel',scroll,{passive:false})
  return ()=>board.removeEventListener('wheel',scroll)
 })
 return el
}
