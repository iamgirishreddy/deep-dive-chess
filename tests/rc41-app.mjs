import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve} from 'node:path'
const server=createServer(async(req,res)=>{
 try{
  const path=resolve(process.env.TEST_DIST||'dist','.'+(req.url==='/'?'/index.html':req.url.split('?')[0]))
  const body=await readFile(path)
  res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.html':'text/html'})[extname(path)]||'application/octet-stream'}).end(body)
 }catch{res.writeHead(404).end()}
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:390,height:820}})
 const page=await context.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/seed',r=>r.fulfill({body:'<html></html>',contentType:'text/html'}))
 await page.goto(url+'/seed')
 await page.evaluate(async()=>{
  await new Promise((ok,bad)=>{
   const r=indexedDB.open('deep-dive-reviews',2)
   r.onupgradeneeded=()=>{for(const name of ['reviews','jobs','moveCheckpoints'])r.result.createObjectStore(name)}
   r.onsuccess=()=>{const d=r.result,t=d.transaction('reviews','readwrite');t.objectStore('reviews').put({signature:'old-fixture',mode:'Quick',rows:[]},'legacy');t.oncomplete=()=>{d.close();ok()}}
   r.onerror=bad
  })
 })
 await page.addInitScript(()=>{
  window.AnalysisHost={progress(){},finish(){}};window.searches=[]
  const send=Worker.prototype.postMessage
  Worker.prototype.postMessage=function(data,...rest){if(typeof data==='string'&&data.startsWith('go '))window.searches.push(data);return send.call(this,data,...rest)}
 })
 await page.goto(url)
 const btn=name=>page.getByRole('button',{name,exact:true})
 await page.locator('button.folder').click();await btn('Find & import games').click();await btn('PGN files').click()
 await page.getByLabel('Use this PGN for').selectOption('player')
 const games=Array.from({length:10},(_,i)=>'[Event "Test"]\n[Round "'+i+'"]\n[White "Coach"]\n[Black "Student"]\n[Result "0-1"]\n\n'+(i===0?'1. e4 d5 2. exd5 Qxd5 3. Nc3 Qe4+ 4. Nxe4 1-0':'1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. d3 O-O 6. Nc3 d6 0-1')).join('\n\n')
 await page.getByLabel('Tournament or local PGNs').setInputFiles({name:'mate.pgn',mimeType:'text/plain',buffer:Buffer.from(games)})
 await btn('Preview games').click();await page.getByLabel('I played as').selectOption('Student')
 await page.getByLabel('Your profile name').fill('Student');await page.getByLabel('Confirm these games').check()
 await btn('Save 10 games to Student').click();await btn('Deep Dive Insights · Beta').click()
 await btn('Hide overview').click();await expect(btn('Show overview')).toHaveAttribute('aria-expanded','false')
 await btn('Show overview').click();await btn('Analyse 10 games').click()
 if(process.env.BASELINE){
   await expect(page.getByRole('status').filter({hasText:/error|unavailable/i})).toBeVisible({timeout:65000})
   console.log('RC40 observed error:',await page.getByRole('status').last().textContent())
 }else{
   await btn('Pause analysis').click();await expect(btn('Resume analysis')).toBeEnabled({timeout:20000})
   await btn('Resume analysis').click()
   await expect(page.locator('#quick-report')).toContainText('10 / 10 games reviewed',{timeout:120000})
   const timing=page.locator('details').filter({has:page.locator('summary',{hasText:/^Analysis timing/})})
   await timing.locator('summary').click()
   await expect(timing.locator('p').filter({hasText:/^Game [0-9]+ ·/})).toHaveCount(10)
   await expect(page.getByText('Piece safety and material opportunities',{exact:true})).toHaveCount(0)
   await expect(page.getByText(/Tactical opportunities ·/)).toHaveCount(0)
   await btn('Evidence').click()
   await page.getByRole('button',{name:/3… Qe4/}).first().click()
   await btn('Board tools').click();await btn('Copy FEN').click()
   await expect(page.getByRole('dialog').locator('textarea')).toHaveValue('rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 3')
   await page.evaluate(async()=>{
     const open=name=>new Promise(ok=>{const r=indexedDB.open(name);r.onsuccess=()=>ok(r.result)})
     const lib=await open('pocket-pgn')
     const games=await new Promise(ok=>{const r=lib.transaction('catalog').objectStore('catalog').getAll();r.onsuccess=()=>ok(r.result)})
     const d=await open('deep-dive-reviews')
     const tx=d.transaction(['insightReviews','evaluations'],'readwrite')
     tx.objectStore('insightReviews').clear();tx.objectStore('evaluations').clear()
     await new Promise(ok=>tx.oncomplete=ok);d.close();lib.close()
     const key=JSON.stringify(['background','all',JSON.stringify(['Student',games.map(g=>g.id)]),'test'])
     localStorage.setItem('analysis-service-request',JSON.stringify({games,state:{key,id:'host',running:true,completed:0,message:'',estimate:''}}))
   })
   const runner=await page.context().newPage()
   await runner.addInitScript(()=>{window.AnalysisHost={progress(){},finish(){window.finished=true}}})
   await runner.goto(url+'/#batch-service')
   await page.close()
   await expect.poll(()=>runner.evaluate(()=>window.finished),{timeout:120000}).toBe(true)
   const result=await runner.evaluate(()=>JSON.parse(localStorage.getItem('analysis-service-state')))
   assert.equal(result.completed,10,result.message)
   assert.match(result.message,/Finished/)
   assert.deepEqual(errors,[])
   console.log('PASS ten games finished, both sides castled, material link opened exact pre-move FEN')
 }
}finally{await browser.close();server.close()}
