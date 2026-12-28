import assert from 'node:assert/strict'
import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true})
 const button=name=>page.getByRole('button',{name,exact:true})
 const menu=async name=>{await button('Board tools').click();await button(name).click()}
 const grid=page.getByLabel('Chessboard')
 const touch=await page.context().newCDPSession(page)
 const input=page.getByLabel('Import PGN')
 const fixture='[White "Diagram"]\n[Black "Test"]\n\n1. e4 (1. d4 d5 (1... Nf6 {Keep me [%eval 0.25]})) e5 *'
 await page.goto(process.env.PROTOTYPE_URL)
 async function draw(from,to=from){
  async function center(s){
   const r=await grid.locator('.square[aria-label^="'+s+'"]').boundingBox()
   return {x:r.x+r.width/2,y:r.y+r.height/2}
  }
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await center(from)]})
  if(to!==from)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[await center(to)]})
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 await input.setInputFiles({name:'Lesson.pgn',mimeType:'text/plain',buffer:Buffer.from(fixture)})
 await page.locator('.game-row').first().click()
 async function nested(){
  await page.locator('.fork-toggle').first().click()
  await page.locator('.fork-options button').filter({hasText:'d4'}).click()
  await page.locator('.fork-toggle').nth(1).click()
  await page.locator('.fork-options button').filter({hasText:'Nf6'}).click()
 }
 await nested()
 await menu('Draw on board');await draw('f7');await draw('c4','f7')
 await expect(grid.locator('circle')).toHaveCount(1);await expect(grid.locator('.drawing-layer path')).toHaveCount(1)
 const boardRect=await grid.boundingBox()
 await page.touchscreen.tap(boardRect.x+2,boardRect.y+30)
 await expect(grid.locator('circle')).toHaveCount(0);await expect(grid.locator('.drawing-layer path')).toHaveCount(0)
 await draw('f7');await draw('c4','f7')
 await menu('Flip board');await expect(grid.locator('.files.bottom')).toHaveText('hgfedcba')
 await menu('Save analysis');const include=page.getByLabel('Include drawings for this position')
 await expect(include).toBeChecked();await include.uncheck();await button('Close').click()
 await expect(grid.locator('circle')).toHaveCount(1)
 await menu('Save analysis');page.once('dialog',d=>d.accept());await button('Replace game').click()
 await expect(grid.locator('circle')).toHaveCount(0);await nested();await expect(grid.locator('circle')).toHaveCount(1)
 await menu('Copy PGN');const text=await page.getByLabel('Copy PGN text').inputValue()
 assert(text.includes('[%csl Gf7]') && text.includes('[%cal Gc4f7]') && text.includes('Keep me') && text.includes('[%eval 0.25]'))
 await button('Close').click()
 await input.setInputFiles({name:'Roundtrip.pgn',mimeType:'text/plain',buffer:Buffer.from(text)})
 await page.locator('.game-row').filter({hasText:'Roundtrip.pgn'}).click();await nested()
 await expect(grid.locator('.drawing-layer path')).toHaveCount(1)
 await button('Previous move').press('Home');await menu('Draw on board');await draw('a1')
 await menu('Save analysis');page.once('dialog',d=>d.accept());await button('Replace game').click()
 await expect(grid.locator('circle')).toHaveCount(1)
 await menu('Edit position');await button('Place N').click();await button('Edit f3').click()
 await expect(button('Edit f3').locator('img')).toHaveCount(1);await button('Edit f3').click()
 await expect(button('Edit f3').locator('img')).toHaveCount(0);await button('Cancel').click()
 await page.setViewportSize({width:320,height:670});await button('Stockfish off').click()
 for(const n of [1,2,5]){
  while(Number((await page.locator('.engine-bar small').innerText()).split(' ')[0])<n)await button('More lines').click()
  const rows=page.locator('.engine-line');await expect(rows).toHaveCount(n,{timeout:15000})
  assert(await rows.evaluateAll(elements=>elements.every(el=>el.getBoundingClientRect().height<=36)))
 }
 const first=page.locator('.engine-line span').first(),r=await first.boundingBox()
 const x=r.x+r.width-5,y=r.y+r.height/2
 const before=await page.locator('.notation-entry [aria-current=step]').allTextContents()
 for(const [type,points] of [['touchStart',[{x,y}]],['touchMove',[{x:x-70,y}]],['touchEnd',[]]])await touch.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 assert.deepEqual(await page.locator('.notation-entry [aria-current=step]').allTextContents(),before)
 await expect(button('Next move')).toBeInViewport()
 console.log('PASS touch rings and arrows, flipped coordinates, nested PGN round trip, root diagrams, editor toggle and compact MultiPV')
}finally{await browser.close()}
