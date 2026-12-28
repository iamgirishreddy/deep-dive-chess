// Development fixtures. Each expected chess label is specified before running the detector.
// "drop" is a controlled verification input; this suite does not measure engine performance.
import assert from 'node:assert/strict'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {parseSan} from 'chessops/san'
import {investigate} from '../src/decision-evidence.ts'

const beforeFool = 'f3 e5'
const afterFool = beforeFool + ' g4'
const scholars = 'e4 e5 Bc4 Nc6 Qh5 Nf6'
const bareKing = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1'
const pinnedKnight = 'R5nk/5K2/8/6Q1/8/8/8/8 w - - 0 1'
const freeKnight = '6nk/5K2/8/6Q1/8/8/8/8 w - - 0 1'
const opera = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7'
const missed = 'missed mate', allowed = 'allowed mate'
const cases = [
 // Name, initial position or moves, played SAN, comparison UCI, verified drop, expected supported finding.
 ['quiet opening', '', 'e4', 'd2d4', true, null],
 ['black misses diagonal mate', afterFool, 'Nc6', 'd8h4', true, missed],
 ['white misses protected queen mate', scholars, 'd3', 'h5f7', true, missed],
 ['knight pinned to king cannot take queen', pinnedKnight, 'Ke6', 'g5h6', true, missed],
 ['unpinned knight can take queen on h6', freeKnight, 'Ke6', 'g5h6', true, null],
 ['mate missed in queen ending', bareKing, 'Ke7', 'g6g7', true, missed],
 ['different mating moves are equivalent', bareKing, 'Qh5#', 'g6g8', true, null],
 ['black plays the available mate', afterFool, 'Qh4#', 'd8h4', true, null],
 ['white exposes king', beforeFool, 'g4', 'g2g3', true, allowed],
 ['black exposes king', 'e4 f6 d4', 'g5', 'g7g6', true, allowed],
 ['black allows protected queen capture', 'e4 e5 Bc4 Nc6 Qh5', 'Nf6', 'g7g6', true, allowed],
 ['comparison also permits mate', 'e4 e5 Bc4 Nc6 Qh5', 'Nf6', 'a7a6', true, null],
 ['illegal rook capture cannot refute threat', beforeFool, 'g4', 'a8a1', true, null],
 ['unconfirmed drop despite mating reply', beforeFool, 'g4', 'g2g3', false, null],
 ['unconfirmed drop despite mating alternative', scholars, 'd3', 'h5f7', false, null],
 ['mate threat prevented by pawn', 'e4 e5 Bc4 Nc6 Qh5', 'g6', 'd8e7', true, null],
 ['queen sacrifice forces mate next turn', opera, 'Qb8+', 'b3b8', true, null],
 ['accepting queen when only legal move', opera+' Qb8+', 'Nxb8', 'd7b8', true, null],
]
// Two explicit fixture labels for the immediate mate board fact.
const deliveredMateCases = new Set(['different mating moves are equivalent','black plays the available mate'])
const delivered = 'delivered mate'
const errors = []
const totals = new Map([delivered, missed, allowed].map(kind=>[kind,{tp:0,fp:0,fn:0}]))
for(const [name, start, san, alternative, drop, expected] of cases){
 const pos = start.includes('/') ? Chess.fromSetup(parseFen(start).unwrap()).unwrap() : Chess.default()
 for(const token of start.includes('/') || !start ? [] : start.split(' ')){
  const move = parseSan(pos,token)
  assert.ok(move, name+' invalid setup move '+token)
  pos.play(move)
 }
 const move = parseSan(pos,san)
 assert.ok(move,name+' invalid played move '+san)
 const result = investigate(pos,move,alternative,drop)
 if(name.startsWith('illegal rook')) assert.equal(result.alternative,undefined)
 else assert.ok(result.alternative,name+' invalid comparison')
 if(name.startsWith('unpinned')) assert.ok(!result.availableMates.includes('Qh6#'))
 if(name.startsWith('accepting queen')) assert.equal([...pos.allDests()].reduce((sum,[,d])=>sum+d.size(),0),1)
 const actual = result.findings.filter(f=>f.decision==='supported').map(f=>f.kind)
 if(result.played.mate) actual.push(delivered)
 const labels = expected ? [expected] : []
 if(deliveredMateCases.has(name)) labels.push(delivered)
 for(const [kind,counts] of totals){
  if(actual.includes(kind)){if(labels.includes(kind)) counts.tp++; else counts.fp++}
  else if(labels.includes(kind)) counts.fn++
 }
 if(actual.sort().join()!==labels.sort().join()) errors.push({name,expected:labels,actual})
}
for(const [kind,{tp,fp,fn}] of totals)
 console.log(kind,{cases:cases.length,tp,fp,fn,precision:tp/(tp+fp),recall:tp/(tp+fn)})
assert.deepEqual(errors,[], 'Unexpected detector decisions')
