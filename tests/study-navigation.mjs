import assert from 'node:assert/strict'
import {expect} from '@playwright/test'
import {whiteShare,boardSwipe} from '../src/study-input.ts'

export async function verifyNavigation(browser,base){
  for(const cp of [20,100,300,800]) {
    assert(whiteShare('cp',cp)>50 && whiteShare('cp',cp)<100)
    assert(Math.abs(whiteShare('cp',cp)+whiteShare('cp',-cp)-100)<1e-8)
  }
  assert.equal(whiteShare('cp',0),50)
  assert.equal(whiteShare('mate',3),100)
  assert.equal(whiteShare('mate',-3),0)
  for(const [x,y,time] of [[8,1,20],[80,75,200],[90,0,1000],[0,-90,200]])assert.equal(boardSwipe(x,y,time),undefined)
  const page=await browser.newPage({viewport:{width:390,height:800},hasTouch:true,isMobile:true})
  try{
    await page.addInitScript(()=>{localStorage.quickStartSeen='1';localStorage.newsSeen='70'})
    await page.goto(base)
    const pgn=Array.from({length:42},(_,i)=>'[White "Game '+i+'"]\n[Black "B"]\n\n1. e4 *').join('\n\n')
    await page.getByLabel('Import PGN').setInputFiles({name:'swipe.pgn',mimeType:'text/plain',buffer:Buffer.from(pgn)})
    await page.getByRole('button',{name:'Import games',exact:true}).click()
    await expect(page.getByLabel('Search library')).toBeVisible()
    await page.getByLabel('Search library').fill('Game 39')
    await page.locator('.game-row').filter({hasText:'Game 39 vs B'}).tap()
    const board=page.getByLabel('Chessboard')
    await expect(page.getByRole('heading',{name:'Game 39 vs B'})).toBeVisible()
    const rect=await board.boundingBox()
    const cdp=await page.context().newCDPSession(page)
    async function swipe(dx,dy){
      const x=rect.x+rect.width/2,y=rect.y+rect.height/2
      for(const [type,points] of [['touchStart',[{x,y}]],['touchMove',[{x:x+dx,y:y+dy}]],['touchEnd',[]]])
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
    }
    await swipe(-85,0)
    await expect(page.getByRole('heading',{name:'Game 40 vs B'})).toBeVisible()
    await swipe(85,0)
    await expect(page.getByRole('heading',{name:'Game 39 vs B'})).toBeVisible()
    const first=board.locator('button').first()
    const square=await first.getAttribute('aria-label')
    await swipe(0,85)
    await expect(first).not.toHaveAttribute('aria-label',square)
    await swipe(-75,65)
    await expect(page.getByRole('heading',{name:'Game 39 vs B'})).toBeVisible()
    await board.getByRole('button',{name:'e2 P',exact:true}).tap()
    await board.getByRole('button',{name:'e4',exact:true}).tap()
    await expect(page.getByRole('img',{name:'Black to move'})).toBeVisible()
    await page.getByRole('button',{name:'Stockfish off'}).tap()
    await expect(page.getByRole('meter')).toBeVisible()
    await page.getByRole('button',{name:'Stockfish on'}).tap()
    await expect(page.getByRole('meter')).toHaveCount(0)
  }finally{await page.close()}
  console.log('PASS board swipes, normal move taps, evaluation ranges and engine meter')
}
