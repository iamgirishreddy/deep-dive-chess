import {chromium,expect} from '@playwright/test'
import {execFileSync} from 'node:child_process'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await b.newPage(),btn=name=>p.getByRole('button',{name,exact:true})
 const open=async()=>{await btn('App menu').click();await btn('Intelligence Lab').click()}
 await p.goto('http://127.0.0.1:4326');await open()
 await p.getByText('Load a position from PGN').click()
 await p.getByLabel('Game PGN').fill('1. f3 e5 2. g4 Qh4# 0-1');await p.getByLabel('Half-move to inspect').fill('3')
 await btn('Load move').click();await expect(p.getByLabel('Recorded reply (optional)')).toHaveValue('Qh4#')
 await btn('Investigate move').click();await expect(p.getByText(/g4 allowed Qh4#/).first()).toBeVisible({timeout:30000})
 await p.getByLabel('Coach assessment').selectOption('Correct');await p.getByLabel('Expected supported explanation').selectOption('allowed mate')
 await p.getByLabel('Correction or reasoning').fill('The queen mates on h4.');await btn('Save coach review').click()
 await expect(p.getByText('Saved examples (1)')).toBeVisible();await p.reload();await open()
 await p.getByText('Saved examples (1)').click();await btn('2. g4 · Correct').click()
 await expect(p.getByLabel('Correction or reasoning')).toHaveValue('The queen mates on h4.')
 const downloaded=p.waitForEvent('download');await btn('Export examples as JSON').click()
 console.log(execFileSync(process.execPath,['--experimental-strip-types','tests/replay-coach-examples.mjs',await (await downloaded).path()],{encoding:'utf8'}))
 await p.getByLabel('Position (FEN)').fill('invalid');await btn('Investigate move').click()
 await expect(btn('Save coach review')).toHaveCount(0)
 console.log('PASS PGN selection, evidence, coach labels, persistence, export and regression replay')
}finally{await b.close()}
