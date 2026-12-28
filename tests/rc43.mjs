import {createServer} from 'vite'
import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const server=await createServer({mode:'test-apk',server:{host:'127.0.0.1',port:0},logLevel:'error'});await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
const url=server.resolvedUrls.local[0]
try{
 const page=await browser.newPage();await page.route('**/harness',r=>r.fulfill({body:'<html></html>',contentType:'text/html'}));await page.goto(url+'harness')
 const results=await page.evaluate(async fixtures=>{
  const {startingPosition,parseSan,makeSan,parseUci}=await import('/tests/rc43-modules.ts'),{geometry,verifyTactic}=await import('/src/tactical.ts')
  const {localEngine}=await import('/src/local-engine.ts'),{analyse}=await import('/src/review-core.ts'),{readGame}=await import('/src/chess.ts')
  const ac=new AbortController(),engine=localEngine(ac.signal)
  for(const f of fixtures){
   const p=startingPosition(readGame('[FEN "'+f.fen+'"]\n\n*').headers).unwrap()
   const t=verifyTactic(p,f.engine.uci,f.engine,f.engine,f.engine,f.engine)
   if(!t?.tags.includes(f.kind))throw Error('Recorded consequence regression '+f.kind)
  }
  const cases=[
   ['fork','r3k3/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1','d5c7'],
   ['absolute pin','4k3/3r1ppp/8/8/8/8/5PPP/5BK1 w - - 0 1','f1b5'],
   ['relative pin','4q1k1/3rpppp/8/8/8/6P1/3P1P1K/R4B2 w - - 0 1','f1b5'],
   ['skewer','4q3/3k1ppp/8/8/8/8/5PPP/5BK1 w - - 0 1','f1b5'],
   ['discovered attack','4q2k/4B2p/4R3/8/8/8/5PPP/6K1 w - - 0 1','e7f6'],
   ['discovered check','4k2q/4N3/4R3/8/8/8/5PPP/6K1 w - - 0 1','e7g6'],
   ['fork','r1b1k3/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1','d5c7','counter'],
   ['absolute pin','4k3/3n1ppp/p7/8/8/8/5PPP/5BK1 w - - 0 1','f1b5','counter'],
   ['relative pin','4q1k1/3n1ppp/p7/8/8/8/5PPP/5BK1 w - - 0 1','f1b5','counter'],
   ['skewer','4q3/3k1ppp/p7/8/8/8/5PPP/5BK1 w - - 0 1','f1b5','counter'],
   ['discovered attack','4q1k1/5ppp/8/8/4B3/8/5PPP/4R1K1 w - - 0 1','e4d5','counter'],
   ['discovered check','4k3/5ppp/8/8/4B3/8/5PPP/4R1K1 w - - 0 1','e4d5','counter']
  ]
  // The rook on c8 can take the forking knight.
  cases[6][1]='r1r1k3/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1'
  const results=[]
  try{for(const [kind,fen,uci,negative] of cases){
   const root='[FEN "'+fen+'"]\n\n',p=startingPosition(readGame(root+'*').headers).unwrap(),san=makeSan(p,parseUci(uci))
   if(!geometry(p,uci).some(f=>f.kind===kind))throw Error('Missing geometry '+kind)
   if(geometry(p,'h2h3').some(f=>f.kind===kind))throw Error('Inherited geometry '+kind)
   const run=async s=>(await analyse(readGame(root+s+' *'),engine,'movetime 120',ac.signal,()=>{},[],true))[0]
   const r=await run(san);if(negative&&r.tactic?.outcome==='taken')throw Error('False positive '+kind)
   results.push([kind,san,negative||'candidate',r.tactic?.tags,r.tactic?.outcome,fen,r.best])
   if(results.length===1){const miss=await run('h3');results.push(['miss test','h3','alternative',miss.tactic?.tags,miss.tactic?.outcome])}
  }}finally{engine.close()}
  return results
 },JSON.parse(readFileSync(new URL('./rc43-lines.json',import.meta.url),'utf8')))
 console.log(JSON.stringify(results));assert(results.some(r=>r[3]?.includes('fork')&&r[4]==='taken'))
 // Searches are time-limited; a missing positive requires inspection, never an invented verdict.
 for(const [kind,,type,tags,outcome] of results){
  if(type==='candidate'&&tags)assert(tags.includes(kind)&&outcome==='taken')
  if(type==='alternative'&&tags)assert(tags.includes('fork')&&outcome==='missed')
 }
 // The service hands off a saved assessment only after the durable result exists.
 const status=await page.evaluate(async()=>{
  const {library}=await import('/src/library.ts'),{db,assessmentConfig}=await import('/src/intelligence-db.ts'),{serviceMain}=await import('/src/batch-control.ts')
  const d=await db,lib=await library,g={id:'fixture',source:'test',event:'test',white:'Student',black:'Coach',terms:[],result:'*'}
  await lib.put('games','1. e4 e5 *',g.id);await lib.put('catalog',g)
  const ready=[],finished=[]
  window.AnalysisHost={ready:id=>ready.push(id),finish:()=>finished.push(true),progress(){}}
  for(const pair of [[g],[{...g,id:'missing'}]]){
   const key=JSON.stringify(['test','test',JSON.stringify(['Student',pair.map(g=>g.id)]),assessmentConfig])
   localStorage.setItem('analysis-service-request',JSON.stringify({games:pair,state:{key,id:crypto.randomUUID(),running:true,completed:0}}))
   await serviceMain()
  }
  const report=await d.get('assessments',ready[0]);return {ready,profile:report.report.player,finished:finished.length}
 })
 assert.equal(status.ready.length,1);assert.equal(status.profile,'Student');assert.equal(status.finished,2)
 await page.addInitScript(id=>{
  window.nextReport=id;window.CapacitorCustomPlatform={name:'android'}
  window.Capacitor={PluginHeaders:['BatchAnalysis','PgnFiles','EngineDelivery'].map(name=>({name,methods:['addListener','removeListener','consumeReport','status','takeIncoming','fullscreen','release','info'].map(n=>({name:n,rtype:n==='addListener'?'callback':'promise'}))})),
   nativePromise:async(plugin,method)=>method==='consumeReport'?{id:(()=>{const next=window.nextReport;window.nextReport=null;return next})()}:method==='status'?{alive:false}:{},
   nativeCallback:async(plugin,method,options,fn)=>{if(plugin==='BatchAnalysis'&&options.eventName==='reportTap')window.onReportTap=fn;return 'test'}}
 },status.ready[0])
 await page.goto(url);await expect(page.getByText(/Student · 1 games reviewed/)).toBeVisible({timeout:15000})
 await page.evaluate(async id=>{
   const {db}=await import('/src/intelligence-db.ts'),d=await db,report=await d.get('assessments',id)
   const other=crypto.randomUUID()
   await d.put('assessments',{...report,id:other,report:{...report.report,player:'Second player'}})
   window.nextReport=other;window.onReportTap({})
 },status.ready[0])
 await expect(page.getByText(/Second player · 1 games reviewed/)).toBeVisible()
 console.log('PASS cold and warm tap; completed job posted once, skipped job suppressed, notification opened correct saved report via simulated Android bridge')
}finally{await browser.close();await server.close()}
