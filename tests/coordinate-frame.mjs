import assert from 'node:assert/strict'
import { chromium,expect } from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const p=await browser.newPage({hasTouch:true,viewport:{width:360,height:740}})
 const button=name=>p.getByRole('button',{name,exact:true})
 const menu=async name=>{await button('Board tools').click();await button(name).click()}
 await p.goto(process.env.PROTOTYPE_URL)
 const source='[White "Frame"]\n[Black "Fixture"]\n\n1. e4 {'+'A long variation comment. '.repeat(150)+'} e5 *'
 await p.getByLabel('Import PGN').setInputFiles({name:'Frames.pgn',mimeType:'text/plain',buffer:Buffer.from(source)})
 await p.locator('.game-row').first().click()
 for(const width of [320,390,820,1536]){
  await p.setViewportSize({width,height:width<640?740:900})
  for(const flipped of [false,true]){
   const axes=await p.locator('.axis').allTextContents()
   const ranks=flipped?'12345678':'87654321',files=flipped?'hgfedcba':'abcdefgh'
   assert.deepEqual(axes,[ranks,files,ranks,files])
   const delta=await p.locator('.board').evaluate(board=>{
    const squares=[...board.querySelectorAll('.square')].map(el=>el.getBoundingClientRect())
    return Math.max(...[...board.querySelectorAll('.axis')].flatMap(axis=>[...axis.children].map((label,i)=>{
      const vertical=axis.classList.contains('ranks'),a=label.getBoundingClientRect(),b=squares[vertical?i*8:i]
      return vertical?Math.abs(a.y+a.height/2-b.y-b.height/2):Math.abs(a.x+a.width/2-b.x-b.width/2)
    })))
   })
   assert(delta<1)
   await menu('Flip board')
  }
 }
 await p.setViewportSize({width:360,height:740})
 await p.locator('.study').evaluate(e=>{e.scrollTop=e.scrollHeight})
 const bottom=(await p.locator('.notation-heading').boundingBox()).y+(await p.locator('.notation-heading').boundingBox()).height
 assert(bottom<=(await p.locator('.study').boundingBox()).y)
 await p.locator('.study').evaluate(e=>{e.scrollTop=0});await expect(button('Notation menu')).toBeInViewport()
 for(const style of ['Outside','Inside','Four sides']){
  await menu('Appearance');await p.getByLabel('Board coordinates').selectOption(style);await button('Close').click();await p.reload()
  await expect(p.locator('.axis')).toHaveCount(style==='Inside'?0:style==='Outside'?2:4)
 }
 await button('More lines').click();await button('More lines').click();await button('Stockfish off').click()
 const scores=p.locator('.engine-line strong');await expect(scores).toHaveCount(3)
 const gap=await p.locator('.evaluation').evaluate(e=>{
  const scores=[...e.querySelectorAll('strong')]
  const texts=['+0.24','−10.75','Black mates in 3']
  scores.forEach((score,i)=>score.textContent=texts[i])
  const rects=scores.map(el=>el.nextElementSibling.getBoundingClientRect())
  const range=document.createRange();range.selectNodeContents(scores[2])
  return {aligned:rects.every(r=>Math.abs(r.x-rects[0].x)<1),gap:rects[0].x-range.getBoundingClientRect().right}
 })
 assert(gap.aligned && gap.gap>=0 && gap.gap<=5,JSON.stringify(gap))
 console.log('PASS four-edge alignment, flip, preferences, scrolling heading and phone score columns')
}finally{await browser.close()}
