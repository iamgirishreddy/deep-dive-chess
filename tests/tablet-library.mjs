import assert from 'node:assert/strict'
import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await browser.newPage({viewport:{width:1536,height:1024},hasTouch:true,isMobile:true})
 const button=name=>p.getByRole('button',{name,exact:true})
 const menu=async name=>{await button('Board tools').tap();await button(name).tap()}
 await p.goto(process.env.PROTOTYPE_URL)
 const cdp=await p.context().newCDPSession(p)
 async function hold(locator){
  const r=await locator.boundingBox()
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
  await p.waitForTimeout(650)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 const records=['One','Two','Three'].map(w=>'[White "'+w+'"]\n[Black "Coach"]\n\n1. e4 e5 *')
 await p.getByLabel('Import PGN').setInputFiles({name:'Lessons.pgn',mimeType:'text/plain',buffer:Buffer.from(records.join('\n\n'))})
 const rows=p.locator('.game-row')
 await expect(rows).toHaveCount(3);await expect(p.locator('.workspace')).toBeHidden()
 await hold(rows.first());await expect(p.getByText('1 selected',{exact:true})).toBeVisible()
 await rows.nth(1).tap();await expect(p.getByText('2 selected')).toBeVisible()
 p.once('dialog',d=>d.dismiss());await button('Delete selected games').tap();await expect(rows).toHaveCount(3)
 p.once('dialog',d=>d.accept());await button('Delete selected games').tap();await expect(rows).toHaveCount(1)
 await rows.first().tap();await expect(p.locator('.library')).toBeHidden()
 for(const [w,h] of [[1536,1024],[820,1180],[1024,768]]){
  await p.setViewportSize({width:w,height:h})
  const [notation,engine,board]=await Promise.all(['.study','.engine-pane','.board'].map(s=>p.locator(s).boundingBox()))
  assert(notation.x+notation.width<=board.x && engine.height<75 && notation.height>engine.height*3)
  await menu('Full screen')
  for(const selector of ['header','.library','.study','.engine-pane','.board-title'])await expect(p.locator(selector)).toBeHidden()
  const r=await p.locator('.board').boundingBox()
  assert(Math.abs(r.width-r.height)<2 && Math.abs(r.x+r.width/2-w/2)<2)
  await expect(button('Next move')).toBeInViewport({ratio:1});await button('Next move').tap()
  await menu('Exit full screen');await button('Previous move').press('Home')
 }
 await menu('Remove notation panel');await menu('Full screen');await button('Next move').tap()
 await menu('Exit full screen');await expect(p.locator('.study')).toHaveCount(0)
 await menu('Add notation panel');await hold(p.locator('.notation-entry button').first())
 const close=button('Close');await expect(close).toBeVisible()
 assert.equal(await close.evaluate(e=>getComputedStyle(e).color),'rgb(32, 51, 69)')
 await close.tap()
 console.log('PASS tablet selection, cancel/confirm, library isolation, content-sized engine panel, fullscreen geometry and controls, notation close')
}finally{await browser.close()}
