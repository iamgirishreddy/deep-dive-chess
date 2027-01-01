import {useEffect,useState} from 'react'
import { INITIAL_FEN, makeFen } from 'chessops/fen'
import { startingPosition } from 'chessops/pgn'
import { parseSan } from 'chessops/san'
import type { readGame } from './chess'

type Opening = [number, string, string]
type OpeningIndex = {maxPly:number; positions:Record<string,Opening>}
let index: Promise<OpeningIndex> | undefined

export function loadOpeningIndex(){
  return index ??= fetch(new URL('openings.json', document.baseURI)).then(response => {
    if (!response.ok) throw Error('Opening index unavailable.')
    return response.json() as Promise<OpeningIndex>
  }).catch(error => { index = undefined; throw error })
}

async function identifyOpening(game: ReturnType<typeof readGame>) {
  const variant = game.headers.get('Variant')?.toLowerCase()
  if (!game.moves.children.length || (variant && variant !== 'standard' && variant !== 'chess')) return
  const start = startingPosition(game.headers)
  if (start.isErr || makeFen(start.value.toSetup()) !== INITIAL_FEN) return
  const {maxPly, positions} = await loadOpeningIndex()
  const position = start.value
  let opening: Opening | undefined
  let ply = 0
  for (const {san} of game.moves.mainline()) {
    if (ply++ >= maxPly) break
    const move = parseSan(position, san)
    if (!move) break
    position.play(move)
    opening = positions[makeFen(position.toSetup(), {epd:true})] ?? opening
  }
  if (opening) return opening[1] + ' · ' + opening[2]
}

export function useOpening(game?:ReturnType<typeof readGame>) {
  const [match,setMatch]=useState<{game:ReturnType<typeof readGame>;name?:string}>()
  useEffect(()=>{
    if(!game)return
    let live=true
    void identifyOpening(game).then(name=>{if(live)setMatch({game,name})}).catch(()=>{})
    return ()=>{live=false}
  },[game])
  if(!game)return
  const supplied=game.headers.get('Opening')
  return (match?.game===game && match.name) ||
    (supplied ? [game.headers.get('ECO'),supplied].filter(Boolean).join(' · ') : undefined)
}
