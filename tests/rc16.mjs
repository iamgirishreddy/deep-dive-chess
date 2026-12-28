import assert from 'node:assert/strict'
import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
  const page=await browser.newPage({viewport:{width:320,height:720}})
  const button=name=>page.getByRole('button',{name,exact:true})
  await page.goto(process.env.PROTOTYPE_URL)
  const board=await page.locator('.board').boundingBox()
  const group=page.getByRole('group',{name:'Game playback'})
  const controls=await group.boundingBox()
  assert(Math.abs(board.x+board.width/2-controls.x-controls.width/2)<2,'controls are centered')
  await expect(group.getByRole('button')).toHaveCount(3)
  await expect(button('Play main line')).toHaveText('▷')
  const hold=locator=>locator.click({delay:650})
  await hold(button('Next move'))
  await expect(page.locator('[aria-current=step]')).toContainText('Bb5')
  await hold(button('Previous move'))
  await expect(page.locator('[aria-current=step]')).toHaveCount(0)
  await button('Next move').click()
  await expect(page.locator('[aria-current=step]')).toHaveText('1. e4')
  await button('Board editor').click()
  await expect(page.getByRole('dialog',{name:'Edit position'})).toBeVisible()
  await page.keyboard.press('Escape')

  const game=(white,moves)=>`[White "${white}"]\n[Black "Test"]\n\n${moves} *`
  const variation='1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Nf3 Be7'
  await page.route('https://lichess.org/game/export/q7ZvsdUF',r=>r.fulfill({contentType:'application/x-chess-pgn',body:game('Lichess game',variation)}))
  await button('App menu').click();await button('Import from link').click()
  await page.getByLabel('Game link').fill('https://lichess.org/q7ZvsdUF/black#4')
  await button('Import game').click()
  await expect(page.locator('.board-title')).toContainText('Lichess game')
  const opening=page.locator('.opening-name')
  await expect(opening).toContainText('Queen\'s Gambit Declined')
  const name=await opening.innerText()

  const archiveGame=game('Chess.com game','1. Nf3 d5 2. d4 Nf6 3. c4 e6 4. Nc3 Be7')
  await page.route('https://api.chess.com/pub/player/test/games/2025/01',r=>r.fulfill({json:{games:[
    {url:'https://www.chess.com/game/daily/12345',pgn:game('Wrong game','1. e4 e5')},
    {url:'https://www.chess.com/game/live/12345',pgn:archiveGame}
  ]}}))
  await button('App menu').click();await button('Import from link').click()
  await page.getByLabel('Game link').fill('https://www.chess.com/analysis/game/live/12345')
  await page.getByLabel('Chess.com username').fill('Test')
  await page.getByLabel('Month the game ended').fill('2025-01')
  await button('Import game').click()
  await expect(page.locator('.board-title')).toContainText('Chess.com game')
  await expect(opening).toHaveText(name)
  await page.reload()
  await expect(opening).toHaveText(name)
  await page.getByTitle('Library',{exact:true}).click()
  await button('Active PGN').click()
  for(const width of [320,1366]){
    await page.setViewportSize({width,height:768})
    const dialog=page.getByRole('dialog',{name:'Choose PGN'})
    const bounds=await dialog.boundingBox()
    assert(bounds.x>=10 && bounds.width<=600 && bounds.x+bounds.width<=width-10)
  }
  await button('Close').click()
  await button('Import from link').click()
  await page.getByLabel('Game link').fill('https://example.com/invalid')
  await button('Import game').click()
  await expect(page.getByRole('alert')).toContainText('Use a public Lichess game')
  await button('Paste PGN').click()
  await expect(page.getByRole('dialog',{name:'Paste PGN'})).toBeVisible()
  await page.getByLabel('Paste PGN text').fill(game('Pasted',variation))
  await expect(page.getByRole('dialog',{name:'Paste PGN'}).locator('.opening-name')).toHaveText(name)
  console.log('PASS compact centered controls, long-press, editor, link imports, exact archive match, transpositions, restart, file margins and PGN fallback')
}finally{await browser.close()}
