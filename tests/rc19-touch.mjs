import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await browser.newPage({viewport:{width:320,height:740},isMobile:true,hasTouch:true})
 const btn=name=>p.getByRole('button',{name,exact:true}),sq=name=>p.getByLabel('Chessboard',{exact:true}).getByRole('button',{name,exact:true})
 const touch=await p.context().newCDPSession(p)
 async function swipe(a,b){const start=await a.boundingBox(),end=await b.boundingBox()
  const x=start.x+start.width/2,y=start.y+start.height/2
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  for(let i=1;i<=5;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(end.x+end.width/2-x)*i/5,y:y+(end.y+end.height/2-y)*i/5}]})
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 await p.goto(process.env.PROTOTYPE_URL)
 const name='A_Very_Long_Book_Name_'.repeat(8)+'.pgn'
 await p.getByLabel('Import PGN',{exact:true}).setInputFiles({name,mimeType:'text/plain',buffer:Buffer.from('[White "Lesson"]\n[SetUp "1"]\n[FEN "8/P6k/8/8/8/8/8/4K3 w - - 0 1"]\n\n{Promotion lesson} *')})
 await btn('Active PGN').click();await btn(name).click({delay:650})
 const dlg=p.getByRole('dialog');assert(await dlg.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 assert.equal(await btn('Close').evaluate(e=>getComputedStyle(e).userSelect),'none')
 await btn('Close').click();await p.locator('.game-row').first().click()
 await swipe(sq('a7 P'),sq('b7'));await expect(sq('a7 P')).toBeVisible()
 await swipe(sq('a7 P'),sq('a8'));await p.locator('[aria-label="Promote pawn"] button').nth(1).click()
 await expect(sq('a8 R')).toBeVisible()
 console.log('PASS mobile touch invalid drag, promotion to rook, filename wrapping and selection policy')
}finally{await browser.close()}
