import {readFile, writeFile} from 'node:fs/promises'
import {Chess} from 'chessops/chess'
import {makeFen} from 'chessops/fen'
import {parsePgn} from 'chessops/pgn'
import {parseSan} from 'chessops/san'

const positions = Object.create(null)
const branches = new Map()
const bookLines = new Set()
let maxPly = 0
for (const volume of 'abcde') {
  const tsv = await readFile(new URL(`../data/openings/${volume}.tsv`, import.meta.url), 'utf8')
  for (const row of tsv.trimEnd().split(/\r?\n/).slice(1)) {
    const [eco, name, moves] = row.split('\t')
    const position = Chess.default()
    let ply = 0
    const line = []
    const seen = new Set()
    for (const {san} of parsePgn(moves)[0].moves.mainline()) {
      const move = parseSan(position, san)
      if (!move) throw Error(`Invalid opening move ${san} in ${name}`)
      const before = makeFen(position.toSetup(), {epd:true})
      let choices = branches.get(before)
      if (!choices) branches.set(before, choices = new Map())
      const edge = before + ' ' + san
      if (!seen.has(edge)) {
        choices.set(san, (choices.get(san) ?? 0) + 1)
        seen.add(edge)
      }
      position.play(move)
      line.push(san)
      bookLines.add(line.join(' '))
      ply++
    }
    const key = makeFen(position.toSetup(), {epd:true})
    if (ply >= (positions[key]?.[0] ?? 0)) positions[key] = [ply, eco, name]
    maxPly = Math.max(ply, maxPly)
  }
}
await writeFile(new URL('../public/openings.json', import.meta.url), JSON.stringify({maxPly,positions}))
const tree = Object.fromEntries([...branches].map(([key, choices]) =>
  [key, [...choices].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]))]))
await writeFile(new URL('../public/opening-tree.json', import.meta.url), JSON.stringify(tree))
await writeFile(new URL('../src/book-lines.json', import.meta.url), JSON.stringify([...bookLines]))
console.log(`Indexed ${Object.keys(positions).length} opening positions.`)

// Keep real-game examples distinct from opening theory and review scoring.
// Attribution and per-game licensing remain in the two source PGNs.
const games = new Map()
let sampled = 0
for (const collection of ['legends','worlds']) {
 const file = await readFile(new URL('../public/starter/'+collection+'.pgn',import.meta.url),'utf8')
 for (const game of parsePgn(file)) {
  if (game.headers.has('FEN')) continue
  const position=Chess.default(), seen=new Set()
  let ply=0
  for(const {san} of game.moves.mainline()){
   if(++ply>60)break
   const move=parseSan(position,san)
   if(!move)throw Error('Invalid example '+san+' in '+game.headers.get('Event'))
   const key=makeFen(position.toSetup(),{epd:true})
   if(!branches.get(key)?.has(san)&&!seen.has(key+' '+san)){
    const options=games.get(key)??new Map()
    options.set(san,(options.get(san)??0)+1)
    games.set(key,options)
    seen.add(key+' '+san)
   }
   position.play(move)
  }
  if(ply)sampled++
 }
}
const examples=Object.fromEntries([...games].map(([key,options])=>[key,[...options].sort((a,b)=>b[1]-a[1])]))
await writeFile(new URL('../public/tree-examples.json',import.meta.url),JSON.stringify(examples))
console.log(sampled,'games;',games.size,'positions with extra moves;',new Set([...branches.keys(),...games.keys()]).size,'total positions with moves')
