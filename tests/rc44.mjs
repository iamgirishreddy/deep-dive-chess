import {createServer} from 'vite'
import {chromium,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Chess} from 'chessops/chess'
import {parseFen,makeFen} from 'chessops/fen'
import {parseUci} from 'chessops/util'
import {makeSan} from 'chessops/san'
import {audit} from '../scripts/audit-blind-trials.mjs'
const pack=JSON.parse(readFileSync('public/packs/mateIn2.json')).map(([id,fen,line])=>{
 const p=Chess.fromSetup(parseFen(fen).unwrap()).unwrap(),[op,first]=line.split(' ')
 p.play(parseUci(op));return {id,fen:makeFen(p.toSetup()),first,san:makeSan(p,parseUci(first))}
})
const server=await createServer({mode:'test-apk',server:{host:'127.0.0.1',port:0},logLevel:'error'});await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const page=await browser.newPage(),url=server.resolvedUrls.local[0]
 await page.route('**/harness',r=>r.fulfill({body:'<html></html>',contentType:'text/html'}));await page.goto(url+'harness')
 const data=await page.evaluate(async pack=>{
  const {verifyShortMate}=await import('/src/short-mate.ts'),{startingPosition,parseUci}=await import('/tests/rc43-modules.ts'),{readGame,analyse}=await import('/src/review-core.ts').then(async a=>({...a,...await import('/src/chess.ts')}))
  const {localEngine}=await import('/src/local-engine.ts'),{sampleGames}=await import('/src/sample-decisions.ts'),{moves,standardUci}=await import('/src/material.ts')
  const confirmed=[],counts={},actual=[],ac=new AbortController(),engine=localEngine(ac.signal)
  try{
   for(const g of pack){
    const game=readGame('[FEN "'+g.fen+'"]\n\n'+g.san+' *'),p=startingPosition(game.headers).unwrap()
    const a={uci:g.first,pv:g.first,mate:2,score:99998},out=verifyShortMate(p,g.first,a,a,a,a)
    if(!out)continue
    confirmed.push(g.id)
    const child=p.clone();child.play(parseUci(g.first))
    if(out.replies!==moves(child).length)throw Error('Missing defence')
    for(const tag of out.tags)counts[tag]=(counts[tag]||0)+1
    if(out.tags.some(tag=>!actual.some(r=>r.tags.includes(tag)))){
     const [row]=await analyse(game,engine,'movetime 120',ac.signal,()=>{},[],true)
     if(row.tactic)actual.push({id:g.id,tags:row.tactic.tags})
    }
    const other=moves(p).map(m=>standardUci(p,m)).find(u=>u!==g.first)
    if(other&&verifyShortMate(p,other,a,{...a,uci:other},a,{...a,uci:other}))throw Error('Equivalent mate counted as missed')
   }
   const game=readGame('1. e4 *'),p=startingPosition(game.headers).unwrap(),a={uci:'e2e4',pv:'e2e4',mate:2,score:99998}
   if(verifyShortMate(p,'e2e4',a,a,a,a))throw Error('False mate accepted')
   const [first]=await analyse(game,engine,'movetime 120',ac.signal,()=>{},[],true)
   if(first.label!=='Opening move'||first.cause)throw Error('Opening judgment')
   if((await sampleGames('1. e4 *','first.pgn',new Set(),new Set())).samples.length)throw Error('First move sampled')
   return {positions:pack.length,confirmed:confirmed.length,counts,actual}
  }finally{engine.close()}
 },pack)
 console.log(JSON.stringify(data));assert.equal(data.confirmed,100)
 for(const tag of ['back-rank mate','sacrificial combination','decoy','deflection','removal of defender','clearance']){
  assert(data.counts[tag]>0&&data.counts[tag]<data.confirmed,tag)
  assert(data.actual.some(e=>e.tags.includes(tag)),tag)
 }
 await page.goto(url);const btn=n=>page.getByRole('button',{name:n,exact:true})
 await btn('App menu').click();await btn('Intelligence Lab').click();await page.getByLabel('Review mode').selectOption('blind')
 const g=JSON.parse(readFileSync('validation/holdout.json')).find(r=>r.san==='Bg5')
 await page.getByLabel('Position (FEN)').fill(g.fen);await page.getByLabel('Played move',{exact:true}).fill('Bg5')
 await page.getByLabel('Your coaching note').fill('The pawn on d4 is hanging.')
 await btn('Lock judgment and reveal').click();await page.getByLabel('Follow-up after seeing the result').fill('Check ...Nxd4.')
 await btn('Save follow-up').click();await expect(page.getByText('Follow-up saved.')).toBeVisible()
 await page.getByText('Saved examples (0)').click();const pending=page.waitForEvent('download')
 await btn('Export examples as JSON').click()
 const file=await pending,exported=JSON.parse(readFileSync(await file.path()))
 const t=exported.blindTrials[0];assert.equal(t.coachNote,'The pawn on d4 is hanging.');assert.equal(t.followups[0].note,'Check ...Nxd4.');assert.equal(t.expected,'written');assert.equal(audit(exported).groups[0].scored,0)
 console.log('PASS written judgment, separate follow-up, JSON export and exclusion from categorical scores')
}finally{await browser.close();await server.close()}
