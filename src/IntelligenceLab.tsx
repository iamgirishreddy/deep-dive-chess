import {geometry} from './tactical'
import {makeSquare} from 'chessops/util'
import {sampleGames,type Sample} from './sample-decisions'
import {useEffect,useRef,useState} from 'react'
import {labDb as store,recordExposure,addFollowup,lockTrial,finishTrial,detectors,type Trial,type Expected} from './blind-review'
import {scoreTrials,supportedPrediction} from './validation-metrics'
import {makeFen} from 'chessops/fen'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {makeSan,parseSan} from 'chessops/san'
import {ChildNode,parsePgn} from 'chessops/pgn'
import {boardCells,positionAt,readGame} from './chess'
import {analyse,type Row} from './review-core'
import {investigate} from './decision-evidence'
import {localEngine} from './local-engine'
import {notation} from './engine'
import {isAndroid,saveAndroid} from './android'


const grades=['Correct','Partially correct','Incorrect','Insufficient evidence']
type Example={row:Row;reply:string;grade:string;expected:string;note:string;updated:string;schema:1}
function key(row:Row,reply:string){return JSON.stringify([row.fen,row.san,reply,1])}
export function IntelligenceLab({initial,move,reply}:{initial:string;move:string;reply:string}){
 const [fen,F]=useState(initial),[san,S]=useState(move),[next,N]=useState(reply)
 const [pgn,P]=useState(''),[ply,Y]=useState(1)
 const [row,R]=useState<Row>(),[grade,G]=useState(''),[note,T]=useState(''),[msg,M]=useState('')
 const [coachNote,setCoachNote]=useState('')
 const [expected,X]=useState('')
 const [examples,E]=useState<Example[]>([]),[busy,B]=useState(false)
 const [blind,setBlind]=useState(false),[prediction,predict]=useState<Expected|''>(''),[trials,setTrials]=useState<Trial[]>([])
 const [scoreGroup,setScoreGroup]=useState('all')
 const [queue,setQueue]=useState<Sample[]>([]),[sample,setSample]=useState<Sample>(),[sampling,setSampling]=useState(false)
 async function importSample(file:File){
  setSampling(true)
  try{
   if(file.size>4*1024*1024)throw Error('Choose a PGN under 4 MB for the Lab.')
   const db=await store
   const seen=new Set([...(await db.getAllKeys('exposures')),...(await db.getAllKeys('trials'))])
   const previous=await db.getAll('trials')
   const used=new Set(previous.flatMap(t=>t.source?[t.source.gameKey]:[]))
   const result=await sampleGames(await file.text(),file.name,seen,used)
   setQueue(result.samples);M(result.samples.length+' decisions ready · '+result.skipped+' games skipped')
  }catch(e){M(String(e))}finally{setSampling(false)}
 }
 function draw(){
  const [first,...rest]=queue;if(!first)return
  clear();setQueue(rest);setSample(first);F(first.fen);S(first.san);N(first.reply);predict('')
 }
 const token=useRef<AbortController|null>(null)
 const pos=parseFen(fen.trim()).chain(s=>Chess.fromSetup(s))
 async function reload(){const db=await store;E(await db.getAll('examples'));setTrials(await db.getAll('trials'))}
 useEffect(()=>{void reload().catch(e=>M(String(e)));return ()=>token.current?.abort()},[])
 function clear(){setCoachNote('');setSample(undefined);R(undefined);G('');X('');T('');M('')}
 function loadPgn(){
  try{
   const games=parsePgn(pgn);if(games.length!==1||!Number.isInteger(ply)||ply<1||ply>Array.from(games[0].moves.mainline()).length)throw Error('Choose one game and a half-move within its main line.')
   const at=positionAt(games[0],Array(ply-1).fill(0));if(at.blocked)throw Error('Illegal move in the main line.')
   const node=at.node.children[0];clear();F(at.fen);S(node.data.san);N(node.children[0]?.data.san||'')
  }catch(e){M(String(e))}
 }
 async function run(){
  if(token.current)return
  R(undefined);G('');X('');T('');M('');const controller=new AbortController();token.current=controller;B(true)
  let engine:ReturnType<typeof localEngine>|undefined
  try{
   const board=Chess.fromSetup(parseFen(fen.trim()).unwrap()).unwrap()
   const played=parseSan(board,san.trim());if(!played)throw Error('Enter a legal played move in standard notation.')
   const after=board.clone();after.play(played)
   const response=next.trim()?parseSan(after,next.trim()):undefined
   if(next.trim()&&!response)throw Error('The recorded reply is illegal.')
   const actualReply=response?makeSan(after,response):''
   const canonical=makeFen(board.toSetup())
   if(blind){
    if(!prediction&&!coachNote.trim())throw Error('Write your judgment or choose a category first.')
    const trial=await lockTrial({fen:canonical,san:makeSan(board,played),reply:actualReply,expected:prediction||'written',coachNote:coachNote.trim(),locked:new Date().toISOString(),engine:'SF19 Lite RC44',source:sample?.source})
    await reload()
    if(trial.result){R(trial.result);return}
    if(trial.engine!=='SF19 Lite RC44')throw Error('This unfinished judgment belongs to an earlier version. Choose a fresh position.')
   }else await recordExposure(canonical)
   const game=readGame('*');game.headers.set('FEN',fen.trim())
   const node=new ChildNode({san:makeSan(board,played)});game.moves.children.push(node);if(response)node.children.push(new ChildNode({san:actualReply}))
   engine=localEngine(controller.signal)
   const [result]=await analyse(game,engine,'movetime 120',controller.signal,()=>{},[],true,1)
   if(result.material?.decision==='supported'&&['material win','missed material win'].includes(result.material.kind)){
    const previous=sample?.source.previousCapture
    if(previous===undefined||(previous!==null&&makeSquare(previous)===result.material.capture.square)){
     result.material={...result.material,decision:'insufficient',reason:previous===undefined?'The preceding move is unknown. This capture could be a recapture.':'The preceding capture on this square may account for the gain.'}
     result.cause=undefined
    }
   }
   result.investigation??=investigate(board,played,result.best.uci,false,actualReply)
   if(!controller.signal.aborted){const completed=blind?await finishTrial(canonical,result):result;R(completed);N(actualReply);if(blind)await reload()}
  }catch(e){if(!controller.signal.aborted)M(String(e))}
  finally{engine?.close();token.current=null;B(false)}
 }
 async function save(){
  if(!row||!grade)return
  try{await (await store).put('examples',{row,grade,expected,note,reply:next,updated:new Date().toISOString(),schema:1},key(row,next));await reload();M('Coach review saved on this device.')}catch(e){M(String(e))}
 }
 async function exportData(){
  try{
   const blob=new Blob([JSON.stringify({schema:1,engine:'Stockfish 19 Lite',examples,blindTrials:trials},null,2)],{type:'application/json'})
   if(isAndroid)await saveAndroid('deep-dive-coach-examples.json',blob)
   else{const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='deep-dive-coach-examples.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}
  }catch(e){M(String(e))}
 }
 const selectedTrials=trials.filter(t=>scoreGroup==='all'||(scoreGroup==='sample')===!!t.source)
 const disagreements=selectedTrials.filter(t=>t.result&&t.expected!=='unsure'&&t.expected!=='written'&&t.expected!==(supportedPrediction(t)??'none'))
 const tree=row?.investigation
 return <div className="coach-lab"><p>Material and tactical motif labels are experimental. Immediate mate findings can be checked against the legal moves shown below.</p><fieldset disabled={busy||sampling}><label>Review mode<select value={blind?'blind':'inspect'} onChange={e=>{setBlind(e.target.value==='blind');predict('');clear()}}><option value="inspect">Inspect explanation</option><option value="blind">Blind coach label</option></select></label>{blind&&<details><summary>Sample games from a PGN file</summary><p>One decision per eligible main line, up to 50. Selection uses the moves, before any engine search.</p><label>Validation PGN file<input type="file" accept=".pgn,text/plain" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void importSample(file)}}/></label><button disabled={!queue.length||!!(sample&&!row)} onClick={draw}>Load next sample ({queue.length})</button></details>}
 {sample&&<p>{sample.source.players} · half-move {sample.source.ply}</p>}<label>Position (FEN)<textarea value={fen} onChange={e=>{clear();F(e.target.value);N('')}}/></label>
 <details><summary>Load a position from PGN</summary><label>Game PGN<textarea value={pgn} onChange={e=>P(e.target.value)}/></label><label>Half-move to inspect<input type="number" min="1" value={ply} onChange={e=>Y(Number(e.target.value))}/></label><button onClick={loadPgn}>Load move</button></details>
 {pos.isOk&&<div className="lab-diagram" aria-label="Position before played move">{boardCells(pos.value).map((c,i)=><span key={i} data-dark={(i%8+Math.floor(i/8))%2}>{c!=='.'&&<img alt={c} src={'pieces/'+(c===c.toUpperCase()?'w':'b')+c.toUpperCase()+'.svg'}/>}</span>)}</div>}
 <label>Played move<input value={san} onChange={e=>{clear();S(e.target.value);N('')}}/></label>{(!blind||!sample||row)&&<label>Recorded reply (optional)<input value={next} onChange={e=>{clear();N(e.target.value)}}/></label>}
 {pos.isOk&&<p>{pos.value.turn==='white'?'White':'Black'} to move · Move {pos.value.fullmoves}</p>}
 {blind&&<label>Your coaching note<textarea disabled={!!row} value={coachNote} onChange={e=>setCoachNote(e.target.value)} placeholder="Which piece or pawn is at risk? What reply shows it?"/></label>}
 {blind&&<label>Your judgment before seeing the result<select disabled={!!row} value={prediction} onChange={e=>predict(e.target.value as Expected)}><option value="">Optional category</option><option value="written" hidden>Written judgment</option><option value="none">No supported explanation</option>{detectors.slice(2).map(d=><option key={d} value={d}>{d}</option>)}<option value="missed mate">Missed immediate mate</option><option value="allowed mate">Allowed immediate mate</option><option value="unsure">Unsure</option></select></label>}
 <button disabled={blind&&((!prediction&&!coachNote.trim())||!!row)} onClick={()=>void run()}>{blind?'Lock judgment and reveal':'Investigate move'}</button></fieldset>
 {busy&&<p>Checking the position…</p>}
 {row&&tree&&<section><h3>{row.label} · {row.san}</h3><p>{row.cause||'Cause unconfirmed.'}</p>
 <p>Played line · {notation(row.fen,row.played.pv)}</p><p>Engine alternative · {notation(row.fen,row.best.pv)}</p>
 <details><summary>Investigation details</summary><p>{row.material&&<><b>{row.material.kind} · {row.material.decision}</b><br/>{row.material.reason}</>}</p><p>{geometry(Chess.fromSetup(parseFen(row.fen).unwrap()).unwrap(),row.uci||'').map(f=>f.kind+' on '+makeSquare(f.actor)).join(', ')||'No new tactical geometry on the played move.'} · Board observation</p><p>Mates available before the move · {tree.availableMates.join(', ')||'None'}</p>
 {tree.findings.length?tree.findings.map(f=><p key={f.kind}><b>{f.kind} · {f.decision}</b><br/>{f.fact}<br/>{f.evidence}</p>):<p>No mate explanation proposed.</p>}</details>
 {blind&&<><label>Follow-up after seeing the result<textarea value={note} onChange={e=>T(e.target.value)}/></label><button disabled={!note.trim()} onClick={async()=>{try{await addFollowup(row.fen,note);T('');await reload();M('Follow-up saved.')}catch(e){M(String(e))}}}>Save follow-up</button>{trials.find(t=>t.fen===row.fen)?.followups?.map((v,i)=><p key={i}>{v.note}</p>)}</>}
 {!blind&&<><label>Coach assessment<select value={grade} onChange={e=>G(e.target.value)}><option value="">Choose a rating</option>{grades.map(g=><option key={g}>{g}</option>)}</select></label><label>Expected supported explanation<select value={expected} onChange={e=>X(e.target.value)}><option value="">Undecided</option><option value="none">No supported explanation</option>{detectors.slice(2).map(d=><option key={d} value={d}>{d}</option>)}<option value="allowed mate">Allowed immediate mate</option><option value="missed mate">Missed immediate mate</option></select></label><label>Correction or reasoning<textarea value={note} onChange={e=>T(e.target.value)}/></label><button disabled={!grade} onClick={()=>void save()}>Save coach review</button></>}</section>}
 <details><summary>Blind validation ({trials.length})</summary><p>First predictions on positions labelled here. Unsure and unfinished cases are excluded.</p><label>Validation set<select value={scoreGroup} onChange={e=>setScoreGroup(e.target.value)}><option value="all">All blind labels</option><option value="sample">PGN samples</option><option value="manual">Manually chosen positions</option></select></label>{detectors.map(kind=>{
 const m=scoreTrials(selectedTrials,kind)
 const fraction=(n:number,d:number)=>d?n+'/'+d+' ('+Math.round(100*n/d)+'%)':'—'
 return <p key={kind}><b>{kind}</b><br/>Precision {fraction(m.tp,m.tp+m.fp)} · Recall {fraction(m.tp,m.tp+m.fn)}<br/>{m.scored} scored · {m.abstained} without a supported explanation</p>
 })}<details><summary>Review disagreements ({disagreements.length})</summary>
 <p>{selectedTrials.filter(t=>!t.result).length} unfinished · {selectedTrials.filter(t=>t.result&&t.expected==='unsure').length} completed with an unsure label</p>
 {disagreements.length===0&&<p>No disagreements recorded for this selection.</p>}
 {disagreements.map(t=><section key={t.fen}><b>{t.source?.players||'Manual position'} · {t.san}</b>
 <p>Your judgment · {t.expected}{t.coachNote&&<span> · {t.coachNote}</span>}<br/>Deep Dive · {supportedPrediction(t)||'No supported explanation'}</p>
 <p>{t.result?.cause||'Cause unconfirmed.'}</p><details><summary>Position and lines</summary><p>{t.fen}</p><p>Recorded reply · {t.reply||'Unavailable'}</p>
 <p>Played line · {notation(t.fen,t.result!.played.pv)}</p><p>Engine alternative · {notation(t.fen,t.result!.best.pv)}</p></details></section>)}</details>
 {selectedTrials.map(t=><button key={t.fen} disabled={busy} onClick={()=>{clear();if(t.source)setSample({fen:t.fen,san:t.san,reply:t.reply,source:t.source});F(t.fen);S(t.san);N(t.reply);setBlind(true);predict(t.expected);setCoachNote(t.coachNote||'');R(t.result);M('Locked judgment: '+t.expected+(t.source?' · '+t.source.file:''))}}>{t.san} · {t.expected} · {t.result?'Recorded':'Resume'}{t.source?' · '+t.source.players:''}</button>)}</details>
 <details><summary>Saved examples ({examples.length})</summary>{examples.map(e=><button key={key(e.row,e.reply)} disabled={busy} onClick={()=>{setBlind(false);F(e.row.fen);S(e.row.san);N(e.reply);R(e.row);G(e.grade);X(e.expected||'');T(e.note);M('Saved investigation')}}>{e.row.number}. {e.row.san} · {e.grade}</button>)}{(examples.length>0||trials.length>0)&&<button onClick={()=>void exportData()}>Export examples as JSON</button>}</details>
 <small role="status">{msg}</small></div>
}
