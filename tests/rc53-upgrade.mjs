import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844}})
 page.setDefaultTimeout(8000)
 const btn=name=>page.getByRole('button',{name,exact:true}),box=page.getByRole('dialog')
 await page.addInitScript(()=>{localStorage.setItem('quickStartSeen','1');Object.defineProperty(navigator,'clipboard',{value:{readText:async()=>{throw new DOMException('Denied','NotAllowedError')}}})})
 await page.goto(process.env.OLD_URL);await page.locator('.folder').click()
 await btn('Create PGN').click();await page.getByLabel('PGN name').fill('Played');await box.getByRole('button',{name:'Create PGN'}).click()
 await btn('Paste PGN').click();await page.getByLabel('Paste PGN text').fill('[White "Original"]\n[Black "Black"]\n\n1. e4 $1 {Plan} e5 (1... c5 {Alternative}) *');await btn('Save game').click()
 await btn('Next move').click()
 const read=()=>page.evaluate(async()=>{
  const req=q=>new Promise((r,j)=>{q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)})
  const db=await req(indexedDB.open('pocket-pgn')),out={version:db.version}
  for(const n of ['games','catalog','fileDates','personalFiles']){const s=db.transaction(n).objectStore(n);out[n]=await Promise.all([req(s.getAllKeys()),req(s.getAll())])}
  db.close();return {...out,study:JSON.parse(localStorage.getItem('deepDiveStudy'))}
 })
 const before=await read();assert.equal(before.version,8);assert.equal(before.study.moves.length,1)
 await page.goto(process.env.NEW_URL);await expect(page.locator('.board-title')).toContainText('Original')
 const after=await read();assert.equal(after.version,9);assert.deepEqual({...after,version:8},before)
 async function savePanel(){await btn('Board tools').click();await btn('Save analysis').click()}
 await savePanel();await page.getByLabel('White',{exact:true}).fill('Updated');await btn('Save changes').click();await expect(box).toHaveCount(0)
 const updated=await read();assert.deepEqual(updated.games[0],before.games[0]);assert.match(updated.games[1][0],/Updated/);assert.match(updated.games[1][0],/Alternative/)
 await savePanel();await page.getByLabel('White',{exact:true}).fill('Copy');await page.getByText('More actions',{exact:true}).click();await btn('Save a copy in Played.pgn').click();await expect(box).toHaveCount(0)
 const copied=await read();assert.equal(copied.games[1].length,2);assert.ok(copied.games[1].includes(updated.games[1][0]))
 await savePanel();await btn('Choose file…').click();await page.getByLabel('Game to replace').selectOption(before.games[0][0]);await page.getByLabel('White',{exact:true}).fill('Replaced');page.once('dialog',d=>d.accept());await btn('Replace selected game').click();await expect(box).toHaveCount(0)
 const replaced=await read();assert.equal(replaced.games[1].length,2);assert.match(replaced.games[1][replaced.games[0].indexOf(before.games[0][0])],/Replaced/)
 await page.locator('.folder').click();await btn('Paste PGN').click();await btn('Read clipboard').click();await expect(box).toContainText('Couldn’t read');await page.getByLabel('Paste PGN text').fill('1. d4 d5 *');await btn('Save game').click();await expect(box).toHaveCount(0);assert.equal((await read()).games[1].length,3)
 console.log('PASS RC52→RC53 web upgrade, exact stored game and session, edit existing, save copy, replace selected and denied clipboard manual save.')
}finally{await browser.close()}
