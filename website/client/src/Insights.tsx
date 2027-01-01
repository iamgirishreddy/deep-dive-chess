import {betaNotice,publicInsightRow} from './public-insights'
import {assessmentConfig,indexSavedReview} from './intelligence-db'
import './insights.css'
import {eligibleGames} from './eligible-games'
import {playerFocus} from './player-focus'
import {startBatch,pauseBatch,subscribeBatch,activeBatch,clearBatchStatus} from './batch-control'
import {notation} from './engine'
import {clearJob,jobProgress,type AnalysisJob} from './analysis-job'
import {useEffect,useState,useRef} from 'react'
import {fileGames,library,type ImportBatch,type GameRow} from './library'
import {readGame} from './chess'
import {db,analyse,phase,ending,type Row,accuracy} from './review-core'
import {add,type Stats,type Evidence} from './insight-summary'
export function Insights({collection,example}:{collection:string;example:(row:GameRow,ply:number)=>void}){
 const [games,setGames]=useState<Awaited<ReturnType<typeof eligibleGames>>>([]),[names,setNames]=useState<string[]>([]),[name,choose]=useState('')
 const [report,setReport]=useState<Stats>({}),[busy,setBusy]=useState(false),[message,tell]=useState(''),[done,count]=useState(0)
 const [tab,setTab]=useState('Overview'),[reading,setReading]=useState(false),[evidencePhase,setEvidencePhase]=useState('All phases')
 const [paused,setPaused]=useState(false)
 const [focus,setFocus]=useState<ReturnType<typeof playerFocus>>([])
 const [showQuick,setShowQuick]=useState(()=>localStorage.getItem('insights-quick-overview')!=='hidden')
 const [timing,setTiming]=useState<{seconds:number;games:{seconds:number;plies:number;saved:boolean}[]}>()
 const [legacy,setLegacy]=useState(0)
 const [estimate,setEstimate]=useState('')
 const [runningCount,setRunningCount]=useState(0)
 const [refresh,setRefresh]=useState(0)
 const latestCount=useRef(-1)
 const [batch,setBatch]=useState<ImportBatch>(),[scope,setScope]=useState<'import'|'file'|'profile'>(()=>{const saved=localStorage.getItem('analysis-scope:'+collection);return saved==='file'||saved==='profile'?saved:'import'})
 const [loadedScope,setLoadedScope]=useState<string>()
 const [profileTotal,setProfileTotal]=useState(0)
 useEffect(()=>{let live=true
  async function load(){
   const [folder,file]=JSON.parse(collection),store=await library
   const saved=await store.get('importBatches',collection)
   const rows=await eligibleGames(collection,scope)
   const total=await store.countFromIndex('catalog','folder',folder)
   if(!live)return
   const counts=new Map<string,number>()
   for(const row of rows)for(const n of [row.white,row.black])if(n!=='?')counts.set(n,(counts.get(n)||0)+1)
   const sorted=[...counts.keys()].sort((a,b)=>counts.get(b)!-counts.get(a)!)
   setLoadedScope(scope);setBatch(saved);setProfileTotal(total);setGames(rows);setNames(sorted);choose(sorted.find(n=>n===localStorage.getItem('analysis-player:'+collection))||sorted[0]||'')
  }
  void load().catch(e=>live&&tell(String(e)))
  return ()=>{live=false}
 },[collection,scope])
 const personal=games.some(g=>!!g.personalSide)
 const exclusionKey='excluded:'+(batch&&scope==='import'?batch.id:scope==='profile'?'profile:'+JSON.parse(collection)[0]:collection)
 const [exclusions,setExclusions]=useState<Record<string,string[]>>({})
 let omitted:string[]=exclusions[exclusionKey]||[]
 if(!exclusions[exclusionKey]){try{omitted=JSON.parse(localStorage.getItem(exclusionKey)||'[]')}catch{}}
 const candidates=personal?games:games.filter(g=>[g.white.toLowerCase(),g.black.toLowerCase()].includes(name.toLowerCase()))
 const [limit,setLimit]=useState(Number(localStorage.getItem('review-limit:'+exclusionKey))===50?50:10)
 const eligible=candidates.filter(g=>!omitted.includes(g.id))
 const matching=eligible.slice(0,limit)
 const selectedIds=new Set(matching.map(g=>g.id))
 function toggleGame(id:string){
  const next=selectedIds.has(id)?matching.filter(g=>g.id!==id).map(g=>g.id):[...selectedIds,id]
  if(next.length>limit)return
  const selected=new Set(next)
  const excluded=candidates.filter(g=>!selected.has(g.id)).map(g=>g.id)
  setExclusions({...exclusions,[exclusionKey]:excluded});localStorage.setItem(exclusionKey,JSON.stringify(excluded))
 }
 const selectionKey=JSON.stringify([name,matching.map(g=>g.id)])
 const jobKey=JSON.stringify([collection,exclusionKey,selectionKey,assessmentConfig])
 useEffect(()=>{
  let live=true;setReading(true)
  async function restore(){
   const checkedMoves:Evidence[]=[],stats:Stats={},store=await db,lib=await library;let ready=0,older=0
   for(const g of matching){
    if(!live)return
    const current=await store.get('insightReviews',g.id);const cached=current??await store.get('reviews',g.id);if(!cached)continue
    const pgn=await lib.get('games',g.id);if(!pgn)continue
    const game=readGame(pgn)
    if((!cached.config&&cached.insightsVersion!==3)||cached.signature!==JSON.stringify([game.headers.get('FEN')||'',Array.from(game.moves.mainline(),m=>m.san)]))continue
    if(!cached.config)await indexSavedReview(g,pgn,cached)
    add(stats,g,(cached.rows as Row[]).map(publicInsightRow),sideOf(g),checkedMoves);ready++;if(cached.config!==assessmentConfig)older++
   }
   const job:AnalysisJob|undefined=await store.get('jobs',jobKey)
   const past=await store.getAllFromIndex('assessments','selection',jobKey)
   if(live){setTiming(past.sort((a,b)=>b.updated-a.updated)[0]?.timing);const state=activeBatch(jobKey);setBusy(!!state?.running);setPaused(!!job&&!state?.running);tell(state?.message||(job?'Paused · '+jobProgress(job,matching.length):''));setEstimate(state?.estimate||'');setFocus(playerFocus(checkedMoves));setReport(stats);count(ready);setLegacy(older);setReading(false)}
  }
  void restore().catch(e=>{if(live){setReading(false);tell(String(e))}})
  return ()=>{live=false}
 },[jobKey,refresh])
 useEffect(()=>{
  latestCount.current=-1;setRunningCount(0)
  return subscribeBatch(jobKey,state=>{
   setRunningCount(state.completed);setBusy(state.running);tell(state.message);setEstimate(state.estimate)
   if(state.completed!==latestCount.current||!state.running){
    latestCount.current=state.completed;setRefresh(n=>n+1)
   }
  })
 },[jobKey])
 function sideOf(g:GameRow){return g.personalSide||(g.white.toLowerCase()===name.toLowerCase()?'white':'black')}
 async function run(){
  try{await startBatch(jobKey,matching,done)}catch(e){tell(String(e))}
 }
 async function cancel(){
  if(busy)return
  setReading(true)
  try{await navigator.locks.request('deep-dive-batch',{ifAvailable:true},async lock=>{
   if(!lock)throw Error('Analysis is open in another window.')
   await clearJob(jobKey,true);clearBatchStatus(jobKey);setPaused(false);tell('Cancelled · completed game reviews kept')
  })}catch(e){tell(String(e))}finally{setReading(false)}
 }
 const displayedCount=busy?Math.min(matching.length,Math.max(done,runningCount)):done
 const stages=['Opening','Middlegame','Endgame'].filter(k=>report[k])
 const priority=stages.filter(k=>report[k].errorGames.size>=3&&report[k].moves>=10).sort((a,b)=>{
   const x=report[a],y=report[b]
   return y.errorGames.size-x.errorGames.size||y.lostEdgeGames.size-x.lostEdgeGames.size||y.errors/y.moves-x.errors/x.moves
 })[0]
 const strength=stages.filter(k=>report[k].games.size>=3&&report[k].moves>=10&&report[k].n&&report[k].sum/report[k].n>=85).sort((a,b)=>report[b].sum/report[b].n-report[a].sum/report[a].n)[0]
 const outcomes={Wins:0,Draws:0,Losses:0}
 for(const game of games){
   if(game.result==='1/2-1/2')outcomes.Draws++
   else if(['1-0','0-1'].includes(game.result))outcomes[(game.result==='1-0')===(sideOf(game)==='white')?'Wins':'Losses']++
 }
 const known=outcomes.Wins+outcomes.Draws+outcomes.Losses
 const allEvidence=stages.flatMap(k=>report[k].evidence)
 const evidence=allEvidence.filter(e=>evidencePhase==='All phases'||e.phase===evidencePhase)
 function evidenceLink(e:Evidence){
  const r=e.row
  return <div key={e.game.id+':'+e.ply}><button className="evidence-item" disabled={busy} onClick={()=>example(e.game,e.ply)}><span><b>{e.game.white} – {e.game.black}</b><small>{e.phase} · {e.label}</small></span><strong>{e.san} ›</strong></button>
   {r.checked&&<details><summary>{r.material?.decision==='supported'?r.material.kind:r.cause?(r.investigation?.findings.some(f=>f.kind==='missed mate'&&f.decision==='supported')?'Missed immediate mate':'Verified mate threat'):'Engine comparison · cause unconfirmed'}</summary>
   {r.cause?<p>{r.cause}</p>:<p>The engine found a difference between these moves. The board checks have yet to establish a cause.</p>}{r.investigation?.findings.filter(f=>f.decision==='rejected').map(f=><p key={f.kind}>{f.evidence}</p>)}<p>Played line · {notation(r.fen,r.played.pv)}</p><p>Alternative · {notation(r.fen,r.best.pv)}</p></details>}</div>
 }
 function breakdown(title:string,keys:string[]){
   const present=keys.filter(k=>report[k]);if(!present.length)return null
   return <details className="breakdown"><summary>{title}</summary>{present.map(k=><p key={k}><b>{k}</b><span>{report[k].errors} serious errors / {report[k].moves} moves · {report[k].games.size} games</span></p>)}</details>
 }
 const lead=focus[0]
 const quickFinding=lead&&({
   'hanging piece':'A piece could be taken without an immediate recapture',
   'unsafe capture':'A capture allowed a larger loss',
   'avoidable material loss':'An exchange lost material',
   'missed material win':'A profitable capture was available',
   'allowed mate':'Your opponent had an avoidable mate in one',
   'missed mate':'You had a mate in one available and played another move',
   advantage:'The played line gave up a clear advantage',
   defence:'A near-even position became worse after your move',
   comparison:'A deeper search confirmed a turning point; its cause is open',
 }[lead.kind])
 const [folder,file]=JSON.parse(collection)
 const player=personal?folder.replace('Personal games · ',''):name
 const showEvidence=(stage:string)=>{setEvidencePhase(stage);setTab('Evidence')}
 return <div className="insight-dash">
 <header className="report-title"><div><h2>Deep Dive Insights · Beta</h2><p>{betaNotice}</p><p>{[player,batch&&scope==='import'?'Latest import':scope==='profile'?'Entire profile':file.replace(/\.pgn$/i,'')].filter(Boolean).join('  /  ')}</p></div></header>
 <section className="report-card quick-live" aria-label="Quick overview">
 <div className="quick-title"><h3>Quick overview</h3><button aria-expanded={showQuick} aria-controls="quick-report" onClick={()=>{setShowQuick(!showQuick);localStorage.setItem('insights-quick-overview',showQuick?'hidden':'visible')}}>{showQuick?'Hide overview':'Show overview'}</button></div>
 {showQuick&&<div id="quick-report"><strong>{displayedCount} / {matching.length} games reviewed</strong>
 <progress aria-label="Assessment progress" value={displayedCount} max={Math.max(1,matching.length)}/>
 <p>{busy?(estimate||'Estimating time on this device…'):paused?'Assessment paused':done===matching.length&&done?'Assessment complete':done?'Partial assessment':'Ready to analyse'}</p>
 {legacy>0&&<small>{legacy} earlier reviews included. Refresh to check piece safety.</small>}
 <h4>{done&&done<matching.length?'Preliminary findings':done?'Findings from this selection':'Your personal coaching report'}</h4>
 <p>{lead?quickFinding+' in '+lead.games+' of '+done+' reviewed games.':done?'The completed reviews have not established a specific coaching focus yet.':'Findings will appear as games finish.'}</p>
 {busy&&<small>You can return to the board while your games are reviewed.</small>}</div>}</section>
 <div className="stat-strip"><div><strong>{games.length}</strong><span>Overview games</span></div><div><strong>{known?Math.round(100*outcomes.Wins/known)+'%':'—'}</strong><span>Win rate</span></div><div><strong>{displayedCount}<small> / {matching.length}</small></strong><span>Reviewed</span></div></div>
 {batch&&scope==='import'&&<div><strong>{batch.requested} requested · {batch.found} eligible found · {batch.ids.length} imported or matched</strong><p>{batch.added} newly added · {batch.ids.length-batch.added} already saved · {profileTotal} in profile</p></div>}
 <label>Deep review<select aria-label="Deep review" disabled={busy||paused} value={limit} onChange={e=>{setLimit(+e.target.value);localStorage.setItem('review-limit:'+exclusionKey,e.target.value)}}><option value="10">Latest 10 eligible games</option><option value="50">Up to 50 eligible games</option></select></label>
 <div className="report-controls">{personal&&<details><summary>Analysis collection</summary><select aria-label="Analysis collection" disabled={busy||reading} value={!batch&&scope==='import'?'file':scope} onChange={e=>{localStorage.setItem('analysis-scope:'+collection,e.target.value);setScope(e.target.value as typeof scope)}}>{batch&&<option value="import">Latest import</option>}<option value="file">Current PGN file</option><option value="profile">Entire profile</option></select></details>}{!personal&&<label>Player <select value={name} disabled={busy} onChange={e=>{localStorage.setItem('analysis-player:'+collection,e.target.value);choose(e.target.value)}}>{names.map(n=><option key={n}>{n}</option>)}</select></label>}
 {candidates.length>limit&&<p>{candidates.length} games available · {matching.length} selected for Insights. To swap games, deselect one first.</p>}
 <details><summary>Choose games</summary><div className="include-list">{candidates.map(g=><label key={g.id}><input type="checkbox" disabled={busy||(!selectedIds.has(g.id)&&matching.length>=limit)} checked={selectedIds.has(g.id)} onChange={()=>toggleGame(g.id)}/>{g.white} – {g.black}</label>)}</div></details>
 <button className="run-analysis" disabled={matching.length<10||(reading&&!busy)||loadedScope!==scope} onClick={()=>busy?pauseBatch(jobKey):void run()}>{busy?'Pause analysis':reading?'Loading reviews…':paused?'Resume analysis':done===matching.length&&done?'Refresh report':done?'Analyse remaining games':'Analyse '+matching.length+' games'}</button>{paused&&!busy&&<button disabled={reading} onClick={()=>void cancel()}>Cancel remaining analysis</button>}</div>
 {busy&&!showQuick&&<><progress aria-label="Games reviewed" value={displayedCount} max={matching.length}/><small>{estimate}</small></>}
 {message&&<small role="status">{message}</small>}
 {timing&&!busy&&<details><summary>Analysis timing · {timing.seconds}s</summary><p>Elapsed time for the last run. Resuming or reusing saved evaluations can shorten it.</p>{timing.games.map((g,i)=><p key={i}>Game {i+1} · {g.plies} half-moves · {g.seconds}s{g.saved?' · saved review':''}</p>)}</details>}
 <nav aria-label="Insights views">{['Overview','Breakdown','Evidence'].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>setTab(t)}>{t}</button>)}</nav>
 {tab==='Overview'?<div className="report-grid"><article className="coach-panel"><h3>Positions to review</h3>{lead?<><small className="focus-sample">{done<matching.length?'Preliminary · ':''}{done} of {matching.length} games reviewed</small>
 <h4>{lead.title}</h4><p>{lead.recurring?'Repeated across '+lead.games+' reviewed games.':lead.games+' reviewed '+(lead.games===1?'game contains':'games contain')+' an example.'}</p>
 <p>{lead.advice}</p>{lead.examples.slice(0,3).map(e=><section className="focus-example" key={e.game.id}>
 <small>{e.phase} · {e.game.white} – {e.game.black}</small><b>{e.san}</b>
 <p>{e.row.cause?e.row.cause:lead.kind==='advantage'?'The alternative kept a clear advantage in the engine comparison. Your move gave up most or all of that edge.':lead.kind==='defence'?'The alternative kept the evaluation near even. After your move, the engine favoured your opponent.':'The deeper comparison confirmed a drop. Its cause remains open.'}</p>
 <details><summary>Compare the two lines</summary><p>Your move · {notation(e.row.fen,e.row.played.pv)}</p><p>Alternative · {notation(e.row.fen,e.row.best.pv)}</p></details>
 <button onClick={()=>example(e.game,e.ply)}>Open position before {e.san}</button></section>)}
 {focus.filter(f=>f!==lead&&f.kind!=='comparison').map(f=><details className="practice-cue" key={f.kind}><summary>{f.title} · {f.games} {f.games===1?'game':'games'}</summary>
 <p>{f.advice}</p><p>{f.examples[0].row.cause||'The engine comparison shows a change in the evaluation. The cause remains open.'}</p>
 <button onClick={()=>example(f.examples[0].game,f.examples[0].ply)}>Open {f.examples[0].san} · {f.examples[0].game.white} – {f.examples[0].game.black}</button></details>)}</>:<><h4>{!done?'Review your games':priority?'Recurring evaluation drops in the '+priority.toLowerCase():'A pattern is still taking shape'}</h4>
 <p>{!done?'Analyse your selection to find repeated mistakes and see the moves behind them. Completed game reviews are saved on this device.':priority?'Mistakes or blunders appeared in '+report[priority].errorGames.size+' of the '+report[priority].games.size+' reviewed games that reached this phase.':'The reviewed games have not yet shown a phase with serious errors across at least three games and ten reviewed moves.'}</p>
 {priority&&<><p>Open the compared lines to see what changed in each position.</p><button onClick={()=>showEvidence(priority)}>See supporting moves →</button></>}
 </>}{strength&&<div className="strength"><b>Highest phase accuracy in this sample</b><p>Your {strength.toLowerCase()} moves averaged {(report[strength].sum/report[strength].n).toFixed(1)}% phase accuracy across {report[strength].n} games.</p></div>}</article>
 <article className="report-card"><h3>Game results</h3>{known>0?<><div className="result-bar" aria-hidden>{Object.entries(outcomes).map(([k,n])=>n>0&&<i key={k} data-outcome={k} style={{width:(100*n/known)+'%'}}/>)}</div><div className="result-labels">{Object.entries(outcomes).map(([k,n])=><span key={k}><i data-outcome={k}/>{k} <b>{n}</b></span>)}</div><p>You won {outcomes.Wins} of {known} games with a recorded result.{known<matching.length?' '+(matching.length-known)+' have no recorded result.':''}</p></>:<p>No game results recorded in this selection.</p>}</article></div>:
 tab==='Breakdown'?<article className="report-card"><h3>Accuracy by game phase</h3>{stages.length?<><p>Each game contributes one accuracy score for each phase you played.</p>{stages.map(k=>{const s=report[k],v=s.sum/s.n;return <div className="phase-row" key={k}><div><b>{k}</b><strong>{v.toFixed(1)}%</strong></div><div className="phase-track"><i style={{width:v+'%'}}/></div><small>{s.n} games · {s.moves} moves · {s.errors} mistakes or blunders</small></div>})}
 {breakdown('Endgames reached',['Pawn ending','Rook ending','Minor-piece ending','Queen ending','Mixed-piece ending'])}
 {breakdown('Piece moved when the error occurred',['Pawn','Knight','Bishop','Rook','Queen','King'])}</>:<p>Run analysis to see the phases you reached.</p>}</article>:
 <article className="report-card"><h3>Evidence from your games</h3><label>Phase <select value={evidencePhase} onChange={e=>setEvidencePhase(e.target.value)}>{['All phases','Opening','Middlegame','Endgame'].map(k=><option key={k}>{k}</option>)}</select></label>
 <p>{evidence.length?'One example per affected game and phase. Open a move to see the position before you played it.':done?'No flagged examples for this phase in the reviewed games.':'Examples appear after analysis.'}</p>{evidence.map(evidenceLink)}</article>}
 </div>
}
