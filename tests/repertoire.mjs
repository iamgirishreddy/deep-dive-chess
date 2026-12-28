import {Chess} from 'chessops/chess'
import {makeSan} from 'chessops/san'
import {ChildNode,parsePgn,makePgn} from 'chessops/pgn'
import {expect} from '@playwright/test'
export async function verifyRepertoire(browser,base) {
  const game=parsePgn('[White "Wide"]\n[Black "Repertoire"]\n\n*')[0]
  const widths=[10,8,5,3,2,1,1,1]
  let total=0
  function fill(pos,node,depth){
    if(depth===widths.length)return
    const moves=[]
    for(const [from,targets] of pos.allDests())for(const to of targets){
      const move={from,to}
      if(pos.isLegal(move))moves.push(move)
    }
    for(const move of moves.slice(0,widths[depth])){
      const child=new ChildNode({san:makeSan(pos,move)})
      node.children.push(child)
      total++
      const next=pos.clone()
      next.play(move)
      fill(next,child,depth+1)
    }
  }
  fill(Chess.default(),game.moves,0)
  const page=await browser.newPage({viewport:{width:393,height:760},hasTouch:true,isMobile:true})
  await page.addInitScript(()=>{localStorage.quickStartSeen='1';localStorage.newsSeen='84'});await page.goto(base)
  await page.locator('input[type=file]').setInputFiles({name:'wide.pgn',mimeType:'text/plain',buffer:Buffer.from(makePgn(game))})
  await page.locator('.game-row').first().tap()
  await expect(page.getByRole('heading',{name:'Wide vs Repertoire'})).toBeVisible()
  const before=await page.locator('.board').boundingBox()
  await page.getByRole('button',{name:/Library ·/}).tap()
  await page.getByLabel('Search library').fill('Wide')
  await page.setViewportSize({width:393,height:480})
  await page.locator('.game-row').first().tap()
  await page.setViewportSize({width:393,height:760})
  await expect(page.locator('.navigation')).toBeInViewport({ratio:1})
  const after=await page.locator('.board').boundingBox()
  if(Math.abs(after.width-before.width)>1)throw Error('Board width changed after search')
  await page.getByRole('button',{name:'Next move'}).tap()
  await expect(page.locator('.next-choices button')).toHaveCount(10)
  await page.getByRole('button',{name:'Next move'}).tap()
  await page.getByRole('button',{name:'Previous move'}).press('Home')
  const start=performance.now()
  for(let depth=0;depth<5;depth++){
    const fork=page.locator('.fork').nth(depth)
    await fork.locator('.fork-toggle').tap()
    await fork.locator('.fork-options button').last().tap()
  }
  await page.getByRole('button',{name:'Back to fork'}).tap()
  await page.getByRole('button',{name:'Next move'}).tap()
  await expect(page.locator('.notation-entry [aria-current="step"]')).toHaveCount(1)
  await page.evaluate(()=>scrollTo(0,0))
  await expect(page.locator('.navigation')).toBeInViewport({ratio:1})
  console.log('PASS',total,'move nodes, five nested touch choices and branch replay in',Math.round(performance.now()-start),'ms including automation')
  await page.close()
}
