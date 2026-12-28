import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {parseUci} from 'chessops/util'
for(const theme of ['mateIn1','mateIn2','fork','pin']){
 const rows=JSON.parse(await fs.readFile(new URL('../public/packs/'+theme+'.json',import.meta.url)))
 assert.equal(rows.length,100);assert.equal(new Set(rows.map(r=>r[0])).size,100)
 for(const [id,fen,line] of rows){
  const pos=Chess.fromSetup(parseFen(fen).unwrap()).unwrap()
  for(const uci of line.split(' ')){const move=parseUci(uci);assert(pos.isLegal(move),id);pos.play(move)}
  if(theme.startsWith('mate'))assert(pos.isCheckmate(),id)
 }
}
console.log('Checked 400 puzzle sequences')
