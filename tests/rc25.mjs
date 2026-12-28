import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await browser.newPage({viewport:{width:393,height:820}}),b=n=>p.getByRole('button',{name:n,exact:true})
 await p.goto('http://127.0.0.1:4326');await b('App menu').click()
 await expect(p.getByRole('dialog')).not.toContainText(/Get Pro|Test access|Scan board/)
 await b('Close').click();await p.locator('button.folder').click()
 const g=i=>'[Event "Rated rapid game"]\n[Date "2026.11.0'+i+'"]\n[White "Student"]\n[Black "Coach"]\n\n1. f3 e5 2. g4 Qh4# 0-1'
 const open=async()=>{await b('Find & import games').click();await expect(b('Player / Event')).toHaveCount(0)}
 async function local(){
 await open();await b('PGN files').click();await p.getByLabel('Tournament or local PGNs').setInputFiles([1,2].map(i=>({name:i+'.pgn',mimeType:'text/plain',buffer:Buffer.from(g(i))})))
 await b('Preview games').click();await p.getByLabel('I played as').selectOption('Student');await p.getByLabel('Your profile name').fill('Test student');await b('Save selected games').click()
 }
 await local();await b('Analyse 2 games').click();await expect(p.getByText('Finished · 2 games reviewed')).toBeVisible({timeout:30000})
 await b('← Back to games').click();await local();await expect(b('Refresh report')).toBeVisible()
 await b('← Back to games').click();await open()
 await p.getByLabel('Username or profile link').fill('different_account');await p.getByLabel('Recent games').selectOption('custom');await p.getByLabel('Number of games (1–1,000)').fill('17')
 await p.route('https://lichess.org/api/games/user/**',r=>{if(!r.request().url().includes('max=17'))throw Error('custom count missing');return r.fulfill({body:g(3).replace('Student','different_account'),contentType:'application/x-chess-pgn'})})
 await b('Preview games').click();await expect(p.getByLabel('I played as')).toHaveValue('different_account');await b('Save selected games').click();await expect(b('Analyse 1 games')).toBeVisible()
 await b('← Back to games').click();await open();await b('Chess.com').click();await p.getByLabel('Username or profile link').fill('chess_account')
 await p.route('https://api.chess.com/pub/player/chess_account/games/**',r=>r.fulfill({json:r.request().url().endsWith('archives')?{archives:['https://api.chess.com/pub/player/chess_account/games/2026/11']}:{games:[{time_class:'blitz',end_time:1794000000,rated:true,rules:'chess',url:'https://www.chess.com/game/live/123',pgn:g(4).replace('Coach','chess_account')}]}}))
 await b('Preview games').click();await b('Save selected games').click();await expect(b('Analyse 1 games')).toBeVisible();console.log('PASS local multi-file, duplicate retry, review, associated accounts, both providers, format separation and removed menu entries')
}finally{await browser.close()}
