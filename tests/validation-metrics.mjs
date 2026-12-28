import assert from 'node:assert/strict'
import {scoreTrials} from '../src/validation-metrics.ts'
const t=(expected,prediction)=>({expected,result:{cause:prediction,investigation:{findings:prediction?[{decision:'supported',kind:prediction}]:[]}}})
const kind='allowed mate',other='missed mate'
const cases=[t(kind,kind),t('none',kind),t(kind,other),t(kind,null),t('none',null),t('unsure',kind),{expected:kind}]
assert.deepEqual(scoreTrials(cases,kind),{tp:1,fp:1,fn:2,scored:5,abstained:2})
assert.deepEqual(scoreTrials(cases,other),{tp:0,fp:1,fn:0,scored:5,abstained:2})
console.log('PASS synthetic precision/recall counters, wrong motif, abstentions, unsure and pending cases')
