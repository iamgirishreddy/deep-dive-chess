import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844}}),btn=name=>p.getByRole('button',{name,exact:true})
 p.setDefaultTimeout(6000)
 await p.addInitScript(()=>(localStorage.setItem('quickStartSeen','1'),localStorage.setItem('newsSeen','70')))
 await p.goto(process.env.PROTOTYPE_URL);await p.locator('.folder').click()
 await btn('Create PGN').click();await p.getByLabel('PGN name').fill('My Played Games')
 await p.getByRole('dialog').getByRole('button',{name:'Create PGN'}).click()
 await btn('Paste PGN').click()
 const field=p.getByLabel('Paste PGN text'),dialog=p.getByRole('dialog')
 for(const [input,hint] of [['hello world','Unrecognised'],['1. e4 e5 (1... Bh6) *','Bh6'],['1. e4 nonsense','Unrecognised']]){
  await field.fill(input);await expect(dialog.getByRole('alert')).toContainText(hint);await expect(btn('Save game')).toHaveCount(0)
 }
 await field.fill('https://lichess.org/abcdefgh');await expect(btn('Import this Lichess game')).toBeVisible()
 await field.fill('8/8/8/8/8/2k5/8/K7 b - - 0 1');await expect(dialog).toContainText('Starting position')
 const data='[White "Girish"]\n[Black "Guest"]\n\n1. e4 $1 e5 (1... c5 {note}) *'
 await field.fill(data);await expect(dialog).toContainText('Girish vs Guest')
 await btn('Open without saving').click();await expect(p.locator('.board-title')).toContainText('Unsaved study')
 const games=()=>p.evaluate(async()=>{const db=await new Promise(r=>{const q=indexedDB.open('pocket-pgn');q.onsuccess=()=>r(q.result)});return await new Promise(r=>{const q=db.transaction('games').objectStore('games').getAll();q.onsuccess=()=>r(q.result)})})
 assert.equal((await games()).length,0)
 await p.getByLabel('Import PGN',{exact:true}).setInputFiles({name:'downloaded.pgn',mimeType:'text/plain',buffer:Buffer.from(data)})
 await expect(dialog).toContainText('Girish vs Guest');await expect(p.getByLabel('Save to PGN')).toHaveValue(JSON.stringify(['','My Played Games.pgn']))
 await dialog.getByRole('button',{name:'Save game'}).click();await btn('Cancel').click();assert.equal((await games()).length,0)
 await p.getByLabel('Import PGN',{exact:true}).setInputFiles({name:'downloaded.pgn',mimeType:'text/plain',buffer:Buffer.from(data)})
 await dialog.getByRole('button',{name:'Save game'}).click();await btn('Ignore and continue').click()
 await expect(p.locator('.board-title')).toContainText('Girish')
 const saved=await games();assert.equal(saved.length,1);assert.match(saved[0],/\$1/);assert.match(saved[0],/c5.*note/)
 console.log('PASS invalid text, illegal variation, URL detection, black-to-move FEN, temporary study, file destination, cancel, annotations.')
} finally{await browser.close()}
