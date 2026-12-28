import assert from 'node:assert/strict'
import {sampleGames,boardKey} from '../src/sample-decisions.ts'
const chess='[White "A"]\n[Black "B"]\n\n1. e4 e5 2. Nf3 Nc6 *'
const variant='[Variant "Atomic"]\n\n1. e4 *'
const raw=[chess,chess.replace('A','C'),variant,'1. d4 d5 *'].join('\n\n')
const run=(seen=new Set(),used=new Set())=>sampleGames(raw,'coach.pgn',seen,used)
const {samples,skipped}=await run()
assert.equal(samples.length,2);assert.equal(skipped,2)
assert.equal(new Set(samples.map(s=>boardKey(s.fen))).size,2)
assert.deepEqual(samples,(await run()).samples)
assert.equal((await run(new Set(),new Set(samples.map(s=>s.source.gameKey)))).samples.length,0)
const seen=new Set(samples.map(s=>boardKey(s.fen)))
assert.ok((await run(new Set(seen))).samples.every(s=>!seen.has(boardKey(s.fen))))
console.log('PASS duplicate games, variant, repeatability, prior games and positions')
