import assert from 'node:assert/strict'
import {Chess} from 'chessops/chess'
import {parseSan} from 'chessops/san'
import {investigate} from '../src/decision-evidence.ts'
const mateContrast=(p,m,a,n)=>investigate(p,m,a,true,n).explanation
const board=Chess.default()
assert.equal(mateContrast(board,parseSan(board,'e4'),'d2d4'),undefined)
for(const san of ['f3','e5'])board.play(parseSan(board,san))
const move=parseSan(board,'g4')
assert.match(mateContrast(board,move,'g2g3','Qh4#'),/allowed Qh4#.*opponent played it.*g3 avoided/)
assert.match(mateContrast(board,move,'g2g3','Nc6'),/was available/)
assert.equal(mateContrast(board,move,'g2g4'),undefined)
assert.equal(mateContrast(board,move,'a8a1'),undefined)
console.log('PASS proof of mate, alternative preventing mate, actual versus available, and negative controls')
assert.equal(investigate(board,move,'g2g3',false).findings[0].decision,'board fact')
assert.equal(investigate(board,move,'g2g4',true).findings[0].decision,'rejected')
assert.equal(investigate(board,move,'a8a1',true).findings[0].decision,'insufficient')
board.play(move)
assert.equal(investigate(board,parseSan(board,'Nc6'),'d8h4',true).findings[0].decision,'supported')
assert.equal(investigate(board,parseSan(board,'Qh4#'),'d8h4',true).findings[0].decision,'rejected')
const {parseFen}=await import('chessops/fen')
const ending=Chess.fromSetup(parseFen('7k/5K2/6Q1/8/8/8/8/8 w - - 0 1').unwrap()).unwrap()
const equivalent=investigate(ending,parseSan(ending,'Qh5#'),'g6g8',true)
assert.deepEqual(equivalent.availableMates.sort(),['Qg7#','Qg8#','Qh5#','Qh6#'])
assert.equal(equivalent.findings[0].decision,'rejected')
