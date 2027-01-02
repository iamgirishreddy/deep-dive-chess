import {makeFen} from 'chessops/fen'
import {latest93,read93,type Last93} from './resume93'
type Place93={id:string,side:Side,path:Path,route?:Path,reverse?:boolean,training?:boolean,live?:Path,manual?:boolean,choice?:boolean,depth?:number,score?:number[],missed?:boolean,review?:Path[],retry?:Path[],root?:number}
import {Tree92,words} from './Tree92'
import {Desk96} from './Desk96'
import {savedShapes,withShapes} from './BoardDrawings'
import {assessments,judgments,replaceGroup} from './annotations'
import type {EnginePack} from './engines'
import type {SearchSettings} from './search-settings'
import {deliver} from './Export80'
import {backup91,restore91,prune91} from './backup91'
import {useWheel91} from './useWheel91'
import {useEngine} from './engine'
import {defaults} from './search-settings'
import {boardSwipe} from './study-input'
import {BoardDrawings,type CommentShape} from './BoardDrawings'
import {BoardAxes} from './BoardAxes'
import {ControlIcon} from './ControlIcon'
import {useMemo,useState,useEffect,useRef} from 'react'
import {parseSan} from 'chessops/san'
import {makeSquare,parseUci} from 'chessops'
import {INITIAL_FEN} from 'chessops/fen'
import {boardCells,positionAt,readGame,type Path} from './chess'
import {Piece} from './Piece'

import {openDB} from 'idb'
import {ChildNode,makePgn} from 'chessops/pgn'
import {makeSan} from 'chessops/san'
import Importer from './import87.worker?worker&inline'
import {examples} from './starter87'
import './practice87.css'
import './layout92.css'
import {grade,newId,progressKey,readProgress,type Line,type Side,type Progress} from './review86'
const key='openingLines85'
function load():Line[]{
 try{const rows=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(rows)?rows:[]}catch{return []}
}
function inspect(pgn:string){
 try{
  const game=readGame(pgn)
  const start=positionAt(game,[])
  if(start.fen===INITIAL_FEN&&game.headers.get('DeepDiveMode')!=='Free')return game
 }catch{}
}
export function Opening85({focus:fullView=false,toggleFocus,resumeNow=false,appearance,config=defaults,manager,playFen,countPV=1,pack,fullUrl,pgn,style,library,enter,currentPath,standalone=false,exit,coordinates="Four sides",theme="Light",onTheme}:{focus?:boolean,toggleFocus?:()=>void,resumeNow?:boolean,appearance?:React.ReactNode,config?:SearchSettings,manager?:React.ReactNode,playFen?:(s:string)=>void,countPV?:number,pack?:EnginePack,fullUrl?:string,coordinates?:string,theme?:string,onTheme?:(s:string)=>void,standalone?:boolean,exit?:()=>void,currentPath:Path,pgn:string,style:string,library:()=>void,enter:()=>void}){
 const [sheet,popup]=useState(''),[enginePanel,panel]=useState(false),[explain,explanation]=useState('')
 const ignore=useRef(0)
 const drag=useRef<{x:number,y:number,sq:string}|null>(null)
 const [lines,setLines]=useState(load)
 const [marks,draw]=useState<Record<string,CommentShape[]>>({})
 const [drawMode,toggleDraw]=useState(false)
 const [typed,type]=useState('')
 const [ready,init]=useState(false)
 const [mode,modeTo]=useState<'menu'|'study'|'play'>('menu')
 const [cursor,seek]=useState<Path>([])
 const [workerText,loading]=useState('')
 const worker=useRef<Worker|null>(null)
 const db=useMemo(()=>openDB('practice87',1,{upgrade(d){d.createObjectStore('books')}}),[])
 useEffect(()=>{let alive=true
 db.then(d=>d.get('books','chapters')).then(rows=>{if(alive){if(rows)setLines(rows);init(true)}}).catch(()=>{warn('Browser storage unavailable. Changes will only last this session.');init(true)})
 return ()=>{alive=false;worker.current?.terminate()}
 },[])
 const [page,show]=useState(0)
 const [query,search]=useState('')
 const [root,focus]=useState(-1)
 const [idx,choose]=useState(-1)
 const source=lines[idx]?.pgn??pgn
 const game=useMemo(()=>inspect(source),[source])
 const [name,label]=useState('')
 const [both,includeBoth]=useState(false)
 const [reverse,reverseTo]=useState(false)
 const [engine,runEngine]=useState(false)
 const swipe=useRef<{x:number,y:number,t:number}|null>(null)
 const [side,color]=useState<Side>(read93<Place93>('study91')?.side??lines.find(l=>l.pgn===source)?.side??'white')
 const [depth,limit]=useState(24)
 const [busy,wait]=useState(false)
 const [note,report]=useState('')
 const [revision,refresh]=useState(0)
 const [manual,setManual]=useState(false)
 const [branch,offer]=useState<Path>()
 const replies=game&&branch?positionAt(game,branch):undefined
 const [path,go]=useState<Path>()
 const [from,pick]=useState('')
 const [message,say]=useState('')
 const [storage,warn]=useState('')
 const [review,queue]=useState<Path[]>([])
 const [done,finish]=useState(false)
 const [score,count]=useState([0,0])
 const [last,reply]=useState('')
 const [missed,mark]=useState(false)
 const active=idx>=0?idx:lines.findIndex(l=>l.pgn===source)
 const line=lines[active]
 const progress=useMemo(()=>readProgress(line,side),[line,side,revision])
 const cards=Object.values(progress.cards)
 const due=cards.filter(c=>c.due<=Date.now()).sort((a,b)=>a.due-b.due).map(c=>c.path)
 const nextReview=cards.filter(c=>c.due>Date.now()).sort((a,b)=>a.due-b.due)[0]
 const here=source===pgn&&currentPath.length>0&&currentPath.length<depth&&game?positionAt(game,currentPath):undefined
 function updateProgress(fn:(progress:Progress)=>Progress){
  if(!line)return
  const next=fn(readProgress(line,side))
  if(!line.id){
   const migrated={...line,id:newId()}
   if(!persist(lines.map(l=>l===line?migrated:l)))return
   line.id=migrated.id
  }
  try{localStorage.setItem(progressKey(line,side),JSON.stringify(next));refresh(n=>n+1)}
  catch{warn('Could not save practice progress. Check available storage.')}
 }
 function loadFile(file:File){
 if(file.size>5242880){warn('Choose a PGN of 5 MB or less.');return}
 wait(true);report('');warn('');loading('Reading…')
 const w=worker.current=new Importer()
 function stop(){w.terminate();wait(false);worker.current=null}
 w.onerror=()=>{stop();warn('Import failed. Check the PGN.')}
 w.onmessage=({data})=>{
 if(data.percent!==undefined){loading('Reading '+data.percent+'%');return}
 stop()
 if(data.error){warn(data.error);return}
 const merged=lines.slice()
 const seen=new Map(merged.map((l,i)=>[l.pgn,i]))
 let shared=0,duplicate=0
 for(const row of data.rows as Line[]){
  const i=seen.get(row.pgn)
  if(i===undefined){seen.set(row.pgn,merged.length);merged.push({...row,both});continue}
  if(!merged[i].both&&(both||merged[i].side!==side)){merged[i]={...merged[i],both:true};shared++}
  else duplicate++
 }
 const count=merged.length-lines.length
 if(count||shared){persist([...merged.slice(lines.length),...merged.slice(0,lines.length)]);choose(-1);search('');show(0)}
 report(count+' added · '+shared+' extended to both sides · '+duplicate+' duplicates · '+data.skipped+' unsupported or unreadable')
 }
 w.postMessage({file,side})
 }
 function bookmark(){
  if(!here||here.position.turn!==side)return
  if(!line){
   if(pgn.length>500000){warn('This game is too large to save as a practice copy.');return}
   const misses:Record<Side,Path[]>={white:[],black:[]}
   misses[side]=[currentPath]
   if(!persist([...lines,{id:newId(),name:(game?.headers.get('Event')||'Study')+' · Move '+here.position.fullmoves,side,pgn,misses}]))return
   choose(lines.length)
  }else updateProgress(p=>grade(p,currentPath,false))
  report('Position marked for review. Practise the recorded move or a saved variation.')
 }
 const turn=useMemo(()=>game&&path?positionAt(game,path):undefined,[game,path])
 const cells=turn?boardCells(turn.position):[]
 const options=turn?.node.children.flatMap((child,i)=>{
  const san=child.data.san,m=parseSan(turn.position,san)
  return m&&'from' in m?[{i,san,a:makeSquare(m.from),b:san.startsWith('O-O')?(san.startsWith('O-O-O')?'c':'g')+makeSquare(m.from)[1]:makeSquare(m.to)}]:[]
 })??[]
 const [selected,selectRows]=useState<number[]|null>(null)
 const undoneBranch=useRef<string|undefined>(undefined)
 const [removed,undoRows]=useState<Line[]|null>(null)
 function persist(rows:Line[]){
 selectRows(null);undoRows(null);undoneBranch.current=undefined
 setLines(rows)
 db.then(d=>d.put('books',rows,'chapters')).catch(()=>warn('Changes are in memory only. Export your PGN before closing.'))
 return true
 }
 function revise(add:boolean){
  if(!path)return
  mark(add)
  updateProgress(p=>grade(p,path,!add))
  if(add)setRetry(old=>old.some(x=>x.join()===path.join())?old:[...old,path])
 }
 const [retry,setRetry]=useState<Path[]>([])
 function advance(next:Path,drill=false){
  if(!game)return
  pick('');say('');mark(false)
  let pos=positionAt(game,next)
  if(pos.position.turn!==side&&(drill||next.length<depth)){
   const moves=pos.node.children.map((c,i)=>({i,san:c.data.san})).filter(c=>parseSan(pos.position,c.san))
   if(moves.length){
    if(manual&&moves.length>1){seek(next);offer(next);go(undefined);return}
    const m=moves[Math.floor(Math.random()*moves.length)]
    reply(m.san);next=[...next,m.i];pos=positionAt(game,next)
   }
  }
  if(pos.blocked||(!drill&&next.length>=depth)||pos.position.turn!==side||!pos.node.children.some(c=>parseSan(pos.position,c.data.san))){
   if(!drill)updateProgress(p=>({...p,resume:undefined}))
   follow(next);modeTo("study");finish(true);go(undefined);return
  }
  if(!drill)updateProgress(p=>({...p,resume:next}))
  seek(next);go(next)
 }
 function start(list:Path[]=[],origin:Path=[]){explanation('');playback(false);panel(false);
  if(line&&!line.id){
   const migrated={...line,side,id:line.id||newId()}
   if(!persist(lines.map(l=>l===line?migrated:l)))return
   Object.assign(line,migrated)
  }
  finish(false);count([0,0]);setRetry([]);reply('');queue(list)
  reverseTo(false);runEngine(false);modeTo('play');offer(undefined)
  advance(list[0]??(origin.length?origin:root>=0&&side==='black'?[root]:origin),list.length>0)
 }
 function tap(sq:string,own:boolean,origin=from){
  if(own){pick(from===sq?'':sq);return}
  if(!origin||!path)return
  const match=options.find(m=>m.a===origin&&m.b===sq&&(root<0||path.length||review.length||root===m.i))
  if(!match){revise(true);say('Outside this line. Try again.');pick('');return}
  explanation(words(positionAt(game!,[...path,match.i]).node instanceof ChildNode?(positionAt(game!,[...path,match.i]).node as ChildNode<any>).data.comments:[]))
  count(([ok,n])=>[ok+(missed?0:1),n+1])
  if(!missed)revise(false)
  if(review.length){
   queue(review.slice(1))
   if(review.length===1){follow([...path,match.i]);modeTo("study");finish(true);go(undefined);return}
   reply('');advance(review[1],true)
  }else advance([...path,match.i])
 }
 const visible=useMemo(()=>lines.map((l,i)=>({l,i})).filter(({l})=>(l.both||l.side===side)&&l.name.toLowerCase().includes(query.toLowerCase())),[lines,query,side])
 const [auto,playback]=useState(false)
 const [variation,remember]=useState<Path>([])
 const chapter=useMemo(()=>visible.findIndex(x=>x.i===idx),[visible,idx])
 function stepChapter(delta:number){
  if(mode!=='study'||chapter<0)return
  const target=chapter+delta
  if(!visible[target])return
  open(visible[target].i,side);show(25*Math.floor(target/25))
 }
 function removeRows(ids:number[],sideOnly=false){
  const picked=new Set(ids)
  const shared=ids.some(i=>lines[i].both)
  const what=ids.length===1?'“'+lines[ids[0]].name+'”':ids.length+' chapters'
  if(!confirm((sideOnly?'Remove '+what+' from '+side+' only?':'Delete '+what+'?'+(shared?' Shared chapters will disappear from both White and Black.':''))+' Your original PGN files stay unchanged.'))return
  persist(lines.flatMap((l,i):Line[]=>!picked.has(i)?[l]:sideOnly&&l.both?[{...l,both:false,side:side==='white'?'black':'white'}]:[]))
  if(recent&&ids.some(i=>lines[i].id===recent.id)&&(!sideOnly||recent.side===side)){
   setRecent(undefined);localStorage.removeItem('study91')
   if(read93<Last93>('last93')?.kind==='Opening')localStorage.removeItem('last93')
  }
  undoRows(lines);choose(-1);show(0);leave()
 }
 function open(i:number,c:Side,route:Path=[]){explanation('');
 playback(false);remember(route);selectRows(null)
 reverseTo(false);runEngine(false);choose(i);color(c);seek(route);modeTo('study');focus(-1);finish(false);say('');pick('');offer(undefined);go(undefined);report('')
 }
 function create(title:string,moves:string,c:Side){
 const data='[Event "'+title.replace(/["\\]/g,'')+'"]\n\n'+moves+' *'
 const found=lines.findIndex(l=>l.pgn===data&&l.side===c)
 if(found>=0){resumeChapter(found);return}
 persist([{name:title,pgn:data,id:newId(),side:c,misses:{white:[],black:[]}},...lines])
 open(0,c);label('');search('');show(0)
 }
 const playing=mode==='play'
 const live=branch??path??[]
 const pos=useMemo(()=>game&&mode!=='menu'?positionAt(game,cursor):undefined,[game,cursor,mode])
 const history=useMemo(()=>{
 if(!game||mode==='menu')return []
 let n=game.moves
 const route=playing?live:variation
 const out:string[]=[]
 for(let i=0;i<(playing?route.length:Math.max(100,cursor.length,route.length));i++){
 const node=n.children[route[i]??0];if(!node)break
 out.push(node.data.san);n=node
 }
 return out
 },[game,mode,cursor,path,branch,variation])
 const markKey=(line?.id??'current')+'/'+cursor.join('.')
 const currentData=pos?.node instanceof ChildNode?pos.node.data:undefined
 const shapes=marks[markKey]??[]
 const shown=playing?[]:shapes.concat(savedShapes(cursor.length?currentData?.comments:game?.comments))
 useEffect(()=>{
   const back=(e:Event)=>{
    if(e instanceof KeyboardEvent&&e.key!=='Escape')return
    e.stopImmediatePropagation();e.preventDefault()
    if(sheet)popup('')
    else if(fullView)toggleFocus?.()
    else if(drawMode)toggleDraw(false)
    else if(playing){modeTo('study');follow(live);go(undefined);offer(undefined);pick('')}
    else if(mode==='study')leave()
    else exit?.()
   }
   window.addEventListener('deep-dive-back',back,true);window.addEventListener('keydown',back,true)
   return ()=>{window.removeEventListener('deep-dive-back',back,true);window.removeEventListener('keydown',back,true)}
 })
 function changeShapes(value:CommentShape[]){draw(prev=>({...prev,[markKey]:value}))}
 useEffect(()=>{
  if(mode==='menu'||sheet)return
  function keypress(e:KeyboardEvent){
   if(e.isComposing||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return
   if((e.ctrlKey||e.metaKey||e.altKey)&&e.key.toLowerCase()==='n'){e.preventDefault();if(!e.repeat)window.dispatchEvent(new Event('new100'));return}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(line&&!playing)persist(lines);return}
   if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return
   const key=e.key.toLowerCase()
   if(!drawMode&&!playing&&(key==='n'||key==='p')){e.preventDefault();if(!e.repeat)stepChapter(key==='n'?1:-1);return}
   if(!drawMode&&!playing&&key==='s'&&pos){e.preventDefault();window.dispatchEvent(new CustomEvent('edit100',{detail:makeFen(pos.position.toSetup())}));return}
   if(key==='f'&&!drawMode&&toggleFocus){e.preventDefault();if(!e.repeat)toggleFocus();return}
   if(key==='pageup'||key==='pagedown'){e.preventDefault();stepChapter(key==='pagedown'?1:-1);return}
   if(key==='x'&&!drawMode){pick('');reverseTo(v=>!v);return}
   if(['arrowleft','arrowright','home','end'].includes(key)){
    e.preventDefault()
    jump(key==='home'?0:key==='end'?history.length:Math.min(history.length,Math.max(0,cursor.length+(key==='arrowright'?1:-1))))
   }else if(key==='escape'){toggleDraw(false);type('')}
   else if(key==='delete'){changeShapes([]);type('')}
   else if(key==='d'&&!drawMode){toggleDraw(true);type('')}
   else if(drawMode&&new RegExp(typed.length%2?'^[1-8]$':'^[a-h]$').test(key)){
    const str=typed+key
    if(str.length<4){type(str);return}
    const index=(i:number)=>str.charCodeAt(i)-97+8*(Number(str[i+1])-1)
    const from=index(0),to=index(2)
    const rest=shapes.filter(m=>m.from!==from||m.to!==to)
    changeShapes(rest.length===shapes.length?[...rest,{from,to,color:'green'}]:rest)
    type('');toggleDraw(false)
   }
  }
  window.addEventListener('keydown',keypress,true)
  return ()=>window.removeEventListener('keydown',keypress,true)
 })
 useEffect(()=>{type('');toggleDraw(false)},[markKey,mode])
 useEffect(()=>{const el=document.querySelector<HTMLElement>('.record88 [aria-current="step"]')
 const box=el?.closest<HTMLElement>('.record88')
 if(el&&box){const y=el.getBoundingClientRect().top-box.getBoundingClientRect().top;if(y<0||y>box.clientHeight-32)box.scrollTop+=y-box.clientHeight/2}},[cursor])
 function jump(i:number,tick=false){if(!tick)playback(false);pick('');seek(Array.from({length:i},(_,j)=>(playing?live:variation)[j]??0))}
 useEffect(()=>{
  if(!auto)return
  if(mode!=='study'||cursor.length>=history.length){playback(false);return}
  const stop=()=>playback(false)
  document.addEventListener('visibilitychange',stop)
  const timer=setTimeout(()=>jump(cursor.length+1,true),1100)
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',stop)}
 },[auto,mode,cursor,history.length])
 function follow(route:Path){playback(false);remember(route);seek(route)}
 function add(san:string){
 playback(false);if(!pos||!game)return
 const m=parseUci(san.replace('=','').toLowerCase())??parseSan(pos.position,san)
 if(!m||!pos.position.isLegal(m)){say('That move is not legal here.');pick('');return}
 const normal=makeSan(pos.position,m)
 let i=pos.node.children.findIndex(n=>n.data.san===normal)
 if(i<0){
 const copy=readGame(source)
 const target=positionAt(copy,cursor).node
 i=target.children.push(new ChildNode({san:normal}))-1
 const next=makePgn(copy)
 if(line)saveEdit(next)
 else{persist([{name:'My study',pgn:next,id:newId(),side,misses:{white:[],black:[]}},...lines]);choose(0)}
 }
 follow([...cursor,i]);pick('');say('');finish(false)
 }
 function press(sq:string,code:string){playback(false);
 if(!pos)return
 const own=code!=='.'&&(pos.position.turn==='white'?code===code.toUpperCase():code===code.toLowerCase())
 if(playing){if(!branch&&cursor.length===live.length)tap(sq,own);return}
 if(own){pick(from===sq?'':sq);return}
 if(!from)return
 movePair(from,sq)
 }
 function movePair(from:string,sq:string){
 if(!pos)return
 const piece=pos.position.board.get(('abcdefgh'.indexOf(from[0])+8*(Number(from[1])-1)))
 const castle=piece?.role==='king'&&Math.abs(from.charCodeAt(0)-sq.charCodeAt(0))===2
 const promotion=piece?.role==='pawn'&&/[18]$/.test(sq)
 add(castle?(sq[0]==='g'?'O-O':'O-O-O'):from+sq+(promotion?'='+((prompt('Promote to Q, R, B or N','Q')||'Q').toUpperCase()):''))
 }
 function leave(){playback(false);runEngine(false);modeTo('menu');go(undefined);offer(undefined);pick('');say('');finish(false)}
 const flipped=(side==='black')!==reverse
 const analysis=useEngine(pos?.fen??INITIAL_FEN,!!pos&&mode==='study'&&engine&&enginePanel,countPV,config,pack,fullUrl)
 function addEngineLine(){
  if(!pos||!analysis.result?.variation||playing)return
  const copy=readGame(source),target=positionAt(copy,cursor)
  let node=target.node
  const route=cursor.slice()
  for(const token of analysis.result.variation){
   const m=parseUci(token)
   if(!m||!target.position.isLegal(m))break
   const san=makeSan(target.position,m)
   let i=node.children.findIndex(n=>n.data.san===san)
   if(i<0)i=node.children.push(new ChildNode({san}))-1
   node=node.children[i];route.push(i);target.position.play(m)
  }
  if(route.length===cursor.length)return
  const next=makePgn(copy)
  if(line)saveEdit(next)
  else{persist([{name:'My analysis',pgn:next,id:newId(),side,misses:{white:[],black:[]}},...lines]);choose(0)}
  runEngine(false);follow(route);say('Line saved to your practice copy.')
 }
 const wheel91=useWheel91(d=>jump(Math.min(history.length,Math.max(0,cursor.length+d))))
 const [recent,setRecent]=useState(()=>read93<Place93>('study91'))
 const attempted=useRef(false)
 const lastIndex=useMemo(()=>recent?.side===side?lines.findIndex(x=>x.id===recent.id&&(x.side===side||x.both)):-1,[lines,recent,side])
 function resumeChapter(i:number,saved?:Place93){
  const chapter=lines[i],g=chapter&&inspect(chapter.pgn)
  const r=saved??read93<Place93>('place93/'+chapter?.id+'/'+side)
  const valid=(p?:Path):p is Path=>!!g&&Array.isArray(p)&&p.every(k=>Number.isInteger(k)&&k>=0)&&!positionAt(g,p).blocked
  if(!r||!chapter||r.id!==chapter.id||r.side!==side||!valid(r.path)){open(i,side);return}
  open(i,side,r.path);reverseTo(!!r.reverse)
  if(valid(r.route))remember(r.route)
  if(r.depth)limit(r.depth)
  setManual(!!r.manual);queue([]);setRetry([])
  if(r.training&&valid(r.live)){
   modeTo('play');panel(false);focus(r.root??-1);mark(!!r.missed)
   if(r.choice)offer(r.live);else go(r.live)
   if(r.score)count(r.score)
   queue(r.review??[]);setRetry(r.retry??[])
  }
 }
 useEffect(()=>{
  if(!ready||attempted.current)return
  attempted.current=true
  if(lastIndex>=0&&recent){
   if(resumeNow)resumeChapter(lastIndex,recent)
  }else if(read93<Last93>('last93')?.kind==='Opening'&&!storage){
   localStorage.removeItem('last93')
   if(resumeNow)report('That opening is no longer available. Choose another chapter.')
  }
 },[ready])
 useEffect(()=>{
  if(mode==='menu'||!line?.id)return
  const value:Place93={id:line.id,side,path:cursor,route:playing?live:variation,reverse,training:playing,depth,manual,
   ...(playing?{live,choice:!!branch,score,missed,root,review,retry}:{})}
  setRecent(value)
  try{
   const json=JSON.stringify(value)
   localStorage.study91=json
   localStorage.setItem('place93/'+line.id+'/'+side,json)
   latest93('Opening',line.name+' · '+(side==='white'?'White':'Black'))
  }catch{warn('Could not save your place. Check device storage.')}
 },[mode,line,side,cursor,reverse,variation,path,branch,manual,depth,missed,score,review,retry])
 function saveEdit(next:string){
  if(!line)return
  persist(lines.map((l,i)=>i===active?{...l,pgn:next}:l));undoRows(lines);undoneBranch.current=line.id
 }
 function edit(text?:string,nag?:number){
  const g=readGame(source),n=positionAt(g,cursor).node
  if(!(n instanceof ChildNode))return
  if(text!==undefined)n.data.comments=[...(n.data.comments??[]).flatMap((s:string)=>s.match(/\[%[^\]]+\]/g)??[]),text.replace(/[{}]/g,'').trim()].filter(Boolean)
  if(nag!==undefined)n.data.nags=nag?replaceGroup(n.data.nags??[],nag<7?judgments:assessments,nag):[]
  saveEdit(makePgn(g));popup('')
 }
 function promoteLine(){
  if(!line)return
  const {g,next}=prune91(line,cursor,true)
  next.pgn=makePgn(g);persist(lines.map((x,i)=>i===active?next:x));undoRows(lines);undoneBranch.current=next.id
  follow([...cursor.slice(0,-1),0]);focus(-1);queue([]);setRetry([])
 }
 function cutLine(){
  if(!line||!cursor.length||!confirm('Delete '+history[cursor.length-1]+' and all moves after it in this branch?'+(line.both?' This affects both colours.':'')+' Your source PGN stays unchanged.'))return
  try{
   const {g,next}=prune91(line,cursor)
   next.pgn=makePgn(g)
   persist(lines.map((x,i)=>i===active?next:x));undoRows(lines);undoneBranch.current=next.id
   follow(cursor.slice(0,-1));focus(-1);setRetry([]);finish(false);queue([]);runEngine(false);say('Variation deleted.')
  }catch{warn('Could not remove this variation. Check available storage.')}
 }
 const board=pos?boardCells(pos.position):[]
 const trainingMoves=options.filter(m=>root<0||path?.length||review.length||root===m.i)
 return <div className="prep87" data-focus={fullView} onKeyDown={e=>e.stopPropagation()}>
 <div className="top87"><button onClick={()=>fullView?toggleFocus?.():mode!=='menu'?leave():exit?.()} disabled={standalone&&mode==='menu'}>{fullView?'‹ Exit':mode==='menu'?(standalone?'♞':'‹ Home'):'‹ Openings'}</button><b>{mode==='menu'?'Deep Dive Chess':'Opening preparation'}</b>{mode!=='menu'&&<button aria-label="Opening options" onClick={()=>{playback(false);popup('Opening options')}}>⋮</button>}</div>
 {sheet&&<div className="sheet92" onClick={e=>{if(e.target===e.currentTarget)popup('')}}><section role="dialog" aria-label={sheet}>
 <strong>{sheet}</strong>{sheet==='Opening options'&&toggleFocus&&<button onClick={()=>{popup('');toggleFocus()}}>{fullView?'Exit full screen':'Full screen'}</button>}{sheet==='Opening options'&&<button className="teach100" onClick={()=>{popup('');window.dispatchEvent(new Event('teach100'))}}>Teaching tools</button>}
 {sheet==='Appearance'?appearance:sheet==='Engine Manager'?manager:sheet==='Move actions'?<>
 {pos&&pos.node.children.length>0&&cursor.length<depth&&<button onClick={()=>{popup('');start([],cursor)}}>Train from here</button>}
 {line&&<><textarea aria-label="Move comment" defaultValue={words(currentData?.comments)}/><button onClick={e=>edit(e.currentTarget.parentElement!.querySelector('textarea')!.value)}>Save comment</button>
 <select aria-label="Annotate move" value="" onChange={e=>edit(undefined,+e.target.value)}><option disabled value="">Annotate move</option>{[...judgments,...assessments].map(([id,s,t])=><option key={id} value={id}>{s} {t}</option>)}<option value="0">Clear symbols</option></select>
 {!!cursor.at(-1)&&<button onClick={()=>{promoteLine();popup('')}}>Promote variation</button>}
 {pos?.position.turn===side&&!!pos.node.children.length&&<button onClick={()=>{updateProgress(p=>grade(p,cursor,false));popup('');say('Marked for review.')}}>Mark for revision</button>}
 <button onClick={()=>{cutLine();popup('')}}>Delete variation from this move</button></>}
 {pos&&<><button onClick={()=>{navigator.clipboard.writeText(pos.fen).then(()=>say('FEN copied.')).catch(()=>say(pos.fen));popup('')}}>Copy FEN</button>
 {playFen&&<button onClick={()=>playFen(pos.fen)}>Play from here</button>}</>}
 </>:<>
 {appearance&&<button onClick={()=>popup('Appearance')}>Appearance</button>}
 {!playing&&<button onClick={()=>{document.querySelector('.desk87 .study-divider')?.dispatchEvent(new Event('focus92'));popup('')}}>Toggle board focus</button>}
 <button onClick={()=>{reverseTo(!reverse);popup('')}}>Flip board</button>
 {!playing&&<>
 <button onClick={()=>{panel(!enginePanel);runEngine(false);popup('')}}>{enginePanel?'Remove':'Add'} engine panel</button>
 {manager&&<button onClick={()=>popup('Engine Manager')}>Engine Manager</button>}
 {line&&shapes.length>0&&<button onClick={()=>{saveEdit(withShapes(source,cursor,shown));changeShapes([]);popup('')}}>Save arrows</button>}
 {line&&<><button onClick={()=>{const name=prompt('Chapter name',line.name)?.trim();if(name)persist(lines.map((l,i)=>i===active?{...l,name}:l));popup('')}}>Rename chapter</button>
 <button onClick={()=>{if(confirm('Reset training progress for this colour?')){updateProgress(()=>({cards:{}}));setRetry([]);finish(false)}popup('')}}>Reset training progress</button></>}
 <button onClick={()=>{void deliver('Opening.pgn',new Blob([source],{type:'application/x-chess-pgn'}),true).catch(()=>warn('Export cancelled or unavailable.'));popup('')}}>Export chapter PGN</button>
 <button onClick={()=>{void deliver('Repertoire.pgn',new Blob([source],{type:'application/x-chess-pgn'})).catch(()=>warn('Sharing unavailable.'));popup('')}}>Share chapter</button>
 <button onClick={()=>{popup('');leave();requestAnimationFrame(()=>document.querySelectorAll<HTMLDetailsElement>('.menu87 details')[2]?.querySelector('summary')?.click())}}>Import PGN</button>
 <button onClick={()=>{popup('');const d=document.querySelector<HTMLDetailsElement>('.right87 details');if(d){d.open=true;d.scrollIntoView()}}}>Practice options</button>
 </>}</>}
 <button onClick={()=>popup('')}>Close</button></section></div>}
 {storage&&<p role="alert">{storage}</p>}
 {mode==='menu'?<div className="menu87">
 <h1>Train openings</h1>
 {!ready?'Loading…':busy?<><p>{workerText}</p>{workerText!=='Restoring…'&&<button onClick={()=>{worker.current?.terminate();wait(false)}}>Cancel import</button>}</>:<>
 <div className="pair87">{(['white','black'] as const).map(c=><button key={c} aria-pressed={side===c} onClick={()=>{selectRows(null);color(c);includeBoth(false);search('');show(0);report('')}}>Play as {c==='white'?'White':'Black'}</button>)}</div>
 {lastIndex>=0&&recent&&<button onClick={()=>{search('');resumeChapter(lastIndex,recent)}}>Continue · {lines[lastIndex].name}</button>}
 <details open={!lines.length}><summary>Try a starter line</summary>
 <p>Short practice examples. Choose a line to study, then tap Train.</p>
 {examples.map(([t,m],i)=>(i<4)===(side==='white')&&<button key={t} onClick={()=>create(t,m,side)}>{t} ›</button>)}</details>
 <details><summary>Create my repertoire</summary><input aria-label="Name" placeholder="Name your opening (optional)" maxLength={65} value={name} onChange={e=>label(e.target.value)}/><button className="primary87" onClick={()=>create(name.trim()||'My '+side+' repertoire '+(lines.length+1),'',side)}>Build on board</button></details>
 <details><summary>Import PGN</summary><p>Up to 5 MB per file. Standard starting positions. Each game becomes a chapter.</p><label>Prepare for <select aria-label="Import for" value={both?'both':side} onChange={e=>{selectRows(null);includeBoth(e.target.value==='both');if(e.target.value!=='both')color(e.target.value as Side);search('');show(0)}}><option value="white">White</option><option value="black">Black</option><option value="both">Both colours</option></select></label>{both&&<small>Shared moves and separate scores. Choose either colour above to practise.</small>}<input type="file" aria-label="Opening PGN" accept=".pgn,.txt" onChange={e=>{const f=e.target.files?.[0];if(f)loadFile(f);e.target.value=''}}/></details>
 <details><summary>Repertoire backup</summary>
 <small>Both colours and training progress. Restore adds missing chapters and keeps existing copies.</small>
 <button disabled={!lines.length} onClick={async()=>{try{await backup91(lines);report('Backup exported.')}catch{warn('Could not save the backup. Check file size and storage.')}}}>Save opening backup</button>
 <label>Restore opening backup<input type="file" accept=".json" onChange={async e=>{
 const file=e.target.files?.[0];e.target.value=''
 if(!file||!confirm('Add missing chapters from this backup? Existing chapters will be kept.'))return
 loading('Restoring…');wait(true)
 try{const fresh=await restore91(file,lines);if(fresh.length){persist([...fresh,...lines]);choose(-1);show(0);search('')};report(fresh.length+(fresh.length===1?' chapter restored.':' chapters restored.'))}
 catch{warn('Check the opening backup file and device storage.')}finally{wait(false)}
 }}/></label></details>
 {note&&<p role="status">{note}</p>}
 {!standalone&&game&&game.moves.children.length>0&&<button onClick={()=>open(-1,side,currentPath)}>Study current game</button>}
 {removed&&<button onClick={()=>{persist(removed);show(0)}}>Undo removal</button>}
 {!!lines.length&&<><div className="manage90"><h3>My {side} chapters · {visible.length}</h3>{!!visible.length&&<button onClick={()=>selectRows(selected?null:[])}>{selected?'Cancel':'Manage'}</button>}</div>
 {selected&&<>
 <div className="pair87"><button onClick={()=>selectRows(selected.length===visible.length?[]:visible.map(x=>x.i))}>{selected.length===visible.length?'Clear selection':'Select all ('+visible.length+')'}</button>
 <button disabled={!selected.length} onClick={()=>removeRows(selected)}>Delete ({selected.length})</button></div>
 {selected.length===1&&<button onClick={()=>{const i=selected[0],n=prompt('Chapter name',lines[i].name)?.trim();if(n)persist(lines.map((l,j)=>j===i?{...l,name:n}:l))}}>Rename chapter</button>}
 {!!selected.length&&selected.every(i=>lines[i].both)&&<button onClick={()=>removeRows(selected,true)}>Remove from {side} only</button>}
 </>}
 {lines.length>6&&<input placeholder="Search chapters" value={query} onChange={e=>{selectRows(null);search(e.target.value);show(0)}}/>}
 {visible.slice(page,page+25).map(({l,i})=>selected?<label className="check90" key={l.id??i}><input type="checkbox" checked={selected.includes(i)} onChange={e=>selectRows(e.target.checked?[...selected,i]:selected.filter(k=>k!==i))}/>{l.name}{l.both?' · Both':''}</label>:<button key={l.id??i} onClick={()=>resumeChapter(i)}>{l.name}{l.both?' · Both':''}</button>)}
 {page>0&&<button onClick={()=>show(page-25)}>Previous chapters</button>}{page+25<visible.length&&<button onClick={()=>show(page+25)}>More chapters</button>}</>}
 </>}</div>:pos&&game?<Desk96 name="desk87" title={line?.name||'Current game'} meta={'Opening preparation · '+(side==='white'?'White':'Black')} coordinates={coordinates} flip={flipped} black={pos.position.turn==='black'} at={cursor.length} max={history.length} jump={jump} change={()=>reverseTo(v=>!v)} menu={()=>{playback(false);popup('Opening options')}} auto={auto} locked={playing} toggle={()=>{if(!auto&&cursor.length===history.length)jump(0);playback(!auto)}} tabs="Training" board={<div className="board frame87" onPointerDownCapture={e=>{if(e.button===0&&!drawMode&&shapes.length)changeShapes([])}} ref={wheel91} onTouchStart={e=>{const t=e.touches[0];swipe.current=!drawMode&&e.touches.length===1?{x:t.clientX,y:t.clientY,t:performance.now()}:null}} onTouchCancel={()=>swipe.current=null} onTouchEnd={e=>{const a=swipe.current,t=e.changedTouches[0];swipe.current=null;if(a){const action=boardSwipe(t.clientX-a.x,t.clientY-a.y,performance.now()-a.t);if(action==='flip'){pick('');reverseTo(v=>!v)}else if(action)stepChapter(action==='next'?1:-1)}}} data-coordinates={coordinates} onContextMenu={e=>e.preventDefault()}>{board.map((_,v)=>{
 const i=flipped?63-v:v,sq='abcdefgh'[i%8]+(8-Math.floor(i/8)),c=board[i]
 return <button type="button" key={sq} aria-label={sq} className={(i+Math.floor(i/8))%2?'blue87':''} aria-pressed={from===sq} onPointerDown={e=>{if(!drawMode&&e.button===0&&c!=='.'&&pos.position.board.getColor(('abcdefgh'.indexOf(sq[0])+8*(Number(sq[1])-1)) as any)===pos.position.turn){drag.current={sq,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)}}}
 onPointerCancel={()=>drag.current=null} onPointerUp={e=>{
 const a=drag.current;drag.current=null
 if(!a||Math.hypot(a.x-e.clientX,a.y-e.clientY)<10)return
 const z=document.elementFromPoint(e.clientX,e.clientY)?.closest('.frame87 button')?.getAttribute('aria-label')
 if(!z||z===a.sq)return
 swipe.current=null;ignore.current=performance.now()+350
 if(playing){if(!branch&&cursor.length===live.length)tap(z,false,a.sq)}
 else movePair(a.sq,z)
 }} onClick={()=>{if(performance.now()>ignore.current)press(sq,c)}}>
 {c!=='.'&&<Piece style={style} code={c}/>}
 {coordinates==='Inside'&&v%8===0&&<i>{sq[1]}</i>}{coordinates==='Inside'&&v>55&&<em>{sq[0]}</em>}</button>
 })}<BoardAxes coordinates={coordinates} flipped={flipped}/>
 <BoardDrawings key={markKey} best={engine&&!playing&&localStorage.engineBestArrow!=='off'?analysis.result?.best:undefined} shapes={shown} enabled={drawMode} flipped={flipped} change={changeShapes}/></div>
}>
 {drawMode&&<small>Drag between squares or type a move like e2e4. {typed}</small>}
 {!playing&&chapter>=0&&visible.length>1&&<div className="manage90"><button aria-label="Previous chapter" disabled={!chapter} onClick={()=>stepChapter(-1)}>‹</button><span>Chapter {chapter+1} of {visible.length}</span><button aria-label="Next chapter" disabled={chapter+1===visible.length} onClick={()=>stepChapter(1)}>›</button></div>}
 <small className="side89" title="Swipe down on the board or press X to flip">{side==='black'?'♟ Preparing as Black':'♙ Preparing as White'}{reverse?' · Flipped':''} · {pos.position.turn==='white'?'White':'Black'} to move</small>
 {removed&&undoneBranch.current&&undoneBranch.current===line?.id&&!playing&&<button onClick={()=>{const g=readGame(removed[active].pgn);persist(removed);follow(cursor.slice(0,positionAt(g,cursor).validPly));say('Edit undone.')}}>Undo edit</button>}
 {!playing&&words(game.comments)&&<small>{words(game.comments)}</small>}
 {explain&&<p>{explain}</p>}
 {!playing?<Tree92 key={line?.id??"current"} node={game.moves} cursor={cursor} jump={follow} actions={p=>{follow(p);popup("Move actions")}}/>:<div className="record88" aria-label="Move history">{history.map((m,i)=><button key={i} aria-current={i+1===cursor.length?'step':undefined} onClick={()=>jump(i+1)}>{i%2?'':1+i/2+'. '}{m}</button>)}</div>}
 {playing?<>{cursor.length!==live.length?<button className="primary87" onClick={()=>jump(live.length)}>Return to practice</button>:branch&&replies?<><p>Choose the opponent’s reply</p>{replies.node.children.map((n,i)=><button key={i} onClick={()=>{offer(undefined);advance([...branch,i])}}>{n.data.san}</button>)}</>:<>
 <span role="status">{message||'Play your prepared move.'}</span>
 <button onClick={()=>{revise(true);say('Try '+trainingMoves.map(m=>m.san).join(' or '))}}>Hint</button></>}
 <button onClick={()=>{modeTo('study');follow(live);go(undefined);offer(undefined);pick('');say('')}}>Stop training</button></>:<>
 {enginePanel&&<div className="engine89"><button aria-label={engine?'Stop engine':'Start engine'} onClick={()=>runEngine(!engine)}><ControlIcon name={engine?'stop':'play'}/> {pack?.name??(analysis.lite||config.lite?'Stockfish 19 Lite':'Stockfish 19 Full')}</button>
 {engine&&<><span>{analysis.result?.text??'Analysing…'}</span>{analysis.result?.variation&&<button onClick={addEngineLine}>Add line to repertoire</button>}</>}</div>}
 {done&&<strong>{score[0]} of {score[1]} correct on the first try</strong>}
 {done&&retry.length>0&&<button onClick={()=>start(retry)}>Retry missed moves</button>}
 {message&&<span>{message}</span>}
 {cursor.length===0&&line&&!game.moves.children.length&&<><small>{side==='white'?'Play a first move or choose below.':'Choose White’s first move, then add your reply.'} Go back to add another line.</small><div className="moves87">{['e4','d4','c4','Nf3','f4'].map(m=><button key={m} onClick={()=>add(m)}>{m}</button>)}</div></>}
 {pos.node.children.length>1&&<div className="moves87">Replies {pos.node.children.map((n,i)=><button key={i} onClick={()=>follow([...cursor,i])}>{n.data.san}</button>)}</div>}
 {game.moves.children.length>1&&<select aria-label="First move" value={root} onChange={e=>focus(+e.target.value)}><option value={-1}>All first moves</option>{game.moves.children.map((m,i)=><option key={i} value={i}>1. {m.data.san}</option>)}</select>}
 <button disabled={!game.moves.children.some((n,i)=>(root<0||i===root)&&(side==='white'||n.children.length))} className="primary87" onClick={()=>start()}>Train</button>
 {cursor.length>0&&pos.node.children.length>0&&cursor.length<depth&&<button onClick={()=>start([],cursor)}>Train from here</button>}
 {line&&!!due.length&&<button onClick={()=>start(due.slice(0,10))}>Review due · {due.length}</button>}
 {progress.resume&&progress.resume.length>0&&progress.resume.length<depth&&<button onClick={()=>start([],progress.resume)}>Resume training</button>}
 <details><summary>Practice options</summary>
 <small>Scroll over the board to step through this line. Swipe down or press X to flip.</small>
 <label>Through move <select value={depth} onChange={e=>limit(+e.target.value)}>{[6,12,20,30,50].map(n=><option key={n} value={2*n}>{n}</option>)}</select></label>
 <label><input type="checkbox" checked={manual} onChange={e=>setManual(e.target.checked)}/> Choose opponent replies</label>
 {line&&pos.position.turn===side&&pos.node.children.length>0&&<button onClick={()=>{updateProgress(p=>grade(p,cursor,false));say('Marked for review.')}}>Mark for review</button>}
 {nextReview&&<small>Next review · {new Date(nextReview.due).toLocaleDateString()}</small>}
 <button onClick={async()=>{try{await deliver((line?.name||'Opening').replace(/[^a-zA-Z0-9 ._-]/g,'_')+'.pgn',new Blob([source],{type:'application/x-chess-pgn'}),true)}catch{warn('PGN export cancelled or unavailable.')}}}>Export PGN</button>
 {line&&cursor.length>0&&<button onClick={cutLine}>Delete variation from this move</button>}
 {line&&<button onClick={()=>{removeRows([active])}}>Remove chapter</button>}
 </details></>}
 </Desk96>:<button onClick={leave}>Unavailable chapter · Back</button>}
 </div>
}
