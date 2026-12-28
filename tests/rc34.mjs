import {chromium,expect} from '@playwright/test'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const profile=await mkdtemp(join(tmpdir(),'ddc-rc28-'))
const launch=()=>chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox'],hasTouch:true,viewport:{width:390,height:840}})
let ctx=await launch(),p=ctx.pages()[0]
const url='http://127.0.0.1:4326',btn=name=>p.getByRole('button',{name,exact:true})
const folder=()=>p.locator('button.folder')
async function state(){
 return p.evaluate(async()=>{
  const db=await new Promise(ok=>{const r=indexedDB.open('deep-dive-reviews');r.onsuccess=()=>ok(r.result)})
  const get=(name,method)=>new Promise(ok=>{const r=db.transaction(name).objectStore(name)[method]();r.onsuccess=()=>ok(r.result)})
  const [jobs,rows,reviews]=await Promise.all([get('jobs','getAll'),get('moveCheckpoints','getAll'),get('reviews','count')])
  db.close();return {job:jobs[0],rows,reviews}
 })
}
try{
 await p.goto(url)
 await folder().tap();await expect(folder()).toHaveAttribute('aria-pressed','true')
 await folder().tap();await expect(folder()).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
 await expect(folder()).toHaveAttribute('aria-pressed','false')
 await folder().tap();await btn('Find & import games').click();await btn('PGN files').click()
 const line='1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 *'
 const games=Array.from({length:50},(_,i)=>'[Event "Rapid"]\n[White "Student"]\n[Black "Rival"]\n[Round "'+i+'"]\n\n'+(i===6?line:'1. e4 *'))
 await p.getByLabel('Tournament or local PGNs').setInputFiles({name:'restart.pgn',mimeType:'text/plain',buffer:Buffer.from(games.join('\n\n'))})
 await btn('Preview games').click();await p.getByLabel('I played as').selectOption('Student');await btn('Save selected games').click()
 await p.setViewportSize({width:1365,height:960})
 await btn('Analyse 50 games').click()
 await expect(btn('Pause analysis')).toBeVisible()
 await btn('← Back to games').click()
 await expect(p.locator('.workspace')).toBeHidden()
 await folder().tap()
 await expect(p.locator('main')).toHaveAttribute('data-tab','study')
 await expect(p.locator('.library')).toBeHidden()
 await expect(p.locator('.workspace')).toBeVisible()
 const a=await state()
 await expect.poll(async()=>(await state()).reviews,{timeout:30000}).toBeGreaterThan(a.reviews)
 await folder().tap();await btn('Deep Dive Insights · Beta').click()
 await expect(btn('Pause analysis')).toBeVisible()
 await expect(p.locator('.workspace')).toBeHidden()
 await folder().tap();await expect(p.locator('.library')).toBeHidden()
 await expect.poll(async()=>(await state()).reviews,{timeout:90000}).toBe(50)
 // Exercise the dedicated runner entry separately, with the same storage origin.
 await p.evaluate(async()=>{
  const db=await new Promise(ok=>{const q=indexedDB.open('pocket-pgn');q.onsuccess=()=>ok(q.result)})
  const all=await new Promise(ok=>{const q=db.transaction('catalog').objectStore('catalog').getAll();q.onsuccess=()=>ok(q.result)})
  db.close()
  const review=await new Promise(ok=>{const q=indexedDB.open('deep-dive-reviews');q.onsuccess=()=>ok(q.result)})
  await new Promise(ok=>{const tx=review.transaction('reviews','readwrite');tx.objectStore('reviews').clear();tx.oncomplete=ok});review.close()
  localStorage.setItem('analysis-service-request',JSON.stringify({state:{key:'separate-host',id:'test-host',message:'',estimate:'',running:true,completed:0},games:all.slice(0,4)}))
 })
 const host=await ctx.newPage()
 await host.addInitScript(()=>{window.AnalysisHost={progress(){},finish(){window.hostFinished=true}}})
 await host.goto(url+'/#batch-service')
 await p.close()
 await expect.poll(()=>host.evaluate(()=>window.hostFinished),{timeout:45000}).toBe(true)
 const result=await host.evaluate(()=>JSON.parse(localStorage.getItem('analysis-service-state')))
 expect(result.completed).toBe(4);expect(result.running).toBe(false)
 console.log('PASS independent service entry finished four games with the user interface closed')
 console.log('PASS landscape tablet navigation, hidden report and 50 reviews completed on study screen')
}finally{await ctx.close();await rm(profile,{recursive:true,force:true})}
