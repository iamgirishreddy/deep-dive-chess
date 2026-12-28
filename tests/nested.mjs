import assert from 'node:assert/strict'
import { expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { parsePgn } from 'chessops/pgn'

export async function verifyNested(browser, base) {
  const page = await browser.newPage({ viewport: {width:1366,height:768} })
  const source = '[White "Nested"]\n[Black "Fixture"]\n\n1. e4 c5 2. Nf3 d6 (2... Nc6 3. Bb5 {Pin} (3. d4 {Break [%cal Gd2d4]} cxd4) g6) 3. d4 *'
  const upload = (name, text) => page.locator('input[type=file]').setInputFiles({name, mimeType:'text/plain', buffer:Buffer.from(text)})
  const button = name => page.getByRole('button',{name,exact:true})
  async function exportGame(){
    await page.evaluate(()=>{window.showSaveFilePicker=undefined})
    await button('Board tools').click();await button('Save analysis').click()
    await page.locator('.more-actions summary').click();await button('Export this game').click();await button('Close').click()
  }
  async function tree() {
    const download = page.waitForEvent('download')
    await exportGame()
    return parsePgn(await readFile(await (await download).path(),'utf8'))[0].moves
  }
  const menu=()=>page.locator('.notation-entry [aria-current=step]').click({button:'right'})
  await page.addInitScript(()=>{localStorage.quickStartSeen='1';localStorage.newsSeen='84'});await page.goto(base)
  await upload('nested.pgn',source)
  await page.locator('.game-row').first().click()
  for(const [from,to] of [['e2 P','e4'],['c7 p','c5'],['g1 N','f3'],['b8 n','c6'],['d2 P','d4']]){
    await page.getByLabel('Chessboard').getByRole('button',{name:from,exact:true}).click()
    await page.getByLabel('Chessboard').getByRole('button',{name:to,exact:true}).click()
  }
  for(const key of ['ArrowLeft','ArrowLeft','ArrowRight']) await page.keyboard.press(key)
  const chooser=page.getByRole('group',{name:'Choose continuation'})
  await expect(page.locator('[aria-current="step"]')).toContainText('Nf3')
  await chooser.getByRole('button',{name:/Nc6/}).click()
  await page.keyboard.press('ArrowRight')
  await expect(chooser).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await menu()
  await button('Add comment').click()
  await expect(page.getByLabel(/Comment after/)).toHaveValue('Pin')
  await button('Close').click()
  await button('Previous move').click()
  await button('Next move').click()
  await chooser.getByRole('button',{name:/d4/}).click()
  await menu()
  await button('Add comment').click()
  await expect(page.getByLabel(/Comment after/)).toHaveValue('Break [%cal Gd2d4]')
  await button('Close').click()
  await expect(button('d4 P')).toBeVisible()
  await page.getByLabel('Chessboard').getByRole('button',{name:'e7 p',exact:true}).click()
  await page.getByLabel('Chessboard').getByRole('button',{name:'e6',exact:true}).click()
  await expect(page.locator('[aria-current="step"]')).toContainText('e6')
  await menu()
  await button('Undo edit').click()
  assert.deepEqual(await tree(),parsePgn(source)[0].moves)
  await menu()
  await button('Promote to main line').click()
  const mainTree=parsePgn(source)[0].moves
  const forks=mainTree.children[0].children[0].children[0].children
  forks[1].children.reverse()
  forks.reverse()
  assert.deepEqual(await tree(),mainTree)
  await menu()
  await button('Undo edit').click()
  assert.deepEqual(await tree(),parsePgn(source)[0].moves)
  await page.keyboard.press('x')
  const before=await page.getByLabel('Chessboard').getByRole('button').first().getAttribute('aria-label')
  await page.reload()
  await expect(page.locator('[aria-current="step"]')).toContainText('d4')
  await expect(page.getByLabel('Chessboard').getByRole('button').first()).toHaveAttribute('aria-label',before)
  await menu()
  await button('Promote variation').click()
  const expected=parsePgn(source)[0].moves
  const replies=expected.children[0].children[0].children[0].children
  replies[1].children.reverse()
  assert.deepEqual(await tree(),expected)
  page.once('dialog', d=>d.accept())
  await menu()
  await button('Delete this move').click()
  await menu()
  await button('Undo edit').click()
  assert.deepEqual(await tree(),expected)
  await page.reload();await page.getByTitle('Library',{exact:true}).click()
  await page.locator('.game-row').first().click()
  await button('Save and continue').click()
  assert.deepEqual(await tree(),expected)
  const exported=page.waitForEvent('download')
  await exportGame()
  await upload('restored.pgn',await readFile(await (await exported).path(),'utf8'))
  await page.locator('.game-row').filter({hasText:'restored.pgn'}).click()
  assert.deepEqual(await tree(),expected)
  const nav=await page.locator('.navigation').boundingBox()
  assert.ok(nav.y+nav.height<=768)
  await page.close()
  console.log('PASS nested replay, local promotion, delete/undo, all branches after reload and re-import, board fit')
}
