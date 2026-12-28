import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:390,height:840}})
 const button=name=>page.getByRole('button',{name,exact:true})
 await page.goto('http://127.0.0.1:4326/index.html',{waitUntil:'domcontentloaded'}).catch(()=>{})
 // Seed an RC26-format catalog on a clean origin before loading the application.
 await page.goto('about:blank')
 const seed=await browser.newContext()
 const old=await seed.newPage()
 await old.route('**/migration-seed',r=>r.fulfill({contentType:'text/html',body:'<html></html>'}))
 await old.goto('http://127.0.0.1:4326/migration-seed')
 await old.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('pocket-pgn',6)
  req.onupgradeneeded=()=>{
   const db=req.result
   for(const name of ['originals','games','fileDates'])db.createObjectStore(name)
   const store=db.createObjectStore('catalog',{keyPath:'id'})
   for(const field of ['source','folder'])store.createIndex(field,field)
   store.createIndex('collection',['folder','source']);store.createIndex('terms','terms',{multiEntry:true})
   store.add({id:'old',folder:'Legacy',source:'Earlier.pgn',white:'A',black:'B',terms:[]})
   req.transaction.objectStore('games').put('1. e4 *','old')
   req.transaction.objectStore('originals').put(new Blob(['1. e4 *']),'old-file')
  }
  req.onsuccess=()=>{req.result.close();resolve()};req.onerror=()=>reject(req.error)
 }))
 await old.goto('http://127.0.0.1:4326')
 await expect.poll(()=>old.evaluate(async()=>{
  const info=await indexedDB.databases();return info.find(x=>x.name==='pocket-pgn')?.version
 })).toBe(7)
 const preserved=await old.evaluate(()=>new Promise(resolve=>{
  const req=indexedDB.open('pocket-pgn')
  req.onsuccess=async()=>{const db=req.result
   const get=(store,key)=>new Promise(ok=>{const q=db.transaction(store).objectStore(store).get(key);q.onsuccess=()=>ok(q.result)})
   resolve([(await get('catalog','old')).white,await get('games','old'),await (await get('originals','old-file')).text()]);db.close()}
 }))
 expect(preserved).toEqual(['A','1. e4 *','1. e4 *'])
 await seed.close()
 await page.goto('http://127.0.0.1:4326')
 await page.locator('button.folder').click()
 const game=i=>'[Event "Rated '+(i%2?'rapid':'blitz')+' game"]\n[White "'+(i%2?'Player':'Rival')+'"]\n[Black "'+(i%2?'Rival':'Player')+'"]\n[Round "'+i+'"]\n[Result "1-0"]\n\n1. e4 e5 1-0'
 for(const source of ['PGN files','Lichess','Chess.com']){
  await button('Find & import games').click();await button(source).click()
  const games=Array.from({length:65},(_,i)=>game(i+(source==='PGN files'?100:0)))
  if(source==='PGN files')await page.getByLabel('Tournament or local PGNs').setInputFiles({name:'batch.pgn',mimeType:'text/plain',buffer:Buffer.from(games.join('\n\n'))})
  else{
   await page.getByLabel('Username or profile link').fill('Player')
   await expect(page.getByText('Username detected: Player')).toBeVisible()
   if(source==='Lichess')await page.route('https://lichess.org/api/games/user/**',r=>r.fulfill({body:[game(0),...games].join('\n\n')}))
   else await page.route('https://api.chess.com/pub/player/player/games/**',r=>r.fulfill({json:r.request().url().endsWith('archives')?{archives:['https://api.chess.com/pub/player/player/games/2025/01']}:{games:games.map((pgn,i)=>({pgn,url:'game/'+i,rules:'chess',time_class:i%2?'rapid':'blitz',end_time:1738000000-i,rated:true}))}}))
  }
  await button('Preview games').click()
  if(source==='PGN files')await page.getByLabel('I played as').selectOption('Player')
  await expect(page.getByText(/50 selected/).first()).toBeVisible()
  await button('Save selected games').click()
  await expect(button('Analyse 50 games')).toBeVisible()
  await expect(page.getByText(source==='PGN files'?'50 newly added · 0 already saved · 50 in profile':source==='Lichess'?'50 newly added · 0 already saved · 100 in profile':'0 newly added · 50 already saved · 100 in profile')).toBeVisible()
  if(source==='Chess.com'){
   await page.locator('summary').filter({hasText:'Analysis collection'}).click()
   await page.getByLabel('Analysis collection').selectOption('profile')
   await expect(page.getByText(/100 games available · 50 selected/)).toBeVisible();await expect(button('Analyse 50 games')).toBeVisible()
   await page.getByLabel('Analysis collection').selectOption('import')
   await expect(button('Analyse 50 games')).toBeVisible()
  }
  await button('← Back to games').click()
 }
 await button('Find & import games').click();await button('PGN files').click()
 await page.getByLabel('Recent games').selectOption('100')
 await page.getByLabel('Tournament or local PGNs').setInputFiles({name:'hundred.pgn',mimeType:'text/plain',buffer:Buffer.from(Array.from({length:100},(_,i)=>game(i+500)).join('\n\n'))})
 await button('Preview games').click();await page.getByLabel('I played as').selectOption('Player')
 await expect(page.getByText(/100 selected/).first()).toBeVisible()
 await button('Save selected games').click()
 await expect(page.getByText(/100 games available · 50 selected/)).toBeVisible()
 await page.locator('summary').filter({hasText:'Choose games'}).click()
 const boxes=page.locator('.include-list input')
 await expect(boxes).toHaveCount(100);await expect(boxes.nth(50)).toBeDisabled()
 await boxes.first().uncheck();await boxes.nth(50).check()
 await expect(page.locator('.include-list input:checked')).toHaveCount(50)
 await expect(button('Analyse 50 games')).toBeEnabled()
 console.log('PASS import limits, duplicate retry, source identity, mixed-format batches and historical profile counts')
}finally{await browser.close()}
