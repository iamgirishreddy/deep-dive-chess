import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {parsePgn,startingPosition} from 'chessops/pgn'
import {makeFen} from 'chessops/fen'
import {parseSan} from 'chessops/san'
const cases=[
 ['black hanging','1. e4 d5 2. exd5 Qxd5 3. Nc3','Qe4+','hanging piece'],
 ['white takes','1. e4 d5 2. exd5 Qxd5 3. Nc3 Qe4+','Nxe4','material win'],
 ['white misses','1. e4 d5 2. exd5 Qxd5 3. Nc3 Qe4+','Be2','missed material win'],
 ['unsafe capture','1. e4 e5 2. Qh5 Nc6','Qxe5+','unsafe capture'],
 ['underdefended queen','[FEN "rnb1kbnr/ppp1p1pp/8/3q1p2/8/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 3"]','Qe4+','avoidable material loss'],
 ['pinned defender','[FEN "4r2k/8/8/8/1b6/2Q5/4N3/4K3 b - - 0 1"]','Bxc3+','material win'],
 ['queen offer','1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6','Nxe5'],
 ['zwischenzug','1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1','Bxf7+'],
 ['unavoidable loss','[FEN "4r1k1/8/Q7/8/8/8/5PPP/4r1K1 w - - 0 1"]','Qf1'],
 ['equivalent mate A','[FEN "7k/5K2/6Q1/8/8/8/8/8 w - - 0 1"]','Qg7#'],
 ['equivalent mate B','[FEN "7k/5K2/6Q1/8/8/8/8/8 w - - 0 1"]','Qh5#'],
 ['quiet opening','1. e4 e5','Nf3']
]
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 const page=await browser.newPage()
 await page.route('**/harness',r=>r.fulfill({body:'<html></html>',contentType:'text/html'}))
 await page.goto(server.resolvedUrls.local[0]+'harness')
 let tp=0,fn=0,tn=0
 for(const [id,line,san,expected] of cases){
   const game=parsePgn(line)[0],p=startingPosition(game.headers).unwrap()
   for(const n of game.moves.mainline())p.play(parseSan(p,n.san))
   assert(parseSan(p,san),id)
   const fen=makeFen(p.toSetup())
   const result=await page.evaluate(async({id,fen,san})=>{
    const {library}=await import('/src/library.ts'),{db,assessmentConfig}=await import('/src/intelligence-db.ts')
    const {runBatch}=await import('/src/batch-runner.ts')
    const g={id,source:'fixtures',white:'White',black:'Black',personalSide:fen.split(' ')[1]==='w'?'white':'black',event:'test',result:'*',terms:[]}
    const d=await db,lib=await library;await lib.put('games','[SetUp "1"]\n[FEN "'+fen+'"]\n\n'+san+' *',id);await lib.put('catalog',g)
    let message
    await runBatch(JSON.stringify(['test','test',JSON.stringify(['White',[id]]),assessmentConfig]),[g],new AbortController(),s=>{message=s.message||message})
    const row=(await d.get('insightReviews',id))?.rows[0];if(!row)throw Error(message)
    for(const f of await d.getAllFromIndex('findings','game',id)){
     const [m]=await d.getAllFromIndex('moves','move',f.moveId)
     if(m.fen!==fen||m.number!==Number(fen.split(' ')[5]))throw Error('Incorrect linked position')
    }
    if(id==='queen offer'&&row.tactic?.outcome==='missed')throw Error('Sound offer classified as a tactical failure')
    return {kind:row.material?.kind,decision:row.material?.decision,reason:row.material?.reason}
   },{id,fen,san})
   console.log(id,JSON.stringify(result))
   if(result.decision==='supported'){assert.equal(result.kind,expected,id);tp++}else if(expected)fn++;else tn++
 }
 assert(tp>=3)
 console.log({cases:cases.length,tp,fn,tn,fp:0})
}finally{await browser.close();await server.close()}
