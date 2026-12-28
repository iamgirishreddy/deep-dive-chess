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
 await expect(p.getByRole('heading',{name:'Coach assessment'})).toBeVisible()
 await expect(p.getByRole('heading',{name:'Prevent mate on the next move'})).toBeVisible()
 await expect(p.locator('.focus-example').first()).toContainText('Qh4#')
 await p.locator('.focus-example summary').first().click()
 await expect(p.locator('.focus-example').first()).toContainText('Alternative')
 await p.locator('.focus-example button').first().click()
 await expect(p.locator('.board').first()).toBeVisible()
 await expect(p.locator('.collection-report')).toHaveCount(0)
 console.log('PASS imported games to personalised mate guidance, comparison and playable position')
}finally{await browser.close()}
