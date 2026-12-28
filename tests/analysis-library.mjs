import {expect,chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await b.newPage()
 const btn=name=>p.getByRole('button',{name,exact:true})
 const menu=async name=>{await btn('Board tools').click();await btn(name).click()}
 const piece=async(...names)=>{for(const name of names)await p.getByLabel('Chessboard').getByRole('button',{name,exact:true}).click()}
 await p.goto(process.env.PROTOTYPE_URL)
 const games='[White "Original"]\n[Black "Game"]\n\n1. e4 e5 (1... c5 {Old} 2. Nf3) *\n\n[FEN "broken"]\n[White "Illegal"]\n\n*'
 await p.getByLabel('Import PGN').setInputFiles({name:'base.pgn',mimeType:'text/plain',buffer:Buffer.from(games)})
 await p.locator('.game-row').filter({hasText:'Illegal'}).click()
 await expect(p.getByLabel('Chessboard').locator('.square')).toHaveCount(64)
 await expect(p.locator('.study [role=alert]')).toContainText('Illegal position')
 await p.getByTitle('Library',{exact:true}).click();await p.locator('.game-row').filter({hasText:'Original'}).click()
 await btn('Next move').click()
 async function draft(){await menu('Edit position');await btn('Done').click()}
 await draft();await piece('c7 p','c6')
 await menu('Save analysis');await p.locator('.more-actions summary').click();await p.getByLabel('Continuation to replace').selectOption('1')
 p.once('dialog',d=>d.accept());await btn('Replace selected variation').click()
 async function contents(){await menu('Copy PGN');const text=await p.getByLabel('Copy PGN text').inputValue();await btn('Close').click();return text}
 let text=await contents();assert(text.includes('e5') && text.includes('c6') && !text.includes('c5'))
 await p.locator('.notation-entry [aria-current=step]').click({button:'right'});await btn('Undo edit').click()
 text=await contents();assert(text.includes('c5') && text.includes('Old') && text.includes('Nf3'))
 await draft();await btn('Save and continue').click();await piece('d7 p','d5');await menu('Save analysis');await p.locator('.more-actions summary').click();await btn('Add variation to original game').click()
 text=await contents();assert(text.includes('d5') && text.includes('c5') && text.includes('e5'))
 await menu('New board');await piece('g1 N','f3');await p.reload()
 await expect(p.getByRole('heading',{name:'New analysis'})).toBeVisible()
 await menu('Save analysis');await p.getByLabel('Tournament').fill('Knight lesson');await btn('Choose file…').click();await p.getByLabel('Library folder',{exact:true}).fill('Coaching');await btn('Save').click()
 await p.getByTitle('Library',{exact:true}).click();await expect(p.getByLabel('Active PGN')).toContainText(/Coaching/);await expect(p.locator('.game-row')).toHaveCount(1)
 await p.locator('.game-row').click();assert((await contents()).includes('Nf3'))
 console.log('PASS invalid FEN board, targeted replacement and undo, add variation, draft recovery and folder save/filter')
}finally{await b.close()}
