import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 for(const [width,height] of [[390,844],[1024,760]]){
 const p=await browser.newPage({viewport:{width,height},colorScheme:'dark'})
 const btn=name=>p.getByRole('button',{name,exact:true})
 await p.goto(process.env.PROTOTYPE_URL);const guide=p.locator('.quick-guide')
 await expect(guide).toBeVisible();await expect(p.locator('html')).toHaveAttribute('data-theme','light')
 for(let step=0;step<5;step++){
 if(step){await btn('Help').click();await btn('Quick Start Guide').click()}
 for(let j=0;j<step;j++)await btn('Next').click()
 await expect(guide).toContainText((step+1)+'/5')
 await btn('Skip').click();await expect(guide).toHaveCount(0)
 }
 await p.reload();await expect(btn('Help')).toBeVisible();await expect(guide).toHaveCount(0)
 await btn('Help').click();await btn('Quick Start Guide').click();await btn('Next').click()
 await btn('Show games').click();await expect(p.locator('.game-row').first()).toBeVisible()
 await btn('Back').click()
 for(let i=0;i<4;i++)await btn('Next').click()
 await btn('Show Training').click();await expect(p.locator('.tool-grid')).toContainText('Training')
 await btn('Get Started').click();await expect(p.locator('.board-title')).toContainText('Paul Morphy')
 await expect(p.locator('.square.light').first()).toHaveCSS('background-color','rgb(225, 237, 245)')
 await btn('Board tools').click();await btn('Appearance').click()
 await p.getByLabel('App theme').selectOption('Dark');await expect(p.locator('html')).toHaveAttribute('data-theme','dark')
 await p.getByLabel('App theme').selectOption('System');await p.emulateMedia({colorScheme:'light'});await expect(p.locator('html')).toHaveAttribute('data-theme','light')
 await p.getByLabel('Board colour').selectOption('Walnut');await btn('Close').click();await p.reload()
 await expect(p.locator('.square.light').first()).toHaveCSS('background-color','rgb(236, 221, 201)')
 await btn('Help').click();await btn('Quick Start Guide').click();for(let i=0;i<4;i++)await btn('Next').click()
 await btn('Explore Library').click();await expect(p.getByRole('dialog',{name:'Starter Library'})).toBeVisible()
 await p.close()
 }
 const old=await browser.newPage()
 await old.addInitScript(()=>{localStorage.setItem('appTheme','Dark');localStorage.setItem('boardColor','Sage')})
 await old.goto(process.env.PROTOTYPE_URL);await expect(old.locator('.board-title')).toBeVisible()
 await expect(old.locator('.quick-guide')).toHaveCount(0);await expect(old.locator('html')).toHaveAttribute('data-theme','dark');await expect(old.locator('.app-shell')).toHaveAttribute('data-color','Sage')
 console.log('PASS five-step guide, Skip on every step, Help replay, both exits, theme persistence and upgrade preferences at phone/tablet sizes.')
}finally{await browser.close()}
