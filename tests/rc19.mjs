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
 await p.getByLabel('Level').selectOption('Strong');await btn('Start practice').click();await expect(p.getByText('Your move',{exact:true})).toBeVisible({timeout:20000})
 await btn('Save game').click();await expect(p.getByText('Saved to Computer games.pgn.')).toBeVisible()
 await btn('Review this game').click();await btn('Analyse main line').click();await expect(p.getByText('Review complete.')).toBeVisible({timeout:25000})
 await p.locator('.review-list button').first().click();await btn('Show continuation').click();await expect(p.getByText(/^Engine line:/)).toBeVisible()
 await btn('Save annotated copy').click();await expect(btn('Annotated copy saved')).toBeVisible()
 await btn('Close').click();await expect(sq('e4 P')).toBeVisible()
 await menu('Analyse game');await p.getByLabel('Review moves').selectOption('white');await btn('Analyse main line').click();await expect(p.getByText('Review complete.')).toBeVisible({timeout:30000})
 await expect(p.locator('.review-list button')).toHaveCount(3);await btn('Close').click()
 await p.keyboard.press('x');await drag(sq('e7 p'),sq('e5'));await expect(sq('e5 p')).toBeVisible()
 await p.setViewportSize({width:1100,height:760});await expect(grip).toHaveAttribute('aria-orientation','vertical');const A=await grip.boundingBox();await p.mouse.move(A.x+A.width/2,A.y+50);await p.mouse.down();await p.mouse.move(A.x+95,A.y+50,{steps:8});await p.mouse.up();const B=await grip.boundingBox();assert(B.x>A.x+40);await size()
 assert.deepEqual(errors,[]);console.log('PASS blindfold, discs, phone/tablet separator, flipped drag, strong offline reply from current FEN, saved practice game, review, annotated copy, side filter and study restoration')
}finally{await browser.close()}
