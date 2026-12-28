import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 for(const width of [320,390,1024]){
  const page=await browser.newPage({viewport:{width,height:820}})
  const btn=name=>page.getByRole('button',{name,exact:true})
  await page.goto('http://127.0.0.1:4326')
  await page.locator('button.folder').click()
  await btn('Find & import games').click()
  await btn('PGN files').click()
  await page.getByLabel('Use this PGN for').selectOption('player')
  const overflow=await page.getByLabel('Tournament or local PGNs').evaluate(el=>{
   const b=el.getBoundingClientRect(),d=el.closest('[role=dialog]').getBoundingClientRect()
   return b.left<d.left||b.right>d.right||d.right>window.innerWidth+1
  })
  if(overflow)throw Error('PGN picker overflows at '+width)
  await page.reload()
  await page.getByLabel('Import PGN',{exact:true}).setInputFiles({name:'Opening.pgn',mimeType:'text/plain',buffer:Buffer.from('[Event "Opening"]\n\n1. e4 e5 *')})
  await page.locator('.game-row').first().click()
  await expect(btn('Analyse full game')).toHaveCount(0)
  await btn('Review').click()
  await expect(page.getByLabel('Review depth')).toBeVisible()
  if(width===390){
   await btn('Analyse full game').click()
   await expect(page.getByText('Quick review complete')).toBeVisible({timeout:60000})
   for(const colour of ['white','black']){
    await expect(btn(colour+' Book moves: '+(colour==='white'?0:1))).toBeVisible()
    await expect(btn(colour+' Best moves: 0')).toBeDisabled()
   }
  }
  await btn('Moves').click()
  await expect(page.getByLabel('Game notation')).toContainText('e4')
  await page.close()
  console.log('PASS notation and file picker at',width)
 }
}finally{await browser.close()}
