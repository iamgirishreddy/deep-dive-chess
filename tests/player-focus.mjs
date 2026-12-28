import assert from 'node:assert/strict'
import {playerFocus} from '../src/player-focus.ts'

const entry=(id,fen,best,played,extras={})=>({game:{id},row:{fen,label:'Mistake',checked:true,best:{score:best},played:{score:played},...extras}})
const kind=(e)=>playerFocus([e])[0]?.kind
const base='8/8/8/8/8/3k4/7P/3K4 w - -'
const e=entry('one',base+' 0 1',200,10)
assert.equal(kind(e),'advantage')
assert.equal(kind(entry('two',base,0,-210,{side:'black'})),'defence')
assert.equal(kind(entry('two',base,200,80)),'comparison')
assert.equal(kind(entry('two',base,200,0,{played:{score:-99999,mate:-1}})),'comparison')
assert.equal(kind(entry('two',base,200,0,{checked:false})),undefined)
assert.equal(kind(entry('two',base,200,0,{label:'Good'})),undefined)
assert.equal(kind(entry('two',base,undefined,0)),'comparison')
const hypothesis=decision=>({cause:'allowed mate in one',investigation:{findings:[{decision,kind:'allowed mate',evidence:'allowed mate in one'}]}})
assert.equal(kind(entry('two',base,30,0,hypothesis('board fact'))),'comparison')
assert.equal(kind(entry('two',base,30,0,hypothesis('supported'))),'allowed mate')
const samePosition=[e,entry('two',base+' 1 5',220,0),entry('three',base+' 0 9',250,0)]
assert.equal(playerFocus(samePosition)[0].recurring,false)
const distinct=[e,entry('two',base.replace('7P','6P1'),200,10),entry('three',base.replace('7P','5P2'),210,0)]
assert.equal(playerFocus([...distinct,e])[0].recurring,true)
assert.equal(playerFocus([...distinct,e])[0].examples.length,3)
assert.equal(playerFocus(distinct.map(x=>({...x,game:e.game})))[0].recurring,false)
console.log('PASS consequence boundaries, black perspective, causal evidence, distinct games and positions')
