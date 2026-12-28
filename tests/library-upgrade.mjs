import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
  const page=await browser.newPage()
  await page.goto(process.env.RC13_URL)
  await page.getByLabel('Import PGN').setInputFiles({name:'Earlier.pgn',mimeType:'text/plain',buffer:Buffer.from('[White "Previous release"]\n\n1. d4 *')})
  await page.locator('.game-row').click()
  await page.getByRole('button',{name:'Next move',exact:true}).click()
  await page.goto(process.env.PROTOTYPE_URL)
  await expect(page.locator('.board-title')).toContainText('Previous release')
  await expect(page.locator('[aria-current=step]')).toContainText('d4')
  await page.getByTitle('Library',{exact:true}).click()
  await page.getByRole('button',{name:'Active PGN'}).click()
  await expect(page.getByRole('button',{name:'Earlier.pgn',exact:true})).toBeVisible()
  await expect(page.getByText('Recently added')).toHaveCount(0)
  console.log('PASS RC13 database upgrade, old PGN, game, and exact move restored')
}finally{await browser.close()}
