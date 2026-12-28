import {chromium,expect} from '@playwright/test'
import {parsePgn} from 'chessops/pgn'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
  const page=await browser.newPage(),button=name=>page.getByRole('button',{name,exact:true})
  await page.goto(process.env.PROTOTYPE_URL)
  await button('Next move').click()
  for(const action of ['Delete remaining moves','Delete previous moves','Delete this move']){
    await button('Notation menu').click()
    page.once('dialog',dialog=>dialog.accept())
    await button(action).click()
    await button('Board tools').click();await button('Copy PGN').click()
    const [game]=parsePgn(await page.getByLabel('Copy PGN text').inputValue())
    await button('Close').click()
    if(action==='Delete remaining moves')assert.equal(game.moves.children[0].children.length,0)
    if(action==='Delete previous moves'){
      assert(game.headers.get('FEN').includes(' b '))
      assert.deepEqual(game.moves.children.map(c=>c.data.san),['e5','c5'])
    }
    if(action==='Delete this move')assert.equal(game.moves.children.length,0)
    await button('Notation menu').click();await button('Undo edit').click()
    await expect(page.locator('[aria-current=step]')).toContainText('e4')
  }
  console.log('PASS move deletion scopes, starting FEN, sibling continuations and undo')
}finally{await browser.close()}
