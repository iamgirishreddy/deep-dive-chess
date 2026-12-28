import fs from 'node:fs'
import assert from 'node:assert/strict'
import {parsePgn,startingPosition} from 'chessops/pgn'
import {parseSan,makeSan} from 'chessops/san'
import {makeFen} from 'chessops/fen'
const manifest=JSON.parse(fs.readFileSync('public/starter/counts.json')),seen=new Set(),fens=new Set()
let plies=0
for(const [slug,{count}] of Object.entries(manifest)){
 const games=parsePgn(fs.readFileSync('public/starter/'+slug+'.pgn','utf8'));assert.equal(games.length,count)
 for(const g of games){
 const p=startingPosition(g.headers).unwrap(),start=makeFen(p.toSetup(),{epd:true}),line=[]
 if(g.headers.has('FEN')){assert(!fens.has(start));fens.add(start)}
 for(const {san} of g.moves.mainline()){
 const m=parseSan(p,san);assert(m&&p.isLegal(m));line.push(makeSan(p,m));p.play(m);plies++
 }
 const key=start+' '+line.join(' ');assert(!seen.has(key));seen.add(key)
 if(g.headers.get('Theme')?.startsWith('Mate in'))assert(p.isCheckmate())
 if(g.headers.has('StarterEntry')){assert.equal(line.length,33);assert(p.isCheckmate())}
 }
}
console.log(seen.size,'unique entries;',plies,'legal half-moves;',fens.size,'distinct setups.')
