import assert from 'node:assert/strict'
import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true})
  const button=name=>page.getByRole('button',{name,exact:true})
  const cdp=await page.context().newCDPSession(page)
  await page.goto(process.env.PROTOTYPE_URL)
  const upload=async name=>{
    await page.getByLabel('Import PGN').setInputFiles({name:name+'.pgn',mimeType:'text/plain',buffer:Buffer.from('[White "'+name+'"]\n[Black "Coach"]\n\n1. e4 e5 *')})
    await expect(page.getByLabel('Active PGN')).toContainText(name+'.pgn')
    await expect(page.locator('.game-row')).toHaveCount(1)
  }
  for(const name of ['Lesson','Endgame'])await upload(name)
  await page.locator('.game-row').tap()
  await button('e2 P').tap();await button('e4').tap()
  await expect(page.locator('[aria-current=step]')).toHaveText('1. e4')
  await button('e7 p').tap()
  async function longPress(){
    const r=await page.getByLabel('Chessboard').getByLabel('e5',{exact:true}).boundingBox()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
    await expect(page.getByLabel('Move symbols')).toBeVisible()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  await longPress();await expect(page.getByLabel('Move symbols')).toBeHidden({timeout:5500})
  await expect(page.locator('[aria-current=step]')).toHaveText('1. e4')
  await longPress();await button('Brilliant').tap();await expect(page.locator('[aria-current=step]')).toHaveText('1. e4!!')
  await expect(page.getByLabel('Move symbols')).toHaveCount(0)
  await button('Board tools').tap()
  assert.equal(await page.evaluate(()=>window.dispatchEvent(new Event('deep-dive-back',{cancelable:true}))),false)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button('App menu').tap();await expect(page.getByRole('link',{name:'Send feedback'})).toHaveAttribute('href',/^mailto:usermahen13@gmail.com/)
  await page.goBack();await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByTitle('Library',{exact:true}).tap()
  await page.locator('.game-row').click({button:'right'});page.once('dialog',d=>d.accept());await button('Delete selected games').tap()
  await expect(page.locator('.game-row')).toHaveText(/Lesson vs Coach/)
  console.log('PASS long press, auto-dismiss, release without a move, quick symbol, normal taps, Back, feedback and isolated file deletion')
}finally{await browser.close()}
