import {parsePgn, startingPosition} from 'chessops/pgn'
import {parseSan} from 'chessops/san'

interface LinkGame {provider: 'Lichess'; id:string}
export function parseGameLink(value:string):LinkGame {
  let url:URL
  try {url = new URL(value.trim())} catch {throw Error('Paste a complete Lichess game link.')}
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw Error('Use a secure public game link.')
  if (url.hostname === 'lichess.org' || url.hostname === 'www.lichess.org') {
    const match = url.pathname.match(/^\/(?:game\/(?:export\/)?)?([a-z\d]{8})(?:[a-z\d]{4}|\/(?:white|black))?\/?$/i)
    if (match) return {provider:'Lichess',id:match[1]}
  }
  if (url.hostname === 'chess.com' || url.hostname === 'www.chess.com') {
    throw Error('For Chess.com games, download the PGN file and import it with +, or use Paste PGN.')
  }
  throw Error('Use a public Lichess game link.')
}

export async function loadGameLink(link:LinkGame, controller:AbortController) {
  const url=new URL('/game/export/'+link.id,'https://lichess.org')
  let response:Response
  try {
    response = await fetch(url,{credentials:'omit',redirect:'error',signal:controller.signal})
  } catch {
    throw Error('Could not reach '+link.provider+'. Check your connection or use Paste PGN.')
  }
  if (!response.ok) {
    if (response.status === 429) throw Error('The game site is receiving too many requests. Try again later.')
    throw Error('The game could not be downloaded. Check the link or use Paste PGN.')
  }
  const pgn=await response.text()
  const games = parsePgn(pgn)
  const game = games[0]
  const start = game && startingPosition(game.headers)
  const first = game?.moves.children[0]
  if (games.length !== 1 || !start || start.isErr || !first || !parseSan(start.value,first.data.san))
    throw Error('The site returned no playable PGN. Try downloading and pasting the PGN.')
  return new File([pgn], link.provider+' '+link.id+'.pgn', {type:'application/x-chess-pgn'})
}
