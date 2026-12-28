import fs from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {parsePgn,startingPosition} from 'chessops/pgn'
import {parseSan} from 'chessops/san'
import {parseUci} from 'chessops/util'
import {Chess} from 'chessops/chess'
import {parseFen,makeFen} from 'chessops/fen'
import assert from 'node:assert/strict'
const file='src/.check83.mjs'
fs.writeFileSync(file,stripTypeScriptTypes(fs.readFileSync('src/packs83.ts','utf8')).replace("'./pack-index.json'","'./pack-index.json' with {type:'json'}"))
const {serialize,verify}=await import('../'+file)
fs.unlinkSync(file)
const packs=JSON.parse(fs.readFileSync('../Deep-Dive-10000-Puzzles.json'))
const seen=new Set()
for(const [i,pack] of packs.entries()){
 await verify(i,pack)
 for(const r of pack){
  const g=parsePgn(serialize(r,i))[0],board=startingPosition(g.headers).unwrap(),original=Chess.fromSetup(parseFen(r[1]).unwrap()).unwrap()
  const moves=r[2].split(' ')
  original.play(parseUci(moves.shift()))
  assert.equal(makeFen(board.toSetup()),makeFen(original.toSetup()))
  for(const {san} of g.moves.mainline()){
   const m=parseSan(board,san)
   const next=parseUci(moves.shift());assert(original.isLegal(next));original.play(next)
   board.play(m);assert.equal(makeFen(board.toSetup()),makeFen(original.toSetup()))
  }
  assert.equal(moves.length,0)
  seen.add(r[0])
 }
 console.log(i,pack.length,seen.size)
}
assert.equal(seen.size,10000)
