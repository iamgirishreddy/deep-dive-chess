import assert from 'node:assert/strict'
import {chromium,expect} from '@playwright/test'
import {parsePgn} from 'chessops/pgn'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await b.newPage()
 await p.addInitScript(()=>{window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async text=>window.savedFile=text,close:async()=>{}})})})
 await p.goto(process.env.PROTOTYPE_URL)
 const btn=name=>p.getByRole('button',{name,exact:true}),field=name=>p.getByLabel(name,{exact:true})
 const menu=async name=>{await btn('Board tools').click();await btn(name).click()}
 await menu('Appearance');await field('Piece style').selectOption('Classic type');await field('Board colour').selectOption('Walnut');await btn('Close').click()
 await p.reload();await expect(p.locator('.board .type-piece')).toHaveCount(32)
 await menu('Edit position');await p.locator('.position-options summary').click();await p.getByRole('dialog').locator('textarea').fill('8/8/8/8/8/5k2/7P/6K1 w - - 0 32')
 await btn('Done').click();await expect(btn('Return to original game')).toHaveCount(0)
 await btn('Stockfish off').click();await p.locator('.evaluation button').first().click();await expect(p.locator('.notation-entry')).toHaveCount(1)
 await menu('Save analysis');await btn('Choose file…').click();await field('Library folder').fill('Coaching');await field('PGN filename').fill('Lessons.pgn');await field('Also write to a device file').check()
 const fields={'White':'Student','White Elo':'1683',Black:'Coach','Black Elo':'2100',Tournament:'Endgame lesson',Place:'Kalaburagi',ECO:'A00',Round:'3',Date:'2026.11.23'}
 for(const [k,v] of Object.entries(fields))await field(k).fill(v)
 await field('Result').selectOption('1/2-1/2');await btn('Save').click()
 await expect.poll(()=>p.evaluate(()=>window.savedFile??'')).toContain('1/2-1/2')
 const saved=await p.evaluate(()=>window.savedFile),game=parsePgn(saved)[0]
 for(const [k,v] of Object.entries({White:'Student',WhiteElo:'1683',Black:'Coach',BlackElo:'2100',Event:'Endgame lesson',Site:'Kalaburagi',ECO:'A00',Round:'3',Date:'2026.11.23',Result:'1/2-1/2',SetUp:'1'}))assert.equal(game.headers.get(k),v)
 assert.equal(game.moves.children.length,1);assert(saved.trim().endsWith('1/2-1/2'))
 await menu('Save analysis');await field('White').fill('Updated');p.once('dialog',d=>d.accept());await btn('Replace game').click()
 await expect(p.locator('.game-row')).toHaveCount(1);await expect(p.locator('.game-row')).toContainText('Updated')
 await p.getByTitle('Library',{exact:true}).click();await p.locator('.game-row').click({button:'right'});p.once('dialog',d=>d.dismiss());await btn('Delete selected games').click();await expect(p.locator('.game-row')).toHaveCount(1)
 p.once('dialog',d=>d.accept());await btn('Delete selected games').click();await expect(p.locator('.game-row')).toHaveCount(0)
 console.log('PASS editor draft, appearance persistence, first engine move, all PGN tags and result, replace/delete')
}finally{await b.close()}
