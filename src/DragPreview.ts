import {useEffect,useRef} from 'react'

// Move the floating copy without rendering the notation tree on every pointer event.
export function useDragPreview(){
  const ghost=useRef<HTMLElement|null>(null),source=useRef<HTMLElement|null>(null)
  function clear(){
    ghost.current?.remove();ghost.current=null
    source.current?.classList.remove('lifted-square');source.current=null
  }
  useEffect(()=>clear,[])
  function position(cell:HTMLElement,x:number,y:number,touch:boolean){
    if(source.current!==cell){
      clear();source.current=cell
      const piece=cell.querySelector('.board-piece,.type-piece,.checker-disc')
      if(piece){
        const size=cell.getBoundingClientRect().width*1.28
        const floating=document.createElement('div')
        floating.className='drag-preview';floating.setAttribute('aria-hidden','true')
        floating.style.width=size+'px';floating.style.height=size+'px'
        floating.append(piece.cloneNode(true));document.body.append(floating);ghost.current=floating
        cell.classList.add('lifted-square')
      }
    }
    if(ghost.current)ghost.current.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,'+(touch?'-83%':'-55%')+')'
  }
  return {position,clear}
}
