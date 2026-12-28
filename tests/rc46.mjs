import {chromium,expect} from '@playwright/test'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const url=process.env.PROTOTYPE_URL, p=await browser.newPage({viewport:{width:1024,height:760}})
 const btn=name=>p.getByRole('button',{name,exact:true})
 await p.addInitScript(()=>localStorage.setItem('quickStartSeen','1'))
 await p.goto(url+'/fixed/')
 const board=p.locator('.workspace'),notation=p.locator('main>.study'),engine=p.locator('main>.engine-pane')
 async function side(left){for(const el of [notation,engine])assert.equal((await el.boundingBox()).x<(await board.boundingBox()).x,left)}
 await side(false);await btn('Notation menu').click();await btn('Move panels to the left').click();await side(true)
 await p.reload();await side(true);await btn('Analysis engine settings').click();await btn('Move panels to the right').click();await side(false)
 await btn('Notation menu').click();await btn('Remove notation').click();await expect(notation).toHaveCount(0);assert((await engine.boundingBox()).x>(await board.boundingBox()).x)
 await btn('Board tools').click();await btn('Add notation panel').click()
 await btn('Analysis engine settings').click();await btn('Remove engine').click();await expect(engine).toHaveCount(0)
 await btn('Board tools').click();await btn('Add engine panel').click();await side(false)
 await p.setViewportSize({width:390,height:820});await btn('Notation menu').click();await expect(btn('Remove notation')).toHaveCount(0);await p.reload()
 console.log('PASS tablet default, both menus, persistence, separate removal and restoration, phone layout controls')
 const file=process.env.TEST_PGN
 if(file){
 const importFile=async()=>{await p.getByLabel('Import PGN',{exact:true}).setInputFiles(file);await expect(p.getByText(/^Added .* games.* in /)).toBeVisible({timeout:60000});console.log(await p.getByText(/^Added .* games.* in /).innerText())}
 await p.goto(url);await importFile()
 const ids=()=>p.locator('.game-row').allInnerTexts()
 console.log('RC45 first rows', (await ids()).slice(0,4));await p.goto(url+'/fixed/');await importFile()
 const result=await p.evaluate(async()=>{const d=await new Promise(ok=>{const r=indexedDB.open('pocket-pgn');r.onsuccess=()=>ok(r.result)});return new Promise(ok=>{const rows=[],c=d.transaction('games').objectStore('games').openCursor();c.onsuccess=()=>{const r=c.result;if(!r)return ok(rows.sort((a,b)=>a[0]-b[0]).map(x=>x[1]));rows.push([Number(r.key.split('/').at(-1)),r.value]);r.continue()}})})
 fs.writeFileSync(process.env.DUMP_PGNS,JSON.stringify(result));assert.equal(result.length,1168)
 const all=[]
 for(let i=0;i<30;i++){if(i){const response=p.waitForFunction(old=>document.querySelector('.game-row')?.innerText!==old,(await ids())[0]);await btn('Next page').click();await response}all.push(...await ids())}
 assert.equal(all.length,1168);fs.writeFileSync(process.env.DUMP_PGNS+'.list',JSON.stringify(all))
 await p.getByLabel('Library page').selectOption('0');await expect(p.locator('.game-row').first()).toContainText('Introduction')
 await p.locator('.game-row').first().click()
 console.log('PASS all 30 pages, introduction opened and page jump')
 }
}finally{await browser.close()}
