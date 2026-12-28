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
 for(const width of [360,900]){
  await p.setViewportSize({width,height:820})
  for(const theme of ['light','dark']){
   await p.evaluate(t=>document.documentElement.dataset.theme=t,theme)
   for(const view of ['Overview','Breakdown','Evidence']){
    await b(view).click()
    const fits=await p.locator('.insight-dash').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth)
    if(!fits)throw Error('overflow '+width+theme+view)
   }
  }
 }
 await b('← Back to games').click();await b('Deep Dive Insights · Beta').click()
 await expect(b('Refresh report')).toBeVisible()
 await b('Breakdown').click();await expect(p.locator('.phase-row')).toHaveCount(1)
 await b('Evidence').click();await expect(p.getByText('Verified mate threat').first()).toBeVisible();await p.getByText('Verified mate threat').first().click();await expect(p.getByText(/allowed Qh4#.*opponent played it/).first()).toBeVisible();await p.locator('.evidence-item').first().click()
 await expect(p.locator('.board').first()).toBeVisible()
 console.log('PASS report restores, mobile/tablet layout, views, linked evidence')
}finally{await browser.close()}
