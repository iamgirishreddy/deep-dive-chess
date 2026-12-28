import assert from 'node:assert/strict'
import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try {
  const page=await browser.newPage()
  const button=name=>page.getByRole('button',{name,exact:true})
  await page.goto(process.env.PROTOTYPE_URL)
  await button('Analysis engine settings').click()
  await page.getByLabel('Search limit').selectOption('depth')
  await page.getByLabel('Target depth',{exact:true}).selectOption('8')
  await button('Close').click()
  await button('Stockfish off').click()
  await expect(button('Go deeper')).toBeVisible({timeout:35000})
  await expect(page.locator('.engine-bar strong')).toHaveText('SF 19')
  await button('Go deeper').click()
  await expect(page.locator('.search-progress')).toContainText(/Depth (9|[1-9]\d+)/)
  await button('Stockfish on').click()
  const center=async square=>{
    const box=await page.locator('.square[aria-label^="'+square+'"]').boundingBox()
    return [box.x+box.width/2,box.y+box.height/2]
  }
  async function mark(from,to=from){
    await page.mouse.move(...await center(from));await page.mouse.down({button:'right'})
    await page.mouse.move(...await center(to));await page.mouse.up({button:'right'})
  }
  for(const flip of [false,true]){
    if(flip)await page.keyboard.press('x')
    await mark('e2','e4')
    await expect(page.locator('.drawing-layer path')).toHaveCount(1)
    await mark('e2','e4');await expect(page.locator('.drawing-layer path')).toHaveCount(0)
    await mark('f7');await expect(page.locator('.drawing-layer circle')).toHaveCount(1)
    await mark('f7');await expect(page.locator('.drawing-layer circle')).toHaveCount(0)
  }
  await page.reload()
  await page.route('**/engine/stockfish-19-single.js',r=>r.abort())
  await button('Stockfish off').click()
  await expect(page.locator('.engine-bar strong')).toHaveText('SF 19 Lite')
  await expect(button('Go deeper')).toBeVisible({timeout:15000})
  await button('Stockfish on').click()
  for(const name of ['A.pgn','B.pgn']){
    await page.getByLabel('Import PGN').setInputFiles({name,mimeType:'text/plain',buffer:Buffer.from('[White "Lesson"]\n\n1. e4 *')})
    await expect(button('Active PGN')).toContainText(name)
  }
  await button('Active PGN').click()
  const recent=page.getByRole('button',{name:/Open recent /})
  assert.deepEqual(await recent.allTextContents(),['B.pgn','A.pgn'])
  await button('Open recent A.pgn').click()
  await page.reload()
  await page.getByTitle('Library',{exact:true}).click()
  await expect(button('Active PGN')).toContainText('A.pgn')
  await button('Active PGN').click()
  assert.deepEqual(await recent.allTextContents(),['B.pgn','A.pgn'])
  console.log('PASS Full and Lite fallback, target depth, Go deeper, direct right-drag and rings in both orientations, file order and current PGN after restart')
}finally{await browser.close()}
