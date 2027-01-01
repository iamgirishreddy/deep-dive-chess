import { parsePgn, startingPosition, type Node, type PgnNodeData } from 'chessops/pgn'
import { playStudyMove } from './study-move'
import { makeFen, makeBoardFen } from 'chessops/fen'

export type Path = number[]
export const readGame = (pgn: string) => parsePgn(pgn)[0]

export function positionAt(game: ReturnType<typeof readGame>, path: Path) {
  let node: Node<PgnNodeData> = game.moves
  const position = startingPosition(game.headers).unwrap()
  let validPly = 0
  for (const index of path) {
    const next = node.children[index]
    const played = next && playStudyMove(position, next.data.san)
    if (!played) return { position, node, fen: makeFen(position.toSetup()), validPly, blocked: next?.data.san ?? '?' }
    validPly++
    node = next
  }
  return { position, node, fen: makeFen(position.toSetup()) }
}

export function boardCells(position: ReturnType<typeof positionAt>['position']) {
  return makeBoardFen(position.board).replace(/\//g, '').replace(/[1-8]/g, n => '.'.repeat(Number(n))).split('')
}
