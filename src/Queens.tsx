import {BoardOptions} from './Room80'
import {Confetti} from './Confetti'
import {useState} from 'react'
import {Piece} from './Piece'
const attacks=(a:number,b:number)=>a%8===b%8 || (a>>3)===(b>>3) || Math.abs((a>>3)-(b>>3))===Math.abs(a%8-b%8)
function complete(queens:number[],row=0):number[]|undefined{
  if(row===8)return queens
  if(queens.some(square=>(square>>3)===row))return complete(queens,row+1)
  for(let col=0;col<8;col++){
    const square=row*8+col
    if(queens.every(q=>!attacks(q,square))){
      const result=complete([...queens,square],row+1)
      if(result)return result
    }
  }
}
export function Queens(){
  const [history,setHistory]=useState<number[][]>([[]]),[hint,setHint]=useState<number>(),[message,setMessage]=useState('')
  const queens=history[history.length-1]
  const conflicts=queens.filter(q=>queens.some(other=>other!==q && attacks(other,q)))
  const solved=queens.length===8 && !conflicts.length
  function update(next:number[][]){setHistory(next);setHint(undefined);setMessage('')}
  return <><p role="status">{solved?'Eight Queens solved!':message || (conflicts.length?'The outlined queens attack each other.':'Place eight queens so none attack one another.')}</p>
    <strong>{queens.length} / 8 queens</strong><div className="practice-board queen-board">{Array.from({length:64},(_,i)=>{
      const square='abcdefgh'[i%8]+(8-(i>>3))
      return <button key={i} className={'square '+((i%8+(i>>3))%2?'dark':'light')} aria-label={square} aria-pressed={queens.includes(i)} data-conflict={conflicts.includes(i)} data-hint={hint===i} onClick={()=>{
        if(solved)return
        if(!queens.includes(i) && queens.length>=8){setMessage('Tap a queen to remove it first.');return}
        update([...history,queens.includes(i)?queens.filter(q=>q!==i):[...queens,i]])
      }}>{queens.includes(i) && <Piece code="Q" style="Cburnett" board/>}</button>
    })}</div><div className="controls"><button disabled={history.length===1 || solved} onClick={()=>update(history.slice(0,-1))}>Undo</button>
    <button disabled={solved} onClick={()=>{const square=conflicts.length?undefined:complete(queens)?.find(q=>!queens.includes(q));setHint(square);setMessage(square===undefined?'Revisit a queen. This arrangement cannot be completed.':'Try the marked square.')}}>Hint</button>
    <button onClick={()=>update([[]])}>{solved?'Play again':'Reset'}</button></div>
    <BoardOptions/>
    {solved && <Confetti/>}
  </>
}
