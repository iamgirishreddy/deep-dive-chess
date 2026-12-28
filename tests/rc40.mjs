import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve} from 'node:path'
const server=createServer(async(req,res)=>{
 try{
  const path=resolve('dist','.'+(req.url==='/'?'/index.html':req.url.split('?')[0]))
  const body=await readFile(path)
  res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.html':'text/html'})[extname(path)]||'application/octet-stream'}).end(body)
 }catch{res.writeHead(404).end()}
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:390,height:820}})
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
  window.searches=[]
  const send=Worker.prototype.postMessage
  Worker.prototype.postMessage=function(data,...rest){if(typeof data==='string'&&data.startsWith('go '))window.searches.push(data);return send.call(this,data,...rest)}
 })
 await page.goto(url)
 const btn=name=>page.getByRole('button',{name,exact:true})
 await page.locator('button.folder').click();await btn('Find & import games').click();await btn('PGN files').click()
 await page.getByLabel('Use this PGN for').selectOption('player')
 const games=Array.from({length:10},(_,i)=>'[Event "Test"]\n[Round "'+i+'"]\n[White "Coach"]\n[Black "Student"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1').join('\n\n')
 await page.getByLabel('Tournament or local PGNs').setInputFiles({name:'mate.pgn',mimeType:'text/plain',buffer:Buffer.from(games)})
 await btn('Preview games').click();await page.getByLabel('I played as').selectOption('Student')
 await page.getByLabel('Your profile name').fill('Student');await page.getByLabel('Confirm these games').check()
 await btn('Save 10 games to Student').click();await btn('Deep Dive Insights · Beta').click()
 await btn('Hide overview').click();await expect(btn('Show overview')).toHaveAttribute('aria-expanded','false')
 await btn('Show overview').click();await btn('Analyse 10 games').click()
 await expect(page.locator('#quick-report')).toContainText(/\b[1-9] \/ 10 games reviewed/,{timeout:60000})
 await expect(page.locator('#quick-report')).toContainText('10 / 10 games reviewed',{timeout:60000})
 await expect(btn('Refresh report')).toBeEnabled()
 async function check(){return page.evaluate(async()=>{
  const d=await new Promise(ok=>{const r=indexedDB.open('deep-dive-reviews');r.onsuccess=()=>ok(r.result)})
  const all=name=>new Promise(ok=>{const r=d.transaction(name).objectStore(name).getAll();r.onsuccess=()=>ok(r.result)})
  const moves=await all('moves'),findings=await all('findings'),evals=await all('evaluations'),history=await all('assessments')
  const success=await all('successfulDecisions'),legacy=await all('reviews'),games=await all('personalGames')
  d.close()
  return {moves:moves.length,success:success.length,history:history.map(h=>h.status),findings:findings.length,legacy,games:games.length,evals:evals.length,
   valid:findings.every(f=>moves.some(m=>m.moveId===f.moveId&&m.fen===f.fen&&m.gameId===f.gameId&&m.side===f.side&&m.number===f.number)),
   histories:evals.some(e=>e.position.includes(' moves f2f3 e7e5 g2g4')),calls:window.searches.length}
 })}
 const first=await check();assert.equal(first.moves,40);assert.equal(first.success,10);assert.equal(first.games,10);assert(first.histories&&first.valid&&first.calls>0&&first.findings>0);assert.equal(first.legacy[0].signature,'old-fixture')
 // Invalidate only derived decisions, as after a detector release, then rerun.
 await page.evaluate(async()=>{
  const d=await new Promise(ok=>{const r=indexedDB.open('deep-dive-reviews');r.onsuccess=()=>ok(r.result)})
  const t=d.transaction('insightReviews','readwrite');t.objectStore('insightReviews').clear();await new Promise(ok=>t.oncomplete=ok);d.close()
 })
 await btn('Refresh report').click()
 await expect.poll(async()=>(await check()).history.filter(s=>s==='completed').length,{timeout:30000}).toBe(2)
 const second=await check();assert.equal(second.calls,first.calls);assert.equal(second.moves,40);assert.equal(second.evals,first.evals);assert.deepEqual(errors,[])
 console.log(JSON.stringify({first,second}))
}finally{await browser.close();server.close()}
