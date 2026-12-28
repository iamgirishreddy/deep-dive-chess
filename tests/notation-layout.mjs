import assert from 'node:assert/strict'
import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:390,height:800},isMobile:true,hasTouch:true})
 await page.goto(process.env.PROTOTYPE_URL)
 const button=name=>page.getByRole('button',{name,exact:true})
 await button('g1 N').tap()
 assert.equal(await page.locator('.legal-dot').count(),2)
 await button('f3').tap()
 assert.equal(await page.locator('.legal-dot').count(),0)
 for(const engine of [true,false]){
   if(!engine){await button('Board tools').tap();await button('Remove engine panel').tap()}
   const original=(await page.locator('.board').boundingBox()).width
   await button('Expand notation').tap()
   const heights=async()=>Promise.all(['.workspace','.study','.board'].map(async s=>(await page.locator(s).boundingBox()).height))
   const [board,notation,squares]=await heights()
   assert(notation>0 && board>squares && Math.abs(squares/original-.9)<.02)
   await button('Expand notation further').tap()
   const second=await heights()
   assert(second[2]<squares && second[2]>squares*.85 && second[1]>=notation)
   await button('Restore board size').tap()
 }
 await expect(button('Undo edit')).toHaveCount(0)
 const target=page.locator('.notation-entry button').first()
 const r=await target.boundingBox()
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
 await expect(button('Annotation editor')).toBeVisible()
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await button('Close').tap()
 await button('Board tools').tap();await button('Remove notation panel').tap()
 await page.reload();await expect(page.locator('.study')).toHaveCount(0)
 await button('Board tools').tap();await button('Add notation panel').tap()
 await expect(page.getByLabel('Game notation')).toBeVisible()
 console.log('PASS mobile notation layouts with and without engine, touch hold, destinations, persisted hide and restore')
}finally{await browser.close()}
