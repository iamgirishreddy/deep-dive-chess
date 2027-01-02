import {Exports} from './Export80'
import {useContext} from 'react'
import {RoomActions} from './Room80'
import {positionPGN} from './Export80'
import {saveCopy} from './analysis-save'
import {cloneElement,isValidElement} from 'react'
import {Puzzle96} from './Puzzle96'
import {makeFen as fen95} from 'chessops/fen'
import {latest93,read93,type Last93} from './resume93'
import {deliver} from './Export80'
import {PuzzleActions,useErrors} from './Puzzle80'
import {useEffect,useMemo,useRef,useState} from 'react'
import {store,serialize,verify} from './packs83'
import {Chess} from 'chessops/chess'
import {parseFen} from 'chessops/fen'
import {parseUci,parseSquare} from 'chessops/util'

import {MiniBoard} from './Practice'
import catalog from './pack-index.json'
type Row=[string,string,string,number,string]
const url='https://deepdivechess.com/puzzles/v1/'
const range=['Under 1000','1000–1299','1300–1599','1600–1899','1900–2199','2200+']
const topic=(s:string)=>s.replace(/([A-Z]|\d+)/g,' $1').replace(/^./,s=>s.toUpperCase())
const start=(r:Row)=>Chess.fromSetup(parseFen(r[1]).unwrap()).unwrap()
export function ExtraPuzzles({style,worksheet,offline}:{offline:React.ReactNode;style:string;worksheet:(items:string[])=>void}){
 const [menu,options]=useState(false),[browse,showList]=useState(false),[page,paginate]=useState(0)
 const [chosen,check]=useState<Row[]>([])
 const opened=useRef(false)
 const applied=useRef({theme:"",filter:""})
 const [level,setLevel]=useState(-1)
 const [sample,sampleMode]=useState(()=>localStorage.puzzleType93==='starter'&&!!localStorage.starter93)
 const [available,indexPacks]=useState<Record<number,string[]>>({})
 const [resume,record]=useState<Record<number,{theme:string;filter:string;id:string;ply:number;answer:boolean;turned?:boolean}>>(()=>{try{return JSON.parse(localStorage.getItem('resume81')||'{}')||{}}catch{return {}}})
 function resetResume(i:number){
  const copy={...resume};delete copy[i];record(copy)
  try{localStorage.setItem('resume81',JSON.stringify(copy))}catch{}
 }
 const [packs,setPacks]=useState<Record<number,Row[]>>({})
 const [busy,setBusy]=useState(true),[message,setMessage]=useState(''),[percent,progress]=useState(0)
 const controller=useRef<AbortController|undefined>(undefined)
 const [selected,choose]=useState(-1),[theme,setTheme]=useState(''),[filter,setFilter]=useState('')
 const [solved,mark]=useState<Set<string>>(()=>{try{return new Set(JSON.parse(localStorage.getItem('solved72')||'[]'))}catch{return new Set()}})
 const [index,go]=useState(0),[ply,step]=useState(1),[from,pick]=useState(''),[promo,promote]=useState(''),[answer,show]=useState(false)
 const [playing,begin]=useState(false)
 const room=useContext(RoomActions)
 const [summary,finish]=useState(false)
 const [hinted,hintStage]=useState(0)
 const history=useRef(new Map<number,{ply:number;answer:boolean;turned:boolean;hinted:number;msg:string}>())
 const results=useRef(new Map<number,string>())
 const previous=useRef(-1)
 useEffect(()=>{indexPacks(Object.fromEntries(catalog.map((_,i)=>[i,[]])));setBusy(false)},[])
 const {errors,remember}=useErrors()
 const [turned,turn]=useState(false)
 const missing=catalog.map((_,i)=>i).filter(i=>!available[i])
 const pack=packs[selected]||[]
 const themes=useMemo(()=>Array.from(new Set(pack.flatMap(r=>r[4].split(' ')))).sort(),[pack])
 const [playlist,list]=useState<Row[]>([])
 const matches=useMemo(()=>pack.filter(r=>(!theme||r[4].split(' ').includes(theme))&&(!filter||(filter==='mistakes'?errors.includes(r[0]):solved.has(r[0])===(filter==='done')))),[pack,theme,filter,solved,errors])
 function moveTo(i:number){hintStage(0);turn(false);go(i);pick('');promote('');step(1);show(false);setMessage('')}
 function startPack(){history.current.clear();results.current.clear();finish(false);previous.current=-1;applied.current={theme,filter};list(matches);moveTo(0);begin(true);options(false);showList(false)}
 const row=playing?playlist[index]:undefined,line=row?.[2].split(' ')||[]
 useEffect(()=>{
   if(!row||selected<0||menu||sample)return
   const next={...resume,[selected]:{id:row[0],theme,filter,ply,answer,turned}}
   record(next)
   try{localStorage.setItem('resume81',JSON.stringify(next));localStorage.puzzleType93='lichess';localStorage.puzzle91=String(selected)
    localStorage.puzzle95=fen95(b.toSetup())
    latest93('Puzzle',catalog[selected].name+' · '+row[0])
   }catch{setMessage('Could not save your place.')}
 },[row,ply,answer,selected,turned,sample])
 useEffect(()=>{
  if(busy||opened.current||sample||!Object.keys(available).length)return
  const prev=Number(localStorage.puzzle91??Object.keys(resume)[0]??0)
  if(missing.length&&(!available[prev]||!resume[prev]))return
  opened.current=true
  void loadLevel(catalog[prev]?prev:2,true)
 },[busy,missing.length,sample])
 async function loadLevel(i:number,auto=false){
   if(busy)return
   setBusy(true);setMessage('')
   try{
    let rows:Row[]|undefined
    try{const db=await store();try{rows=await db.get('packs',catalog[i].sha);if(rows)await verify(i,rows)}finally{db.close()}}catch{rows=undefined}
    if(!rows){
     const path='./tactics100/'+catalog[i].file
     const cache=await window.caches?.open('puzzle100').catch(()=>undefined)
     const hit=await cache?.match(path).catch(()=>undefined)
     const res=hit||await fetch(path)
     if(!res.ok)throw Error()
     rows=await res.json() as Row[]
     await verify(i,rows)
     if(cache&&!hit&&!(window as any).Capacitor?.isNativePlatform?.())void cache.put(path,new Response(JSON.stringify(rows))).catch(()=>{})
    }

    setPacks(prev=>({ ...prev,[i]:rows! }));choose(i);setLevel(i);paginate(0);check([])
    const last=resume[i];setTheme(last?.theme||'');setFilter(last?.filter||'')
    if(!auto)return
    applied.current={theme:last?.theme||'',filter:last?.filter||''}
    if(last){
     const seq=rows.filter(r=>r[0]===last.id||(!last.theme||r[4].split(' ').includes(last.theme))&&(!last.filter||(last.filter==='mistakes'?errors.includes(r[0]):solved.has(r[0])===(last.filter==='done'))))
     const at=seq.findIndex(r=>r[0]===last.id)
     if(at>=0){list(seq);moveTo(at);if(last.answer)results.current.set(at,"review");step(Math.max(1,Math.min(last.ply,seq[at][2].split(' ').length)));show(last.answer);turn(!!last.turned);begin(true);return}
    }
    list(rows);moveTo(0);begin(true)
   }catch{setMessage('Cannot open this level. Please retry.');indexPacks(old=>{const next={...old};delete next[i];return next})}
   finally{setBusy(false)}
 }
 const b=row?start(row):Chess.default()
 for(const m of line.slice(0,ply))b.play(parseUci(m)!)
 const completed=ply>=line.length
 function play(a:string,z:string,suffix=''){
   if(!row||completed||!!promo&&!suffix)return
   if(!suffix&&b.board.getRole(parseSquare(a as 'a1')!)==='pawn'&&/[18]$/.test(z)&&a!==z){promote(a+z);return}
   pick('');promote('')
   const u=a+z+suffix,m=parseUci(u)
   if(!m||!b.isLegal(m)){setMessage('Choose a legal move.');return}
   const copy=b.clone();copy.play(m)
   if(u!==line[ply]&&!copy.isCheckmate()){results.current.set(index,'review');remember(row[0]);setMessage('Try another move.');return}
   if(copy.isCheckmate()||ply+1===line.length){
     if(u!==line[ply]){const changed=[...line.slice(0,ply),u];list(prev=>prev.map((p,k)=>k===index?[p[0],p[1],changed.join(' '),p[3],p[4]]:p))}
     step(ply+1);setMessage(answer?'Practice complete':'Solved!')
     if(!answer){if(!results.current.has(index)||results.current.get(index)==='skipped'){results.current.set(index,'correct');remember(row[0],false)}else if(results.current.get(index)==='review')remember(row[0]);const next=new Set(solved).add(row[0]);mark(next);try{localStorage.setItem('solved72',JSON.stringify([...next]))}catch{setMessage('Solved. Progress could not be saved.')}}
   }else{hintStage(0);step(ply+2);setMessage('Find the next move.')}
 }
 const text=<small role="status" aria-live="polite">{message}</small>
 if(sample&&isValidElement<{back?:React.ReactNode}>(offline))return cloneElement(offline,{back:<button onClick={()=>{localStorage.removeItem('puzzleType93');if(read93<Last93>('last93')?.kind==='Puzzle')localStorage.removeItem('last93');sampleMode(false)}}>Back to puzzles</button>})
 function settings(browse=false){previous.current=selected;options(true);showList(browse);check([]);paginate(0)}
 function back(){if(browse){showList(false);return}if(previous.current>=0){choose(previous.current);setLevel(previous.current)}setTheme(applied.current.theme);setFilter(applied.current.filter);options(false)}
 function navigate(d:number){
  if(promo||index+d<0)return
  history.current.set(index,{ply,answer,turned,hinted,msg:message})
  if(!completed&&!results.current.has(index))results.current.set(index,'skipped')
  if(index+d>=playlist.length){finish(true);return}
  const saved=history.current.get(index+d)
  moveTo(index+d)
  if(saved){step(saved.ply);show(saved.answer);turn(saved.turned);hintStage(saved.hinted);setMessage(saved.msg)}
 }
 function retryErrors(){
  const next=playlist.filter(r=>errors.includes(r[0]))
  if(!next.length){setMessage('No mistakes in this set.');return}
  history.current.clear();results.current.clear();list(next);moveTo(0);finish(false)
 }
 useEffect(()=>{
  if(!menu&&!summary)return
  function cancel(e:Event){if(e instanceof KeyboardEvent&&e.key!=='Escape')return;e.preventDefault();e.stopImmediatePropagation();if(menu)back();else finish(false)}
  window.addEventListener('deep-dive-back',cancel,true);window.addEventListener('keydown',cancel,true)
  return ()=>{window.removeEventListener('deep-dive-back',cancel,true);window.removeEventListener('keydown',cancel,true)}
 })
 if(menu&&packs[selected])return <div className="extra-packs" data-options100="">
 <div className="heading91"><strong>{browse?'Select puzzles':'Puzzle settings'}</strong></div>
 <button hidden data-return100="" onClick={back}/>
 {!browse?<><label>Difficulty<select value={level} disabled={busy} onChange={e=>{void loadLevel(+e.target.value)}}>{catalog.map((x,i)=>available[i]&&<option key={i} value={i}>{x.name} · {range[i]}</option>)}</select></label>
 <label>Topic<select value={theme} onChange={e=>{setTheme(e.target.value);paginate(0);check([])}}><option value="">All topics</option>{themes.map(t=><option key={t} value={t}>{topic(t)}</option>)}</select></label>
 <label>Practice mode<select value={filter} onChange={e=>{setFilter(e.target.value);paginate(0);check([])}}><option value="">All puzzles</option><option value="new">Unsolved</option><option value="done">Solved</option><option value="mistakes">Retry mistakes</option></select></label>
 <button className="primary" disabled={busy||!matches.length} onClick={startPack}>Start practice · {matches.length} puzzles</button>
 <button disabled={busy||!matches.length} onClick={()=>showList(true)}>Browse &amp; select puzzles</button>
 {!matches.length&&<small>No matches. Try another topic or level.</small>}
 {missing.length>0&&<button onClick={()=>{options(false);begin(false);choose(-1);opened.current=false}}>Download remaining puzzles</button>}
 <small>Lichess open puzzle database · CC0</small></>:<>
 <small>{chosen.length} / 24 selected · {matches.length} results</small>
 <div className="pack-actions"><button disabled={chosen.length<2} onClick={()=>worksheet(chosen.map(r=>serialize(r,selected)))}>Export as PDF</button>
 <button disabled={!chosen.length} onClick={async()=>{try{await deliver('Lichess-puzzles.pgn',new Blob(chosen.map(r=>serialize(r,selected)),{type:'application/x-chess-pgn'}))}catch{setMessage('Sharing cancelled or unavailable.')}}}>Share PGN</button></div>
 <button onClick={()=>check(chosen.length?[]:matches.slice(page,page+24))}>{chosen.length?'Clear selection':'Select page'}</button>
 <div className="list91">{matches.slice(page,page+24).map((r,j)=><label key={r[0]}><input type="checkbox" checked={chosen.includes(r)} disabled={chosen.length>=24&&!chosen.includes(r)} onChange={e=>check(e.target.checked?[...chosen,r]:chosen.filter(x=>x!==r))}/>{page+j+1}. {r[0]} · {r[3]} · {topic(r[4].split(' ')[0])}</label>)}</div>
 <div className="pack-actions"><button disabled={!page} onClick={()=>{paginate(page-24);document.querySelector('.list91')?.scrollTo(0,0)}}>Previous</button><button disabled={page+24>=matches.length} onClick={()=>{paginate(page+24);document.querySelector('.list91')?.scrollTo(0,0)}}>Next page</button></div></>}
 {text}</div>
 if(summary){
  const all=[...results.current.values()],right=all.filter(x=>x==='correct').length,review=all.filter(x=>x==='review').length
  return <div className="extra-packs" data-options100=""><h2>Practice complete</h2><p>{right} first try · {review} to review · {all.length-right-review} skipped</p>
  {!!(right+review)&&<strong>First try accuracy · {Math.round(100*right/(right+review))}%</strong>}
  {!!review&&<button onClick={retryErrors}>Retry mistakes</button>}
  <button onClick={()=>{finish(false);settings()}}>Choose puzzles</button><button hidden data-return100="" onClick={()=>finish(false)}/></div>
 }
 if(row)return <Puzzle96 key={row[0]} rating={row[3]} start={row[1]} line={line} ply={ply} title={catalog[selected].name+(applied.current.theme?' · '+topic(applied.current.theme):'')+' · '+(index+1)+' / '+playlist.length} flip={(row[1].split(' ')[1]==='w')!==turned} change={()=>turn(!turned)} board={<MiniBoard last={line[ply-1]} swipe={navigate} key={row[0]} style={style} pos={b} flip={(row[1].split(' ')[1]==='w')!==turned} from={from} locked={completed||!!promo} drop={play} pick={s=>{if(promo||completed)return;if(b.board.getColor(parseSquare(s as 'a1')!)===b.turn)pick(s);else if(from)play(from,s)}}/>}>
   <dialog className="tools100" aria-label="Puzzle menu" onClick={e=>{const t=e.target as HTMLElement,d=e.currentTarget;if(t===d||t.closest('button:not(.exports98 button)'))d.close()}}>
   <div className="menuItems100"><button onClick={e=>e.currentTarget.closest('dialog')?.close()}>‹ Back to puzzle</button>
    <button onClick={e=>e.currentTarget.closest('.room80')?.querySelector<HTMLButtonElement>('.full100')?.click()}>Toggle fullscreen</button>
    <button className="teach100" onClick={()=>window.dispatchEvent(new Event('teach100'))}>Teaching tools</button>
    <button onClick={()=>settings()}>Puzzle settings</button><button onClick={()=>settings(true)}>Browse, share &amp; print</button>
    {errors.length>0&&<button onClick={retryErrors}>Retry mistakes</button>}
    <button data-save100="" onClick={async()=>{try{await saveCopy(serialize(row,selected),'Puzzles.pgn','');setMessage('Saved to Puzzles.pgn')}catch{setMessage('Could not save puzzle')}}}>Save puzzle</button>
   </div>
   <PuzzleTools level={selected} row={row} ply={ply} flipped={(row[1].split(' ')[1]==='w')!==turned}/>
   </dialog>
   {promo&&<div className="pack-actions">{['q','r','b','n'].map(p=><button key={p} onClick={()=>play(promo.slice(0,2),promo.slice(2),p)}>{p.toUpperCase()}</button>)}<button onClick={()=>promote('')}>Cancel</button></div>}
   {text}<PuzzleActions start={row[1]} line={line} ply={ply} shown={answer} retry={()=>moveTo(index)}
   flip={(row[1].split(' ')[1]==='w')!==turned} change={()=>turn(!turned)}
   hint={()=>{results.current.set(index,'review');show(true);remember(row[0]);hintStage(1);setMessage(hinted?'Move to '+line[ply].slice(2,4):'Move from '+line[ply].slice(0,2))}}
   answer={()=>{results.current.set(index,'review');show(true);remember(row[0]);promote('');pick('');step(line.length);setMessage('Solution shown')}}/>
   <div className="pack-actions nav100">
   <button data-prev100="" disabled={!index} onClick={()=>navigate(-1)}>Previous</button>
   <button data-next100="" className="primary" onClick={()=>navigate(1)}>{index+1===playlist.length?'Finish':completed?'Next puzzle':'Skip →'}</button></div>
   {completed&&<button onClick={()=>room.review(serialize(row,selected),row[0])}>Analyse position</button>}
   <button hidden data-edit100="" onClick={()=>room.edit(fen95(b.toSetup()))}/>
   </Puzzle96>
 return <div className="extra-packs">{busy?'Preparing puzzles…':<><p>{message}</p><button onClick={()=>void loadLevel(0,true)}>Retry</button></>}</div>
}

function PuzzleTools({row,ply,flipped,level}:{level:number;row:Row;ply:number;flipped:boolean}){
 const room=useContext(RoomActions),pos=start(row),moves=row[2].split(' ')
 pos.play(parseUci(moves[0])!)
 const origin=fen95(pos.toSetup())
 for(const move of moves.slice(1,ply))pos.play(parseUci(move)!)
 const current=fen95(pos.toSetup()),done=ply>=moves.length
 return <><label>Board colour<select value={room.theme} onChange={e=>room.colour(e.target.value)}>{Array.from(new Set([room.theme,'Blue','Sage','Walnut','Marble'])).map(v=><option key={v}>{v}</option>)}</select></label>
 <Exports fen={current} flip={flipped} pgn={done?serialize(row,level):positionPGN(current)} play={done&&!pos.isEnd()?()=>room.play(current):undefined}/>
 {done&&<button onClick={()=>room.play(origin)}>Play from puzzle start</button>}</>
}
