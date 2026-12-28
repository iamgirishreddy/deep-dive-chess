import assert from 'node:assert/strict'
import {chromium,expect} from '@playwright/test'
import {createServer} from 'vite'
import {audit} from '../scripts/audit-blind-trials.mjs'
const server=await createServer({mode:'test-apk',server:{host:'127.0.0.1',port:0},logLevel:'error'});await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
const url=server.resolvedUrls.local[0]
try{
 for(const permanent of [false,true]){
  const page=await browser.newPage();let requests=0
  await page.route('**/harness',r=>r.fulfill({body:'<html></html>',contentType:'text/html'}))
  await page.route('**/engine/stockfish.js',r=>++requests===1||permanent?r.fulfill({status:503,body:'temporarily unavailable'}):r.continue())
  await page.goto(url+'harness')
  const state=await page.evaluate(async()=>{
   const {library}=await import('/src/library.ts'),{db,assessmentConfig}=await import('/src/intelligence-db.ts'),{runBatch}=await import('/src/batch-runner.ts')
   window.AnalysisHost={finish(){},progress(){}}
   const lib=await library,d=await db,g={id:'retry',white:'Student',black:'Coach',source:'test',event:'test',result:'*',terms:[]}
   await lib.put('games','1. Nf3 Nf6 *',g.id);await lib.put('catalog',g)
   const key=JSON.stringify(['test','test',JSON.stringify(['Student',[g.id]]),assessmentConfig]),messages=[]
   await runBatch(key,[g],new AbortController(),s=>{if(s.message)messages.push(s.message)})
   return {messages,review:!!await d.get('insightReviews',g.id),job:!!await d.get('jobs',key)}
  })
  assert.equal(requests,2);assert.equal(state.job,permanent);assert.equal(state.review,!permanent)
  assert(state.messages.some(s=>s.includes('Restarting Stockfish')))
  if(permanent)assert.match(state.messages.at(-1),/503/)
  await page.close()
 }
 const p=await browser.newPage()
 await p.goto(url);const btn=name=>p.getByRole('button',{name,exact:true})
 await btn('App menu').click();await btn('Intelligence Lab').click()
 await p.getByLabel('Review mode').selectOption('blind');await p.getByText('Sample games from a PGN file').click()
 await p.getByLabel('Validation PGN file').setInputFiles('validation/development-ordinary.pgn')
 await btn('Load next sample (44)').click()
 await p.getByLabel('Your judgment before seeing the result').selectOption('unsafe capture')
 await btn('Lock judgment and reveal').click()
 await expect(p.getByText('Blind validation (1)')).toBeVisible()
 await expect(p.getByRole('heading',{name:/ · /}).last()).toBeVisible({timeout:30000})
 const trials=await p.evaluate(async()=>{const {labDb}=await import('/src/blind-review.ts');return (await labDb).getAll('trials')})
 assert(trials[0].result);const report=audit({schema:1,blindTrials:trials})
 assert.equal(report.groups[0].cohort,'development-ordinary.pgn')
 assert.equal(report.groups[0].detectors.find(d=>d.kind==='unsafe capture').scored,1)
 console.log('PASS engine recovery with temporary and persistent asset failures; blind material label, review and cohort audit')
}finally{await browser.close();await server.close()}
