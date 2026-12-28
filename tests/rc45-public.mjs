import assert from 'node:assert/strict'
import {publicInsightRow} from '../src/public-insights.ts'
const text='Qh4 allowed mate on the next move.'
const mate={kind:'allowed mate',decision:'supported',evidence:text}
const row={checked:true,label:'Blunder',material:{kind:'hanging piece'},tactic:{kind:'tactic taken'},cause:'experimental',investigation:{explanation:text,findings:[mate]}}
assert.equal(publicInsightRow(row).cause,text)
for(const candidate of [{...row,label:'Best'},{...row,checked:false},{...row,investigation:undefined},{...row,investigation:{explanation:text,findings:[{...mate,decision:'rejected'}]}}]){
 const visible=publicInsightRow(candidate)
 assert.equal(visible.cause,undefined)
 assert.equal(visible.tactic,undefined)
 assert.equal(visible.material,undefined)
}
assert.equal(row.cause,'experimental')
assert.equal(row.material.kind,'hanging piece')
console.log('PASS supported immediate mate, four withheld classifications and unmodified source evidence')
