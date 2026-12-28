import assert from 'node:assert/strict'
import {audit} from '../scripts/audit-blind-trials.mjs'

const missed='missed mate',allowed='allowed mate'
let i=0
function trial(expected,kind){
 const fen='7k/8/8/8/8/8/'+['P7','1P6','2P5','3P4','4P3','5P2','6P1','7P'][i++]+'/K7 w - - 0 1'
 return {fen,san:'Kb1',reply:'',locked:'2026-01-01',engine:'SF19 Lite RC33',expected,
  result:{cause:kind,investigation:kind?{version:1,findings:[{decision:'supported',kind}]}:undefined}}
}
const trials=[trial(missed,missed),trial(missed,allowed),trial(allowed,null),
 trial('unsure',allowed),{...trial(missed,null),result:undefined},
 {...trial('none',allowed),source:{file:'games.pgn',ply:2}},
 {...trial('none',null),engine:'SF19 Lite RC32'}]
const exportData={schema:1,examples:[{expected:allowed}],blindTrials:trials}
const {groups,locked}=audit(exportData)
assert.equal(locked,7)
assert.equal(groups.length,3)
const [manual,sampled,older]=groups
assert.deepEqual([manual.scored,manual.completedUnsure,manual.pending],[3,1,1])
assert.deepEqual(manual.detectors[1],{kind:missed,scored:3,abstained:1,tp:1,fp:0,fn:1,precision:1,recall:.5})
assert.deepEqual(manual.disagreements.map(x=>x.prediction),[allowed,'none'])
assert.deepEqual(manual.evidenceVersions,{'1':2,unrecorded:1})
assert.equal(sampled.detectors[0].precision,0)
assert.equal(sampled.detectors[0].recall,null)
assert.equal(sampled.disagreements[0].source.file,'games.pgn')
assert.equal(older.detectors[0].precision,null)
assert.throws(()=>audit({...exportData,blindTrials:[trials[0],{...trials[0],fen:trials[0].fen.replace('0 1','8 4')}]}),/Duplicate/)
assert.throws(()=>audit({schema:1,examples:[]}),/blindTrials/)
assert.deepEqual(audit({schema:1,blindTrials:[]}),{locked:0,groups:[]})
console.log('PASS seven synthetic blind trials, three cohorts, denominator and disagreement checks')
