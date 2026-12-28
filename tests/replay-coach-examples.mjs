// Run with node --experimental-strip-types tests/replay-coach-examples.mjs export.json
import {readFileSync} from 'node:fs'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {parseSan} from 'chessops/san'
import {investigate} from '../src/decision-evidence.ts'
const dataset=JSON.parse(readFileSync(process.argv[2],'utf8'))
if(dataset.schema!==1||!Array.isArray(dataset.examples))throw Error('Unsupported dataset')
let checked=0,failed=0
for(const item of dataset.examples){
 if(!item.expected)continue
 const r=item.row,board=Chess.fromSetup(parseFen(r.fen).unwrap()).unwrap(),move=parseSan(board,r.san)
 if(!move)throw Error('Invalid recorded move')
 const confirmed=r.checked&&['Mistake','Blunder'].includes(r.label)
 const result=investigate(board,move,r.best.uci,!!confirmed,item.reply)
 const actual=result.findings.find(f=>f.decision==='supported')?.kind||'none'
 checked++
 if(actual!==item.expected){failed++;console.error(r.fen,r.san,'expected',item.expected,'got',actual)}
}
console.log(checked+' labelled examples replayed; '+failed+' discrepancies')
process.exitCode=failed?1:0
