import {library} from './library'
import {indexSavedReview} from './intelligence-db'
import {upgrade} from './pro'
import {useEffect,useMemo,useRef,useState,type PointerEvent} from 'react'
import {openDB} from 'idb'
import {saveCopy} from './analysis-save'
import type {EnginePack} from './engines'
import {makePgn,startingPosition} from 'chessops/pgn'
import {Chess} from 'chessops/chess'
import {moves as legalMoves} from './material'
import {makeFen,parseFen} from 'chessops/fen'
import {makeUci} from 'chessops/util'
import {makeSan,parseSan} from 'chessops/san'
import {readGame} from './chess'
import {notation} from './engine'
import {localEngine,type Analysis} from './local-engine'

import {analyse,lichessDivision,lichessPhaseAt,db,accuracy,whiteChance,labels,type Row} from './review-core'
import bookLines from './book-lines.json'
const knownLines = new Set(bookLines)
function score(a:Analysis,r:Row){
  const sign=r.side==='white'?1:-1
  return a.mate===undefined?((a.score*sign)/100).toFixed(2):((a.score*sign>0?'White':'Black')+' mates in '+Math.abs(a.mate))
}
type Props={completed?:()=>void;pgn:string;gameId?:string;review:boolean;setReview:(v:boolean)=>void;pro:boolean;changed:()=>void;pack?:EnginePack;focusedPly?:number;fullUrl?:string;jump:(ply:number)=>void;beforeStart:()=>void;explore:(fen:string,pv:string)=>void}
export function StudyReview({completed,pgn,gameId,review,setReview,changed,pack,focusedPly,pro,fullUrl,jump,beforeStart,explore}:Props){
  const game=useMemo(()=>readGame(pgn),[pgn])
  const moves=Array.from(game.moves.mainline()).map(n=>n.san)
  const signature=JSON.stringify([game.headers.get('FEN')||'',moves])
  const key=gameId||signature
  const [engineRows,setRows]=useState<Row[]>([]),[message,status]=useState(''),[busy,setBusy]=useState(false)
  const rows=useMemo(()=>{
    const bookStart=!game.headers.get('FEN')||game.headers.get('FEN')==='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    const line:string[]=[]
    let previousCapture:string|undefined
    return engineRows.map(row=>{
      line.push(row.san)
      const dest=row.san.match(/[a-h][1-8](?=[=+#]|$)/)?.[0]
      const recapture=!!dest && row.san.includes('x') && dest===previousCapture
      previousCapture=row.san.includes('x')?dest:undefined
      if(bookStart&&line.length===1&&row.san==='e4')return {...row,label:'Opening move'}
      if(!['Best','Good'].includes(row.label))return row
      if(row.san.endsWith('#'))return {...row,label:'Checkmate'}
      if(bookStart&&knownLines.has(line.join(' ')))return {...row,label:'Book'}
      const setup=parseFen(row.fen)
      const position=setup.isOk?Chess.fromSetup(setup.value):undefined
      if(position?.isOk&&legalMoves(position.value).length===1)return {...row,label:'Only legal move'}
      return recapture?{...row,label:'Recapture'}:row
    })
  },[game,engineRows])
  const division=useMemo(()=>lichessDivision(rows.length?[rows[0].fen,...rows.map(r=>r.after??r.fen)]:[]),[rows])
  const [deep,setDeep]=useState(false),[focus,select]=useState<number>(),[filter,setFilter]=useState('')
  const [scrubIndex,setScrubIndex]=useState<number>()
  const scrubPointer=useRef<number|undefined>(undefined)
  const listRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!filter||!review)return
    const list=listRef.current,pane=list?.closest<HTMLElement>('.notation-scroll')
    if(list&&pane)pane.scrollTop+=list.getBoundingClientRect().top-pane.getBoundingClientRect().top-6
  },[filter,review])
  const control=useRef<AbortController|null>(null)
  useEffect(()=>{
    let live=true;setRows([]);status('');select(undefined);setFilter('');setBusy(false)
    void db.then(async d=>(await d.get('reviews',key))??await d.get('insightReviews',key)).then(async v=>{
      if(!live||control.current||!v)return
      if(v.signature===signature){setRows(v.rows);status('Saved '+v.mode+' review');if(gameId&&!v.config){const g=await (await library).get('catalog',gameId);if(g)await indexSavedReview(g,pgn,v)}}
      else status('Main line changed. Analyse again to refresh the review.')
    }).catch(()=>{})
    return ()=>{live=false;control.current?.abort();control.current=null}
  },[key,signature])
  async function run(){
    if(control.current||!moves.length)return
    const token=new AbortController();control.current=token
    const mode=pro&&deep?'Deep':'Quick',limit=mode==='Deep'?'movetime 750':'movetime 120'
    let suffix=''
    const engine=localEngine(token.signal,fullUrl,20,pack,()=>{suffix=' · Full unavailable, using Lite'})
    setBusy(true);beforeStart();setRows([]);select(undefined);setFilter('')
    try{
      const result=await analyse(game,engine,limit,token.signal,(rows,total)=>{setRows([...rows]);status(mode+' review · '+rows.length+' / '+total+' half-moves'+suffix)})
      const saved={signature,mode,rows:result}
      await (await db).put('reviews',saved,key)
      if(gameId){
        const entry=await (await library).get('catalog',gameId)
        if(entry)await indexSavedReview(entry,pgn,saved)
      }
      if(control.current===token){status(mode+' review complete'+suffix);setReview(true);if(!token.signal.aborted&&result.length===moves.length)completed?.()}
    }catch(e){if(control.current===token)status('Partial review · '+(token.signal.aborted?'stopped':String(e)))}
    finally{engine.close();if(control.current===token){control.current=null;setBusy(false)}}
  }
  function go(i:number){jump(i);select(i);setReview(false)}
  function graphIndex(e:PointerEvent<SVGSVGElement>){
    const rect=e.currentTarget.getBoundingClientRect()
    return Math.max(0,Math.min(rows.length-1,Math.round((e.clientX-rect.left)/rect.width*(rows.length-1))))
  }
  function phaseGroup(stage:string,index:number){
    return lichessPhaseAt(division,index)===stage||lichessPhaseAt(division,index+1)===stage
  }
  const middleX=division.middle===undefined?100:100*Math.max(0,division.middle-1)/Math.max(1,rows.length-1)
  const endX=division.end===undefined?100:100*Math.max(0,division.end-1)/Math.max(1,rows.length-1)
  const segments=[
    {label:'Opening',start:0,end:middleX,fill:'#7ea9d022'},
    {label:'Middlegame',start:middleX,end:Math.max(middleX,endX),fill:'#8297aa20'},
    {label:'Endgame',start:Math.max(middleX,endX),end:100,fill:'#6b9d8524'}
  ]
  const activeScrub=scrubIndex===undefined?undefined:rows[scrubIndex]
  const current=focus===undefined||focus!==focusedPly?undefined:rows[focus]
  return <div className="study-review">{review&&<div className="review-controls">
    <select aria-label="Review depth" disabled={busy} value={deep&&pro?'deep':'quick'} onChange={e=>e.target.value==='deep'&&!pro?upgrade():setDeep(e.target.value==='deep')}><option value="quick">Quick review</option><option value="deep">Deep review{pro?'':' · Pro'}</option></select>
    <button disabled={!moves.length} onClick={()=>busy?control.current?.abort():void run()}>{busy?'Stop review':'Analyse full game'}</button></div>}
    {review&&message&&<small role="status">{message}</small>}
    {!review&&current&&<div className="review-detail"><b>{current.number}{current.side==='white'?'. ':'… '}{current.san} · {current.label}</b> · {score(current.best,current)} → {score(current.played,current)} <button onClick={()=>explore(current.fen,current.best.pv)}>Explore {notation(current.fen,current.best.pv)}</button></div>}
    {review&&(rows.length?<><div className="review-chart-wrap">
      {activeScrub&&<span className="review-scrub-label" style={{left:Math.max(11,Math.min(89,100*scrubIndex!/Math.max(1,rows.length-1)))+'%'}}>{activeScrub.number}{activeScrub.side==='white'?'. ':'… '}{activeScrub.san}</span>}
      <svg className="swing" viewBox="0 0 100 46" preserveAspectRatio="none" role="slider" tabIndex={0}
        aria-label="Move through the evaluation graph" aria-valuemin={1} aria-valuemax={rows.length}
        aria-valuenow={Math.min(rows.length-1,scrubIndex??focusedPly??0)+1}
        aria-valuetext={activeScrub?`${activeScrub.number}${activeScrub.side==='white'?'. ':'… '}${activeScrub.san}`:undefined}
        onPointerDown={e=>{if(!e.isPrimary||e.button>0)return;scrubPointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);setScrubIndex(graphIndex(e));e.preventDefault()}}
        onPointerMove={e=>{if(scrubPointer.current===e.pointerId)setScrubIndex(graphIndex(e))}}
        onPointerUp={e=>{if(scrubPointer.current!==e.pointerId)return;const index=graphIndex(e);scrubPointer.current=undefined;setScrubIndex(undefined);go(index)}}
        onPointerCancel={()=>{scrubPointer.current=undefined;setScrubIndex(undefined)}}
        onKeyDown={e=>{const current=focusedPly??0;const next=e.key==='Home'?0:e.key==='End'?rows.length-1:e.key==='ArrowLeft'?Math.max(0,current-1):e.key==='ArrowRight'?Math.min(rows.length-1,current+1):undefined;if(next!==undefined){e.preventDefault();go(next)}}}>
        {segments.filter(s=>s.end-s.start>0).map(s=><g key={s.label}><rect x={s.start} y="0" width={s.end-s.start} height="46" fill={s.fill}/><rect x={s.start} y="0" width={s.end-s.start} height="7" fill={s.fill.replace(/\d+$/, '40')}/>{s.end-s.start>=16&&<text x={(s.start+s.end)/2} y="5.2" textAnchor="middle" className="chart-phase-label">{(s.label==='Middlegame'?'MIDDLE':s.label).toUpperCase()}</text>}</g>)}
        <path d="M0 24H100" stroke="gray" strokeDasharray="1 1"/>
        <polyline points={rows.map((r,i)=>[100*i/Math.max(1,rows.length-1),42-.34*whiteChance(r)].join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
        {(division.middle!==undefined&&middleX>0&&middleX<100)&&<path d={`M${middleX} 7V46`} stroke="#687c8e" strokeDasharray="1 1" vectorEffect="non-scaling-stroke"/>}
        {(division.end!==undefined&&endX>0&&endX<100)&&<path d={`M${endX} 7V46`} stroke="#687c8e" strokeDasharray="1 1" vectorEffect="non-scaling-stroke"/>}
        {scrubIndex!==undefined&&<path d={`M${100*scrubIndex/Math.max(1,rows.length-1)} 0V46`} stroke="#1877bd" strokeWidth=".7" vectorEffect="non-scaling-stroke"/>}
      </svg></div>
    <table><thead><tr><th></th><th>White</th><th>Black</th></tr></thead><tbody>
    <tr><th>Accuracy</th>{['white','black'].map(s=><td key={s}>{accuracy(rows,s)}</td>)}</tr>
    {['Opening','Middlegame','Endgame'].map(stage=>{const group=rows.filter((_,i)=>phaseGroup(stage,i));return group.length?<tr key={stage}><th>{stage} accuracy</th>{['white','black'].map(side=><td key={side}>{accuracy(group,side)}</td>)}</tr>:null})}
    <tr><th>Avg. centipawn loss</th>{['white','black'].map(s=>{const cps=rows.filter(r=>r.side===s&&r.best.mate===undefined&&r.played.mate===undefined);return <td key={s}>{cps.length?Math.round(cps.reduce((a,r)=>a+Math.max(0,r.best.score-r.played.score),0)/cps.length):'—'}</td>})}</tr>
    {[...labels,'Book'].map(l=><tr key={l}><th>{l}</th>{['white','black'].map(s=>{const n=rows.filter(r=>r.label===l&&r.side===s).length;return <td key={s}><button disabled={!n} aria-label={s+' '+l+' moves: '+n} aria-pressed={filter===s+l} onClick={()=>setFilter(filter===s+l?'':s+l)}>{n}</button></td>})}</tr>)}</tbody></table>
    <button disabled={busy} onClick={async()=>{try{
      const copy=readGame(pgn);let node=copy.moves
      for(const r of rows){const child=node.children[0];if(!child)break
        child.data.comments=[...(child.data.comments||[]),r.label+' · '+score(r.best,r)+' → '+score(r.played,r)+' · Engine line '+notation(r.fen,r.best.pv)]
        node=child
      }
      await saveCopy(makePgn(copy),'Game reviews.pgn','');changed();status('Annotated copy saved.')
    }catch(e){status(String(e))}}}>Save annotated copy</button>
    <small>100 centipawns = 1.00 pawn. Mate scores are excluded from ACPL.</small>
    <div className="review-matches" ref={listRef}>{filter&&<h4>{filter.startsWith('white')?'White':'Black'} · {filter.slice(5)} moves</h4>}{rows.map((r,i)=>(!filter||filter===r.side+r.label)&&<button key={i} onClick={()=>go(i)}>{r.number}{r.side==='white'?'. ':'… '}{r.san} · {r.label}</button>)}</div></>:<p>{busy?'Review in progress…':'Analyse the main line to see the game summary.'}</p>)}</div>
}
