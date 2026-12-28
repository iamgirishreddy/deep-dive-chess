import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 for(const provider of ['Lichess','Chess.com']){
  const page=await browser.newPage()
  const pgn='[Event "Rapid game"]\n[White "Example"]\n[Black "Opponent"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0'
  await page.route('https://lichess.org/api/games/user/**',r=>r.fulfill({body:pgn}))
  const month='https://api.chess.com/pub/player/example/games/2024/06'
  await page.route('https://api.chess.com/pub/player/example/games/**',r=>r.fulfill({json:r.request().url()===month?{games:[{rules:'chess',time_class:'rapid',rated:true,end_time:1719000000,url:'https://www.chess.com/game/live/123',pgn}]}:{archives:[month]}}))
  await page.addInitScript(()=>(localStorage.setItem('quickStartSeen','1'),localStorage.setItem('newsSeen','70')))
 await page.goto(process.env.PROTOTYPE_URL)
  const button=name=>page.getByRole('button',{name,exact:true})
  await page.locator('.folder').click();await button('Find & import games').click()
  await button(provider).click();await page.getByLabel('Username or profile link').fill('example')
  await button('Preview games').click()
  await expect(page.getByText('Detected username: Example')).toBeVisible()
  await page.getByLabel('Confirm these games belong to this profile').check()
  await button('Save 1 games to Example').click()
  await expect(page.locator('.game-row').first()).toContainText('Example vs Opponent')
  await page.close()
 }
 console.log('PASS both online providers: mocked download, detected username, confirmation, saved game.')
}finally{await browser.close()}
