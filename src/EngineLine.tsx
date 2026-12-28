import {useRef} from 'react'
export function EngineLine({line,play}:{line:string;play:()=>void}){
  const [score,variation]=line.split(' · ')
  const start=useRef(0),scrolled=useRef(false)
  return <button className="engine-line" onPointerDown={e=>{start.current=e.clientX;scrolled.current=false}}
    onPointerMove={e=>{if(e.buttons && Math.abs(e.clientX-start.current)>6)scrolled.current=true}}
    onPointerCancel={()=>{scrolled.current=true}} onClick={e=>{if(!e.detail || !scrolled.current)play()}}>
    <strong>{score}</strong><span onScroll={()=>{scrolled.current=true}}> · {variation}</span>{'\n'}
  </button>
}
