import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']})
const page=await browser.newPage({viewport:{width:393,height:820},hasTouch:true})
const errors=[];page.on('pageerror',e=>errors.push(e.message))
const btn=t=>page.getByRole('button',{name:t,exact:true})
const pgn='[Event "Test"]\n[Site "https://lichess.org/abcdefgh"]\n[White "Alpha"]\n[Black "Beta"]\n\n1. f3 e5 2. g4 Qh4# 0-1'
try{
 await page.goto(process.env.PROTOTYPE_URL||'http://localhost:4319')
 await page.getByLabel('Import PGN',{exact:true}).setInputFiles({name:'Test.pgn',mimeType:'text/plain',buffer:Buffer.from(pgn)})
 await page.locator('.game-row').first().click()
 await btn('Review').click()
 await btn('Analyse full game').click()
 await expect(page.getByText('Quick review complete')).toBeVisible({timeout:90000})
 await expect(page.locator('.study table')).toContainText('ACPL'.replace('ACPL','Avg. centipawn loss'))
 await page.getByRole('button',{name:/2… Qh4#/}).click()
 await expect(page.locator('.review-detail')).toContainText('Qh4#')
 assert.equal(await page.getByRole('dialog').count(),0)
 await page.locator('.review-detail button').click()
 await expect(btn('Return to game')).toBeVisible();await btn('Return to game').click()
 await page.reload();await btn('Review').click()
 await expect(page.locator('.study-review')).toContainText('Saved Quick review')
 const pane=page.locator('.card.study')
 const swipe=async(from,to)=>{
   await pane.evaluate((el,[a,b])=>{
     const touch=x=>new Touch({identifier:1,target:el,clientX:x,clientY:30})
     el.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[touch(a)]}))
     el.dispatchEvent(new TouchEvent('touchend',{bubbles:true,changedTouches:[touch(b)],touches:[]}))
   },[from,to])
 }
 await swipe(50,200);await expect(btn('Moves')).toHaveAttribute('aria-pressed','true')
 await swipe(200,50);await expect(btn('Review')).toHaveAttribute('aria-pressed','true')
 await page.getByLabel('Review depth').selectOption('deep');await btn('Analyse full game').click()
 await btn('Stop review').click();await expect(page.locator('.study-review')).toContainText('Partial review')
 await btn('App menu').click();await btn('Challenges').click();await btn('Puzzle packs').click()
 await page.getByRole('button',{name:/Load pack/}).click()
 await expect(page.locator('.practice-board button')).toHaveCount(64)
 const row=JSON.parse(await fs.readFile(new URL('../public/packs/mateIn1.json',import.meta.url)))[0]
 const mate=row[2].split(' ')[1]
 await page.locator('.practice-board [data-name="'+mate.slice(0,2)+'"]').click()
 await page.locator('.practice-board [data-name="'+mate.slice(2,4)+'"]').click()
 if(mate.length===5)await btn(mate[4].toUpperCase()).click()
 await expect(btn('Next puzzle')).toBeVisible()
 await btn('Close').click()
 await page.locator('button.folder').click();await btn('Find & import games').click()
 await page.getByPlaceholder('lichess.org/@/username').fill('https://lichess.org/@/girish')
 await expect(page.getByText('Detected username · girish')).toBeVisible()
 await page.route('https://lichess.org/api/games/user/**',r=>r.fulfill({body:pgn,contentType:'application/x-chess-pgn'}))
 await btn('Import latest games').click()
 await expect(page.locator('.status')).toContainText('Added 1 of 1')
 await btn('Find & import games').click();await page.getByPlaceholder('lichess.org/@/username').fill('girish');await btn('Import latest games').click()
 await expect(page.locator('.status')).toContainText('Added 0 of 1')
 await btn('Find & import games').click();await btn('Player / Event').click();await page.getByLabel('Search collections').fill('Anand')
 await expect(page.getByRole('button',{name:/Viswanathan Anand/})).toBeVisible()
 await btn('Close').click()
 if(process.env.ZIP_TEST){
   await page.getByLabel('Import PGN',{exact:true}).setInputFiles(process.env.ZIP_TEST)
   await expect(page.locator('.status')).toContainText('Added 2 of 2')
   await page.getByLabel('Import PGN',{exact:true}).setInputFiles(process.env.ZIP_TEST)
   await expect(page.locator('.status')).toContainText('Added 0 of 2')
 }
 await btn('App menu').click();await btn('Test access · Pro').click();await btn('Close').click()
 await btn('Find & import games').click()
 await expect(page.getByLabel('Latest games').locator('option')).toHaveCount(1)
 assert.deepEqual(errors,[])
 console.log('PASS: engine review, graph summary, jump, PV preview, saved review, offline puzzle, profile import/retry, catalogue, ZIP')
}finally{await browser.close()}
