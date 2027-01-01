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
 useEffect(()=>{
   let live=true
   void (async()=>{const db=await store();try{
     const out:Record<number,string[]>={}
     for(let i=0;i<catalog.length&&live;i++){
       const rows:Row[]=await db.get('packs',catalog[i].sha)
       if(rows){try{await verify(i,rows);out[i]=rows.map(r=>r[0])}catch{setMessage('One level needs to be downloaded again.')}}
     }
     if(live)indexPacks(out)
   }finally{db.close()}})().catch(()=>setMessage('Unable to read saved packs.')).finally(()=>{if(live)setBusy(false)})
   return ()=>{live=false;controller.current?.abort()}
 },[])
 async function install(ids:number[],file?:File){
   if(busy)return
   setBusy(true);progress(0);setMessage('')
   const c=new AbortController();controller.current=c
   try{
     if(file&&file.size>2000000)throw Error()
     const archive=file?JSON.parse(await file.text()):undefined
     const all=ids.reduce((a,i)=>a+catalog[i].size,0)
     let done=0
     for(const i of ids){
       const info=catalog[i]
       let data:Row[]
       if(archive)data=archive[i]
       else{
         const timer=setTimeout(()=>c.abort('timeout'),60000)
         try{
           const response=await fetch(url+info.file,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'})
           if(!response.ok||!response.body)throw Error()
           const reader=response.body.getReader(),buf=new Uint8Array(info.size)
           let at=0
           for(;;){const part=await reader.read();if(part.done)break
             if(at+part.value.length>buf.length){await reader.cancel();throw Error()}
             buf.set(part.value,at);at+=part.value.length;progress(Math.floor(100*(done+at)/all))
           }
           data=JSON.parse(new TextDecoder().decode(buf))
         }finally{clearTimeout(timer)}
       }
       await verify(i,data)
       if(c.signal.aborted)throw Error()
       const db=await store()
       try{await db.put('packs',data,info.sha)}finally{db.close()}
       indexPacks(p=>({...p,[i]:data.map(r=>r[0])}));done+=info.size;progress(Math.round(done*100/all))
     }
     setMessage('Ready offline.')
   }catch{setMessage(c.signal.aborted&&c.signal.reason!=='timeout'?'Cancelled. Completed levels are saved.':file?'Use the original Deep-Dive-10000-Puzzles.json file. Check free storage.':'Download unavailable. Check your connection and storage, then retry.')}
   finally{controller.current=undefined;setBusy(false)}
 }
 const {errors,remember}=useErrors()
 const [turned,turn]=useState(false)
 const missing=catalog.map((_,i)=>i).filter(i=>!available[i])
 const pack=packs[selected]||[]
 const themes=useMemo(()=>Array.from(new Set(pack.flatMap(r=>r[4].split(' ')))).sort(),[pack])
 const [playlist,list]=useState<Row[]>([])
 const matches=useMemo(()=>pack.filter(r=>(!theme||r[4].split(' ').includes(theme))&&(!filter||(filter==='mistakes'?errors.includes(r[0]):solved.has(r[0])===(filter==='done')))),[pack,theme,filter,solved,errors])
 function moveTo(i:number){turn(false);go(i);pick('');promote('');step(1);show(false);setMessage('')}
 function startPack(){applied.current={theme,filter};list(matches);moveTo(0);begin(true);options(false);showList(false)}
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
  const prev=Number(localStorage.puzzle91??Object.keys(resume)[0]??2)
  if(missing.length&&(!available[prev]||!resume[prev]))return
  opened.current=true
  void loadLevel(catalog[prev]?prev:2,true)
 },[busy,missing.length,sample])
 async function loadLevel(i:number,auto=false){
   if(busy)return
   setBusy(true);setMessage('')
   try{
    const db=await store()
    let rows:Row[]
    try{rows=await db.get('packs',catalog[i].sha)}finally{db.close()}
    await verify(i,rows)
    setPacks({[i]:rows});choose(i);setLevel(i);paginate(0);check([])
    const last=resume[i];setTheme(last?.theme||'');setFilter(last?.filter||'')
    applied.current={theme:last?.theme||'',filter:last?.filter||''}
    if(!auto){begin(false);return}
    if(last){
     const seq=rows.filter(r=>r[0]===last.id||(!last.theme||r[4].split(' ').includes(last.theme))&&(!last.filter||(last.filter==='mistakes'?errors.includes(r[0]):solved.has(r[0])===(last.filter==='done'))))
     const at=seq.findIndex(r=>r[0]===last.id)
     if(at>=0){list(seq);moveTo(at);step(Math.max(1,Math.min(last.ply,seq[at][2].split(' ').length)));show(last.answer);turn(!!last.turned);begin(true);return}
    }
    list(rows);moveTo(0);begin(true)
   }catch{opened.current=false;setMessage('Unable to open this level. Try downloading it again.');indexPacks(old=>{const next={...old};delete next[i];return next})}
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
   if(u!==line[ply]&&!copy.isCheckmate()){remember(row[0]);setMessage('Try another move.');return}
   if(copy.isCheckmate()||ply+1===line.length){
     if(u!==line[ply]){const changed=[...line.slice(0,ply),u];list(prev=>prev.map((p,k)=>k===index?[p[0],p[1],changed.join(' '),p[3],p[4]]:p))}
     step(ply+1);setMessage(answer?'Practice complete':'Solved!')
     if(!answer){remember(row[0],false);const next=new Set(solved).add(row[0]);mark(next);try{localStorage.setItem('solved72',JSON.stringify([...next]))}catch{setMessage('Solved. Progress could not be saved.')}}
   }else{step(ply+2);setMessage('Find the next move.')}
 }
 const text=<small role="status" aria-live="polite">{message}</small>
 if(sample&&isValidElement<{back?:React.ReactNode}>(offline))return cloneElement(offline,{back:<button onClick={()=>{localStorage.removeItem('puzzleType93');if(read93<Last93>('last93')?.kind==='Puzzle')localStorage.removeItem('last93');sampleMode(false)}}>Back to puzzles</button>})
 if(menu&&packs[selected])return <div className="extra-packs">
 <div className="heading91"><strong>{browse?'Select puzzles':'Puzzle options'}</strong><button onClick={()=>{if(browse)showList(false);else{setTheme(applied.current.theme);setFilter(applied.current.filter);options(false);if(!playing){list(pack);moveTo(0);begin(true);setTheme('');setFilter('')}}}}>{browse?'Back':'Close'}</button></div>
 {!browse?<><label>Difficulty<select value={level} disabled={busy} onChange={e=>{void loadLevel(+e.target.value)}}>{catalog.map((x,i)=>available[i]&&<option key={i} value={i}>{x.name} · {range[i]}</option>)}</select></label>
 <label>Topic<select value={theme} onChange={e=>{setTheme(e.target.value);paginate(0);check([])}}><option value="">All topics</option>{themes.map(t=><option key={t} value={t}>{topic(t)}</option>)}</select></label>
 <label>Progress<select value={filter} onChange={e=>{setFilter(e.target.value);paginate(0);check([])}}><option value="">All puzzles</option><option value="new">Unsolved</option><option value="done">Solved</option><option value="mistakes">Retry mistakes</option></select></label>
 <button className="primary" disabled={busy||!matches.length} onClick={startPack}>Practise · {matches.length}</button>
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
 if(row)return <Puzzle96 key={row[0]} start={row[1]} line={line} ply={ply} title={catalog[selected].name+' · '+(index+1)+' / '+playlist.length} flip={(row[1].split(' ')[1]==='w')!==turned} change={()=>turn(!turned)} board={<MiniBoard key={row[0]} style={style} pos={b} flip={(row[1].split(' ')[1]==='w')!==turned} from={from} locked={completed||!!promo} drop={play} pick={s=>{if(promo||completed)return;if(b.board.getColor(parseSquare(s as 'a1')!)===b.turn)pick(s);else if(from)play(from,s)}}/>}><div className="heading91"><strong>{index+1} / {playlist.length} · {completed?(answer?'Practice':'Solved'):b.turn==='white'?'White to move':'Black to move'} · {row[3]}</strong><button aria-label="Puzzle options" onClick={()=>{options(true);showList(false)}}>⋮</button></div>
   
   {promo&&<div className="pack-actions">{['q','r','b','n'].map(p=><button key={p} onClick={()=>play(promo.slice(0,2),promo.slice(2),p)}>{p.toUpperCase()}</button>)}<button onClick={()=>promote('')}>Cancel</button></div>}
   {text}<PuzzleActions start={row[1]} line={line} ply={ply} shown={answer} retry={()=>moveTo(index)}
   flip={(row[1].split(' ')[1]==='w')!==turned} change={()=>turn(!turned)}
   hint={()=>{show(true);remember(row[0]);setMessage('Move from '+line[ply].slice(0,2))}}
   answer={()=>{show(true);remember(row[0]);promote('');pick('');step(line.length);setMessage('Solution shown')}}/>
   <div className="pack-actions">
   <button onClick={()=>{if(index+1<playlist.length)moveTo(index+1);else{resetResume(selected);begin(false);options(true);setMessage('Session complete.')}}}>{index+1===playlist.length?'Finish':completed?'Next puzzle':'Skip'}</button>
   <button onClick={()=>{options(true);showList(false)}}>{catalog[selected].name}</button></div></Puzzle96>
 if(packs[selected])return <div className="extra-packs"><button onClick={()=>options(true)}>Choose topic &amp; difficulty</button>{text}</div>
 return <div className="extra-packs"><strong>10,000 Lichess puzzles</strong><small>Download once and practise offline.</small>
 {busy?<><progress max={100} value={percent}/>{controller.current&&<button onClick={()=>controller.current?.abort()}>Cancel · {percent}%</button>}</>:!!missing.length&&<button className="primary" onClick={()=>void install(missing)}>{missing.length===6?'Download puzzles':'Complete download'} · {(missing.reduce((n,i)=>n+catalog[i].size,0)/1e6).toFixed(1)} MB</button>}
 {text}{missing.length>0&&missing.length<6&&<button onClick={()=>void loadLevel(catalog.findIndex((_,i)=>available[i]),true)}>Practise downloaded puzzles</button>}
 <button disabled={busy} onClick={()=>sampleMode(true)}>Offline starter puzzles</button><small>Source · Lichess open puzzle database · CC0</small></div>
}
