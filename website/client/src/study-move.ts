import type { Position } from 'chessops/chess'
import { parseSan } from 'chessops/san'
import { opposite } from 'chessops/util'

// chessops normalises PGN analysis passes (including ChessBase Z0) to "--".
// A pass changes whose hypothetical move is being studied, never the pieces.
export function playStudyMove(position:Position, san:string):boolean {
  if(san==='--'||san==='OOOO'){
    position.epSquare=undefined
    position.halfmoves++
    if(position.turn==='black')position.fullmoves++
    position.turn=opposite(position.turn)
    return true
  }
  const move=parseSan(position,san)
  if(!move)return false
  position.play(move)
  return true
}
