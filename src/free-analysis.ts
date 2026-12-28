import {diagramCells} from './PositionEditor'
const index=(square:string)=>(8-Number(square[1]))*8+'abcdefgh'.indexOf(square[0])
export function freePosition(initial:string,line:string[],ply:number){
  const cells=diagramCells(initial)
  let turn=initial.split(' ')[1]
  if(!cells.length || !ply)return initial
  for(const step of line.slice(0,ply)){
    if(!/^[a-h][1-8][a-h][1-8]$/.test(step))break
    const from=index(step.slice(0,2)),to=index(step.slice(2))
    const piece=cells[from]
    if(piece==='.')break
    cells[to]=piece;cells[from]='.'
    turn=piece===piece.toUpperCase()?'b':'w'
  }
  const ranks=Array.from({length:8},(_,r)=>cells.slice(r*8,r*8+8).join('').replace(/\.+/g,v=>String(v.length)))
  return ranks.join('/')+' '+turn+' - - 0 1'
}
