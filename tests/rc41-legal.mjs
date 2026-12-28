import assert from 'node:assert/strict'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {parseSan} from 'chessops/san'
import {captureFact,standardUci} from '../src/material.ts'
const position=fen=>Chess.fromSetup(parseFen(fen).unwrap()).unwrap()
for(const [side,rank] of [['w','1'],['b','8']]){
 const p=position('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R '+side+' KQkq - 0 1')
 for(const [san,to] of [['O-O','g'],['O-O-O','c']])assert.equal(standardUci(p,parseSan(p,san)),'e'+rank+to+rank)
}
const pinned=position('4r2k/8/8/8/1b6/2Q5/4N3/4K3 b - - 0 1')
assert.deepEqual(captureFact(pinned,'b4c3').pinned,['e2'])
assert.deepEqual(captureFact(pinned,'b4c3').recaptures,[])
const after=pinned.clone();after.play(parseSan(after,'Bxc3+'))
assert.equal(captureFact(after,'e2c3'),undefined)
const free=position('r6k/8/8/8/1b6/2Q5/4N3/4K3 b - - 0 1')
assert.deepEqual(captureFact(free,'b4c3').recaptures,['Nxc3'])
console.log('PASS four castling encodings, absolute pin, illegal knight capture and legal unpinned control')
