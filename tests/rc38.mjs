import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await browser.newPage(),btn=n=>p.getByRole('button',{name:n,exact:true})
 await p.goto('http://127.0.0.1:4326')
 await p.locator('button.folder').click()
 await btn('Find & import games').click();await btn('PGN files').click()
 await p.getByLabel('Use this PGN for').selectOption('player')
 const games=Array.from({length:12},(_,i)=>'[Event "Test"]\n[Round "'+i+'"]\n[White "Student"]\n[Black "Coach"]\n[Result "1-0"]\n\n1. e4 e5 1-0').join('\n\n')
 await p.getByLabel('Tournament or local PGNs').setInputFiles({name:'test.pgn',mimeType:'text/plain',buffer:Buffer.from(games)})
 await btn('Preview games').click();await p.getByLabel('I played as').selectOption('Student')
 await p.getByLabel('Your profile name').fill('Student')
 await p.getByLabel('Confirm these games').check()
 await btn('Save 12 games to Student').click();await btn('Deep Dive Insights · Beta').click()
 await expect(btn('Analyse 10 games')).toBeVisible()
 await expect(btn('Share Insights')).toHaveCount(0);await expect(btn('Hide overview')).toBeVisible()
 await p.getByLabel('Deep review',{exact:true}).selectOption('50');await expect(btn('Analyse 12 games')).toBeVisible()
 console.log('PASS profile import, overview, default and extended review, hideable overview without share')
}finally{await browser.close()}
