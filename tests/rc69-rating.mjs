import assert from 'node:assert/strict'
const store=new Map(), calls=[]
let fail=false
globalThis.androidBridge={}
globalThis.Capacitor={PluginHeaders:[{name:'PlayRating',methods:['prepare','launch'].map(name=>({name,rtype:'promise'}))}],
 nativePromise:async(plugin,method)=>{calls.push(plugin+'.'+method);if(fail)throw Error('Play not available')}}
globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}
globalThis.document={hidden:false}
Object.defineProperty(navigator,'onLine',{value:true,writable:true})
const {offerRating,studyActivity,recordStudyDay}=await import('../src/rating.ts')
const safe=()=>true
studyActivity();await offerRating(safe)
assert.equal(calls.length,0)
recordStudyDay(localStorage,new Date(2025,10,1))
await offerRating(safe);assert.equal(calls.length,0)
recordStudyDay(localStorage,new Date(2025,10,2))
await offerRating(()=>false);navigator.onLine=false;await offerRating(safe)
assert.equal(calls.length,0)
navigator.onLine=true;fail=true;await offerRating(safe);fail=false
assert.deepEqual(calls,['PlayRating.prepare'])
assert(!store.has('ratingRequested'))
document.hidden=true;await offerRating(safe);document.hidden=false
assert(!calls.includes('PlayRating.launch'))
let ready=true;await offerRating(()=>{const r=ready;ready=false;return r})
assert(!calls.includes('PlayRating.launch'))
calls.length=0
await Promise.all([offerRating(safe),offerRating(safe)])
await offerRating(safe)
assert.deepEqual(calls,['PlayRating.prepare','PlayRating.launch'])
assert.equal(store.get('ratingRequested'),'1')
console.log('PASS simulated Android Play bridge: day gates, offline, interruption, API failure, concurrent and repeat calls')
