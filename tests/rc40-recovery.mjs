import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
await server.listen()
const url=server.resolvedUrls.local[0]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const page=await browser.newPage()
 await page.route('**/harness',r=>r.fulfill({body:'<html></html>',contentType:'text/html'}))
 await page.goto(url+'harness')
 const first=await page.evaluate(async()=>{
  const {library}=await import('/src/library.ts'),{db,assessmentConfig,indexSavedReview,cachedSearch}=await import('/src/intelligence-db.ts')
  const {runBatch}=await import('/src/batch-runner.ts')
  const g={id:'fixture',source:'test',white:'Student',black:'Coach',personalSide:'white',event:'test',result:'*',terms:[]}
  const pgn='[Event "test"]\n\n1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 *'
  const lib=await library;await lib.put('games',pgn,g.id);await lib.put('catalog',g)
  const selection=JSON.stringify(['Student',[g.id]])
  const jobKey=JSON.stringify(['test','test',selection,assessmentConfig])
  const abort=new AbortController()
  await runBatch(jobKey,[g],abort,s=>{if(s.message?.includes('2/6 half-moves'))abort.abort()})
  const d=await db,job=await d.get('jobs',jobKey),moves=await d.getAllFromIndex('moves','game',g.id)
  if(job.ply!==2||moves.length!==2)throw Error('Incomplete checkpoint')
  const start=moves.find(m=>m.ply===1)
  const sample=await d.get('evaluations',start.evaluations[0])
  const calls=[]
  const cache=cachedSearch(()=>({search:async(...args)=>{calls.push(args);return sample.result}}))
  const search=(fen,cmd,budget=sample.budget,only='')=>cache.search(fen,budget,only,cmd)
  await search(start.fen,sample.position)
  if(calls.length)throw Error('Cache miss for identical context')
  // Two legal knight shuffles arrive at exactly the same board with the same counters.
  const fen=start.fen.replace('0 1','4 3')
  await search(fen,sample.position+' moves g1f3 g8f6 f3g1 f6g8')
  await search(fen,sample.position+' moves b1c3 b8c6 c3b1 c6b8')
  await search(start.fen.replace('0 1','99 1'),sample.position.replace('0 1','99 1'))
  await search(start.fen,sample.position,'nodes 42')
  await search(start.fen,sample.position,sample.budget,'a2a3')
  if(calls.length!==5)throw Error('Incorrect history, clock, budget or restricted-move reuse')
  const record={signature:JSON.stringify(['',['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6']]),mode:'Quick',rows:[{fen:start.fen,side:'white',number:1,san:'Nf3',label:'Good',best:sample.result,played:sample.result}]}
  await d.put('reviews',record,g.id)
  await indexSavedReview(g,pgn,record);await indexSavedReview(g,pgn,record)
  const legacy=(await d.getAll('evaluations')).filter(e=>e.reusable===false)
  if(legacy.length!==2)throw Error('Duplicate legacy projections')
  return {jobKey,jobId:job.id,midway:moves.map(m=>m.id),cacheMisses:calls.length}
 })
 await page.reload()
 const second=await page.evaluate(async first=>{
  const {db}=await import('/src/intelligence-db.ts'),{library}=await import('/src/library.ts'),{runBatch}=await import('/src/batch-runner.ts')
  const d=await db,lib=await library,g=await lib.get('catalog','fixture')
  await runBatch(first.jobKey,[g],new AbortController(),()=>{})
  const history=await d.get('assessments',first.jobId)
  const moves=await d.getAllFromIndex('moves','game','fixture')
  return {status:history.status,moves:moves.length,retained:first.midway.every(id=>moves.some(m=>m.id===id)),original:await lib.get('games','fixture'),saved:(await d.get('reviews','fixture')).mode,checkpoints:await d.count('moveCheckpoints')}
 },first)
 assert.equal(second.status,'completed');assert.equal(second.moves,7);assert(second.retained);assert.equal(second.checkpoints,0);assert.equal(second.saved,'Quick');assert(second.original.includes('Nf3 Nf6'))
 console.log('PASS two committed moves restored across reload, six completed moves plus one historical record, original PGN and saved review intact, five cache-context differences distinguished')
}finally{await browser.close();await server.close()}
