import {verifyNavigation} from "./study-navigation.mjs"
import {verifyEngines} from "./engines.mjs"
import { verifyStudyTools } from "./study-tools.mjs"
import { verifyRepertoire } from "./repertoire.mjs"
import { verifyNested } from "./nested.mjs"
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium, expect } from '@playwright/test'
import { parsePgn } from 'chessops/pgn'

const base = process.env.PROTOTYPE_URL ?? 'http://127.0.0.1:4173/'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--no-sandbox'],
})
const pgn = `[Event "Deep variation"]
[White "Test White"]
[Black "Test Black"]
[SetUp "1"]
[FEN "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 10"]
[Result "*"]

10. e4 $1 {Main comment [%eval 0.25]} (10. d4 d5 (10... Nf6 {Nested comment}) 11. c4) e5 ;Line comment
11. Nf3 *`
const upload = (page, name, text) => page.locator('input[type=file]').setInputFiles({
  name, mimeType: 'application/x-chess-pgn', buffer: Buffer.from(text),
})

async function waitStatus(page, text, timeout = 120_000) {
  await page.getByRole('status').getByText(text).waitFor({ timeout })
}

function corpus(count) {
  return Array.from({ length: count }, (_, i) =>
    `[Event "Fixture ${i}"]\n[White "Player${i}"]\n[Black "Opponent"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 *\n\n`).join('')
}

async function downloadFrom(page, label) {
  const waiting = page.waitForEvent('download')
  if(label==='Export PGN'){
    await page.evaluate(()=>{window.showSaveFilePicker=undefined})
    for(const name of ['Board tools','Save analysis'])await page.getByRole('button',{name,exact:true}).click()
    await page.locator('.more-actions summary').click();await page.getByRole('button',{name:'Export this game'}).click()
    await page.getByRole('button',{name:'Close',exact:true}).click()
  }else await page.getByRole('button', { name: label }).click()
  return readFile(await (await waiting).path(), 'utf8')
}

try {
  await verifyNavigation(browser,base)
  await verifyEngines(browser,base)
  await verifyStudyTools(browser,base)
  await verifyNested(browser, base)
  await verifyRepertoire(browser, base)
  const page = await browser.newPage()
  await page.addInitScript(()=>{localStorage.quickStartSeen="1";localStorage.newsSeen="84"})
  page.on('pageerror', error => console.error('Browser error:', error))
  await page.goto(base)
  await upload(page, 'variation.pgn', pgn)
  await waitStatus(page, /Added 1 of 1/)
  await page.getByRole('button', { name: /Test White vs Test Black/ }).click()
  await page.locator('.fork-toggle').first().click()
  await page.locator('.fork-options').getByRole('button',{name:'10. d4',exact:true}).click()
  await page.locator('.fork-toggle').nth(1).click()
  await page.locator('.fork-options').getByRole('button',{name:'10… Nf6',exact:true}).click()
  await page.locator('.notation-entry [aria-current=step]').click({button:'right'})
  await page.getByRole('button',{name:'Annotation editor'}).click()
  await page.getByLabel('Move quality').selectOption('5');await page.getByLabel('Position evaluation').selectOption('17')
  await expect(page.getByLabel(/Comment after/)).toHaveValue('Nested comment')
  await page.getByLabel(/Comment after/).fill('Edited nested comment')
  await page.getByRole('button', { name: 'Apply comment' }).click()
  await expect(page.locator('.library .status')).toHaveText('Annotation saved.')
  await page.reload();await page.getByTitle('Library',{exact:true}).click()
  await page.getByRole('button', { name: /Test White vs Test Black/ }).click()
  await page.getByRole('button',{name:'Save and continue'}).click()
  const [exported] = parsePgn(await downloadFrom(page, 'Export PGN'))
  assert.equal(exported.headers.get('FEN'), parsePgn(pgn)[0].headers.get('FEN'))
  assert.deepEqual(exported.moves.children[0].data.nags, [1])
  assert.deepEqual(exported.moves.children[0].children[0].data.comments, ['Line comment'])
  assert.deepEqual(exported.moves.children[1].children[1].data.nags,[5,17])
  assert.deepEqual(exported.moves.children[1].children[1].data.comments, ['Edited nested comment'])
  await page.getByTitle('Library',{exact:true}).click()
  for(const name of ['App menu','Settings','Backup & Restore'])await page.getByRole('button',{name,exact:true}).click()
  const backup = await downloadFrom(page, 'Back up library')
  await page.getByRole('button',{name:'Close',exact:true}).click()
  const fresh = await browser.newContext()
  const restored = await fresh.newPage()
  await restored.goto(base)
  await upload(restored, 'backup.pgn', backup)
  await waitStatus(restored, /Added 1 of 1/)
  await restored.locator('.game-row').filter({hasText:'variation.pgn'}).waitFor()
  await fresh.close();await page.getByTitle('Library',{exact:true}).click()
  console.log('PASS annotated PGN round trip, reload persistence, backup and fresh restore')

  await page.getByRole('button', { name: 'Stockfish off' }).click()
  await page.locator('.evaluation').getByText(/ · \d+\./).waitFor({ timeout: 30_000 })
  console.log('PASS Stockfish evaluation')

  for (const count of [10_000, 100_000]) {
    const fixture = corpus(count)
    const filename = 'fixture-' + count + '.pgn'
    const browserContext = await browser.newContext()
    const bench = await browserContext.newPage()
    await bench.goto(base)
    await bench.getByRole('button', { name: 'Stockfish off' }).click()
    await upload(bench, filename, fixture)
    await waitStatus(bench, /Added [\d,]+ of [\d,]+/)
    const match = (await bench.getByRole('status').textContent()).match(/Added ([\d,]+) of ([\d,]+) games in ([\d.]+) s/)
    assert.equal(Number(match[1].replaceAll(',', '')), count)
    assert.equal(Number(match[2].replaceAll(',', '')), count)
    await bench.getByTitle('Library',{exact:true}).click()
    await bench.getByRole('button', { name: 'Stockfish on' }).click()
    await bench.getByRole('button', { name: 'Stockfish off' }).click()
    await bench.locator('.evaluation').getByText(/ · \d+\./).waitFor()
    await bench.getByTitle('Library',{exact:true}).click()
    const searched = 'Player' + (count - 1)
    const searchStart = performance.now()
    await bench.getByLabel('Search library').fill(searched)
    const result = bench.getByRole('button', { name: new RegExp(searched + ' vs Opponent') })
    await result.waitFor()
    const searchMs = Math.round(performance.now() - searchStart)
    const openStart = performance.now()
    await result.click()
    await bench.getByRole('heading', { name: searched + ' vs Opponent' }).waitFor()
    console.log(JSON.stringify({ count, importSeconds: Number(match[3]), searchMs, openMs: Math.round(performance.now() - openStart) }))
    await browserContext.close()
  }

  const recovery = await browser.newPage()
  await recovery.goto(base)
  const file = corpus(10_000)
  await upload(recovery, 'recovery.pgn', file)
  await waitStatus(recovery, /Imported [1-9]/)
  await recovery.getByRole('button', { name: 'Stop import' }).click()
  await recovery.reload();await recovery.getByTitle('Library',{exact:true}).click()
  await recovery.getByRole('button', { name: /vs Opponent/ }).first().waitFor()
  await upload(recovery, 'recovery.pgn', file)
  await waitStatus(recovery, /of 10,000 games/)
  await recovery.getByText('10,000 games', { exact: true }).waitFor()
  const recoveryResult = await recovery.getByRole('status').textContent()
  assert.ok(!recoveryResult.startsWith('Added 10,000'), recoveryResult)
  console.log('PASS interrupted import, reload, and duplicate-free retry')
} finally {
  await browser.close()
}
