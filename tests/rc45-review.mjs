import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await browser.newPage({viewport:{width:390,height:840}})
 const btn=name=>p.getByRole('button',{name,exact:true})
 await p.goto(process.env.PROTOTYPE_URL)
 const game='[Event "Stabilization"]\n[White "Student"]\n[Black "Partner"]\n\n1. f3 e5 2. g4 Qh4# 0-1'
 await p.getByLabel('Import PGN',{exact:true}).setInputFiles({name:'Test.pgn',mimeType:'text/plain',buffer:Buffer.from(game)})
 await p.locator('.game-row').first().click()
 for(const theme of ['Dark','Light']){
  await btn('Board tools').click();await btn('Appearance').click()
  await p.getByLabel('App theme').selectOption(theme);await expect(p.locator('html')).toHaveAttribute('data-theme',theme.toLowerCase());await btn('Close').click()
 }
 await btn('Review').click();await p.getByLabel('Review depth').selectOption('deep')
 await btn('Analyse full game').click();await expect(p.getByText('Deep review complete',{exact:true})).toBeVisible({timeout:60000})
 await expect(p.locator('.review-matches')).toContainText('Qh4# · Checkmate')
 await btn('Board tools').click();await btn('Copy PGN').click();await expect(p.getByLabel('Copy PGN text')).toHaveValue(/Qh4#/)
 console.log('PASS Dark and Light, single-game Deep Review, neutral mate label and PGN export text')
}finally{await browser.close()}
