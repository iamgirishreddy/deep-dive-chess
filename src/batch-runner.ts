import {openRevision,persistMove,cachedSearch,assessmentConfig,saveAssessment} from './intelligence-db'
import {add,type Evidence} from './insight-summary'
import {publicInsightRow} from './public-insights'
import {playerFocus} from './player-focus'
import {beginJob,beginGame,clearJob,jobProgress,type AnalysisJob} from './analysis-job'
import {localEngine} from './local-engine'
import {library,type GameRow} from './library'
import {readGame} from './chess'
import {db,analyse,type Row} from './review-core'
export interface BatchStatus {message:string;estimate:string;completed:number;running:boolean}
export async function runBatch(jobKey:string,matching:GameRow[],token:AbortController,update:(change:Partial<BatchStatus>)=>void){
  const ids=matching.map(g=>g.id),completedIds:string[]=[],references=new Map<string,string>(),evidence:Evidence[]=[]
  const saveState=(status:string)=>saveAssessment(job!.id,jobKey,ids,[...completedIds],status,playerFocus(evidence),references)
  const timings:{seconds:number;plies:number;saved:boolean}[]=[],started=performance.now()
  let job:AnalysisJob|undefined
  let engine:ReturnType<typeof localEngine>|undefined
  const tell=(message:string)=>update({message})
  const setEstimate=(estimate:string)=>update({estimate})
  async function execute(lock:Lock|null){
   if(!lock)throw Error('Another analysis is running.')
   job=await beginJob(jobKey)
   const store=await db,lib=await library
   if(!await store.get('assessments',job.id))await saveState('running')
   let completed=0,skipped=0
   let remaining=0,measured=0,elapsed=0
   setEstimate('Estimating time on this device…')
   for(const g of matching){
    token.signal.throwIfAborted()
    const pgn=await lib.get('games',g.id)
    if(!pgn)continue
    const game=readGame(pgn),moves=Array.from(game.moves.mainline(),m=>m.san)
    const signature=JSON.stringify([game.headers.get('FEN')||'',moves])
    const cached=await store.get('insightReviews',g.id)
    if(cached?.config===assessmentConfig&&cached.signature===signature)continue
    remaining+=moves.length-(job.gameId===g.id&&job.signature===signature?job.ply:0)
   }
   for(const [i,g] of matching.entries()){
    const gameStart=performance.now()
    token.signal.throwIfAborted()
    const pgn=await lib.get('games',g.id)
    if(!pgn){skipped++;continue}
    const game=readGame(pgn),moves=Array.from(game.moves.mainline(),m=>m.san)
    if(!moves.length){skipped++;continue}
    const signature=JSON.stringify([game.headers.get('FEN')||'',moves])
    const cached=await store.get('insightReviews',g.id)
    const revision=await openRevision(g,pgn,signature)
    references.set(g.id,revision)
    let rows:Row[]
    if(cached?.config===assessmentConfig&&cached.signature===signature)rows=cached.rows
    else{
     const saved=await beginGame(jobKey,job,g.id,signature,i+1,moves.length)
     token.signal.throwIfAborted()
     tell(jobProgress(job,matching.length))
     let restarted=false
     const cache=cachedSearch(()=>({close(){},async search(...args:Parameters<ReturnType<typeof localEngine>['search']>){
      try{return await (engine??=localEngine(token.signal)).search(...args)}
      catch(error){
       if(restarted||token.signal.aborted)throw error
       restarted=true;engine?.close();engine=localEngine(token.signal)
       tell('Restarting Stockfish · '+jobProgress(job!,matching.length))
       return engine.search(...args)
      }
     }}))
     const activeJob=job
     let last=performance.now()
     try{
      rows=await analyse(game,cache,'movetime 120',token.signal,async(result)=>{
       const row=result[result.length-1]
       row.evaluations=cache.ids.splice(0)
       await persistMove(g,revision,result.length,row,row.after!,row.uci!,row.evaluations,{key:jobKey,job:activeJob})
       const now=performance.now();elapsed+=now-last;last=now;measured++;remaining--
       {
        tell(jobProgress(activeJob,matching.length))
        if(measured>=6){
         const mins=Math.max(0,remaining)*elapsed/measured/60000
         setEstimate(mins<0.65?'Estimated time remaining · under a minute':'Estimated time remaining · '+Math.max(1,Math.floor(mins*0.7))+'–'+Math.max(2,Math.ceil(mins*1.5))+' min')
        }
       }
      },saved,true,Infinity,true)
     }catch(e){if(String(e).includes('Illegal move')){skipped++;continue}throw e}
     await store.put('insightReviews',{signature,rows,mode:'Insights',config:assessmentConfig},g.id)
    }
    const selectedName=JSON.parse(JSON.parse(jobKey)[2])[0] as string
    add({},g,rows,g.personalSide||(g.white.toLowerCase()===selectedName.toLowerCase()?'white':'black'),evidence)
    completedIds.push(g.id)
    await saveState('running')
    timings.push({seconds:Math.round((performance.now()-gameStart)/100)/10,plies:moves.length,saved:cached?.config===assessmentConfig&&cached.signature===signature})
    completed++
    update({completed})
   }
   token.signal.throwIfAborted()
   await saveState(skipped?'completed with skipped games':'completed')
   const seconds=Math.round((performance.now()-started)/1000)
   const hist=await store.get('assessments',job.id)
   const visibleEvidence=evidence.map(e=>({...e,row:publicInsightRow(e.row)}))
   if(hist)await store.put('assessments',{...hist,timing:{seconds,games:timings},report:{publicVersion:1,player:JSON.parse(JSON.parse(jobKey)[2])[0],focus:playerFocus(visibleEvidence).map(f=>({title:f.title,advice:f.advice,games:f.games})),examples:visibleEvidence.filter(e=>e.row.cause).map(e=>({san:e.san,reason:e.row.cause,white:e.game.white,black:e.game.black}))}})
   await clearJob(jobKey)
   tell('Finished in '+Math.floor(seconds/60)+'m '+seconds%60+'s · '+completed+' games reviewed'+(skipped?' · skipped '+skipped:''))
   return hist&&!skipped&&completed===matching.length?job.id:undefined
  }
  try{
   return await navigator.locks.request('deep-dive-batch',{ifAvailable:true},execute)
  }catch(e){
   if(job)await saveState(token.signal.aborted?'paused':'interrupted')
   tell(token.signal.aborted?'Paused · '+(job?jobProgress(job,matching.length):'Ready to continue'):(job?.gameId?'Game '+job.gameNumber+' · half-move '+(job.ply+1)+' · ':'')+String(e))
  }finally{engine?.close()}
 }
