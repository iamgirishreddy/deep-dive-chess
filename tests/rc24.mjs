import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
const p=await browser.newPage({viewport:{width:393,height:820}}),b=n=>p.getByRole('button',{name:n,exact:true})
p.on('pageerror',e=>console.log('PAGE ERROR',e.message))
try{
 await p.goto(process.env.PROTOTYPE_URL)
 const games=Array.from({length:50},(_,i)=>'[Event "Test '+i+'"]\n[White "Player"]\n[Black "Opponent '+i+'"]\n\n1. f3 e5 2. g4 Qh4# 0-1').join('\n\n')
 await p.getByLabel('Import PGN',{exact:true}).setInputFiles({name:'School.pgn',mimeType:'text/plain',buffer:Buffer.from(games)})
 await b('Collection insights · Pro').click();await b('Try Pro purchase · ₹0 test').click()
 await b('Collection insights').click();await b('Analyse 50 games').click()
 await expect(p.getByText('Finished · 50 games reviewed')).toBeVisible({timeout:180000});console.log('PASS 50 games')
 await p.getByRole('button',{name:/Study /}).first().click()
 await b('Review').click();await expect(p.getByText('Opening accuracy',{exact:true})).toBeVisible()
 assert.equal(await p.getByText('Endgame accuracy',{exact:true}).count(),0)
 await b('App menu').click();const wait=p.waitForEvent('download')
 await b('Share game as GIF').click();const gif=await wait;const data=await fs.readFile(await gif.path());assert.equal(data.subarray(0,6).toString(),'GIF89a');console.log('PASS GIF')
 await b('Scan board photo').click()
 await p.getByLabel('Board photo').setInputFiles(process.env.SCAN_FIXTURE)
 await expect(p.getByLabel('FEN',{exact:true})).toHaveValue(/^r1bqk1nr\/pppp1ppp\/2n5\/2b1p3\/2B1P3\/5N2\/PPPP1PPP\/RNBQK2R /,{timeout:30000});console.log('PASS scanner')
 await b('Cancel').click()
 await p.locator('button.folder').click();await b('Find & import games').click();await b('Chess.com Profile').click()
 await p.getByPlaceholder('chess.com/member/username').fill('test_user')
 await p.route('https://api.chess.com/pub/player/test_user/games/**',r=>r.fulfill({json:r.request().url().endsWith('archives')?{archives:['https://api.chess.com/pub/player/test_user/games/2025/12']}:{games:[{pgn:games.split('\n\n[Event')[0],end_time:1,time_class:'blitz',rated:true,rules:'chess',url:'https://www.chess.com/game/live/123'}]}}))
 await b('Import latest games').click();await expect(p.locator('.status')).toContainText('Added 1 of 1');console.log('PASS Chess.com import')
}finally{await browser.close()}
