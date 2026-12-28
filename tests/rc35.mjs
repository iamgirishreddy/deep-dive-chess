import {chromium,expect} from '@playwright/test'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await b.newPage(),btn=n=>p.getByRole('button',{name:n,exact:true})
 await p.goto('http://127.0.0.1:4326');await btn('App menu').click();await btn('Intelligence Lab').click()
 await p.getByLabel('Review mode').selectOption('blind')
 await p.getByText('Sample games from a PGN file').click()
 const file={name:'class.pgn',mimeType:'text/plain',buffer:Buffer.from('[White "Ana"]\n[Black "Ben"]\n\n1. e4 e5 2. Nf3 *')}
 await p.getByLabel('Validation PGN file').setInputFiles(file);await btn('Load next sample (1)').click()
 await expect(p.getByLabel('Recorded reply (optional)')).toHaveCount(0)
 await p.getByLabel('Your judgment before seeing the result').selectOption('allowed mate')
 await btn('Lock judgment and reveal').click();await expect(p.getByText('Cause unconfirmed.').first()).toBeVisible({timeout:20000})
 await p.getByText('Blind validation (1)').click();await p.getByLabel('Validation set').selectOption('sample')
 await expect(p.getByText(/1 scored ·/).first()).toBeVisible()
 await p.getByText('Review disagreements (1)').click()
 await expect(p.getByText('Deep Dive · No supported explanation',{exact:false})).toBeVisible()
 await p.getByText('Position and lines').click()
 await expect(p.getByText('Recorded reply ·',{exact:false}).last()).toBeVisible()
 await p.getByLabel('Validation set').selectOption('manual');
 await expect(p.getByText('Review disagreements (0)')).toBeVisible();
 await expect(p.getByText(/0 scored ·/).first()).toBeVisible()
 await p.getByLabel('Validation PGN file').setInputFiles(file);await expect(p.getByText('0 decisions ready · 1 games skipped')).toBeVisible()
 console.log('PASS disagreement for a locked PGN sample, evidence details and cohort switching')
}finally{await b.close()}
