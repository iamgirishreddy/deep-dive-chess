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
 const page=await browser.newPage(); await page.goto(url)
 const btn=name=>page.getByRole('button',{name,exact:true})
 await page.locator('button.folder').click();await btn('Find & import games').click();await btn('PGN files').click()
 await page.getByLabel('Use this PGN for').selectOption('player')
 await page.getByLabel('Tournament or local PGNs').setInputFiles('validation/phone-10.pgn')
 await btn('Preview games').click();await page.getByLabel('I played as').selectOption('cheesedout')
 await page.getByLabel('Your profile name').fill('Benchmark');await page.getByLabel('Confirm these games').check()
 await btn('Save 10 games to Benchmark').click();await btn('Deep Dive Insights · Beta').click()
 await expect(btn('Analyse 10 games')).toBeEnabled()
 console.log('PASS ten benchmark games eligible through player PGN import and ready for analysis')
}finally{await browser.close();server.close()}
