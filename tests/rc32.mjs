import {chromium,expect} from '@playwright/test'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await b.newPage(),btn=name=>p.getByRole('button',{name,exact:true}),label=n=>n==='Played move'?p.getByRole('textbox',{name:n,exact:true}):p.getByLabel(n)
 async function open(){await btn('App menu').click();await btn('Intelligence Lab').click()}
 await p.goto('http://127.0.0.1:4326');await open()
 await label('Played move').fill('e4');await btn('Investigate move').click()
 await expect(label('Coach assessment')).toBeVisible()
 await label('Review mode').selectOption('blind');await label('Your judgment before seeing the result').selectOption('none');await btn('Lock judgment and reveal').click()
 await expect(p.getByText(/previously inspected/)).toBeVisible()
 await label('Position (FEN)').fill('rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2')
 await label('Played move').fill('g4');await label('Your judgment before seeing the result').selectOption('allowed mate')
 await btn('Lock judgment and reveal').click()
 await expect(p.getByText(/g4 allowed Qh4#.*available/).first()).toBeVisible({timeout:20000})
 await p.getByText('Blind validation (1)').click();await expect(p.getByText(/Precision 1\/1.*Recall 1\/1/)).toBeVisible()
 await expect(label('Your judgment before seeing the result')).toBeDisabled();await label('Played move').fill('g4!');await label('Played move').fill('g4');await label('Your judgment before seeing the result').selectOption('none');await btn('Lock judgment and reveal').click();await expect(p.getByText(/already has a locked judgment/)).toBeVisible()
 await p.reload();await open();await p.getByText('Blind validation (1)').click();await btn('g4 · allowed mate · Recorded').click()
 await expect(label('Your judgment before seeing the result')).toHaveValue('allowed mate')
 console.log('PASS exposure guard, first prediction, locked label, precision and recall denominators, reload and reopen')
}finally{await b.close()}
