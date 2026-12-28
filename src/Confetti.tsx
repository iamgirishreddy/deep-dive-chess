import {createPortal} from 'react-dom'
export function Confetti(){
  return createPortal(<div className="queen-confetti" aria-hidden>{Array.from({length:70},(_,i)=><i key={i} style={{left:(i*47%100)+'%',background:['#d18e45','#87bde7','#98c3a6','#cd8cc1'][i%4],animationDelay:(i%11)*.04+'s',animationDuration:1.7+i%7*.15+'s'}}/>)}</div>,document.body)
}
