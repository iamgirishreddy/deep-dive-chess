import {readFileSync} from 'node:fs'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {parseSan} from 'chessops/san'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(readFileSync('public/'+name+'.json','utf8'))
const book=read('opening-tree'),extra=read('tree-examples')
let n=0
for(const [key,rows] of Object.entries(extra)){
 const p=Chess.fromSetup(parseFen(key+' 0 1').unwrap()).unwrap()
 for(const [san,count] of rows){
  assert(!book[key]?.some(([s])=>s===san))
  assert(count>0 && parseSan(p,san),san)
  n++
 }
}
console.log(n,'legal example moves without book duplicates')
