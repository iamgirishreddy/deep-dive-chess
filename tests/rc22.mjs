import { chromium, expect } from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
  const p=await browser.newPage()
  await p.goto(process.env.PROTOTYPE_URL)
  const button=name=>p.getByRole('button',{name,exact:true})
  const content='[White "Alpha"]\n[Black "Beta"]\n\n1. e4 e5 *'
  await p.getByLabel('Import PGN',{exact:true}).setInputFiles({name:'Club.pgn',mimeType:'text/plain',buffer:Buffer.from(content)})
  await p.locator('.game-row').first().click()
  await button('App menu').click()
  const dialog=p.getByRole('dialog')
  assert.deepEqual(await dialog.locator('button,a').allTextContents(),['Play against computer','Import Lichess game','Challenges','Download PGNs ↗','Send feedback','Close'])
  await button('Close').click()
  await button('Board tools').click()
  const exp=dialog.locator('section').filter({has:p.getByRole('heading',{name:'Board',exact:true})}).getByRole('button',{name:'Export original file'})
  await expect(exp).toBeVisible()
  for(const [width,height] of [[360,640],[360,720],[393,780],[412,820]]){
    await p.setViewportSize({width,height})
    const bounds=await dialog.evaluate(e=>[e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth])
    console.log(width,height,bounds);assert(bounds[0]<=bounds[1]+1 && bounds[2]<=bounds[3]+1)
  }
  await p.setViewportSize({width:320,height:480})
  await p.addStyleTag({content:'html{font-size:24px}'})
  await button('Close').scrollIntoViewIfNeeded();await button('Close').click()
  await button('Board tools').click()
  const download=p.waitForEvent('download')
  await exp.click()
  const file=await download;assert.equal(file.suggestedFilename(),'Club.pgn')
  const fs=await import('node:fs/promises')
  assert.equal(await fs.readFile(await file.path(),'utf8'),content)
  console.log('PASS menu order, tools fit, accessible scroll, original export')
}finally{await browser.close()}
