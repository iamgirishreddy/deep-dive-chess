import {recordStudyDay} from '../src/rating.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parsePgn,startingPosition} from 'chessops/pgn'
import {parseSan} from 'chessops/san'
let data={}
const storage={getItem:k=>data[k],setItem:(k,v)=>data[k]=v}
assert.deepEqual([1,1,2,2,3,3,4].map(d=>recordStudyDay(storage,new Date(2026,11,d))),[false,false,false,false,true,true,true])
const read=slug=>parsePgn(fs.readFileSync('public/starter/'+slug+'.pgn','utf8'))
let games=read('finishes'),skills=read('skills'),topics=new Map()
assert.equal(skills.length,600)
assert.equal(games.length,100)
assert.equal(new Set(games.map(g=>g.headers.get('ECO'))).size,100)
assert.equal(games.filter(g=>g.headers.get('Result')==='1-0').length,50)
for(const g of games){
 const p=startingPosition(g.headers).unwrap()
 for(const {san} of g.moves.mainline())p.play(parseSan(p,san))
 assert(p.isCheckmate())
 assert.equal(g.headers.get('Result'),p.turn==='white'?'0-1':'1-0')
}
for(const g of skills){
 const k=g.headers.get('Level')+':'+g.headers.get('Theme')
 topics.set(k,(topics.get(k)||0)+1)
 assert(g.headers.get('Event').toLowerCase().includes(startingPosition(g.headers).unwrap().turn+' to move'))
}
assert.equal(topics.size,30)
for(const n of topics.values())assert.equal(n,20)
console.log('Rating day counter, 30 groups, side to move, 100 ECO codes, mates and results passed.')
