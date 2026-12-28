import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await browser.newPage({viewport:{width:390,height:820},hasTouch:true,isMobile:true})
 const b=name=>p.getByRole('button',{name,exact:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.env.PROTOTYPE_URL)
 const payload='[White "First"]\n[Black "Study"]\n[SetUp "1"]\n[FEN "7k/8/8/8/8/8/8/R3K3 w - - 0 1"]\n\n1. Rd1 *\n\n[White "Second"]\n[Black "Study"]\n\n1. e4 *'
 await p.getByLabel('Import PGN',{exact:true}).setInputFiles({name:'gesture.pgn',mimeType:'text/plain',buffer:Buffer.from(payload)})
 await p.locator('.game-row').first().click()
 const cdp=await p.context().newCDPSession(p)
 const board=p.getByLabel('Chessboard',{exact:true}),sq=name=>board.getByRole('button',{name,exact:true})
 const point=async l=>{const r=await l.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}}
 async function swipe(a,b,check){
   const A=await point(a),B=await point(b)
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[A]})
   for(let i=1;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:A.x+(B.x-A.x)*i/6,y:A.y+(B.y-A.y)*i/6}]});if(i===3 && check)await check()}
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 await swipe(sq('a1 R'),sq('d1'),async()=>{await expect(p.locator('.drag-preview')).toBeVisible();assert(await board.locator('.legal-dot').count()>2)})
 await expect(sq('d1 R')).toBeVisible();await expect(p.locator('.drag-preview')).toHaveCount(0)
 await swipe(sq('g4'),sq('b4'));await expect(p.locator('.board-title')).toContainText('Second')
 await swipe(sq('b4'),sq('g4'));await expect(p.locator('.board-title')).toContainText('First')
 await b('Next move').click();await b('App menu').click();await b('Challenges').click();await b('Knight’s Tour').click()
 const cells=p.locator('.tour-board button')
 await expect(cells).toHaveCount(64)
 await b('6×6').click();await expect(cells).toHaveCount(36)
 await b('5×5').click();await expect(cells).toHaveCount(25)
 function tour(path){
   if(path.length===25)return path
   const i=path.at(-1),moves=[]
   for(let j=0;j<25;j++)if(!path.includes(j) && Math.abs(i%5-j%5)*Math.abs((i/5|0)-(j/5|0))===2)moves.push(j)
   for(const j of moves){const done=tour([...path,j]);if(done)return done}
 }
 const solution=tour([0])
 for(const i of solution.slice(0,23))await cells.nth(i).click()
 await b('Hint').click();await expect(p.locator('.tour-board [data-hint=true]')).toHaveCount(1)
 await b('Replay').click();await expect(b('Stop replay')).toBeVisible();await b('Stop replay').click()
 for(const i of solution.slice(23))await cells.nth(i).click()
 await expect(p.getByText('Tour complete!',{exact:true})).toBeVisible()
 const rect=await p.locator('.queen-confetti').boundingBox();assert.equal(rect.width,390);assert.equal(rect.height,820)
 const back=()=>p.evaluate(()=>window.dispatchEvent(new Event('deep-dive-back',{cancelable:true})))
 assert.equal(await back(),false);await b('Eight Queens').click()
 const queen=s=>p.locator('.queen-board').getByRole('button',{name:s,exact:true});await queen('a8').click();await queen('a7').click();await expect(p.locator('[data-conflict=true]')).toHaveCount(2)
 await b('Undo').click();await b('Hint').click();await expect(p.locator('[data-hint=true]')).toHaveCount(1)
 for(const s of ['e7','h6','f5','c4','g3','b2','d1'])await queen(s).click()
 await expect(p.getByText('Eight Queens solved!')).toBeVisible();await expect(p.locator('.queen-confetti')).toBeVisible()
 await expect(p.locator('.engine-pane')).toHaveCount(0)
 assert.equal(await back(),false);await expect(b('Eight Queens')).toBeVisible();assert.equal(await back(),false);await expect(b('Eight Queens')).toHaveCount(0);await expect(sq('d1 R')).toBeVisible();assert.equal(await back(),true)
 await b('App menu').click();await expect(b('Analyse game')).toHaveCount(0)
 const links=p.getByRole('dialog').getByRole('link');await expect(links.nth(0)).toHaveText('Download PGNs ↗');await expect(links.nth(1)).toHaveText('Send feedback')
 await b('Import Lichess game').click();const url=p.getByPlaceholder('Paste a Lichess game link')
 await url.fill('https://www.chess.com/game/live/123');await b('Import game').click();await expect(p.getByRole('alert')).toContainText('download the PGN')
 await p.route('https://lichess.org/game/export/abcd1234',r=>r.fulfill({body:'[White "Imported"]\n[Black "Tester"]\n\n1. e4 e5 *'}))
 await url.fill('https://lichess.org/abcd1234');await b('Import game').click();await expect(url).toHaveCount(0)
 for(const theme of ['Light','Dark']){
   await p.evaluate(t=>localStorage.setItem('appTheme',t),theme);await p.reload();await b('Help').click()
   const doc=p.frameLocator('.help-frame');await expect(doc.getByRole('heading',{name:'Board gestures'})).toBeVisible()
   await expect(doc.locator('body')).toHaveCSS('background-color',theme==='Light'?'rgb(242, 245, 248)':'rgb(25, 35, 45)')
   await b('Close').click()
 }
 assert.deepEqual(errors,[])
 console.log('PASS sideways rook with ghost and legal dots, both swipe directions, original Knight’s Tour practice completion, 8 queens hints/conflicts/celebration, nested Back and study restoration')
}finally{await browser.close()}
