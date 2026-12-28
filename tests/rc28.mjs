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
 await btn('Analyse 50 games').click();await btn('Pause analysis').click()
 await expect(btn('Resume analysis')).toBeEnabled()
 await btn('Resume analysis').click()
 await expect.poll(async()=>(await state()).job?.gameNumber,{timeout:60000,intervals:[50]}).toBe(7)
 await expect.poll(async()=>(await state()).job?.ply,{intervals:[50]}).toBeGreaterThanOrEqual(2)
 await btn('Pause analysis').click();await expect(btn('Resume analysis')).toBeEnabled()
 const paused=await state()
 expect(paused.reviews).toBe(6);expect(paused.rows.length).toBe(paused.job.ply)
 await btn('Resume analysis').click()
 await expect.poll(async()=>(await state()).job?.ply,{intervals:[50]}).toBeGreaterThan(paused.job.ply)
 // Close the browser with the engine running, then open the same on-disk profile.
 await ctx.close();ctx=await launch();p=ctx.pages()[0];await p.goto(url)
 await folder().tap();await btn('Deep Dive Insights · Beta').click()
 await expect(btn('Resume analysis')).toBeEnabled()
 const recovered=await state()
 expect(recovered.reviews).toBe(6);expect(recovered.rows.slice(0,paused.rows.length)).toEqual(paused.rows)
 await expect(p.getByRole('status').filter({hasText:'Paused · Game 7 of 50'})).toBeVisible()
 await p.evaluate(()=>{
  const send=Worker.prototype.postMessage
  window.resumedPositions=[]
  Worker.prototype.postMessage=function(data,...more){
   if(typeof data==='string'&&data.startsWith('position fen '))window.resumedPositions.push(data.slice(13))
   return send.call(this,data,...more)
  }
 })
 await btn('Resume analysis').click()
 await expect.poll(()=>p.evaluate(()=>window.resumedPositions.length)).toBeGreaterThan(0)
 expect(recovered.rows.map(r=>r.fen)).not.toContain(await p.evaluate(()=>window.resumedPositions[0]))
 await expect(p.getByText('Finished · 50 games reviewed')).toBeVisible({timeout:90000})
 const finished=await state();expect(finished.reviews).toBe(50);expect(finished.rows.length).toBe(0);expect(finished.job).toBeUndefined()
 await btn('← Back to games').click();await btn('Find & import games').click();await btn('PGN files').click()
 await p.getByLabel('Tournament or local PGNs').setInputFiles({name:'cancel.pgn',mimeType:'text/plain',buffer:Buffer.from(games[0]+'\n\n'+games[6].replace('[Round "6"]','[Round "cancel"]'))})
 await btn('Preview games').click();await p.getByLabel('I played as').selectOption('Student');await btn('Save selected games').click()
 await btn('Analyse remaining games').click()
 await expect.poll(async()=>(await state()).job?.ply,{intervals:[50]}).toBeGreaterThan(0)
 await btn('Pause analysis').click();await btn('Cancel remaining analysis').click()
 await expect(p.getByText('Cancelled · completed game reviews kept')).toBeVisible()
 const cancelled=await state();expect(cancelled.rows).toHaveLength(0);expect(cancelled.reviews).toBe(50);expect(cancelled.job).toBeUndefined()
 console.log('PASS cancellation keeps finished reviews and removes partial work')
 console.log('PASS folder touch toggle, immediate and repeated pause, restored move checkpoints after restart on game 7/50, completed reviews and cleanup')
}finally{await ctx.close();await rm(profile,{recursive:true,force:true})}
