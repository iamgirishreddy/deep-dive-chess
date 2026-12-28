import {chromium,expect} from '@playwright/test'
import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {resolve} from 'node:path'
// Serve the same Lite and Full assets as the bundle, in separate locations.
const site=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 const full=path.startsWith('/delivered/')
 const root=resolve(full?'node_modules/stockfish/bin':'dist')+'/'
 const file=resolve(root,(full?path.slice(11):path.slice(1))||'index.html')
 if(!file.startsWith(root)){res.writeHead(403).end();return}
 try{
  res.writeHead(200,{'Content-Length':statSync(file).size,'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.wasm')?'application/wasm':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'application/octet-stream'})
  createReadStream(file).pipe(res)
 }catch{res.writeHead(404).end()}
})
await new Promise(ok=>site.listen(0,'127.0.0.1',ok))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:390,height:800}})
 await page.addInitScript(()=>{
  window.androidBridge={}
  window.downloadRequests=0
  window.Capacitor={PluginHeaders:[{name:'StockfishDelivery',methods:['status','download','addListener','removeListener'].map(name=>({name,rtype:name==='addListener'?'callback':'promise'}))}],
   nativeCallback(){return '1'},nativePromise(plugin,method){if(method==='download'){window.downloadRequests++;return Promise.resolve({path:'/delivered/stockfish-19-single.js'})}return Promise.resolve({})},convertFileSrc:path=>path}
 })
 await page.goto('http://127.0.0.1:'+site.address().port)
 const btn=name=>page.getByRole('button',{name,exact:true})
 await expect(page.locator('.engine-bar strong')).toHaveText('SF 19 Lite')
 await btn('Stockfish off').click()
 await expect(page.locator('.engine-line').first()).toBeVisible({timeout:35000})
 await btn('Stockfish on').click()
 await btn('Analysis engine settings').click()
 if(await page.evaluate(()=>window.downloadRequests)!==0)throw Error('Unrequested download')
 await page.getByRole('button',{name:/Download SF 19 Full/}).click()
 await expect(page.getByText('SF 19 Full is ready.')).toBeVisible()
 if(await page.evaluate(()=>window.downloadRequests)!==1)throw Error('Expected one install request')
 await btn('Close').click()
 await btn('Stockfish off').click()
 await expect(page.locator('.engine-bar strong')).toHaveText('SF 19')
 await expect(page.locator('.engine-line').first()).toBeVisible({timeout:45000})
 await btn('Stockfish on').click()
 await page.getByLabel('Import PGN',{exact:true}).setInputFiles({name:'Review.pgn',mimeType:'text/plain',buffer:Buffer.from('[Event "Review"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 *')})
 await page.locator('.game-row').first().click()
 await btn('Review').click()
 await btn('Analyse full game').click()
 await expect(page.getByText('Quick review complete')).toBeVisible({timeout:55000})
 const count=page.locator('.study-review table button:enabled').first()
 await count.click()
 await expect(count).toHaveAttribute('aria-pressed','true')
 const visible=await page.locator('.review-matches button').first().evaluate(el=>{
  const a=el.getBoundingClientRect(),b=el.closest('.notation-scroll').getBoundingClientRect()
  return a.bottom<=b.bottom+1&&a.top>=b.top-1
 })
 if(!visible)throw Error('Filtered moves outside notation viewport')
 await page.locator('.review-matches button').first().click()
 await expect(page.locator('.notation-entry[data-reviewed=true]')).toHaveCount(1)
 console.log('PASS Lite search before download, one explicit request, Full search, review count scroll and move navigation')
}finally{await browser.close();site.close()}
