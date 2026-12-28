import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await browser.newPage({viewport:{width:390,height:810},hasTouch:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const btn=(name)=>p.getByRole('button',{name,exact:true}),board=p.getByLabel('Chessboard',{exact:true}),sq=name=>board.getByRole('button',{name,exact:true})
 await p.goto(process.env.PROTOTYPE_URL)
 const menu=async name=>{await btn('App menu').click();await btn(name).click()}
 const appear=async style=>{await btn('Board tools').click();await btn('Appearance').click();await p.getByLabel('Piece style').selectOption(style);await btn('Close').click()}
 await appear('Blindfold');await expect(board.locator('img')).toHaveCount(0)
 await appear('Checkers');await expect(board.locator('.checker-disc')).toHaveCount(32)
 const grip=p.getByRole('separator'),size=async()=>{const r=await board.boundingBox();assert(Math.abs(r.width-r.height)<2);return r.width}
 async function drag(a,b){const A=await a.boundingBox(),B=await b.boundingBox();await p.mouse.move(A.x+A.width/2,A.y+A.height/2);await p.mouse.down();await p.mouse.move(B.x+B.width/2,B.y+B.height/2,{steps:6});await p.mouse.up()}
 const before=await size();await grip.focus();await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowUp');assert(await size()<before)
 await drag(sq('e2 P'),sq('e4'));await expect(sq('e4 P')).toBeVisible()
 await menu('Play against computer');await expect(p.getByLabel('Start from')).not.toHaveValue('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
 await p.getByLabel('Level').selectOption('Strong');await btn('Start practice').click();await btn('Practice full screen').click();await expect(p.locator('.practice-full')).toBeVisible()
 assert.equal(await p.evaluate(()=>window.dispatchEvent(new Event('deep-dive-back',{cancelable:true}))),false);await expect(p.locator('.practice-full')).toHaveCount(0)
 await expect(p.getByText('Your move',{exact:true})).toBeVisible({timeout:20000})
 await expect(p.getByRole('dialog').locator('small')).toHaveText(/^\S+$/);await btn('Save game').click();await expect(p.getByText('Saved to Computer games.pgn.')).toBeVisible()
 await btn('Review this game').click()
 if(await btn('Ignore').isVisible())await btn('Ignore').click()
 await btn('Analyse full game').click();await expect(p.getByText('Quick review complete')).toBeVisible({timeout:25000})
 await btn('Save annotated copy').click();await expect(p.getByRole('status').filter({hasText:'Annotated copy saved.'})).toBeVisible()
 await btn('Moves').click();await expect(board).toBeVisible()
 await p.setViewportSize({width:1100,height:760});await expect(grip).toHaveAttribute('aria-orientation','vertical');await size()
}finally{await browser.close()}
