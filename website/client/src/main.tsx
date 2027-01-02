import {Teach100,teach} from './Teach100'
import {Privacy99} from './Privacy99'
import {forget94,previousOpening,playable} from './rook94'
import {latest93,read93,type Last93} from './resume93'
import {useWheel91} from './useWheel91'
import {sharedPGN} from './shared89'
import {downloaded} from './packs83'
import {Search83} from './Search83'
import {Worksheet} from './Worksheet81'
import {Activity} from 'react'
import {Room,RoomActions,playRoom,puzzleRooms} from './Room80'
import {Exports,positionPGN} from './Export80'
import {BoardPicker,nameAt,type BoardPreview} from './Boards'
import {MentorSearch} from './MentorSearch'
import {useNavigation} from './navigation'
import {ExtraPuzzles} from './ExtraPuzzles'
import {ToolSymbol,toolLabel} from './ToolSymbol'
import {lc,leela} from './leela'
import {studyActivity,offerRating} from './rating'
import {ControlIcon} from './ControlIcon'
import {BoardAxes} from './BoardAxes'
import {Database} from './Database'
import {deleteToRecovery,snapshotLibrary,restoreSnapshot} from './library-recovery'
import {collectionRecords,duplicateCount,writeCollection} from './collection-management'
import {OpeningTree} from './OpeningTree'
import {orderRows,matchesResult,type ResultFilter} from './library'
import type {InputPreview} from './input-preview'
import {loadGameLink,parseGameLink} from './game-link'
import {SavedReport} from './SavedReport'
import {listenForReport,serviceMain,reconnectBatch} from './batch-control'
import {SoloActivity} from './SoloActivity'
import {Insights} from './Insights'
import {upgrade} from './pro'
import {shareGif} from './share-gif'
import {StudyReview} from './StudyReview'
import {FindImports} from './FindImports'
import {PuzzlePacks} from './PuzzlePacks'
import {Chess} from 'chessops/chess'
import {parseFen,makeFen} from 'chessops/fen'
import {KnightTour} from './KnightTour'
import {useDragPreview} from './DragPreview'
import {Queens} from './Queens'
import {Computer} from './Practice'
import {Divider} from './Divider'
import { GameLinkImport } from './GameLinkImport'
import { useOpening } from './opening'
import {loadSettings,type SearchSettings} from './search-settings'
import {freePosition} from './free-analysis'
import { createRoot } from 'react-dom/client'
import { useCallback, useLayoutEffect, useEffect, useMemo, useRef, useState } from 'react'
import { ChildNode, makePgn, type Node, type PgnNodeData } from 'chessops/pgn'
import { makeSan, parseSan } from 'chessops/san'
import {useFullModel} from './full-model'
import { EngineManager } from './EngineManager'
import { packs,type EnginePack } from './engines'
import { gradeMove } from './training'
import { diagramCells, PositionEditor, positionIssue } from './PositionEditor'
import { INITIAL_FEN } from 'chessops/fen'

import { parseUci, makeUci } from 'chessops/util'
import { boardCells, positionAt, readGame, type Path } from './chess'
import {unlockSound,playMove} from './move-sound'
import { boardSwipe } from './study-input'
import {EnginePanel} from './EnginePanel'
import {saveCopy,saveLine,type Draft} from './analysis-save'
import {eligibleGames} from './eligible-games'
import { changeCollection,recentFiles,collections,fileGames,library, search, words, type GameRow } from './library'
import { isAndroid, pgnFiles, readClipboardText, readIncoming, saveAndroid } from './android'
import {Piece} from './Piece'
import {GameDetails,readDetails,withDetails,type Details} from './game-details'
import {assessments, judgments, marks, groupValue, replaceGroup, glyph} from './annotations'
import {BoardDrawings,savedShapes,withShapes,type CommentShape} from './BoardDrawings'
import './style.css'
import {Start84,meta84} from './Start84'
import './start84.css'
import {Opening85} from './Opening85'
import './study85.css'

import {QuickStart,firstVisit} from './QuickStart'
import example from './opera.pgn?raw'
import {bundles,bundleFor,entries,getEntry,hiddenBundles} from './starter'
const legacyExample = '[Event "Pocket PGN sample"]\n[White "White"]\n[Black "Black"]\n[Result "*"]\n\n1. e4 e5 (1... c5 {The Sicilian Defence.}) 2. Nf3 Nc6 3. Bb5 *'
const pieces: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
const files = 'abcdefgh'
const squareName = (i: number) => files[i % 8] + (8 - Math.floor(i / 8))

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

async function download(filename: string, parts: BlobPart[]) {
  const blob = new Blob(parts, { type: 'application/x-chess-pgn' })
  if (isAndroid) {
    await saveAndroid(filename, blob)
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

async function exportDocument(name:string,content:string){
  const picker=(window as Window & {showSaveFilePicker?:(opts:object)=>Promise<{createWritable:()=>Promise<{write:(s:string)=>Promise<void>;close:()=>Promise<void>}>}>}).showSaveFilePicker
  if(isAndroid || !picker)return download(name,[content])
  try{
    const handle=await picker.call(window,{suggestedName:name,types:[{description:'Chess games',accept:{'application/x-chess-pgn':['.pgn']}}]})
    const writer=await handle.createWritable();await writer.write(content);await writer.close()
  }catch(error){if(!(error instanceof DOMException && error.name==='AbortError'))throw error}
}
function ShareIcon(){
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="m7 11 9-5M7 13l9 5"/><circle cx="5" cy="12" r="2.7"/><circle cx="18" cy="5" r="2.7"/><circle cx="18" cy="19" r="2.7"/></svg>
}
const shortcuts={'Board editor':'✎','Draw on board':'↗','Flip board':'⇅','Save analysis':'▣','Full screen':'⛶','Appearance':'◐','Copy FEN':'⧉','Training':'♞'}
type Shortcut=keyof typeof shortcuts
function App() {
  const [shortcut,setShortcut]=useState<Shortcut>(()=>{
    const saved=localStorage.getItem('boardShortcut')
    return saved&&Object.prototype.hasOwnProperty.call(shortcuts,saved)?saved as Shortcut:'Board editor'
  })

  const pro=true
  const [reportId,setReportId]=useState('')
  useEffect(()=>listenForReport(id=>{setReportId(id);setInsightsPage(true);setPanel('');setFullBoard(false);setMobileTab('library')}),[])
  const [insightsPage,setInsightsPage]=useState(false)
  const [gifBusy,setGifBusy]=useState(false)
  const [markedReviewPly,markReviewPly]=useState<number>()
  const tabs=['Review','Moves','Opening Tree','Database'] as const
  const [notationTab,setNotationTab]=useState<typeof tabs[number]>('Moves')
  const reviewTab=notationTab==='Review'
  const setReviewTab=(review:boolean)=>setNotationTab(review?'Review':'Moves')
  function switchTab(tab:typeof tabs[number]){
    setNotationTab(tab);setPreview(undefined)
    if(notationPane.current)notationPane.current.scrollTop=0
  }
  const tabTouch=useRef<{x:number;y:number}|null>(null)
  const [reviewLine,updateActiveBoard]=useState<BoardPreview>()
  const [boards,storeBoards]=useState<BoardPreview[]>([])
  const [picker,showPicker]=useState(false),[replacement,replaceBoard]=useState<BoardPreview>()
  const [viewMoves,displayMoves]=useState(false)
  const serial=useRef(0)
  const viewing=reviewLine?.id?reviewLine:undefined
  function dismissBoards(){showPicker(false);replaceBoard(undefined)}
  function resetBoards(){storeBoards([]);updateActiveBoard(undefined);dismissBoards()}
  function setPreview(board?:BoardPreview){
    if(board?.id)storeBoards(old=>old.map(b=>b.id===board.id?board:b))
    updateActiveBoard(board)
  }
  function showBoard(board?:BoardPreview){
    dismissBoards();setPlaying(false);setFrom(undefined);setDrawing(false);setChoosing(false)
    setPreview(board);displayMoves(!!board?.databaseGame)
  }
  function openBoard(next:BoardPreview){
    const existing=boards.find(b=>next.source?b.source===next.source:!b.source&&b.origin===next.origin&&b.positions.join('|')===next.positions.join('|'))
    if(existing){showBoard(existing);return}
    const board={...next,id:++serial.current,flipped}
    if(boards.length>=2){replaceBoard(board);showPicker(true);return}
    storeBoards(old=>[...old,board]);showBoard(board)
  }
  function selectBoard(id:number){
    if(!replacement){
      leaveActivity()
      if(id<0){dismissBoards();setPanel(id===-1?playRoom:challenge);return}
    }
    if(replacement){
      storeBoards(old=>old.map(b=>b.id===id?replacement:b))
      showBoard(replacement)
    }else showBoard(boards.find(b=>b.id===id))
  }
  function removeBoard(id:number){
    if(id<0){
      if(!confirm('Close this board? Unsaved progress will be lost.'))return
      if(id===-1){if(!practiceStart?.rook)forget94();beginPractice(undefined)}else rememberChallenge('')
      if(panel===(id===-1?playRoom:challenge))leaveActivity()
      dismissBoards();return
    }
    const b=boards.find(x=>x.id===id)
    if(b&&!b.databaseGame&&!window.confirm('Close this line? Moves you have not added to the study will be lost.'))return
    storeBoards(old=>old.filter(x=>x.id!==id))
    if(viewing?.id===id)updateActiveBoard(undefined)
    if(boards.length===1)dismissBoards()
  }
  function seekBoard(index:number){
    if(viewing)setPreview({...viewing,index:Math.max(0,Math.min(index,viewing.positions.length-1))})
  }
  useEffect(()=>{
    if(viewMoves&&viewing)notationPane.current?.querySelector('[aria-current="step"]')?.scrollIntoView({block:'nearest'})
  },[viewing,viewMoves])
  function explore(start:string,pv:string){
    const pos=Chess.fromSetup(parseFen(start).unwrap()).unwrap(),positions=[start]
    for(const token of pv.split(' ')){const move=parseUci(token);if(!move||!pos.isLegal(move))break;pos.play(move);positions.push(makeFen(pos.toSetup()))}
    setPreview({positions,index:Math.min(1,positions.length-1)})
  }
  const [rows, setRows] = useState<GameRow[]>([])
  const importInput = useRef<HTMLInputElement>(null)
  const [matched,setMatched]=useState(0)
  const [pages,setPages]=useState(0)
  const [more, setMore] = useState(false)
  const [count, setCount] = useState(0)
  const [revision, setRevision] = useState(0)
  const [filtersOpen,setFiltersOpen]=useState(false)
  const [resultFilter,setResultFilter]=useState<ResultFilter>('')
  const [filterPlayer,setFilterPlayer]=useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(()=>savedPage83(localStorage.getItem('activeCollection')||''))
  function savedPage83(k:string){
    try{const n=Number(localStorage.getItem('page83:'+k));return Number.isSafeInteger(n)&&n>0&&n<100000?n:0}catch{return 0}
  }
  const [status, setStatus] = useState('')
  const [importing, setImporting] = useState(false)
  const [backingUp, setBackingUp] = useState(false)
  const [mobileTab, setMobileTab] = useState<'study' | 'library'>('study')
  const [pgn, setPgn] = useState(example)
  const [selected, setSelected] = useState<GameRow>()
  const [path, setPath] = useState<Path>([])
  const [preferredLine, setPreferredLine] = useState<Path>([])
  const [undo, setUndo] = useState<{ pgn: string; path: Path }>()
  const [openFork, setOpenFork] = useState<string>()
  const [choosing, setChoosing] = useState(false)
  const [playing,setPlaying]=useState(false)
  const [training,setTraining]=useState<'white'|'black'>()
  const [items,setItems]=useState<EnginePack[]>([])
  const [activeName,setActive]=useState(localStorage.getItem('analysisEngine')??'')
  const [panel,setPanel]=useState('')
  const [resumeOpening,resumeNow]=useState(false)
  const privacyOrigin=useRef("Help")
  const last93=panel==='Home'?read93<Last93>('last93'):undefined
  const visited93=useRef(false)
  useEffect(()=>{if(panel!=='Train openings')resumeNow(false)},[panel])
  const [settings,setSettings]=useState(loadSettings)
  const model=useFullModel(panel==='Engine Manager')
  const fullUrl=model.ready?'engine/stockfish-19-single.js':undefined
  const analysisSettings=useMemo(()=>({...settings,lite:!model.ready||settings.lite,hash:pro?settings.hash:Math.min(128,settings.hash)}),[settings,pro,model.ready])
  function updateSettings(value:SearchSettings){setSettings(value);localStorage.setItem('searchSettings',JSON.stringify(value))}
  const [lineCount,setLineCount]=useState(Number(localStorage.getItem('analysisLines'))||1)
  const [session,setSession]=useState({total:0,count:0,matches:0,attempts:0})
  useEffect(()=>{if(!isAndroid)void packs().then(setItems).catch(()=>{})
    else void leela.status().then(s=>{if(s.available&&s.installed)setItems([lc])}).catch(()=>{})},[])
  const active=items.find(p=>p.name===activeName)
  const lines=[5,4,3,2,1].find(n=>n<=lineCount && n<=(active?.max??5))??1
  const [panelSide,setPanelSide]=useState(localStorage.getItem('studyPanelSide')==='left'?'left':'right')
  function switchSide(){
    const next=panelSide==='right'?'left':'right'
    setPanelSide(next);localStorage.setItem('studyPanelSide',next);setPanel('')
  }
  function toggleNotationPanel(){
    setShowNotation(!showNotation);localStorage.setItem('notationPanel',showNotation?'hidden':'visible');setPanel('')
  }
  const [showNotation,setShowNotation]=useState(localStorage.getItem('notationPanel')!=='hidden')
  const [freeIndex,setFreeIndex]=useState<number|null>(null)
  const [pending,setPending]=useState<GameRow>()
  const afterDecision=useRef<((saved:boolean)=>void)|undefined>(undefined)
  const originalPgn=useRef<string|undefined>(undefined)
  const layout=0
  const [sound,setSound]=useState(localStorage.getItem('moveSound')!=='off')
  const hold=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
  const origin=useRef({x:0,y:0})
  const ignoreReleaseClick=useRef(false)
  useEffect(()=>{
    const reset=()=>{ignoreReleaseClick.current=false}
    const guard=(event:MouseEvent)=>{
      if(ignoreReleaseClick.current && event.detail){event.preventDefault();event.stopImmediatePropagation()}
    }
    document.addEventListener('pointerdown',reset,true)
    document.addEventListener('click',guard,true)
    return ()=>{document.removeEventListener('pointerdown',reset,true);document.removeEventListener('click',guard,true)}
  },[])
  function cancelHold(){clearTimeout(hold.current)}
  function holdNavigation(action:()=>void):React.ButtonHTMLAttributes<HTMLButtonElement>{
    return {
      onPointerDown(e){
        if (!e.isPrimary || e.button!==0) return
        cancelHold()
        origin.current={x:e.clientX,y:e.clientY}
        hold.current=setTimeout(()=>{ignoreReleaseClick.current=true;setPlaying(false);action()},520)
      },
      onPointerMove(e){if(Math.hypot(e.clientX-origin.current.x,e.clientY-origin.current.y)>9)cancelHold()},
      onPointerUp:cancelHold,onPointerLeave:cancelHold,onPointerCancel:cancelHold,
      onContextMenu(e){e.preventDefault()}
    }
  }
  function moveMenu(target:Path){cancelHold();jump(target);setNotice('');setPanel('Move actions')}
  function moveGestures(target:Path):React.ButtonHTMLAttributes<HTMLButtonElement>{
    return {
      onPointerDown(e){
        cancelHold()
        if(e.button!==0)return
        origin.current={x:e.clientX,y:e.clientY}
        hold.current=setTimeout(()=>{ignoreReleaseClick.current=true;moveMenu(target)},520)
      },
      onPointerMove(e){if(Math.hypot(e.clientX-origin.current.x,e.clientY-origin.current.y)>9)cancelHold()},
      onPointerUp:cancelHold,onPointerLeave:cancelHold,onPointerCancel:cancelHold,
      onContextMenu(e){e.preventDefault();moveMenu(target)},
      onKeyDown(e){if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();moveMenu(target)}}
    }
  }
  useEffect(()=>{if(!sound)return
    window.addEventListener('pointerup',unlockSound);window.addEventListener('keydown',unlockSound)
    return ()=>{window.removeEventListener('pointerup',unlockSound);window.removeEventListener('keydown',unlockSound)}
  },[sound])
  const [showEngine,setShowEngine]=useState(localStorage.getItem('enginePanel')!=='hidden')
  function toggleEnginePanel(){
    setShowEngine(!showEngine)
    if(showEngine)setEngine(false)
    localStorage.setItem('enginePanel',showEngine?'hidden':'visible')
    setPanel('')
  }
  function changeLines(n:number){setLineCount(n);localStorage.setItem('analysisLines',String(n))}
  function selectEngine(name:string){setActive(name);localStorage.setItem('analysisEngine',name)}
  const [feedback,setFeedback]=useState('')
  const grading=useRef<ReturnType<typeof gradeMove>|undefined>(undefined)
  const [guide,setGuide]=useState(-1)
  const [welcome]=useState(()=>localStorage.start84!=='board')
  const [folder84,filter84]=useState('*')
  const [saved84,savedTo]=useState('')
  useEffect(()=>{if(panel!=='Choose PGN')filter84('*')},[panel])
  useEffect(()=>{if(!saved84)return;const t=setTimeout(()=>savedTo(''),4500);return ()=>clearTimeout(t)},[saved84])
  const [guideDetail,setGuideDetail]=useState(false)
  const guideOrigin=useRef<'study'|'library'>('study')
  useEffect(()=>{localStorage.setItem('quickStartSeen','1')},[])
  function guideStep(step:number,detail=false){
    setGuide(step);setGuideDetail(detail)
    setMobileTab(step===1?'library':'study')
    setPanel(step===1&&!detail?'Choose PGN':step===4&&detail?'Board tools':'')
  }
  function exitGuide(){setGuide(-1);setPanel('');setMobileTab(guideOrigin.current)}
  function finishGuide(browse:boolean){
    exitGuide()
    if(browse){setMobileTab('library');setPanel('Starter Library');return}
    const run=async()=>{const first=await getEntry('legends/0');if(first){if(!hidden.includes('legends'))selectCollection(bundles[0].key);await open(first.row,true)}}
    const start=()=>void run().catch(e=>setNotice(errorText(e)))
    if(!guardNewStudy(start))start()
  }
  const previousPanel=useRef('')
  useEffect(()=>{
    if(previousPanel.current && !panel && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const surface=document.querySelector(mobileTab==='library'?'.library':'.workspace')
      surface?.animate([{opacity:0.9},{opacity:1}],{duration:120})
    }
    previousPanel.current=panel
  },[panel,mobileTab])
  const [text,setText]=useState('')
  const [notice,setNotice]=useState('')
  const [draft,setDraft]=useState<Draft>()
  const [collection,setCollection]=useState(localStorage.getItem('activeCollection')??(localStorage.getItem('deepDiveStudy')||localStorage.getItem('deepDiveDraft')?'':bundles[0].key))
  useEffect(()=>{
    if(collection&&!localStorage.getItem('activeCollection'))localStorage.setItem('activeCollection',collection)
  },[collection])
  const starter=bundleFor(collection)
  const [hidden,setHidden]=useState(hiddenBundles),[topics,setTopics]=useState<string[]>([])
  const visible83=bundles.filter(b=>!hidden.includes(b.slug))
  const [topic,setTopic]=useState(''),[level,setLevel]=useState('')
  function hideBundle(slug:string,hide:boolean){
    const next=hide?[...new Set([...hidden,slug])]:hidden.filter(s=>s!==slug)
    localStorage.setItem('hiddenStarters',JSON.stringify(next));setHidden(next)
    if(hide&&slug===starter?.slug)selectCollection('')
  }
  const [recent,setRecent]=useState<string[]>([])
  const [available,setAvailable]=useState<string[]>([])
  const [fileCounts,setFileCounts]=useState<Record<string,number>>({})
  const folderFilter=collection?(JSON.parse(collection)[0]??''):''
  const [checked,setChecked]=useState<Set<string>>(new Set())
  const [eligibleKey,setEligibleKey]=useState('')
  useEffect(()=>{
    let live=true
    setEligibleKey('')
    if(collection&&!starter)void eligibleGames(collection,localStorage.getItem('analysis-scope:'+collection)||'import').then(rows=>{if(live&&rows.length>=10)setEligibleKey(collection)}).catch(()=>{})
    return ()=>{live=false}
  },[collection,revision])
  const list83=useRef<HTMLDivElement>(null)
  const scroll83=useRef(new Map<string,number>())
  const plain83=!query&&!resultFilter&&!topic&&!level
  useEffect(()=>{
    if(collection&&plain83&&mobileTab==='library'){
      try{localStorage.setItem('page83:'+collection,String(page))}catch{}
    }
  },[collection,page,plain83,mobileTab])
  useEffect(()=>{
    if(mobileTab==='library'&&list83.current&&rows.length)
      list83.current.scrollTop=plain83?scroll83.current.get(collection+':'+page)||0:0
  },[rows,mobileTab,plain83,collection,page])
  function selectCollection(key:string){setFiltersOpen(false);setResultFilter('');setFilterPlayer('');if(key!==collection)setTopics([]);setTopic('');setLevel('');setChecked(new Set());localStorage.setItem('activeCollection',key);localStorage.setItem('collectionCleared',key?'no':'yes');setCollection(key);setPage(savedPage83(key));setQuery('')}
  const [quality,setQuality]=useState(0), [assessment,setAssessment]=useState(0)
  const [palette,setPalette]=useState(false)
  const marginTouch=useRef(false)
  const heldSquare=useRef(false)
  const [annotationDirty,setAnnotationDirty]=useState(false)
  useEffect(()=>{if(palette){const timer=setTimeout(()=>setPalette(false),4000);return ()=>clearTimeout(timer)}},[palette])
  const practiceDirty=useRef(false)
  const puzzle=panel==='Chess Activity' || panel==='Knight’s Tour' || panel==='Eight Queens'
  const [practiceStart,beginPractice]=useState<{fen?:string;id:number;resume?:boolean;rook?:boolean;opening?:{fen:string,name:string,side:string};sources?:[string,string][]}>()
  async function homeComputer(resume=false,rook=false,explicit?:string){
    const shown=reviewLine?.positions[reviewLine.index]??fen
    const visible=playable(explicit??shown)
    const study=visible===INITIAL_FEN&&!explicit?playable(localStorage.analysis95||shown):visible
    const main=playable(fen)
    const opening=await previousOpening().catch(()=>undefined)
    const list=[['Analysis',study],['Main analysis',main],['Opening',opening?.fen],['Puzzle',localStorage.puzzle95],['Endgame',localStorage.end95]]
    const sources:[string,string][]=[]
    const seen=new Set([INITIAL_FEN.split(' ').slice(0,4).join(' ')])
    for(const [name,f] of list){
      const good=f&&playable(f)
      if(!good||!name)continue
      const key=good.split(' ').slice(0,4).join(' ')
      if(seen.has(key))continue
      seen.add(key);sources.push([name==='Opening'?'Opening · '+opening?.name:name+' position',good])
    }
    if(explicit&&!playable(explicit)){setNotice('Choose an unfinished legal position.');return}
    beginPractice({id:Date.now(),resume,rook,opening,sources,fen:explicit?visible:(sources.find(([label])=>label.startsWith(last93?.kind+" "))?.[1]??sources[0]?.[1]??INITIAL_FEN)})
    setPlaying(false);setEngine(false);setPanel(playRoom);setNotice('')
  }
  const [challenge,rememberChallenge]=useState('')
  const activity=panel===playRoom||puzzleRooms.includes(panel)
  const roomCount=1+boards.length+Number(!!practiceStart)+Number(!!challenge)
  function enterChallenge(name:string){
    if(challenge&&challenge!==name&&!confirm('Replace '+challenge+'? Your current attempt will end.'))return
    rememberChallenge(name);setPanel(name);setNotice('')
  }
  function openPractice(start?:string){
    if(start){
      const parsed=parseFen(start)
      if(!parsed.isOk||!Chess.fromSetup(parsed.value).isOk){setNotice('Choose a legal position to play.');return}
    }
    if(start&&practiceStart&&!confirm('Replace the computer board? Save any game you want to keep first.'))return
    if(practiceFull)togglePracticeFull(false)
    void homeComputer(false,false,start)
  }
  function leaveActivity(){
    if(practiceFull)togglePracticeFull(false)
    setPanel('');setMobileTab('study')
  }
  const [practiceFull,setPracticeFull]=useState(false)
  function syncFullscreen(value:boolean){
    if(isAndroid){void pgnFiles.fullscreen({enabled:value}).catch(()=>{});return}
    if(value&&!document.fullscreenElement)void document.documentElement.requestFullscreen?.().catch(()=>{})
    if(!value&&document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
  }
  function togglePracticeFull(value:boolean){
    setPracticeFull(value)
    syncFullscreen(value||fullBoard)
  }
  const puzzleSheet=useRef(false)
  const worksheetBack=useRef<(()=>boolean)|null>(null)
  const starterOrigin=useRef('')
  function closeLayer(){
    const dialog=document.querySelector<HTMLDialogElement>('.tools100[open]')
    if(dialog){dialog.close();return true}
    if(panel==='Privacy policy'){setPanel(privacyOrigin.current);return true}
    if(panel==='Create worksheet'&&worksheetBack.current?.())return true
    if(panel==='Create worksheet'&&puzzleSheet.current){puzzleSheet.current=false;setPanel('Puzzle collection');return true}
    if(panel==='Starter Library'&&packs81.length){selectPacks([]);return true}
    if(panel==='Starter Library'&&starterOrigin.current==='Choose PGN'){starterOrigin.current='';setPanel('Choose PGN');return true}
    if(panel==='Collection actions'){setPanel('Choose PGN');return true}
    if(['Rename collection','Duplicate collection','Merge collection'].includes(panel)){setPanel('Collection actions');return true}
    if(panel==='Choose PGN'&&fileQuery){setFileQuery('');return true}
    if(!panel&&mobileTab==='library'&&actions){setActions('');return true}
    if(!panel&&mobileTab==='library'&&filtersOpen){setFiltersOpen(false);return true}

    if(picker){dismissBoards();return true}
    if(guide>=0){exitGuide();return true}
    if(practiceFull){togglePracticeFull(false);return true}
    if(activity){leaveActivity();return true}
    if(panel==='Save changes?'){afterDecision.current=undefined;setPending(undefined);setPanel('');setMobileTab('study');return true}
    if(palette){setPalette(false);return true}
    if(panel){
      if(annotationDirty && !window.confirm('Discard unapplied annotation changes?'))return true
      setAnnotationDirty(false);setPanel('');return true
    }
    if(promotion){setPromotion(undefined);return true}
    if(choosing){setChoosing(false);return true}
    if(openFork!==undefined){setOpenFork(undefined);return true}
    if(checked.size){setChecked(new Set());return true}
    if(fullBoard){changeFullBoard(false);return true}
    if(mobileTab==='library'&&insightsPage){setInsightsPage(false);return true}
    if(mobileTab==='library'){setMobileTab('study');return true}
    if(viewing){showBoard();return true}
    return false
  }
  useEffect(()=>{
    const back=(e:Event)=>{if(closeLayer())e.preventDefault()}
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')back(e)}
    window.addEventListener('deep-dive-back',back);window.addEventListener('keydown',escape)
    return ()=>{window.removeEventListener('deep-dive-back',back);window.removeEventListener('keydown',escape)}
  })
  useEffect(()=>{
    const protect=(e:Event)=>{
      if(panel||mobileTab==='library'||picker||checked.size){e.preventDefault();return}
      if(guardNewStudy(()=>{
        localStorage.removeItem('studyEditBase')
        if(!selected)localStorage.removeItem('deepDiveStudy')
        void pgnFiles.exitStudy().catch(e=>setNotice(errorText(e)))
      }))e.preventDefault()
    }
    window.addEventListener('deep-dive-exit',protect)
    return ()=>window.removeEventListener('deep-dive-exit',protect)
  })
  const [folderNames,setFolderNames]=useState<string[]>([])
  const [chooseFile,setChooseFile]=useState(false)
  const [deviceFile,setDeviceFile]=useState(false)
  const [saveName,setSaveName]=useState('My analysis.pgn')
  const [saveFolder,setSaveFolder]=useState('')

  const [details,setDetails]=useState<Details>({})
  const [destinationRows,setDestinationRows]=useState<GameRow[]>([])
  const [target,setTarget]=useState<{id:string;pgn:string}>()
  const targetRequest=useRef(0)
  const [pieceStyle,setPieceStyle]=useState(localStorage.getItem('pieceStyle')??'Cburnett')
  const [coordinates,setCoordinates]=useState(()=>{
    const saved=localStorage.getItem('coordinates')
    return saved==='Outside' || saved==='Inside'||saved==='Four sides'?saved:'Four sides'
  })
  const [drawing,setDrawing]=useState(false)
  const [drawColour,setDrawColour]=useState<'green'|'red'|'yellow'>('green')
  const [bestMove,setBestMove]=useState<{fen:string;uci:string;others:string[];onlyStrongMove:boolean}>()
  const [altArrows,setAltArrows]=useState(()=>localStorage.getItem('altArrows')==='on')
  const [arrowLook,setArrowLook]=useState(()=>{
    const saved=localStorage.getItem('arrowLook')
    return saved && ['auto','minimal','gradient','precision'].includes(saved)?saved:'auto'
  })
  const [animateArrow,setAnimateArrow]=useState(()=>localStorage.getItem('animateArrow')!=='off')
  const [critical,setCritical]=useState(()=>localStorage.getItem('criticalArrow')!=='off')
  const [arrowStyle,setArrowStyle]=useState(()=>localStorage.getItem('arrowStyle')||'royal')
  const [showArrow,setShowArrow]=useState(()=>localStorage.getItem('engineBestArrow')!=='off')
  const [temporary,setTemporary]=useState<CommentShape[]>()
  const [includeDrawings,setIncludeDrawings]=useState(true)
  const positionKey=path.join('/')
  useEffect(()=>{setTemporary(undefined)},[positionKey,selected?.id,draft===undefined])
  function saveContent(){return temporary && includeDrawings?withShapes(pgn,path,temporary):pgn}
  const [theme,setTheme]=useState(()=>{const t=localStorage.appTheme;return !t?'Light':['System','Light','Dark'].includes(t)?t:'Dark'})
  const [fileQuery,setFileQuery]=useState('')
  useEffect(()=>{
    const media=matchMedia('(prefers-color-scheme: dark)')
    const apply=()=>{document.documentElement.dataset.theme=theme==='System'?(media.matches?'dark':'light'):theme.toLowerCase()}
    apply();localStorage.setItem('appTheme',theme);media.addEventListener('change',apply)
    return ()=>media.removeEventListener('change',apply)
  },[theme])
  const [boardColor,setBoardColor]=useState(localStorage.getItem('boardColor')??'Blue')
  const file=saveName.trim().replace(/(?:\.pgn)?$/i,'.pgn')
  useEffect(()=>{if(panel!=='Save analysis')return
    let live=true;targetRequest.current++;setDestinationRows([]);setTarget(selected && selected.source===file && (selected.folder??'')===saveFolder.trim()?{id:selected.id,pgn:originalPgn.current??pgn}:undefined)
    void fileGames(file,saveFolder.trim()).then(rows=>{if(live){setDestinationRows(rows);if(selected && rows.some(r=>r.id===selected.id))setTarget({id:selected.id,pgn:originalPgn.current??pgn})}})
    return ()=>{live=false}
  },[panel,file,saveFolder])
  const [replaceIndex,setReplaceIndex]=useState(0)
  const [busySave,setBusySave]=useState(false)
  const savedDraftKey='deepDiveDraft'
  const draftReplies=useMemo(()=>draft?.origin?positionAt(readGame(draft.origin.pgn),draft.origin.path).node.children:[],[draft?.origin])
  function guardNewStudy(proceed:(saved:boolean)=>void){
    if(draft || originalPgn.current!==undefined && originalPgn.current!==pgn || temporary){
      afterDecision.current=proceed;setPending(undefined);setNotice('');setPanel('Save changes?');return true
    }
    return false
  }
  function startDraft(approved=false,keepTabs=false){
    if(!approved && guardNewStudy(()=>startDraft(true,keepTabs)))return
    if(localStorage.getItem(savedDraftKey) && !window.confirm('Replace your unfinished draft?'))return
    originalPgn.current=undefined;localStorage.removeItem('studyEditBase')
    setTemporary(undefined)
    const next:Draft={folder:personalKeys.includes(collection)?folderFilter:'',file:personalKeys.includes(collection)?JSON.parse(collection)[1]:'My Played Games.pgn',pgn:makePgn(readGame('*'))}
    localStorage.setItem('reopenDraft','yes');localStorage.setItem(savedDraftKey,JSON.stringify(next))
    stopModes();setDraft(next);setSelected(undefined);setUndo(undefined);jump([]);setPreferredLine([])
    if(keepTabs)showBoard();else resetBoards();setPgn(next.pgn);setPanel('');setMobileTab('study');setReplaceIndex(0)
  }
  const returning=useRef(guide<0)
  const [restored,setRestored]=useState(false)
  useLayoutEffect(()=>{
    if(!restored)return
    if(welcome&&!location.search&&!location.hash&&!panel&&!pending&&!promotion){
      localStorage.start84='home';localStorage.newsSeen='86';setPanel('Home');return
    }
    if(localStorage.getItem('newsSeen')==='86')return
    localStorage.setItem('newsSeen','86')
    if(returning.current && !panel && !fullBoard && guide<0 && !pending && !promotion && !location.search && !location.hash)
      setPanel(current=>current||'What’s new')
  },[restored])
  useEffect(()=>{
    let active=true
    async function restore(){
      const last=JSON.parse(localStorage.getItem('deepDiveStudy')??'null')
      let value=last&&!last.opera?legacyExample:example
      let row:GameRow|undefined
      let resumed:Draft|undefined
      const stored=localStorage.getItem(savedDraftKey)
      if(stored && localStorage.getItem('reopenDraft')!=='no'){
        resumed=JSON.parse(stored)
        if(resumed)value=resumed.pgn
      }else if(last?.id){
        const tx=(await library).transaction(['catalog','games'])
        const [entry,record]=await Promise.all([tx.objectStore('catalog').get(last.id),tx.objectStore('games').get(last.id)])
        if(entry && record){row=entry;value=record
          const base=JSON.parse(localStorage.getItem('studyEditBase')??'null')
          if(base?.id===entry.id && base.pgn===record && typeof base.edited==='string'){originalPgn.current=record;value=base.edited}
        }
      }else if(typeof last?.sample==='string'){
        value=last.sample
        const id=readGame(value!).headers.get('StarterEntry')
        if(id){const original=await getEntry(id);if(original&&original.pgn!==value)originalPgn.current=original.pgn}
      }
      if(!active)return
      const tree=readGame(value)
      function locate(moves:unknown):Path{
        const result:Path=[]
        let parent=tree.moves
        for(const san of Array.isArray(moves)?moves:[]){
          const index=parent.children.findIndex(child=>child.data.san===san)
          if(index<0)break
          result.push(index);parent=parent.children[index]
        }
        return result
      }
      setDraft(resumed);setSelected(row);setPgn(value)
      setFreeIndex(Number.isInteger(last?.freeIndex)?last.freeIndex:null)
      if(last && !!last.draft===!!resumed && last.id===(row?.id??null)){
        setPath(locate(last.moves));setPreferredLine(locate(last.line));setFlipped(last.flipped===true)
      }
    }
    void restore().catch(()=>{if(active)setStatus('The last study position could not be restored.')}).finally(()=>{if(active)setRestored(true)})
    return ()=>{active=false}
  },[])
  async function exportCollection(){
    const records=await collectionRecords(JSON.stringify([saveFolder.trim(),file]))
    await exportDocument(file,records.map(r=>r.pgn).join('\n\n'))
  }
  async function commitDraft(mode:'copy'|'overwrite'|'add'|'replace',writeFile=false){
    if(saving.current || ((mode==='add'||mode==='replace') && !draft?.origin))return
    const replacement=target
    if(mode==='overwrite' && (!replacement || replacement.id!==selected?.id && !window.confirm('Replace '+(destinationRows.find(r=>r.id===replacement.id)?.white??'?')+' – '+(destinationRows.find(r=>r.id===replacement.id)?.black??'?')+' in '+file+', including its variations?')))return
    if(mode==='replace' && !window.confirm('Replace '+draftReplies[replaceIndex]?.data.san+' and all its continuations in the original game?'))return
    saving.current=true;setBusySave(true)
    try{
      const result=(mode==='copy'||mode==='overwrite')?await saveCopy(withDetails(saveContent(),details),file,saveFolder.trim(),mode==='overwrite'?replacement:undefined):await saveLine(draft!.origin!,saveContent(),mode==='replace'?replaceIndex:null)
      setTemporary(undefined)
      if(draft)localStorage.removeItem(savedDraftKey)
      setUndo((mode==='copy'||mode==='overwrite')?undefined:{pgn:draft!.origin!.pgn,path:draft!.origin!.path})
      originalPgn.current=undefined;localStorage.removeItem('studyEditBase');setDraft(undefined);selectCollection(JSON.stringify([result.row.folder??'',result.row.source]));setSelected(result.row);setPgn(result.pgn);if(mode==='add'||mode==='replace'){jump(result.path);setPreferredLine(result.path)};setRevision(n=>n+1);setPanel('');setStatus('Analysis saved.');savedTo(result.row.source)
      if(writeFile){
        try{await exportCollection()}catch(error){setPanel('Save analysis');setNotice('Library saved. File export: '+errorText(error))}
      }
    }catch(error){setNotice(errorText(error))}
    finally{saving.current=false;setBusySave(false)}
  }

  async function continueGame(save:boolean){
    if((!pending && !afterDecision.current) || saving.current)return
    saving.current=true
    try{
      if(selected){
        const tx=(await library).transaction('games','readwrite')
        if(await tx.store.get(selected.id)!==(originalPgn.current??pgn))throw Error('Game changed in another window.')
        if(save)await tx.store.put(temporary?withShapes(pgn,path,temporary):pgn,selected.id)
        await tx.done
      }else if(save){await saveCopy(temporary?withShapes(pgn,path,temporary):pgn,draft?.file??'My analysis.pgn',draft?.folder??'')}
      if(draft)localStorage.removeItem(savedDraftKey)
      saving.current=false;setRevision(n=>n+1)
      const proceed=afterDecision.current;afterDecision.current=undefined
      if(proceed)proceed(save)
      else if(pending)await open(pending,true)
    }catch(e){setNotice(errorText(e))}finally{saving.current=false}
  }
  function stopModes() {
    setPreview(undefined)
    setDrawing(false)
    grading.current?.()
    setFeedback('')
    setTraining(undefined)
    setPlaying(false)
    setChoosing(false)
    setPromotion(undefined)
    setFrom(undefined)
  }
  const touchStart=useRef<{x:number;y:number;time:number}|undefined>(undefined)
  const suppressTap=useRef(false)
  const changingGame=useRef(false)
  async function swipeGame(step:number){
    const originRow=selected
    const id=!originRow&&!draft&&game.headers.get('StarterEntry')
    if(id&&!changingGame.current&&!saving.current){
      changingGame.current=true
      try{const next=await getEntry(id,step);if(next)await open(next.row)}catch(error){setStatus(errorText(error))}finally{changingGame.current=false}
      return
    }
    if(!originRow || changingGame.current || saving.current)return
    changingGame.current=true
    try {
      const imported=originRow.id.match(/^(.*\/)(\d+)$/)
      if(imported){
        const next=await (await library).get('catalog',imported[1]+(Number(imported[2])+step))
        if(next && next.source===originRow.source && next.folder===originRow.folder){await open(next);return}
      }
      const games=await fileGames(originRow.source,originRow.folder??'')
      const index=games.findIndex(entry=>entry.id===originRow.id)
      const row=index<0?undefined:games[index+step]
      if(row)await open(row,true)
    }catch(error){setStatus(errorText(error))}
    finally{changingGame.current=false}
  }
  const saving = useRef(false)
  function jump(target: Path) {
    markReviewPly(undefined)
    setPreview(undefined)
    if(target.join('/')!==positionKey)setTemporary(undefined)
    setPalette(false);cancelHold()
    setPlaying(false)
    setOpenFork(undefined)
    setChoosing(false)
    setFrom(undefined)
    setPath(target)
    setPreferredLine(previous => target.every((index, ply) => previous[ply] === index) ? previous : target)
  }
  const [flipped, setFlipped] = useState(false)
  const [engine, setEngine] = useState(false)
  const [from, setFrom] = useState<string>()
  const [comment, setComment] = useState('')
  const [promotion, setPromotion] = useState<{ from: string; to: string }>()
  const [fullBoard,setFullBoard]=useState(false)
  function changeFullBoard(value:boolean){
    setFullBoard(value);setPanel('')
    syncFullscreen(value)
  }
  useEffect(()=>{
    const onChange=()=>{if(!document.fullscreenElement){setFullBoard(false);setPracticeFull(false)}}
    document.addEventListener('fullscreenchange',onChange)
    return ()=>document.removeEventListener('fullscreenchange',onChange)
  },[])
  useEffect(()=>{
    if(practiceFull&&!activity&&panel!=='Train openings')togglePracticeFull(false)
  },[panel,practiceFull,activity])
  const hasLayer=!!(picker||viewing||guide>=0 || fullBoard || checked.size || panel || palette || promotion || choosing || openFork!==undefined || mobileTab==='library')
  useEffect(()=>{
    if(isAndroid || !hasLayer)return
    if(!history.state?.deepDiveLayer)history.pushState({deepDiveLayer:true},'')
    const back=()=>{const dismissed=!window.dispatchEvent(new Event('deep-dive-back',{cancelable:true}));if(dismissed && !history.state?.deepDiveLayer)history.pushState({deepDiveLayer:true},'')}
    window.addEventListener('popstate',back)
    return ()=>{window.removeEventListener('popstate',back);if(history.state?.deepDiveLayer)history.back()}
  },[hasLayer])
  const worker = useRef<Worker | null>(null)
  const game = useMemo(() => readGame(pgn), [pgn])
  const free=game.headers.get('DeepDiveMode')==='Free'
  const opening=useOpening(free?undefined:game)
  useEffect(()=>{
    if(!restored)return
    if(visited93.current&&!panel&&mobileTab==='study')latest93('Analysis','')
    visited93.current=true
    function names(route:Path){
      let parent=game.moves
      const result:string[]=[]
      for(const index of route){
        const child=parent.children[index]
        if(!child)break
        result.push(child.data.san);parent=child
      }
      return result
    }
    try{localStorage.setItem('deepDiveStudy',JSON.stringify({id:selected?.id??null,opera:pgn===example,draft:!!draft,
      sample:!draft && !selected && pgn!==example?pgn:undefined,moves:names(path),line:names(preferredLine),flipped,freeIndex}))}
    catch{setStatus('Device storage is full or unavailable. The last position could not be saved.')}
  },[restored,game,path,preferredLine,flipped,selected,draft,pgn,freeIndex])

  const freeLine=(game.headers.get('DeepDiveMoves')??'').split(' ').filter(Boolean)
  const freePly=Math.min(freeIndex??freeLine.length,freeLine.length)
  const manualFen=free?freePosition(game.headers.get('FEN')??INITIAL_FEN,freeLine,freePly):''
  const study = useMemo(() => {
    try { return { current: positionAt(free?{...game,headers:new Map([...game.headers,['FEN',manualFen]])}:game, path) } }
    catch (error) { return { error: errorText(error) } }
  }, [game, path,manualFen,free])
  const current = study.current
  const storedShapes=useMemo(()=>savedShapes(current?.node instanceof ChildNode?current.node.data.comments:game.comments),[current,game])
  const allowEngine=!!current && !current.blocked && (!free || !positionIssue(manualFen))
  useEffect(()=>{if(free && !allowEngine)setEngine(false)},[free,allowEngine])
  const fen=manualFen || (current?.fen ?? game.headers.get('FEN') ?? INITIAL_FEN)
  useEffect(()=>{
    if(restored&&!panel&&mobileTab==='study'&&!reviewLine){
      try{if(playable(fen))localStorage.analysis95=fen}catch{}
    }
  },[restored,panel,mobileTab,fen,reviewLine])
  const [previewFile,setPreviewFile]=useState<File>()
  const [inspected,setInspected]=useState<{input:Blob|string;result:InputPreview}>()
  const input=panel==='Paste PGN'?text:panel==='Preview PGN'?previewFile:undefined
  const inspection=inspected?.input===input?inspected?.result:undefined
  useEffect(()=>{
    if(!input)return
    const worker=new Worker(new URL('./preview.worker.ts',import.meta.url),{type:'module'})
    const timer=setTimeout(()=>worker.postMessage(typeof input==='string'?new Blob([input]):input),typeof input==='string'?120:0)
    worker.onmessage=({data}:MessageEvent<InputPreview>)=>setInspected({input,result:data})
    worker.onerror=()=>setInspected({input,result:{count:0,error:'Preview failed. Try again or choose a smaller file.'}})
    return ()=>{clearTimeout(timer);worker.terminate()}
  },[input])
  const single=inspection?.single
  const previewGame=useMemo(()=>single?readGame(single):undefined,[single])
  const pastedOpening=useOpening(previewGame)
  const previewMoves=useMemo(()=>{
    if(!previewGame)return ''
    const names:string[]=[]
    for(const move of previewGame.moves.mainline()){
      if(names.length===6)return names.join(' ')+' …'
      names.push(move.san)
    }
    return names.join(' ')
  },[previewGame])
  useEffect(()=>{
    if (!playing) return
    if (!current?.node.children.length || current.blocked) {setPlaying(false);return}
    const timer=setTimeout(()=>{const next=[...path,0];setPath(next);setPreferredLine(next)},2000)
    return ()=>clearTimeout(timer)
  },[playing,current,path])
  useEffect(()=>{
    if(!training || feedback || !current || current.blocked || !current.node.children.length || current.position.turn===training)return
    const timer=setTimeout(()=>jump([...path,0]),350)
    return ()=>clearTimeout(timer)
  },[training,current,path,feedback])
  async function tool(name:string) {
    stopModes()
    if(name==='Paste PGN'||name==='Create PGN'){setDestination('');setDestinationQuery('');setNewName('');setNewFolder('')}
    if(name==='Train openings')setEngine(false)
    if(name==='Board tools' && drawing)setDrawing(true)
    setNotice('')
    if(['Save analysis','New board','Edit position','Paste FEN'].includes(name)){
      setDetails(readDetails(pgn));setSaveName(draft?.file??selected?.source??'My analysis.pgn');setSaveFolder(draft?.folder??selected?.folder??folderFilter)

    }
    setChooseFile(false);setDeviceFile(false);if(name==='Save analysis')setIncludeDrawings(true);if(name==='Save analysis')setTarget(selected?{id:selected.id,pgn:originalPgn.current??pgn}:undefined);setPanel(name)
    const value=name==='Copy PGN'?pgn:name==='Edit position'?(reviewLine?.positions[reviewLine.index]??fen):name==='Copy FEN'?fen:''
    setText(value)
    if(name.startsWith('Copy ')){
      try{await navigator.clipboard.writeText(value);setNotice('Copied.')}catch{setNotice('Select the text and copy it.')}
    }
  }
  async function analyzeDraft(value:string,manual=false,approved=false,keepOrigin=true){
    if(!approved && !draft && guardNewStudy(saved=>void analyzeDraft(value,manual,true,saved)))return
    if(saving.current)return
    try{
      if(localStorage.getItem(savedDraftKey) && !window.confirm('Start a new draft from this position and replace your unfinished draft?'))return
      const game=readGame('*')
      game.headers.set('SetUp','1');game.headers.set('FEN',value)
      if(manual){game.headers.set('DeepDiveMode','Free');game.headers.set('Event','Explore position');setEngine(false)}
      setFreeIndex(null);originalPgn.current=undefined
      const next:Draft={pgn:makePgn(game),folder:saveFolder,file,origin:keepOrigin && !manual && selected && current && value===fen?{id:selected.id,pgn,path}:undefined}
      localStorage.setItem('reopenDraft','yes');localStorage.setItem(savedDraftKey,JSON.stringify(next))
      setTemporary(undefined);stopModes();setSelected(undefined);setDraft(next);setUndo(undefined);jump([]);setPreferredLine([]);resetBoards();setPgn(next.pgn);setPanel('');setMobileTab('study')
    }catch(error){setNotice(errorText(error))}
  }
  const [worksheets,sheets]=useState<string[]>([])
  const [packs81,selectPacks]=useState<string[]>([])
  useEffect(()=>{if(panel!=='Starter Library')starterOrigin.current='';if(panel!=='Starter Library')selectPacks(prev=>prev.length?[]:prev);if(panel!=='Create worksheet')sheets(prev=>prev.length?[]:prev)},[panel])
  function togglePack(key:string){selectPacks(old=>old.includes(key)?old.filter(x=>x!==key):[...old,key])}
  async function chosen(){
    if(!checked.size)throw Error('Select a game first.')
    const records=starter?(await entries(collection)).filter(x=>checked.has(x.row.id)):await Promise.all([...checked].map(async id=>({pgn:await (await library).get('games',id)})))
    if(starter&&downloaded.includes(starter)){for(let i=0;i<records.length;i++){records[i]={pgn:records[i].pgn};if(i%40===39)await new Promise(resolve=>setTimeout(resolve,0))}}
    if(records.length!==checked.size||records.some(x=>!x.pgn))throw Error('Selection changed. Select the games again.')
    return records as {pgn:string}[]
  }
  async function selectedAction(mode:'pdf'|'copy'|'export',whole=false){
    if(busyCollection||mode==='pdf'&&(checked.size<2||checked.size>24))return
    setBusyCollection(true);setNotice('')
    try{
      const records:{pgn:string}[]=[]
      if(whole){for(const k of packs81){
        for(const item of await entries(k)){records.push({pgn:item.pgn});if(records.length%40===0)await new Promise(resolve=>setTimeout(resolve,0))}
      }}
      else records.push(...await chosen())
      if(mode==='pdf'){
        sheets(records.map(x=>x.pgn));setPanel('Create worksheet')
      }else{
        const file=new File([records.map(x=>x.pgn).join('\n\n')],'Selected games.pgn',{type:'application/x-chess-pgn'})
        if(mode==='copy')inspectFile(file)
        else await download(file.name,[file])
      }
    }catch(e){setNotice(errorText(e));setStatus(errorText(e))}
    finally{setBusyCollection(false)}
  }
  function toggleSelection(id:string){
    setChecked(previous=>{
      const next=new Set(previous)
      if(next.has(id))next.delete(id);else next.add(id)
      return next
    })
  }
  async function deleteChecked(){
    if(starter||!checked.size || saving.current)return
    if(selected&&checked.has(selected.id)&&(temporary||originalPgn.current!==undefined&&originalPgn.current!==pgn)){setStatus('Save or discard your open edits before deleting this game.');return}
    const ids=[...checked], name=JSON.parse(collection).filter(Boolean).join(' / ')
    if(!window.confirm('Delete '+ids.length+' selected '+(ids.length===1?'game':'games')+' from '+name+'? Undo the latest deletion in Backup & Restore.'))return
    saving.current=true
    try{
      await deleteToRecovery(collection,new Set(ids),false)
      if(selected && checked.has(selected.id)){stopModes();setSelected(undefined);resetBoards();setPgn(example);jump([]);setPreferredLine([]);setUndo(undefined)}
      setChecked(new Set());setRevision(n=>n+1);setPage(0);setStatus(ids.length+' deleted.')
    }catch(error){setStatus(errorText(error))}finally{saving.current=false}
  }
  const [gameAction,setGameAction]=useState<GameRow>()
  const [metadataBase,setMetadataBase]=useState('')
  const [actionKey,setActionKey]=useState('')
  const [busyCollection,setBusyCollection]=useState(false)
  function collectionActions(key:string){
    cancelHold();setActionKey(key);setText(JSON.parse(key)[1]);setNotice('');setPanel('Collection actions')
  }
  function collectionButton(key:string,label:string){
    const bundle=bundleFor(key)
    if(bundle)return <button onClick={()=>{selectCollection(key);setPanel('')}}>{bundle.name}</button>
    return <div key={key} className="collection-choice"><button aria-label={label} aria-pressed={collection===key} {...holdNavigation(()=>collectionActions(key))}
      onContextMenu={e=>{e.preventDefault();collectionActions(key)}}
      onKeyDown={e=>{if(e.key==='ContextMenu'||(e.shiftKey && e.key==='F10')){e.preventDefault();collectionActions(key)}}}
      onClick={()=>{selectCollection(key);setPanel('')}}>{JSON.parse(key).filter(Boolean).join(' / ')} <small>{fileCounts[key]??0} games</small></button><button className="entry-menu" aria-label={'Manage '+JSON.parse(key)[1]} onClick={()=>collectionActions(key)}><ControlIcon name="menu"/></button></div>
  }
  async function updateCollection(remove:boolean){
    if(busyCollection || importing)return
    setBusyCollection(true)
    try{
      const [folder,oldName]=JSON.parse(actionKey)
      const newName=text.trim().replace(/(?:\.pgn)?$/i,'.pgn')
      if(!remove && (!text.trim() || /[\\/]/.test(newName) || newName==='.pgn'))throw Error('Enter a PGN filename without slashes.')
      const matches=selected && (selected.folder??'')===folder && selected.source===oldName
      if(remove && matches && (temporary || originalPgn.current!==undefined && pgn!==originalPgn.current))throw Error('Save or discard the open game’s edits before deleting this collection.')
      if(remove){
        const all=await fileGames(oldName,folder)
        if(!window.confirm('Delete '+all.length+' games and the collection '+[folder,oldName].filter(Boolean).join(' / ')+'? You can undo the latest deletion in Backup & Restore.'))return
        await deleteToRecovery(actionKey,new Set(all.map(row=>row.id)),true)
      }else await changeCollection(actionKey,newName)
      if(collection===actionKey)selectCollection(remove?'':JSON.stringify([folder,newName]))
      if(matches && selected){
        if(remove){stopModes();originalPgn.current=undefined;localStorage.removeItem('studyEditBase');setTemporary(undefined);setSelected(undefined);resetBoards();setPgn(example);jump([]);setPreferredLine([]);setUndo(undefined)}
        else setSelected({...selected,source:newName})
      }
      if(draft && draft.file===oldName && (draft.folder??'')===folder && !remove){
        const updated={...draft,file:newName};setDraft(updated);localStorage.setItem(savedDraftKey,JSON.stringify(updated))
      }
      setChecked(new Set());setRevision(n=>n+1);setPanel('Choose PGN');setNotice('')
    }catch(e){setNotice(errorText(e))}finally{setBusyCollection(false)}
  }
  async function shareCurrent85(){
    try{
      const content=sharedPGN(saveContent())
      const name=(title||'Chess game').replace(/[^a-zA-Z0-9 ._-]/g,'_').slice(0,80)+'.pgn'
      if(isAndroid)await pgnFiles.share({name,content})
      else {
        const files=[new File([content],name,{type:'application/x-chess-pgn'})]
        if(navigator.canShare?.({files}))await navigator.share({files})
        else await exportDocument(name,content)
      }
      setPanel('')
    }catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setNotice(errorText(e))}
  }
  async function shareLibrary(key:string,selectedOnly=false,exportOnly=false){
    if(!key || busyCollection)return
    setBusyCollection(true)
    try{
      const [folder,source]=JSON.parse(key)
      const records=selectedOnly&&bundleFor(key)?await chosen():await collectionRecords(key,selectedOnly?checked:undefined)
      const content=records.map(r=>exportOnly?r.pgn:sharedPGN(r.pgn)).join('\n\n'),name=selectedOnly?'Selected games.pgn':source
      if(exportOnly){await exportDocument(name,content);return}
      if(isAndroid)await pgnFiles.share({name,content})
      else{
        const files=[new File([content],name,{type:'application/x-chess-pgn'})]
        if(navigator.canShare?.({files}))await navigator.share({files})
        else await download(name,[content])
      }
    }catch(e){if(!(e instanceof DOMException && e.name==='AbortError')){setStatus(errorText(e));setNotice(errorText(e))}}
    finally{setBusyCollection(false)}
  }
  async function original() {
    if(!selected)return
    const file=await (await library).get('originals',selected.id.slice(0,selected.id.lastIndexOf('/')))
    if(file)await download(selected.source,[file])
    else {setPanel('Original file');setNotice('Original text is available for files imported with this update.');setText('')}
  }

  useEffect(() => {
    let canceled = false
    void (async()=>{
      const keys=await collections()
      const db=await library
      const totals=Object.fromEntries(await Promise.all(keys.map(async k=>[k,await db.countFromIndex('catalog','collection',JSON.parse(k))])))
      const dated=await recentFiles(keys)
      const names=[...new Set<string>(keys.map(k=>JSON.parse(k)[0]).filter(Boolean))].sort()
      if(canceled)return
      setFileCounts(totals);setAvailable(keys);setRecent(dated);setFolderNames(names)
      if(!starter&&!keys.includes(collection) && (collection || localStorage.getItem('collectionCleared')!=='yes') && (collection || keys.length))selectCollection(keys[0]??'')
    })().catch(error=>{if(!canceled)setStatus(errorText(error))})
    return ()=>{canceled=true}
  },[revision,collection])
  useEffect(()=>{
    let canceled=false
    const [folder,source]=collection?JSON.parse(collection):['','']
    if(starter&&mobileTab!=='library')return
    const resultPage=async()=>{
      const playerTerms=words(filterPlayer)
      if(starter){
        const games=await entries(collection),terms=words(query)
        if(!canceled)setTopics([...new Set(games.flatMap(g=>downloaded.includes(starter)?g.topic.split(' '):[g.topic]).filter(Boolean))].sort())
        const matches=games.filter(g=>matchesResult(g.row,resultFilter,playerTerms)&&(!topic||g.topic===topic||downloaded.includes(starter)&&g.topic.split(' ').includes(topic))&&(!level||g.level===level)&&terms.every(t=>g.row.terms.some(w=>w.startsWith(t))))
        return [{rows:matches.slice(page*40,page*40+40).map(g=>g.row),pages:Math.ceil(matches.length/40),more:matches.length>page*40+40,matched:matches.length},games.length] as const
      }
      return Promise.all([source?search(query,page,folder,source,resultFilter,playerTerms):{rows:[],more:false,pages:0,matched:0},
      source?library.then(db=>db.countFromIndex('catalog','collection',[folder,source])):0] as const)
    }
    void resultPage().then(([result,total])=>{
      if(!canceled){if(page>Math.max(0,(result.pages??0)-1)){setPage(Math.max(0,(result.pages??0)-1));return}setMatched(result.matched??0);setRows(result.rows);setMore(result.more);setPages(result.pages??0);setCount(total)}
    }).catch(error=>{if(!canceled)setStatus(errorText(error))})
    return ()=>{canceled=true}
  },[revision,collection,query,page,mobileTab,topic,level,resultFilter,filterPlayer])
  // Older catalogues predate the date and round fields. Read only the visible page, without rewriting saved PGNs.
  useEffect(()=>{
    if(starter||mobileTab!=='library'||!rows.some(r=>!('date' in r)))return
    let stopped=false
    void (async()=>{
      const db=await library,updated=rows.slice()
      for(let i=0;i<rows.length&&!stopped;i+=4){
        await Promise.all(rows.slice(i,i+4).map(async (r,j)=>{
          if('date' in r)return
          const tags=(await db.get('games',r.id))?.slice(0,8192)??''
          updated[i+j]={...r,date:tags.match(/^\[Date "([^"]+)"/m)?.[1],round:tags.match(/^\[Round "([^"]+)"/m)?.[1]}
        }))
      }
      if(!stopped)setRows(old=>old===rows?updated:old)
    })().catch(()=>{/* Optional columns must never prevent opening a game. */})
    return ()=>{stopped=true}
  },[rows,mobileTab,starter])

  useEffect(() => {
    setFrom(undefined)
    setPromotion(undefined)
    const node = current?.node
    setComment(node && 'data' in node ? (node as ChildNode<PgnNodeData>).data.comments?.join('\n') ?? '' : game.comments?.join('\n') ?? '')
  }, [current, game])

  const importPgn = useCallback((file: File, onImported?:(id:string)=>void) => {
    if (worker.current) {
      setStatus('An import is already in progress.')
      return
    }
    setGuide(-1)
    const task = new Worker(new URL('./import.worker.ts', import.meta.url), { type: 'module' })
    worker.current = task
    setImporting(true)
    if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});if(isAndroid)void pgnFiles.fullscreen({enabled:false}).catch(()=>{});setFullBoard(false);setChecked(new Set());stopModes();setPanel('');setMobileTab('library')
    setStatus('Importing ' + file.name + '…')
    const started = performance.now()
    function finish(message: string) {
      task.terminate()
      worker.current = null
      setImporting(false)
      setStatus(message)
      setRevision(value => value + 1)
    }
    task.onerror = () => finish('Import worker failed. Games already saved are still available.')
    task.onmessage = ({ data }) => {
      if (data.error) finish('Import stopped. ' + data.error)
      else if (data.done) {if(data.firstCollection)selectCollection(data.firstCollection);finish(data.parsed ? 'Added ' + data.added.toLocaleString() + ' of ' + data.parsed.toLocaleString() + ' games'+(data.repaired?' · repaired '+data.repaired+' existing entry':'')+' in ' + ((performance.now() - started) / 1000).toFixed(2) + ' s' : 'No PGN games found in this file.');if(data.firstId)onImported?.(data.firstId)}
      else if(data.stage)setStatus(data.stage)
      else setStatus('Imported ' + data.added.toLocaleString() + ' games…')
    }
    task.postMessage(file)
  }, [])

  const inspectFile=useCallback((file:File)=>{
    if(/\.zip$/i.test(file.name)){importPgn(file);return}
    setPreviewFile(file);setDestination('');setDestinationQuery('');setNewName('');setNewFolder('');setNotice('');setPanel('Preview PGN')
  },[importPgn])

  useEffect(() => {
    if (!isAndroid) return
    let disposed = false
    function receive() {
      void readIncoming().then(file => {
        if (file && !disposed) inspectFile(file)
      }).catch(error => { if (!disposed) setStatus(errorText(error)) })
    }
    const listener = pgnFiles.addListener('incoming', receive)
    void listener.then(() => { if (!disposed) receive() }).catch(error => { if (!disposed) setStatus(errorText(error)) })
    return () => { disposed = true; void listener.then(handle => handle.remove()).catch(() => {}) }
  }, [inspectFile])

  const personalKeys=available.filter(key=>!String(JSON.parse(key)[0]).startsWith('Personal games · '))
  const defaultFile=JSON.stringify(['','My Played Games.pgn'])
  const [importDestination,setDestination]=useState('')
  const [newName,setNewName]=useState('')
  const [newFolder,setNewFolder]=useState('')

  const pasteField=useRef<HTMLTextAreaElement>(null)
  const [keepDuplicates,setKeepDuplicates]=useState(false)
  const [destinationQuery,setDestinationQuery]=useState('')
  const [duplicatePreview,setDuplicatePreview]=useState<{key:string;data:InputPreview;count:number}>()
  const isBatch=!!inspection&&inspection.count>1
  const suggestedName=panel==='Preview PGN'&&previewFile?previewFile.name:'Pasted games.pgn'
  const fileKey=importDestination || (isBatch&&!personalKeys.includes(JSON.stringify(['',suggestedName]))?'new':personalKeys.includes(collection)?collection:defaultFile)
  const chooseNew=panel==='Create PGN'||fileKey==='new'
  const effectiveName=isBatch&&!importDestination&&!newName?suggestedName:newName
  const targetKey=chooseNew?JSON.stringify([newFolder.trim(),effectiveName.trim().replace(/(?:\.pgn)?$/i,'.pgn')]):fileKey
  useEffect(()=>{
    let active=true
    if(inspection?.entries){
      const data=inspection
      collectionRecords(targetKey).then(records=>{
        if(active)setDuplicatePreview({key:targetKey,data,count:duplicateCount(data.entries!,records.map(r=>r.pgn))})
      }).catch(error=>{if(active)setNotice(errorText(error))})
    }
    return ()=>{active=false}
  },[inspection,targetKey,revision])
  useEffect(()=>{setDestinationQuery('');setKeepDuplicates(false)},[panel,input])
  function transferPanel(next:string,from:string){
    setDestination(next==='Duplicate collection'?'new':personalKeys.find(k=>k!==from)??(defaultFile===from?'new':defaultFile))
    setNewName(next==='Duplicate collection'?JSON.parse(from)[1].replace(/\.pgn$/i,'')+' copy':'');setNewFolder('');setNotice('');setPanel(next)
  }
  const sourceKey=['Duplicate collection','Merge collection'].includes(panel)?actionKey:collection
  const transfer=['Copy games','Move games','Duplicate collection','Merge collection'].includes(panel)
  const destinationFields=<>{transfer&&<small>From {JSON.parse(sourceKey).filter(Boolean).join(' / ')}</small>}{panel!=='Create PGN'&&panel!=='Duplicate collection'&&<>
    {personalKeys.length>4&&<input aria-label="Find destination" placeholder="Find a collection" value={destinationQuery} onChange={e=>setDestinationQuery(e.target.value)}/>}
    <label>Save to PGN<select style={{display:"block",width:"100%",marginTop:6}} value={fileKey} onChange={e=>{setDestination(e.target.value);if(isBatch&&e.target.value==='new'&&!newName)setNewName(suggestedName)}}>{[...new Set([...personalKeys,defaultFile])].filter(k=>(!transfer||k!==sourceKey)&&(k===fileKey||k.toLowerCase().includes(destinationQuery.toLowerCase()))).map(k=><option key={k} value={k}>{JSON.parse(k).filter(Boolean).join(' / ')}</option>)}<option value="new">Create a new PGN…</option></select></label></>}{chooseNew&&<><label>PGN name<input placeholder="My Played Games" value={effectiveName} onChange={e=>{setDestination('new');setNewName(e.target.value)}}/></label><label>Folder (optional)<datalist id="folders84">{folderNames.map(f=><option key={f} value={f}/>)}</datalist><input list="folders84" placeholder="Choose or type a folder" value={newFolder} onChange={e=>setNewFolder(e.target.value)}/></label></>}</>
  const knownDuplicates=duplicatePreview?.key===targetKey&&duplicatePreview.data===inspection?duplicatePreview.count:undefined
  const duplicatesField=(knownDuplicates||panel==='Merge collection')?<label><input type="checkbox" checked={keepDuplicates} onChange={e=>setKeepDuplicates(e.target.checked)}/> Keep exact duplicate games</label>:null
  async function fileAction(mode:'create'|'save'|'batch'|'copy'|'move'|'merge'){
    if(busyCollection)return
    setBusyCollection(true)
    try{
      if(chooseNew&&!effectiveName.trim())throw Error('Enter a name for your PGN.')
      if((mode==='save'||mode==='batch')&&!inspection?.entries?.length)throw Error('Check the import preview.')
      const result=await writeCollection({target:targetKey,create:chooseNew,keep:mode==='move'||mode==='copy'||keepDuplicates,
        from:transfer?sourceKey:undefined,ids:['Copy games','Move games'].includes(panel)?checked:undefined,
        move:mode==='move',entries:mode==='create'?[]:inspection?.entries})
      const [folder,source]=JSON.parse(targetKey)
      if(mode==='move'&&selected&&checked.has(selected.id))setSelected({...selected,folder,source})
      selectCollection(targetKey);setRevision(v=>v+1);setPanel('');setNotice('');setMobileTab('library')
      setStatus(mode==='create'?'Created '+source:result.added+' saved to '+source+(result.skipped?' · '+result.skipped+' exact duplicates skipped':''))
      if(mode==='save'&&result.first){await open(result.first,true);savedTo(source)}
    }catch(e){setNotice(errorText(e))}finally{setBusyCollection(false)}
  }
  function openTemporary(){
    if(!single)return
    const go=()=>{
      const [folder,file]=JSON.parse(targetKey)
      const next:Draft={pgn:single,folder,file:chooseNew&&!newName.trim()?'My Played Games.pgn':file}
      localStorage.setItem(savedDraftKey,JSON.stringify(next));localStorage.setItem('reopenDraft','yes')
      originalPgn.current=undefined;localStorage.removeItem('studyEditBase')
      stopModes();setDraft(next);setTemporary(undefined);setSelected(undefined);setReviewTab(false);setFreeIndex(null);setUndo(undefined);resetBoards();setPgn(single);jump([]);setPreferredLine([]);setPanel('');setMobileTab('study')
    }
    if(!guardNewStudy(go))go()
  }
  async function inspectLink(link:string){
    try{inspectFile(await loadGameLink(parseGameLink(link),new AbortController()))}
    catch(e){setNotice(errorText(e))}
  }
  async function pasteClipboard(){
    try{
      const value=await readClipboardText()
      setText(value);setNotice('')
    }catch(e){pasteField.current?.focus();setNotice((errorText(e)==='Clipboard contains no text.'?'Clipboard contains no text.':'Couldn’t read the clipboard.')+' Touch and hold the text box and choose Paste, or use your keyboard.')}
  }

  function stopImport() {
    worker.current?.terminate()
    worker.current = null
    setImporting(false)
    setStatus('Import stopped. Select the same file to resume without duplicating saved games.')
    setRevision(value => value + 1)
  }

  async function open(row: GameRow,approved=false,reviewPly?:number) {
    if(!approved && (draft || originalPgn.current!==undefined && originalPgn.current!==pgn || temporary)){
      setPending(row);setNotice('');setPanel('Save changes?');return
    }
    const focused = document.activeElement
    if (focused instanceof HTMLInputElement) focused.blur()
    try {
      const builtIn=row.id.startsWith('starter:')
      const stored=builtIn?(await getEntry(row.id.slice(8)))?.pgn:await (await library).get('games',row.id)
      if (!stored) throw new Error('Game unavailable.')
      if (saving.current) return
      originalPgn.current=undefined;localStorage.removeItem('studyEditBase');setPending(undefined);setReviewTab(false);setFreeIndex(null);stopModes();setPanel('');setDraft(undefined)
      setTemporary(undefined);localStorage.setItem('reopenDraft','no');setSelected(builtIn?undefined:row)
      setOpenFork(undefined)
    setChoosing(false)
      setUndo(undefined)
      setPreferredLine([])
      setMobileTab('study')
      if (window.matchMedia('(max-width: 640px)').matches) requestAnimationFrame(() => window.scrollTo(0, 0))
      setPath(Array(reviewPly??0).fill(0));markReviewPly(reviewPly)
      if(reviewPly!==undefined){setShowNotation(true);setPreferredLine(Array(reviewPly+1).fill(0))}
      resetBoards();setPgn(stored)
    } catch (error) { setStatus(errorText(error)) }
  }

  async function persist(next: typeof game, nextPath: Path, message?: string, recordUndo = true) {
    if (saving.current) return
    saving.current = true
    try {
      const value = makePgn(next)
      if(draft){const updated={...draft,pgn:value};localStorage.setItem(savedDraftKey,JSON.stringify(updated));setDraft(updated)}
      if(selected){
        const base=originalPgn.current??pgn
        localStorage.setItem('studyEditBase',JSON.stringify({id:selected.id,pgn:base,edited:value}))
        originalPgn.current=base
      }else if(!draft && originalPgn.current===undefined)originalPgn.current=pgn
      setUndo(recordUndo ? { pgn, path } : undefined)
      setOpenFork(undefined)
    setChoosing(false)
      setPgn(value)
      setPreferredLine(nextPath)
      setPath(nextPath)
      if (message) setStatus(message)
    } catch (error) { setStatus(errorText(error)) }
    finally { saving.current = false }
  }

  function move(fromSquare: string, toSquare: string, piece = '') {
    if (!current) return
    const attempted = parseUci(fromSquare + toSquare + piece)
    if (!attempted || !current.position.isLegal(attempted)) {
      setFrom(undefined)
      return
    }
    studyActivity()
    const san = makeSan(current.position, attempted)
    if(training) {
      if(feedback || current.position.turn!==training || !current.node.children.length || current.blocked)return
      setFeedback('Checking '+san+'…');setFrom(undefined)
      const recorded=current.node.children[0].data.san
      const pos=current.position
      const forced=[...pos.allDests()].reduce((sum,[from,dests])=>sum+[...dests].reduce((n,to)=>n+(pos.board.pawn.has(from) && (to<8 || to>=56)?4:1),0),0)===1
      grading.current=gradeMove(current.fen,makeUci(attempted),san,recorded,forced,(text,marks)=>{
        setFeedback(text)
        setSession(old=>({total:old.total+(marks??0),count:old.count+Number(marks!==undefined),matches:old.matches+Number(san===recorded),attempts:old.attempts+1}))
      })
      return
    }
    if(current.blocked){
      const parentPath=path.slice(0,current.validPly)
      const edited=readGame(pgn)
      const parent=positionAt(edited,parentPath).node
      const index=path[current.validPly]
      if(parent.children.some((child,i)=>i!==index && child.data.san===san)){
        setNotice('That move already exists at this fork.');return
      }
      if(window.confirm('Replace '+current.blocked+' with '+san+' and keep its continuations?')){
        parent.children[index].data.san=san
        void persist(edited,[...parentPath,index], 'Move repaired.')
      }
      return
    }
    const existing = current.node.children.findIndex(next => next.data.san === san)
    if (existing !== -1) {
      jump([...path, existing])
      return
    }
    const edited = readGame(pgn)
    const node = positionAt(edited, path).node
    node.children.push(new ChildNode({ san }))
    void persist(edited, [...path, node.children.length - 1])
  }

  function openDatabaseGame(pgn:string,title:string,source:string){
    try{
      const game=readGame(pgn),position=positionAt(game,[]).position
      const positions=[makeFen(position.toSetup())],moves:string[]=[],names:string[]=[]
      for(const node of game.moves.mainline()){
        const move=parseSan(position,node.san)
        if(!move||!position.isLegal(move))break
        names.push(node.san);moves.push(makeUci(move));position.play(move);positions.push(makeFen(position.toSetup()))
      }
      if(!moves.length)throw Error('This example has no playable moves.')
      const start=viewing?.positions[viewing.index]??current?.fen
      const match=positions.findIndex(f=>f.split(' ').slice(0,4).join(' ')===start?.split(' ').slice(0,4).join(' '))
      openBoard({positions,index:Math.max(0,match),databaseMoves:moves,databaseGame:title,source,names})
    }catch(error){setStatus('Could not open example game: '+errorText(error))}
  }
  function exploreDatabase(uci:string){
    if(!current||current.blocked||free)return
    const base=viewing?.databaseGame?undefined:viewing
    const positions=base?base.positions.slice(0,base.index+1):[viewing?.positions[viewing.index]??current.fen]
    const moves=base?.databaseMoves?.slice(0,base.index)??[]
    const pos=Chess.fromSetup(parseFen(positions.at(-1)!).unwrap()).unwrap()
    const step=parseUci(uci)
    if(!step||!pos.isLegal(step))return
    const names=[...(base?.names?.slice(0,base.index)??[]),makeSan(pos,step)]
    pos.play(step)
    const next={positions:[...positions,makeFen(pos.toSetup())],index:positions.length,databaseMoves:[...moves,uci],names,origin:base?.origin??positionKey}
    if(base&&base.databaseMoves?.[base.index]===uci){seekBoard(base.index+1);return}
    if(base&&base.index===base.positions.length-1)setPreview({...base,...next})
    else openBoard(next)
  }
  function addDatabaseLine(){
    if(!current||reviewLine?.origin!==positionKey||reviewLine?.positions[0]!==current.fen||!reviewLine.databaseMoves)return
    const edited=readGame(pgn),nextPath=[...path]
    let {position,node}=positionAt(edited,path)
    for(const token of reviewLine.databaseMoves.slice(0,reviewLine.index)){
      const step=parseUci(token)
      if(!step||!position.isLegal(step))return
      const san=makeSan(position,step)
      let index=node.children.findIndex(n=>n.data.san===san)
      if(index<0){index=node.children.length;node.children.push(new ChildNode({san}))}
      node=node.children[index];nextPath.push(index);position.play(step)
    }
    setPreview(undefined);void persist(edited,nextPath,'Database line added to notation.')
  }
  function freeMove(start:string,end:string){
    const edited=readGame(pgn)
    edited.headers.set('DeepDiveMoves',[...freeLine.slice(0,freePly),start+end].join(' '))
    setFrom(undefined);setFreeIndex(null);void persist(edited,[])
  }
  const dragStart=useRef<{i:number;x:number;y:number;id:number}|undefined>(undefined)
  const previewPiece=useDragPreview()
  const dragUsed=useRef(false)
  const allowSwipe=useRef(false)
  function finishDrag(e:React.PointerEvent<HTMLDivElement>){
    cancelHold()
    previewPiece.clear()
    const drag=dragStart.current;dragStart.current=undefined
    if(!drag || drag.id!==e.pointerId || (!dragUsed.current && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9))return
    dragUsed.current=true;suppressTap.current=true;setPlaying(false);setFrom(undefined)
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('button[data-square]')
    if(!target || !e.currentTarget.contains(target))return
    const start=squareName(drag.i),end=squareName(Number(target.dataset.square))
    if(start===end)return
    if(free){freeMove(start,end);return}
    const promote=cells[drag.i].toLowerCase()==='p' && /[18]$/.test(end)
    const attempted=parseUci(start+end+(promote?'q':''))
    if(!attempted || !current?.position.isLegal(attempted))return
    if(promote)setPromotion({from:start,to:end});else move(start,end)
  }
  function clickSquare(i: number) {
    if(free){
      const dest=squareName(i)
      if(from && from!==dest)freeMove(from,dest)
      else setFrom(!from && cells[i]!=='.'?dest:undefined)
      return
    }
    setPlaying(false)
    if (!current) return
    const square = squareName(i)
    const piece = boardCells(current.position)[i]
    const own = piece !== '.' && (piece === piece.toUpperCase()) === (current.position.turn === 'white')
    if (!from || own) {
      setFrom(own && square !== from ? square : undefined)
      return
    }
    const fromIndex = (8 - Number(from[1])) * 8 + files.indexOf(from[0])
    if (boardCells(current.position)[fromIndex].toLowerCase() === 'p' && /[18]$/.test(square)) {
      setPromotion({ from, to: square })
    } else {move(from, square);setFrom(undefined)}
  }

  function openEditor(name:string){
    const data=current?.node instanceof ChildNode?current.node.data:undefined
    const ids=data?.nags??[]
    setQuality(groupValue(ids,judgments));setAssessment(groupValue(ids,assessments))
    setComment(data?.comments?.join('\n')??'');setAnnotationDirty(false);setPanel(name)
  }
  function applyAnnotation(symbol?:number){
    if(!current || current.blocked || !path.length)return
    const edited=readGame(pgn), node=positionAt(edited,path).node
    if(!(node instanceof ChildNode))return
    let ids=node.data.nags??[]
    if(symbol){
      const group=judgments.some(([id])=>id===symbol)?judgments:assessments
      ids=replaceGroup(ids,group,symbol===44 && current.position.turn==='white'?45:symbol)
    }else{
      ids=replaceGroup(ids,judgments,quality)
      ids=replaceGroup(ids,assessments,assessment===44 && current.position.turn==='white'?45:assessment)
      if(comment!==(node.data.comments??[]).join('\n'))node.data.comments=comment.trim()?[comment.replaceAll('}',')').trim()]:[]
    }
    node.data.nags=ids
    void persist(edited,path,'Annotation saved.');setAnnotationDirty(false);setPalette(false);setPanel('')
  }
  function removeMoves(action:string){
    if(!path.length || !current || current.blocked)return
    const edited=readGame(pgn)
    let next=path
    if(action==='Delete previous moves'){
      if(!confirm('Start the game from the displayed position and keep its continuations?'))return
      const continuations=positionAt(edited,path).node.children
      edited.headers.set('SetUp','1');edited.headers.set('FEN',fen)
      edited.moves.children=continuations;edited.comments=[];next=[]
    }else if(action==='Delete remaining moves'){
      if(!confirm('Delete every continuation after this move?'))return
      positionAt(edited,path).node.children=[]
    }else{
      const cut=action==='Delete sub-variation'?latestFork:path.length-1
      if(cut<0 || !confirm('Remove this '+(action==='Delete sub-variation'?'variation':'move')+' and its continuations?'))return
      next=path.slice(0,cut);positionAt(edited,next).node.children.splice(path[cut],1)
    }
    void persist(edited,next);setPanel('')
  }
  async function recover(file?:File){
    setBackingUp(true)
    try{
      const result=await restoreSnapshot(file?JSON.parse(await file.text()):undefined)
      setRevision(v=>v+1);setNotice(result.added+' restored · '+result.matched+' already present.')
    }catch(error){setNotice(errorText(error))}finally{setBackingUp(false)}
  }
  async function saveSnapshot(){
    setBackingUp(true)
    try{await download('deep-dive-collections.json',[JSON.stringify(await snapshotLibrary())])}
    catch(error){setNotice(errorText(error))}finally{setBackingUp(false)}
  }
  async function backup() {
    setBackingUp(true)
    try {
      const db = await library
      const tx = db.transaction(['catalog', 'games'])
      const ordered = orderRows(await tx.objectStore('catalog').getAll())
      const parts: string[] = []
      for (const row of ordered) {
        const stored = await tx.objectStore('games').get(row.id)
        if (!stored) throw Error('A saved game could not be read. Backup stopped.')
        const backupGame = readGame(stored)
        if(row.folder)backupGame.headers.set('PocketPGNFolder',row.folder)
        backupGame.headers.set('PocketPGNSource',row.source)
        parts.push(makePgn(backupGame), '\n\n')
      }
      await tx.done
      if (parts.length) await download('pocket-pgn-backup.pgn', parts)
      else setNotice('Import games before creating a backup.')
    } catch (error) { setNotice(errorText(error)) }
    finally { setBackingUp(false) }
  }

  const line=useMemo(()=>{
    const line: { san: string; path: Path; siblings: ChildNode<PgnNodeData>[] }[] = []
    let node: Node<PgnNodeData> = game.moves
    let linePath: Path = []
    for (let i = 0; node.children.length; i++) {
      const index = preferredLine[i] ?? 0
      const child: ChildNode<PgnNodeData> | undefined = node.children[index]
      if (!child) break
      linePath = [...linePath, index]
      line.push({ san: child.data.san, path: linePath, siblings: node.children })
      node = child
    }
    return line
  },[game,preferredLine])
  const nextPath = current && !current.blocked && line[path.length]?.path
  const previousMove=useRef({fen,id:selected?.id})
  useEffect(()=>{
    const previous=previousMove.current
    previousMove.current={fen,id:selected?.id}
    if(sound && current && path.length && previous.id===selected?.id && previous.fen!==fen)
      playMove(current.node instanceof ChildNode && current.node.data.san.includes('x'))
  },[fen,selected?.id,sound,current,path])
  function advance() {
    setPlaying(false)
    if (!current?.node.children.length) return
    if (current.node.children.length > 1 && !choosing) {
      setChoosing(true)
      return
    }
    jump([...path, 0])
  }
  const previousPath = path.length ? path.slice(0, -1) : undefined
  const lastPath = line.at(-1)?.path

  useEffect(() => {
    const fresh=()=>{if(practiceFull)togglePracticeFull(false);startDraft(false,true)}
    const setup=(e:Event)=>{if(practiceFull)togglePracticeFull(false);void tool('Edit position');setText((e as CustomEvent).detail)}
    window.addEventListener('new100',fresh);window.addEventListener('edit100',setup)
    function onKey(event: KeyboardEvent) {
      if(training || panel || picker || guide>=0)return
      if(event.defaultPrevented||event.isComposing||event.target instanceof HTMLElement&&event.target.closest('input,textarea,select,[contenteditable]'))return
      const k=event.key.toLowerCase()
      if((event.ctrlKey||event.metaKey||event.altKey)&&k==='n'){event.preventDefault();if(!event.repeat)fresh();return}
      if((event.ctrlKey||event.metaKey)&&k==='s'){event.preventDefault();if(!event.repeat){if(viewing)void saveCopy(positionPGN(viewing.positions[0],viewing.names),'Saved lines.pgn','').then(()=>setNotice('Saved to Saved lines.pgn')).catch(e=>setNotice(errorText(e)));else void tool('Save analysis')}return}
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return
      if (mobileTab === 'library') return
      if(event.repeat || event.isComposing || palette || promotion)return
      if(viewing){
        if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();seekBoard(viewing.index+(event.key==='ArrowRight'?1:-1))}
        if(event.key.toLowerCase()==='x')setPreview({...viewing,flipped:!viewing.flipped})
        return
      }
      const key=event.key.toLowerCase()
      if((key==='arrowup'||key==='arrowdown')&&path.length&&!free){
        const parent=path.slice(0,-1),siblings=positionAt(game,parent).node.children
        if(siblings.length>1){event.preventDefault();jump([...parent,(path[path.length-1]+(key==='arrowup'?-1:1)+siblings.length)%siblings.length]);return}
      }
      if(key==='p'){event.preventDefault();void swipeGame(-1);return}
      if(key==='home'||key==='end'||key===' '){
        if(key===' '&&event.target instanceof HTMLButtonElement)return
        event.preventDefault()
        if(key===' ')setPlaying(v=>!v)
        else {setPlaying(false);jump(key==='home'?[]:lastPath??[])}
        return
      }
      if(['x','n','f','s','l'].includes(key)){
        event.preventDefault()
        if(key==='s')void tool('Edit position')
        if(key==='l' && !free)void analyzeDraft(fen,true)
        if(key==='x')setFlipped(value=>!value)
        if(key==='n')void swipeGame(1)
        if(key==='f')changeFullBoard(!fullBoard)
        return
      }
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      if(free){setFrom(undefined);setFreeIndex(Math.max(0,Math.min(freeLine.length,freePly+(event.key==='ArrowRight'?1:-1))));return}
      if (event.key === 'ArrowRight') advance()
      else if (previousPath) jump(previousPath)
    }
    window.addEventListener('keydown', onKey)
    return () => {window.removeEventListener('keydown', onKey);window.removeEventListener('new100',fresh);window.removeEventListener('edit100',setup)}
  })

  const wheel91=useWheel91(d=>{
    if(training||panel||picker||guide>=0||palette||promotion||choosing||reviewLine||mobileTab==='library')return
    setPlaying(false)
    if(viewing){seekBoard(viewing.index+d);return}
    if(free){setFrom(undefined);setFreeIndex(Math.max(0,Math.min(freeLine.length,freePly+d)));return}
    if(d>0){if(nextPath)jump(nextPath)}
    else if(previousPath)jump(previousPath)
  })
  function promoteToMain(){
    if(latestFork<0 || current?.blocked)return
    const edited=readGame(pgn)
    let node=edited.moves
    for(const index of path){
      const chosen=node.children[index]
      if(!chosen)return
      if(index){node.children.splice(index,1);node.children.unshift(chosen)}
      node=chosen
    }
    void persist(edited,path.map(()=>0),'Promoted to main line.')
  }

  function editBranch(action: 'promote' | 'delete') {
    if (!path.length || current?.blocked) return
    const cut=action==='promote'?latestFork:path.length-1
    if(cut<0)return
    const parentPath=path.slice(0,cut)
    const index=path[cut]
    const edited = readGame(pgn)
    const { node } = positionAt(edited, parentPath)
    const [branch] = node.children.splice(index, 1)
    if (action === 'promote') node.children.unshift(branch)
    void persist(edited, action === 'promote' ? [...parentPath, 0,...path.slice(cut+1)] : parentPath)
  }

  const fenParts = game.headers.get('FEN')?.split(/\s+/)
  const initialPly = 2 * ((Number(fenParts?.[5]) || 1) - 1) + (fenParts?.[1] === 'b' ? 1 : 0)
  const labelMove = (ply: number, san: string) => {
    const half = initialPly + ply
    return Math.floor(half / 2) + 1 + (half % 2 ? '… ' : '. ') + san
  }
  function preview(start: ChildNode<PgnNodeData>, ply: number) {
    const moves: string[] = []
    let item: ChildNode<PgnNodeData> | undefined = start
    while (item && moves.length < 3) {
      moves.push(labelMove(ply + moves.length, item.data.san))
      item = item.children[0]
    }
    return moves.join(' ')
  }
  const firstFork = line.findIndex((entry, i) => entry.path[i] !== 0)
  const latestFork = path.reduce((last,index,ply) => index ? ply : last, -1)

  const title = selected && (selected.source===selected.event+'.pgn'||(selected.white==='?'&&selected.black==='?'&&selected.event!=='?')) ? selected.event : selected ? selected.white==='?'&&selected.black==='?'?'Untitled game':[selected.white==='?'?'White':selected.white,selected.black==='?'?'Black':selected.black].join(' vs ') : draft?'New analysis':game.headers.has('StarterEntry')?(game.headers.get('White')==='?'?game.headers.get('Event'):game.headers.get('White')+' vs '+game.headers.get('Black')):'Sample game'
  const cells = reviewLine ? diagramCells(reviewLine.positions[reviewLine.index]) : current ? boardCells(current.position) : diagramCells(fen).length?diagramCells(fen):diagramCells(INITIAL_FEN)
  const chapterNotes=useMemo(()=>(game.comments??[]).map(note=>note.replace(/\[%[^\]]*\]/g,'').trim()).filter(Boolean),[game])
  const notationPane=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const pane=notationPane.current
    if(!pane || mobileTab!=='study' || fullBoard)return
    function follow(){
      if(!pane)return
      const active=pane.querySelector('[data-reviewed="true"]')||pane.querySelector('[aria-current="step"]')
      if(!active){pane.scrollTop=0;return}
      const bounds=pane.getBoundingClientRect(),move=active.getBoundingClientRect()
      if(move.bottom>bounds.bottom-4)pane.scrollTop+=move.bottom-bounds.bottom+4
      else if(move.top<bounds.top+4)pane.scrollTop+=move.top-bounds.top-4
    }
    let frame=0
    const observer=new ResizeObserver(()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;follow()})})
    observer.observe(pane)
    return ()=>{cancelAnimationFrame(frame);observer.disconnect()}
  },[markedReviewPly,notationTab,positionKey,freePly,game,showNotation,layout,mobileTab,fullBoard,training])
  const sources=useMemo(()=>available.map(k=>JSON.parse(k) as [string,string]).filter(([folder])=>folder===saveFolder.trim()).map(([,name])=>name).sort(),[available,saveFolder])
  const destination=<div className="destination"><label>Choose library folder<select aria-label="Choose library folder" value={folderNames.includes(saveFolder)?saveFolder:saveFolder?'__new':''} onChange={e=>setSaveFolder(e.target.value==='__new'?'New folder':e.target.value)}><option value="">Library root</option>{folderNames.map(f=><option key={f}>{f}</option>)}<option value="__new">New folder…</option></select></label><label>Library folder<input value={saveFolder} placeholder="Folder name" onChange={e=>setSaveFolder(e.target.value)}/></label>
    <label>Choose PGN file<select aria-label="Choose PGN file" value={sources.includes(saveName)?saveName:''} onChange={e=>setSaveName(e.target.value)}><option value="">New PGN file…</option>{sources.map(f=><option key={f}>{f}</option>)}</select></label><label>PGN filename<input value={saveName} onChange={e=>setSaveName(e.target.value)}/></label></div>
  useEffect(()=>{const h=document.querySelector<HTMLElement>('.app-shell>header');if(!h)return;const ro=new ResizeObserver(()=>{if(h.offsetHeight)document.documentElement.style.setProperty('--head96',h.offsetHeight+'px')});ro.observe(h);return ()=>ro.disconnect()},[])
  const lastActivity97=useRef({name:'',start:Date.now()})
  useEffect(()=>{
    const prior=lastActivity97.current
    lastActivity97.current={name:panel,start:Date.now()}
    if(panel!=='Home'||!(prior.name===playRoom||prior.name==='Train openings'||puzzleRooms.includes(prior.name))||Date.now()-prior.start<60000)return
    studyActivity()
    let safe=true
    const timer=setTimeout(()=>void offerRating(()=>safe&&!document.hidden),1800)
    return ()=>{safe=false;clearTimeout(timer)}
  },[panel])
  const ratingReady=useRef(false)
  useEffect(()=>{
    ratingReady.current=mobileTab==='study'&&reviewTab&&!panel&&!training&&!playing&&!draft&&!temporary&&!annotationDirty&&!free&&!fullBoard&&guide<0&&(!!selected||game.headers.has('StarterEntry'))&&(!originalPgn.current||originalPgn.current===pgn)
    return ()=>{ratingReady.current=false}
  })
  const navigation=useNavigation(engine,mobileTab==='library'||!!panel||insightsPage,()=>setEngine(false))
  const [actions,setActions]=useState('')
  useEffect(()=>{setActions('')},[panel,mobileTab,collection])
  return <div className="app-shell" style={!restored&&welcome?{visibility:"hidden"}:undefined} onTouchStartCapture={event=>{
    if(event.touches.length<2)return
    // Drop our own gesture state. Do not consume the platform's touch stream.
    cancelHold()
    touchStart.current=undefined
    tabTouch.current=null
    dragStart.current=undefined
    suppressTap.current=true
    if(dragUsed.current)setFrom(undefined)
    previewPiece.clear()
  }} inert={!restored} data-full-board={fullBoard} data-color={boardColor} data-arrow={arrowStyle} data-animate={animateArrow}>
    <Teach100 board={panel||String(viewing?.id??'main')} visible={(!panel&&mobileTab==='study'||activity||panel==='Train openings')&&!picker}/>
    {restored&&guide>=0&&<QuickStart step={guide} detail={guideDetail} engineVisible={showEngine&&!training&&!fullBoard} change={guideStep} exit={exitGuide} finish={finishGuide}/>}
    <RoomActions.Provider value={{review:(p,id)=>{leaveActivity();openDatabaseGame(p,'Puzzle '+id,'puzzle-'+id)},edit:f=>window.dispatchEvent(new CustomEvent('edit100',{detail:f})),play:openPractice,theme:boardColor,colour:s=>{setBoardColor(s);localStorage.setItem('boardColor',s)}}}>
    {practiceStart&&<Activity mode={panel===playRoom?'visible':'hidden'}><Room name={practiceStart.rook?'Endgame practice':playRoom} back={leaveActivity} count={roomCount} boards={()=>showPicker(true)} full={practiceFull} toggle={()=>togglePracticeFull(!practiceFull)}>
    <Computer options={practiceStart} key={practiceStart.id} onReview={value=>{
        const load=()=>{if(practiceFull)togglePracticeFull(false);resetBoards();const next:Draft={pgn:value,file:'Computer games.pgn'};stopModes();originalPgn.current=undefined;localStorage.removeItem('studyEditBase');localStorage.setItem(savedDraftKey,JSON.stringify(next));localStorage.setItem('reopenDraft','yes');setDraft(next);setSelected(undefined);jump([]);setPreferredLine([]);setPgn(value);setShowNotation(true);setMobileTab('study');setReviewTab(false);setFreeIndex(null);setPanel('');latest93('Analysis','')}
        if(practiceFull)togglePracticeFull(false);if(!guardNewStudy(load))load()
      }} dirty={practiceDirty} libraryChanged={()=>setRevision(n=>n+1)} fen={practiceStart?.fen} style={pieceStyle} fullUrl={fullUrl}/>
    </Room></Activity>}
    {challenge&&<Activity mode={panel===challenge?'visible':'hidden'}><Room key={challenge} name={challenge} back={leaveActivity} count={roomCount} boards={()=>showPicker(true)} full={practiceFull} toggle={()=>togglePracticeFull(!practiceFull)}>
    {challenge==='The Great Escape'||challenge==='Up to the Castle!'?<SoloActivity castle={challenge==='Up to the Castle!'}/>:challenge==='Puzzle collection'?<ExtraPuzzles offline={<PuzzlePacks pro={pro} style={pieceStyle}/>} style={pieceStyle} worksheet={items=>{puzzleSheet.current=true;sheets(items);setPanel('Create worksheet')}}/>:challenge==='Knight’s Tour'?<KnightTour/>:<Queens/>}
    </Room></Activity>}
    </RoomActions.Provider>
    {panel==='Train openings' && <Opening85 focus={practiceFull} toggleFocus={()=>togglePracticeFull(!practiceFull)} resumeNow={resumeOpening} appearance={<><label>App theme<select value={theme} onChange={e=>setTheme(e.target.value)}>{['Light','Dark','System'].map(v=><option key={v}>{v}</option>)}</select></label><label>Board coordinates<select value={coordinates} onChange={e=>{setCoordinates(e.target.value);localStorage.setItem('coordinates',e.target.value)}}><option value="Four sides">Outside (four sides)</option><option value="Outside">Outside (two sides)</option><option>Inside</option></select></label><label>Piece style<select aria-label="Piece style" value={pieceStyle} onChange={e=>{setPieceStyle(e.target.value);localStorage.setItem('pieceStyle',e.target.value)}}>{['Cburnett','Classic type','Blindfold','Checkers'].map(v=><option key={v}>{v}</option>)}</select></label><label>Board colour<select aria-label="Board colour" value={boardColor} onChange={e=>{setBoardColor(e.target.value);localStorage.setItem('boardColor',e.target.value)}}>{['Blue','Sage','Walnut','Slate','Marble'].map(v=><option key={v}>{v}</option>)}</select></label></>} playFen={f=>openPractice(f)} config={analysisSettings} pack={active} fullUrl={fullUrl} countPV={lines} manager={<EngineManager model={model} primary={<></>} more={<></>} pro={pro} settings={analysisSettings} update={updateSettings} items={items} active={active} select={selectEngine} lines={lines} changeLines={changeLines} removed={name=>{setItems(items.filter(p=>p.name!==name));selectEngine('')}} installed={p=>{setItems(old=>[...old.filter(x=>x.name!==p.name),p]);selectEngine(p.name)}}/>} coordinates={coordinates} theme={theme} onTheme={setTheme} exit={()=>setPanel('Home')} currentPath={path} pgn={pgn} style={pieceStyle} library={()=>{}} enter={()=>{}}/>}
    {panel && panel!=='Train openings' && !activity && <div key={panel} className={'overlay '+(panel==='Home'?'welcome84':practiceFull?'practice-full':puzzle?'puzzle-screen':panel==='Board tools'?'tools-sheet':panel==='Move actions'?'context-overlay':'')} onClick={e=>{if(e.target===e.currentTarget)closeLayer()}}><section role="dialog" aria-label={panel} className="toolbox">
      {panel==='Home'?<Start84 kind={last93?.kind??'Analysis'} current={last93&&last93.kind!=='Analysis'?last93.label:last93||draft||selected||temporary?(title||'Study board'):''} run={n=>{
        setNotice('');setChecked(new Set());setInsightsPage(false)
        if(n===9){privacyOrigin.current='Home';setPanel('Privacy policy');return}
        if(n===6&&last93?.kind==='Opening'){resumeNow(true);void tool('Train openings');return}
        if(n===6&&last93?.kind==='Puzzle'){enterChallenge('Puzzle collection');return}
        if(n===6)latest93('Analysis','')
        if(n===6&&last93?.kind==='Endgame'){void homeComputer(true,true);return}
        if(n===6&&last93?.kind==='Computer game'){void homeComputer(true);return}
        if(n===7||n===8){void homeComputer(false,n===8);return}
        if(n===0){setPanel('Add game');return}
        if(n===1){stopModes();setMobileTab('library');setPanel('');return}
        if(n===2){enterChallenge('Puzzle collection');return}
        if(n===3){void tool('Train openings');return}
        if(n===4){const begin=()=>void analyzeDraft(INITIAL_FEN,true,true);if(!guardNewStudy(begin))begin();return}
        if(n===5){stopModes();setPanel('Scan board');return}
        setPanel('');setMobileTab('study')
      }}/>: (panel==='Edit position'||panel==='Scan board')?<PositionEditor startScan={panel==='Scan board'} actions={{library:inspectFile,save:exportDocument}} coordinates={coordinates} initialFlipped={flipped} pro={pro} pieceStyle={pieceStyle} message={notice} initial={panel==='Scan board'?fen:text} close={()=>setPanel('')} analyze={analyzeDraft}/>:
      <><div className="dialog-heading"><h2>{panel==='Save analysis'?'Save game':panel}</h2>{panel==='Save analysis' && <button aria-label="Close" onClick={()=>setPanel('')}>×</button>}</div>{panel==='Add game'?<div className="add84">
      <button onClick={()=>startDraft()}><strong>Enter moves</strong><small>Play the moves on the board, then tap Save game.</small></button>
      <button onClick={()=>void tool('Paste PGN')}><strong>Paste PGN</strong><small>Check copied moves before saving.</small></button>
      <button disabled={importing||backingUp} onClick={()=>importInput.current?.click()}><strong>Import a file</strong><small>Choose a PGN or ZIP from this device.</small></button>
      <button disabled={importing} onClick={()=>setPanel('Find & import games')}>Lichess or Chess.com</button>
      <button onClick={()=>void tool('Create PGN')}>Create an empty PGN collection</button></div>:panel==='Train openings'?<Opening85 currentPath={path} pgn={pgn} style={pieceStyle} library={()=>{setMobileTab('library');setPanel('')}} enter={()=>setPanel('Add game')}/>:panel==='Board tools'?<div className="tool-grid">
      <button className="teach100" onClick={()=>{setPanel('');teach()}}>Teaching tools</button>
      {[['Board',['Save analysis','Share game','Flip board',fullBoard?'Exit full screen':'Full screen','New board','Edit position','Appearance',drawing?'Stop drawing':'Draw on board']],['Practice',['Train openings','Training',...(!free&&!current?.blocked?['Play from this position']:[])]],['Clipboard',['Copy FEN','Paste FEN','Copy PGN','Paste PGN',...(selected?.id.includes('/')?['Export original file']:[])]],['Import',['Import Lichess game','Find & import games']],['Panels',['Engine Manager',sound?'Mute move sounds':'Enable move sounds',showNotation?'Remove notation panel':'Add notation panel',showEngine?'Remove engine panel':'Add engine panel']]].map(([heading,names])=><section key={String(heading)} data-group={String(heading)}><h3>{heading}</h3><div>{(names as string[]).map(name=><button key={name} onClick={()=>{
        if(name==='Share game')void shareCurrent85()
        else if(name==='Play computer')openPractice()
        else if(name==='Play from this position')openPractice(fen)
        else if(name==='Export original file')void original().catch(e=>setNotice(errorText(e)))
        else if(name==='New board')startDraft()
        else if(name==='Full screen' || name==='Exit full screen')changeFullBoard(!fullBoard)
        else if(name==='Stop drawing' || name==='Draw on board'){setDrawing(name==='Draw on board');setPanel('')}
        else if(name==='Flip board'){setFlipped(!flipped);setPanel('')}
        else if(name.endsWith('notation panel'))toggleNotationPanel()
        else if(name.endsWith('move sounds')){if(!sound)unlockSound();setSound(!sound);localStorage.setItem('moveSound',sound?'off':'on');setPanel('')}
        else if(name.endsWith('engine panel'))toggleEnginePanel()
        else if(name==='Find & import games')setPanel(name)
        else void tool(name)
      }}><span aria-hidden><ToolSymbol name={name}/></span>{toolLabel(name)}</button>)}</div></section>)}
      </div>:
      panel==='Create worksheet'?<Worksheet input={worksheets} back={worksheetBack}/>:
      panel==='Selected games'?<>
      <strong>{checked.size} selected</strong><small>Worksheet limit · 24 positions</small>
      {checked.size>1&&<><button disabled={busyCollection||checked.size>24} onClick={()=>void selectedAction('pdf')}>Export as PDF</button>
      {checked.size>24&&<small>Choose up to 24 positions for one worksheet. PGN export has no worksheet limit.</small>}</>}
      <button onClick={()=>starter?void selectedAction('copy'):transferPanel('Copy games',collection)}>Copy to PGN</button>
      {personalKeys.includes(collection)&&<button onClick={()=>transferPanel('Move games',collection)}>Move to PGN</button>}
      <button onClick={()=>void shareLibrary(collection,true,true)}>Export selected PGN</button>
      <button onClick={()=>void shareLibrary(collection,true)}>Share selected games</button>
      {!starter&&<button onClick={()=>{setPanel('');void deleteChecked()}}>Delete selected games</button>}</>:
      panel==='Preview tools'&&viewing?<Exports fen={viewing.positions[viewing.index]} flip={!!viewing.flipped} pgn={positionPGN(viewing.positions[0],viewing.names)} play={()=>openPractice(viewing.positions[viewing.index])}/>:
      panel==='Save changes?'?<><p>You have unsaved changes. Save them before continuing?</p><button onClick={()=>void continueGame(true)}>Save and continue</button><button onClick={()=>void continueGame(false)}>Ignore and continue</button><button onClick={closeLayer}>Cancel</button></>:
      panel==='Report a problem'?<div className="release-news"><p>Describe the problem in an email to deepdivechess@gmail.com. On Android, the draft includes your app and Android versions. You can edit it and attach a screenshot before sending.</p><a href="mailto:deepdivechess@gmail.com?subject=Deep%20Dive%20Chess%20feedback" onClick={e=>{if(isAndroid){e.preventDefault();void pgnFiles.feedback().catch(()=>setNotice('No email app. Contact deepdivechess@gmail.com'))}}}>Open email draft ↗</a></div>:
      panel==='What’s new'?<div className="release-news"><strong>Deep Dive Chess · 1.0-rc102</strong><p>10,000 puzzles are included. On larger screens, open Teaching tools to draw or type on the screen.</p><p>Practise 160 endgames, including 30 king and pawn exercises, or play Stockfish from a saved position. Use the handle to read the moves and return to the board.</p><p>Continue your last puzzle, opening or analysis from Home. Each opening chapter remembers your place.</p><p>Train openings from your own PGN chapters. Save a practice copy to revisit missed moves. Tap the home icon to choose a study activity. Use + to enter moves, paste a game or import a file. Find tournaments by folder in My Library.</p>
        <p>Play against the computer and solve puzzles on separate boards. Tap Boards to switch while the app is open.</p>
        <p>Try a position against Stockfish from Board tools. Take back a move, ask for a hint or save the game before leaving.</p>
        <p>In Library, hold a game and select 2–24 entries. Tap ⋮ → Export as PDF to prepare a worksheet. Open Home → Solve puzzles to practise by topic or create puzzle worksheets.</p>
        <button onClick={()=>setPanel('Backup & Restore')}>Back up collections</button>
        <button onClick={()=>setPanel('')}>Got it</button></div>:
      panel==='Privacy policy'?<Privacy99/>:panel==='Help'?<><details><summary>Keyboard shortcuts</summary><p>Ctrl+N or Alt+N · New board<br/>Ctrl+S · Save<br/>S · Set up position<br/>X · Flip<br/>N / P · Next / previous game or exercise<br/>← / → · Move<br/>↑ / ↓ · Sibling variations in analysis<br/>Home / End · First / last move<br/>Space · Playback<br/>F · Fullscreen</p></details><button onClick={()=>{privacyOrigin.current='Help';setPanel('Privacy policy')}}>Privacy policy</button><button onClick={()=>setPanel('Backup & Restore')}>Backup &amp; Restore</button><a href="https://play.google.com/store/apps/details?id=com.girish.deepdivechess" target="_blank" rel="noreferrer">{isAndroid?'Rate us on Google Play':'Get the Android app on Google Play'}</a>{!isAndroid&&<a href="https://github.com/iamgirishreddy/deep-dive-chess" target="_blank" rel="noreferrer">Source on GitHub</a>}<button onClick={()=>setPanel('What’s new')}>What’s new</button><button onClick={()=>setPanel('Report a problem')}>Report a problem</button><button onClick={()=>{guideOrigin.current=mobileTab;guideStep(0)}}>Quick Start Guide</button><a href="https://deepdivechess.com/help"  target="_blank" rel="noreferrer">More help online</a><a href="https://www.instagram.com/deepdivechess/" target="_blank" rel="noopener noreferrer" onClick={e=>{if(isAndroid){e.preventDefault();void pgnFiles.openInstagram().catch(()=>window.alert('Open instagram.com/deepdivechess in your browser.'))}}}>Instagram · @deepdivechess ↗</a><iframe title="Deep Dive Chess guide" className="help-frame" src={`./help.html?theme=${theme.toLowerCase()}`}/></>:
      (panel==='Create PGN'||transfer)?<>{destinationFields}{duplicatesField}<button disabled={busyCollection||(chooseNew&&!newName.trim())} onClick={()=>void fileAction(panel==='Create PGN'?'create':panel==='Move games'?'move':panel==='Merge collection'?'merge':'copy')}>{panel}</button></>:
      panel==='Import Lichess game'?<GameLinkImport busy={importing} onImport={inspectFile} pastePgn={()=>void tool('Paste PGN')}/>:
      panel==='Game actions'&&gameAction?<><strong>{gameAction.white} – {gameAction.black}</strong>
      <button onClick={async()=>{try{if(starter){const record=await getEntry(gameAction.id.slice(8));if(!record)throw Error('Game unavailable.');inspectFile(new File([record.pgn],starter.name+'.pgn'));return}transferPanel('Copy games',collection)}catch(e){setNotice(errorText(e))}}}>Copy to collection</button>
      {!starter&&<>{personalKeys.includes(collection)&&<button onClick={()=>transferPanel('Move games',collection)}>Move to collection</button>}
      <button onClick={async()=>{try{
        if(selected?.id===gameAction.id&&(originalPgn.current!==undefined&&pgn!==originalPgn.current||temporary))throw Error('Save or discard the open edits first.')
        const value=await (await library).get('games',gameAction.id);if(!value)throw Error('Game unavailable.')
        setMetadataBase(value);setDetails(readDetails(value));setPanel('Edit game information')
      }catch(e){setNotice(errorText(e))}}}>Edit game information</button>
      <button onClick={()=>void shareLibrary(collection,true)}>Share game</button><button onClick={()=>void shareLibrary(collection,true,true)}>Export game</button>
      <button onClick={async()=>{setPanel('');await deleteChecked()}}>Delete game…</button></>}</>:
      panel==='Edit game information'&&gameAction?<><small>Optional details · Add now or later.</small><GameDetails details={details} change={setDetails}/><button disabled={busySave} onClick={async()=>{setBusySave(true);try{
        const saved=await saveCopy(withDetails(metadataBase,details),gameAction.source,gameAction.folder??'',{id:gameAction.id,pgn:metadataBase})
        if(selected?.id===gameAction.id){setSelected(saved.row);setPgn(saved.pgn)}
        setRevision(v=>v+1);setChecked(new Set());setPanel('')
      }catch(e){setNotice(errorText(e))}finally{setBusySave(false)}}}>Save changes</button></>:
      panel==='Collection actions'?<><strong>{JSON.parse(actionKey).filter(Boolean).join(' / ')}</strong><button disabled={busyCollection} onClick={()=>transferPanel('Duplicate collection',actionKey)}>Duplicate collection</button><button disabled={busyCollection} onClick={()=>transferPanel('Merge collection',actionKey)}>Merge into another collection…</button><button disabled={busyCollection} onClick={()=>void shareLibrary(actionKey,false,true)}>Export collection</button><button disabled={busyCollection} onClick={()=>void shareLibrary(actionKey)}>Share collection</button><button disabled={busyCollection || importing} onClick={()=>setPanel('Rename collection')}>Rename collection</button><button disabled={busyCollection || importing} onClick={()=>void updateCollection(true)}>Delete collection…</button></>:
      panel==='Rename collection'?<><label>Collection filename<input value={text} onChange={e=>setText(e.target.value)}/></label><button disabled={busyCollection || !text.trim()} onClick={()=>void updateCollection(false)}>Save name</button></>:
      panel==='Starter Library'?<>{packs81.length?<div className="toolBox81"><strong>{packs81.length} {packs81.length===1?'collection':'collections'} selected</strong>
      <div className="controls"><button onClick={()=>selectPacks(visible83.map(b=>b.key))}>Select all</button><button onClick={()=>selectPacks([])}>Clear</button></div>
      <button disabled={busyCollection} onClick={()=>void selectedAction('copy',true)}>Copy to Library</button>
      <button disabled={busyCollection} onClick={()=>void selectedAction('export',true)}>Export PGN</button><small>For a worksheet, open a collection and select 2–24 games.</small></div>:null}<h3>Available offline</h3>{visible83.map(b=><div className="starter-row" key={b.slug}><button {...holdNavigation(()=>togglePack(b.key))} aria-pressed={packs81.includes(b.key)} onKeyDown={e=>{if(e.key===' '){e.preventDefault();togglePack(b.key)}}} onClick={()=>{if(packs81.length){togglePack(b.key);return}selectCollection(b.key);setPanel('')}}>{packs81.includes(b.key)?'✓ ':''}{b.name}<small>{b.count} entries</small></button>{!packs81.length&&!downloaded.includes(b)&&<button aria-label={'Hide '+b.name} onClick={()=>hideBundle(b.slug,true)}>Hide</button>}</div>)}{hidden.length>0&&<details><summary>Hidden collections</summary>{bundles.filter(b=>hidden.includes(b.slug)).map(b=><button key={b.slug} onClick={()=>hideBundle(b.slug,false)}>Restore {b.name}</button>)}</details>}</>:
      panel==='Choose PGN'?<><button onClick={()=>{starterOrigin.current='Choose PGN';setPanel('Starter Library')}}>Starter Library</button><small>Choose a file to see the games and positions inside it.</small><strong>Current PGN</strong>{collection?<div className="file-results">{collectionButton(collection,'Open current PGN')}<button onClick={()=>selectCollection('')}>Clear current selection</button></div>:<small>No collection selected</small>}
      {recent.length>0 && !fileQuery && folder84==='*' && <details open><summary>Recently added</summary><div className="file-results">{recent.map(k=>collectionButton(k,'Open recent '+JSON.parse(k).filter(Boolean).join(' / ')))}</div><button onClick={async()=>{try{await (await library).clear('fileDates');setRecent([]);setRevision(n=>n+1)}catch(e){setNotice(errorText(e))}}}>Clear recent history</button></details>}
      <strong>All PGNs</strong>{folderNames.length>0&&<label>Folder<select value={folder84} onChange={e=>filter84(e.target.value)}><option value="*">All folders</option><option value="">No folder</option>{folderNames.filter(Boolean).map(f=><option key={f}>{f}</option>)}</select></label>}<small>Hold a collection to share, rename or delete it.</small><input className="search" aria-label="Find a PGN file" placeholder="Search folders and filenames" value={fileQuery} onChange={e=>setFileQuery(e.target.value)}/><div className="file-results">{available.filter(k=>(folder84==='*'||(JSON.parse(k)[0]??'')===folder84)&&JSON.parse(k).join(' / ').toLowerCase().includes(fileQuery.trim().toLowerCase())).map(k=>collectionButton(k,JSON.parse(k).filter(Boolean).join(' / ')))}{!available.some(k=>(folder84==='*'||(JSON.parse(k)[0]??'')===folder84)&&JSON.parse(k).join(' / ').toLowerCase().includes(fileQuery.trim().toLowerCase())) && <p>No matching files.</p>}</div></>:
      panel==='Customize board shortcut'?<div className="controls">{(Object.keys(shortcuts) as Shortcut[]).map(action=><button key={action} aria-pressed={shortcut===action} onClick={()=>{localStorage.setItem('boardShortcut',action);setShortcut(action);setPanel('')}}><ControlIcon name={action}/> {action}</button>)}</div>:
      panel==='Appearance'?<><label>App theme<select value={theme} onChange={e=>setTheme(e.target.value)}>{['Light','Dark','System'].map(v=><option key={v}>{v}</option>)}</select></label><label>Board coordinates<select value={coordinates} onChange={e=>{setCoordinates(e.target.value);localStorage.setItem('coordinates',e.target.value)}}><option value="Four sides">Outside (four sides)</option><option value="Outside">Outside (two sides)</option><option>Inside</option></select></label><label>Piece style<select aria-label="Piece style" value={pieceStyle} onChange={e=>{setPieceStyle(e.target.value);localStorage.setItem('pieceStyle',e.target.value)}}>{['Cburnett','Classic type','Blindfold','Checkers'].map(v=><option key={v}>{v}</option>)}</select></label><label>Board colour<select aria-label="Board colour" value={boardColor} onChange={e=>{setBoardColor(e.target.value);localStorage.setItem('boardColor',e.target.value)}}>{['Blue','Sage','Walnut','Slate','Marble'].map(v=><option key={v}>{v}</option>)}</select></label></>:
      panel==='Save analysis'?<div inert={busySave} aria-busy={busySave} className="save-analysis"><div className="dialog-body"><p className="file-caption">Save to · {saveFolder?saveFolder+' / ':''}{file}</p>{temporary && <label><input type="checkbox" checked={includeDrawings} onChange={e=>setIncludeDrawings(e.target.checked)}/> Include drawings for this position</label>}<small>Optional details · Add now or later.</small><GameDetails details={details} change={setDetails}/>
      {chooseFile && <section className="file-settings">{destination}<label><input type="checkbox" checked={deviceFile} onChange={e=>setDeviceFile(e.target.checked)}/> Also write to a device file</label>
      {destinationRows.length>0 && <label>Game to replace<select aria-label="Game to replace" value={target?.id??''} onChange={async e=>{const id=e.target.value,request=++targetRequest.current;setTarget(undefined);if(!id)return;const value=await (await library).get('games',id);if(request===targetRequest.current && value)setTarget({id,pgn:value})}}><option value="">Choose a saved game</option>{destinationRows.map((r,i)=><option key={r.id} value={r.id}>{i+1}. {r.white} – {r.black} · {r.event}</option>)}</select></label>}
      </section>}<details className="more-actions"><summary>More actions</summary>{selected && <button onClick={()=>void commitDraft('copy',deviceFile)}>Save a copy in {file}</button>}

      <button disabled={!saveName.trim()} onClick={()=>{try{void exportDocument(file,withDetails(saveContent(),details)).catch(e=>setNotice(errorText(e)))}catch(e){setNotice(errorText(e))}}}>Export this game</button>
      {(isAndroid || typeof navigator.canShare==='function') && <button onClick={async()=>{try{const content=sharedPGN(withDetails(saveContent(),details));if(isAndroid)await pgnFiles.share({name:file,content});else await navigator.share({files:[new File([content],file,{type:'application/x-chess-pgn'})]})}catch(e){if(!(e instanceof DOMException && e.name==='AbortError'))setNotice(errorText(e))}}}>Share this game</button>}
      {destinationRows.length>0 && <button onClick={async()=>{try{await exportCollection()}catch(e){setNotice(errorText(e))}}}>Export saved PGN file</button>}
      {draft?.origin && <><button disabled={!game.moves.children.length} onClick={()=>void commitDraft('add')}>Add variation to original game</button>{draftReplies.length>0 && <><label>Continuation to replace<select value={replaceIndex} onChange={e=>setReplaceIndex(+e.target.value)}>{draftReplies.map((c,i)=><option key={i} value={i}>{c.data.san}{i===0?' · Main line':''}</option>)}</select></label><button disabled={!game.moves.children.length} onClick={()=>void commitDraft('replace')}>Replace selected variation</button></>}</>}</details>{notice && <p role="alert">{notice}</p>}</div><footer className="dialog-footer"><button aria-expanded={chooseFile} onClick={()=>setChooseFile(!chooseFile)}>Choose file…</button><button className="dialog-primary" disabled={!saveName.trim()} onClick={()=>void commitDraft(target?'overwrite':'copy',deviceFile)}>{target?(target.id===selected?.id?'Save changes':'Replace selected game'):'Save'}</button></footer></div>:
      panel==='Engine Manager'?<div className="engine-scroll"><EngineManager model={model} primary={<> <label className="engine-setting">Show best-move arrow on board<input type="checkbox" checked={showArrow} onChange={e=>{setShowArrow(e.target.checked);localStorage.setItem('engineBestArrow',e.target.checked?'on':'off')}}/></label><div className="panel-placement"><button onClick={toggleEnginePanel}>Hide engine</button><button onClick={switchSide}>Move panels to the {panelSide==='left'?'right':'left'}</button></div></>} more={<><div className="navigation-option"><label><input type="checkbox" checked={navigation.keep} onChange={e=>navigation.setKeep(e.target.checked)}/> Continue analysis while navigating</label><small>Uses more battery. Stops after 5 minutes away from the board. Pauses at 15% battery when unplugged, on screen lock or when leaving the app.</small></div> {showArrow&&<div className="arrow-options">
      <label className="engine-setting">Arrow style<select value={arrowLook} onChange={e=>{setArrowLook(e.target.value);localStorage.setItem('arrowLook',e.target.value)}}>
      <option value="auto">Automatic</option><option value="minimal">Minimal</option><option value="gradient">Gradient</option><option value="precision">Precision</option></select></label>
      <small>Automatic uses Minimal for normal moves and Gradient for critical moves.</small>
      <label className="engine-setting">Show alternatives on lines 2–3<input type="checkbox" checked={altArrows} onChange={e=>{setAltArrows(e.target.checked);localStorage.setItem('altArrows',e.target.checked?'on':'off')}}/></label><label className="engine-setting">Highlight critical moves<input type="checkbox" checked={critical} onChange={e=>{setCritical(e.target.checked);localStorage.setItem('criticalArrow',e.target.checked?'on':'off')}}/></label>
      {critical&&<><small>Stockfish compares two moves even with one line visible. Turn this off for faster single-line analysis.</small>
      <label className="engine-setting">Critical colour<select value={arrowStyle} onChange={e=>{setArrowStyle(e.target.value);localStorage.setItem('arrowStyle',e.target.value)}}><option value="royal">Royal blue</option><option value="cobalt">Deep cobalt</option><option value="violet">Violet</option></select></label>
      <label className="engine-setting">Animate critical arrow<input type="checkbox" checked={animateArrow} onChange={e=>{setAnimateArrow(e.target.checked);localStorage.setItem('animateArrow',e.target.checked?'on':'off')}}/></label></>}</div>} </>} pro={pro} settings={analysisSettings} update={updateSettings} items={items} active={active} select={selectEngine} lines={lines} changeLines={changeLines} removed={name=>{setItems(items.filter(p=>p.name!==name));selectEngine('')}} installed={p=>{setItems(old=>[...old.filter(x=>x.name!==p.name),p]);selectEngine(p.name)}}/></div>:


      panel==='PGN Mentor'?<MentorSearch receive={importPgn}/>:panel==='Find & import games'?<FindImports mentor={()=>setPanel('PGN Mentor')} complete={(key,message)=>{localStorage.removeItem('analysis-scope:'+key);setRevision(n=>n+1);selectCollection(key);setStatus(message);setPanel('');setMobileTab('library');setInsightsPage(false)}}/>:
      panel==='Chess Activity'?<><button onClick={()=>enterChallenge('The Great Escape')}>The Great Escape</button><button onClick={()=>enterChallenge('Up to the Castle!')}>Up to the Castle!</button><button onClick={()=>enterChallenge('Knight’s Tour')}>Knight’s Tour</button><button onClick={()=>enterChallenge('Eight Queens')}>Eight Queens</button><button onClick={()=>enterChallenge('Puzzle collection')}>Puzzles</button></>:
      panel==='Search My Database'?<Search83 files={available} starters={visible83} choose={key=>{setInsightsPage(false);selectCollection(key);setPanel('');setMobileTab('library')}} play={row=>{const key=JSON.stringify([row.id.startsWith('starter:')?null:row.folder||'',row.source]);if(collection!==key)selectCollection(key);setInsightsPage(false);void open(row)}}/>:
      panel==='Backup & Restore'?<><p>Back up collections, including empty ones, game order and annotations.</p><button disabled={backingUp} onClick={()=>void saveSnapshot()}>Save collection backup</button><label>Restore collection backup<input type="file" accept=".json" disabled={backingUp} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void recover(f)}}/></label><button disabled={backingUp} onClick={()=>void recover()}>Undo last deletion</button><p>Save all library games in one PGN with their filenames and folders.</p><button disabled={backingUp || importing} onClick={()=>void backup()}>{backingUp?'Preparing backup…':'Back up library'}</button><label>Restore a backup<input type="file" accept=".pgn" disabled={backingUp||importing} onChange={e=>{const f=e.target.files?.[0];if(f){setPanel('');importPgn(f)}}}/></label></>:
      panel==='App menu'?<><button onClick={()=>setPanel('Search My Database')}>Search My Database</button><button onClick={()=>setPanel('PGN Mentor')}>Search PGN Mentor</button><button onClick={()=>setPanel('Scan board')}>Scan board</button><button disabled={gifBusy} onClick={async()=>{if(!pro){upgrade();return}setGifBusy(true);try{await shareGif(pgn,flipped,setNotice);setNotice('GIF ready')}catch(e){setNotice(String(e))}finally{setGifBusy(false)}}}>Share game as GIF{pro?'':' · Pro'}</button><button onClick={()=>setPanel('Report a problem')}>Send feedback</button></>:
      panel==='Move actions'?<div className="move-menu">{!free&&!current?.blocked&&<button onClick={()=>openPractice(fen)}>Play from this position</button>}<div className="panel-placement"><button onClick={toggleNotationPanel}>Remove notation</button><button onClick={switchSide}>Move panels to the {panelSide==='left'?'right':'left'}</button></div>{latestFork>=0 && <><button onClick={()=>{jump(path.slice(0,latestFork));setPanel('')}}>Back to fork</button><button onClick={()=>{jump([...path.slice(0,firstFork),0]);setPanel('')}}>Return to saved main line</button></>}{['Delete previous moves','Delete this move','Delete remaining moves','Delete sub-variation','Promote variation','Promote to main line','Add comment','Annotation editor','Symbols','Undo edit'].map(name=><button key={name} disabled={name==='Undo edit'?!undo:!path.length || (name==='Delete sub-variation' && latestFork<0) || (name.startsWith('Promote') && (latestFork<0 || !!current?.blocked))} onClick={()=>{
        if(name==='Undo edit'){if(undo)void persist(readGame(undo.pgn),undo.path,undefined,false);setPanel('')}
        else if(name==='Symbols'){setPanel('');setPalette(true)}
        else if(name==='Promote to main line'){promoteToMain();setPanel('')}
        else if(name==='Promote variation'){editBranch('promote');setPanel('')}
        else if(name.startsWith('Delete'))removeMoves(name)
        else openEditor(name)
      }}>{name}</button>)}</div>:
      (panel==='Annotation editor'||panel==='Add comment')?<><div className="annotation-line">{line.map((entry,i)=><span key={i} className={i===path.length-1?'active':''}>{labelMove(i,entry.san)} </span>)}</div>
      {panel==='Annotation editor' && <div className="annotation-fields">{([['Move quality',judgments,quality,setQuality],['Position evaluation',assessments,assessment,setAssessment]] as const).map(([name,group,value,set])=><label key={name}>{name}<select value={value===45?44:value} onChange={e=>{set(+e.target.value);setAnnotationDirty(true)}}><option value={0}>None</option>{group.map(([id,symbol,label])=><option key={id} value={id}>{symbol} · {label}</option>)}</select></label>)}</div>}
      <label>Comment after {labelMove(path.length-1,line[path.length-1]?.san??'')}<textarea autoFocus={panel==='Add comment'} value={comment} onChange={e=>{setComment(e.target.value);setAnnotationDirty(true)}}/></label><button className="dialog-primary" onClick={()=>applyAnnotation()}>Apply comment</button></>:
      panel==='Training'?<div className="controls">{(['white','black'] as const).map(side=><button disabled={!current?.node.children.length || !!current.blocked} key={side} onClick={()=>{setEngine(false);setSession({total:0,count:0,matches:0,attempts:0});setTraining(side);setPanel('')}}>Train as {side}</button>)}</div>:
      <>{panel==='Paste PGN'&&<small>Paste a game with move numbers, for example 1. e4 e5 2. Nf3 Nc6. Check the preview, then choose where to save.</small>}{panel!=='Original file' && panel!=='Preview PGN' && <textarea ref={pasteField} placeholder={panel.startsWith('Paste ')?'Paste here using your keyboard or touch and hold…':undefined} aria-label={panel+' text'} value={text} readOnly={panel.startsWith('Copy')} onFocus={e=>{if(panel.startsWith('Copy'))e.target.select()}} onChange={e=>setText(e.target.value)}/>}
      {panel.startsWith('Paste ') && <button onClick={()=>void pasteClipboard()}>Read clipboard</button>}
      {panel==='Paste FEN' && <button onClick={()=>setPanel('Edit position')}>Preview position</button>}
      {(panel==='Paste PGN'||panel==='Preview PGN')&&<>{previewFile&&panel==='Preview PGN'&&<strong>{previewFile.name}</strong>}
      {input&&!inspection&&<p role="status">Checking games and variations…</p>}
      {inspection?.error&&<p role="alert">{inspection.error}</p>}
      {inspection?.link&&<button onClick={()=>void inspectLink(inspection.link!)}>Import this Lichess game</button>}
      {single&&previewGame&&<><p>{previewGame.moves.children.length?(meta84(previewGame.headers.get('White'))||'White')+' vs '+(meta84(previewGame.headers.get('Black'))||'Black')+' · '+previewMoves:'Starting position'}</p>{pastedOpening&&<small>{pastedOpening}</small>}{destinationFields}{duplicatesField}
      <button disabled={busyCollection||(chooseNew&&!newName.trim())} onClick={()=>{const save=()=>void fileAction('save');if(!guardNewStudy(save))save()}}>Save game</button>
      <button onClick={openTemporary}>Open without saving</button></>}
      {inspection&&inspection.count>1&&<><p>{inspection.count} detected · {inspection.entries?.length} eligible · {inspection.invalid?.length??0} invalid · {knownDuplicates??'…'} exact duplicates</p>{!!inspection.invalid?.length&&<details><summary>Invalid games skipped</summary>{inspection.invalid.map(reason=><p key={reason}>{reason}</p>)}</details>}{destinationFields}{duplicatesField}<button disabled={busyCollection||knownDuplicates===undefined||(chooseNew&&!effectiveName.trim())} onClick={()=>void fileAction('batch')}>Import games</button></>}</>}</>}
      {panel!=='Save analysis' && <>{notice && <p>{notice}</p>}{panel!=='Save changes?' && <button onClick={closeLayer}>{puzzle?'Back':'Close'}</button>}</>}</>}
    </section></div>}
    {picker&&<BoardPicker boards={[{id:0,databaseGame:title,origin:path.length?'Ply '+path.length:'Start',positions:[fen],index:0,flipped},...boards,...(replacement?[]:[...(practiceStart?[{id:-1,databaseGame:practiceStart.rook?'Endgame practice':'Computer',positions:[],index:0}]:[]),...(challenge?[{id:-2,databaseGame:challenge,positions:[],index:0}]:[])])]} active={replacement?viewing?.id??0:panel===playRoom?-1:activity?-2:viewing?.id??0} style={pieceStyle} choose={selectBoard} remove={removeBoard} dismiss={dismissBoards} replacing={!!replacement}/>}
    {saved84&&!panel&&mobileTab==='study'&&<button className="saved84" onClick={()=>{savedTo('');stopModes();setMobileTab('library')}}>Saved to {saved84} · View library ›</button>}
    <header inert={!!panel}><button className="brand" aria-label="Home" title="Home" onClick={()=>{if(fullBoard)changeFullBoard(false);setPanel('Home')}}><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9"/></svg><b>Deep Dive<span className="brand-end"> Chess</span></b></button>{roomCount>1&&mobileTab==='study'&&!training&&!free&&!puzzle&&<button className="boards78" aria-label={'Boards · '+(roomCount)} onClick={()=>showPicker(true)}><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="6" y="2" width="12" height="12" rx="2"/><path d="M3 6H2v12h12v-1"/></svg><span className="boardsLabel85">Boards · </span>{roomCount}</button>}<div className="header-actions"><button className="folder" aria-pressed={mobileTab==='library'} aria-label={mobileTab==='library'?'Return to study':'Library · '+count} title="Library" onClick={()=>{setChecked(new Set());stopModes();setInsightsPage(false);setMobileTab(mobileTab==='library'?'study':'library')}}>{mobileTab==='library'?'←':<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7Z"/></svg>}<span className="wide-caption">{mobileTab==='library'?'Board':'Library'}</span></button><button className="primary upload" aria-label="Add game" title="Add game" onClick={()=>void tool('Add game')}>
      <span aria-hidden>+</span><span className="wide-caption">Add</span></button><input hidden ref={importInput} aria-label="Import PGN" type="file" accept=".pgn,.zip,application/x-chess-pgn,text/plain" disabled={importing || backingUp} onChange={event => {
        const file = event.currentTarget.files?.[0]
        if (file) inspectFile(file)
        event.currentTarget.value = ''
      }}/>
    <button aria-label="Help" title="Help" onClick={()=>{setNotice('');setPanel('Help')}}>?<span className="wide-caption">Help</span></button>{!training && <button aria-label="App menu" onClick={()=>void tool('App menu')}><ControlIcon name="menu"/></button>}</div></header>
    <main onClick={e=>{if(fullBoard && e.target===e.currentTarget)setTemporary(undefined)}} inert={!!panel} data-layout={showNotation && !training?layout:"hidden"} data-tab={mobileTab} data-panel-side={panelSide}>
      <aside className="card library" hidden={mobileTab!=='library'}>{insightsPage&&reportId?<div className="collection-report"><button onClick={()=>{setReportId('');setInsightsPage(false)}}>← Back to games</button><SavedReport id={reportId}/></div>:insightsPage&&eligibleKey===collection&&collection&&pro?<div className="collection-report"><button onClick={()=>setInsightsPage(false)}>← Back to games</button><Insights key={collection} collection={collection} example={(row,ply)=>{const go=()=>{setInsightsPage(false);void open(row,true,ply)};if(!guardNewStudy(go))go()}}/></div>:<>
        {checked.size?<div className="selection-bar"><button aria-label="Cancel selection" onClick={()=>setChecked(new Set())}>←</button><strong role="status">{checked.size} selected</strong><button onClick={()=>setChecked(prev=>{const next=new Set(prev);const all=rows.every(r=>prev.has(r.id));for(const r of rows)if(all)next.delete(r.id);else next.add(r.id);return next})}>{rows.every(r=>checked.has(r.id))?'Clear page':'Select page'}</button><button aria-label="Selection menu" onClick={()=>{setNotice('');setPanel('Selected games')}}><ControlIcon name="menu"/></button></div>:<div className="section-heading"><h1>Library</h1><span>{count.toLocaleString()} {count===1?'game':'games'}</span></div>}
        {<button className="file-trigger" aria-label="Active PGN" aria-haspopup="dialog" onClick={()=>{setFileQuery('');void tool('Choose PGN')}}><span><small>Current PGN</small>{collection?JSON.parse(collection).filter(Boolean).join(' / '):'Browse personal PGNs'}</span><span aria-hidden>⌄</span></button>}
        {eligibleKey===collection&&collection&&<button onClick={()=>{setReportId('');if(pro)setInsightsPage(true);else upgrade()}}>Deep Dive Insights · Beta</button>}<div className="library-hub">
          <div className="library-shortcuts">{['Create','Import'].map((label,i)=><button key={label} aria-expanded={actions===label} onClick={()=>setActions(actions===label?'':label)}><ToolSymbol name={i?'Import Lichess game':'New board'}/>{label}</button>)}<button onClick={()=>setPanel('Starter Library')}><ToolSymbol name="Training"/>Starter Library</button></div>
          {actions&&<div className="library-sheet" onClick={()=>setActions('')}>{actions==='Create'?<><button onClick={()=>startDraft()}>New game</button><button onClick={()=>{void tool('Edit position');setSaveName(personalKeys.includes(collection)?JSON.parse(collection)[1]:'My Played Games.pgn');setSaveFolder(personalKeys.includes(collection)?folderFilter:'')}}>New position</button><button onClick={()=>void tool('Create PGN')}>Create PGN</button></>:<><button disabled={importing||backingUp} onClick={()=>importInput.current?.click()}>Import PGN file</button><button onClick={()=>void tool('Paste PGN')}>Paste PGN</button><button disabled={importing} onClick={()=>setPanel('Find & import games')}>Lichess or Chess.com</button><button onClick={()=>void tool('Import Lichess game')}>Import Lichess game</button><button disabled={importing} onClick={()=>setPanel('PGN Mentor')}>PGN Mentor</button></>}</div>}
        </div>
        {starter&&<div className="library-import">{topics.length>0&&<select aria-label="Collection topic" value={topic} onChange={e=>{setChecked(new Set());setTopic(e.target.value);setPage(0)}}><option value="">{starter.slug==='legends'?'All players':'All topics'}</option>{topics.map(t=><option key={t}>{t}</option>)}</select>}{['tactics','endings','skills'].includes(starter.slug)&&<select aria-label="Difficulty" value={level} onChange={e=>{setChecked(new Set());setLevel(e.target.value);setPage(0)}}><option value="">All levels</option>{['Beginner','Intermediate','Advanced'].map(l=><option key={l}>{l}</option>)}</select>}<button onClick={async()=>{try{await download(starter.name+'.pgn',[(await entries(collection)).map(g=>g.pgn).join('\n\n')])}catch(e){setStatus(errorText(e))}}} aria-label="Export collection">Export</button></div>}
        <div className="game-search-tools"><input className="search" aria-label="Search library" placeholder="Search games in this file" value={query} onChange={event => { setChecked(new Set());setQuery(event.target.value); setPage(0) }}/>
          <button type="button" aria-label="Filter games" title="Filter games" aria-expanded={filtersOpen} className={resultFilter?'filter-active':''} onClick={()=>setFiltersOpen(v=>!v)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7z"/></svg>
          </button></div>
        {filtersOpen&&<div className="game-filter-controls">
          <label>Result <select value={resultFilter} onChange={e=>{const value=e.target.value as ResultFilter;setResultFilter(value);if(!filterPlayer)setFilterPlayer(query.trim());setChecked(new Set());setPage(0)}}>
            <option value="">All results</option><option value="won">Player won</option><option value="lost">Player lost</option><option value="draw">Draw</option><option value="white">White won</option><option value="black">Black won</option><option value="unfinished">Unfinished / unknown</option>
          </select></label>
          {(resultFilter==='won'||resultFilter==='lost')&&<label>Player name <input value={filterPlayer} placeholder="e.g. Fischer" onChange={e=>{setFilterPlayer(e.target.value);setChecked(new Set());setPage(0)}}/></label>}
        </div>}
        <div className="game-list" ref={list83} onScroll={e=>{if(plain83&&mobileTab==='library'){const m=scroll83.current;if(m.size>=64)m.delete([...m.keys()][0]);m.set(collection+':'+page,e.currentTarget.scrollTop)}}}>
          {rows.map(row => <div className="library-entry" key={row.id}><button className={'game-row ' + (selected?.id === row.id ? 'active' : '')} aria-pressed={checked.size?checked.has(row.id):undefined}
            onPointerDown={e=>{cancelHold();if(!e.isPrimary || e.button!==0)return;origin.current={x:e.clientX,y:e.clientY};hold.current=setTimeout(()=>{ignoreReleaseClick.current=true;toggleSelection(row.id)},520)}}
            onPointerMove={e=>{if(Math.hypot(e.clientX-origin.current.x,e.clientY-origin.current.y)>9)cancelHold()}}
            onPointerCancel={cancelHold} onPointerLeave={cancelHold} onPointerUp={cancelHold}
            onContextMenu={e=>{e.preventDefault();cancelHold();if(!ignoreReleaseClick.current)toggleSelection(row.id);ignoreReleaseClick.current=true}}
            onKeyDown={e=>{if(e.key===' '){e.preventDefault();toggleSelection(row.id)}}}
            onClick={()=>checked.size?toggleSelection(row.id):void open(row)}>
            <strong>{(starter||row.black==='?'&&row.event!=='?')&&row.white==='?'?row.event:row.source===row.event+'.pgn'?row.event:(row.white==='?'&&row.black==='?'?'Untitled game':(row.white==='?'?'White':row.white)+' vs '+(row.black==='?'?'Black':row.black))}</strong><span>{meta84(row.white!=='?'?row.event:'',row.date,row.round)} {row.result&&row.result!=='*'&&<b className="game-result">{row.result}</b>}</span>{!collection&&<small>{row.source}</small>}
          </button><button className="entry-menu" aria-label={'Actions for '+row.white+' vs '+row.black} onClick={()=>{if(checked.size){setPanel("Selected games");return}setChecked(starter?new Set():new Set([row.id]));setGameAction(row);setNotice('');setPanel('Game actions')}}><ControlIcon name="menu"/></button></div>)}
          {!rows.length && <p className="empty">{query ? 'No matching games.' : 'Tap Create for a new game, Import to add your games, or Starter Library to explore.'}</p>}
        </div>
        {collection&&pages>1&&<nav aria-label="Game pages" className="game-pages"><small>{matched?'Showing '+(page*40+1)+'–'+(page*40+rows.length)+' of '+matched.toLocaleString()+' games':'0 matching games'}</small>{pages>0&&<div><button aria-label="Previous page" disabled={!page} onClick={()=>setPage(page-1)}>Previous</button><select aria-label="Library page" value={page} onChange={e=>setPage(Number(e.target.value))}>{Array.from({length:pages},(_,i)=><option key={i} value={i}>Page {i+1} of {pages}</option>)}</select><button aria-label="Next page" disabled={!more} onClick={()=>setPage(page+1)}>Next</button></div>}</nav>}
        {importing && <button onClick={stopImport}>Stop import</button>}
        <p role="status" className="status">{status}</p></>}
      </aside>
      <section className="workspace" onPointerDownCapture={()=>{if(!panel)latest93('Analysis','')}} onClick={e=>{if(!(e.target as Element).closest('button,.controls,.training,.drawing-layer'))setTemporary(undefined)}} aria-label="Study board">
        {reviewLine&&!viewing&&<div className="controls"><strong>{reviewLine.databaseGame??(reviewLine.databaseMoves?'Database line':'Suggested line')} · {reviewLine.index}/{reviewLine.positions.length-1}</strong><button disabled={!reviewLine.index} onClick={()=>setPreview({...reviewLine,index:reviewLine.index-1})}><ControlIcon name="previous"/></button><button disabled={reviewLine.index+1>=reviewLine.positions.length} onClick={()=>setPreview({...reviewLine,index:reviewLine.index+1})}><ControlIcon name="next"/></button><button onClick={()=>setPreview(undefined)}>Return to game</button>{reviewLine.databaseMoves&&!reviewLine.databaseGame&&<button disabled={!reviewLine.index} onClick={addDatabaseLine}>Add line to notation</button>}</div>}
        {viewing?<div className="section-heading board-title"><div><small>{viewing.databaseGame?'Example game':'Database line'} · {viewing.index}/{viewing.positions.length-1}</small><h2>{viewing.databaseGame||viewing.names?.join(' ')}</h2></div><button aria-label="Preview tools" onClick={()=>{setNotice('');setPanel('Preview tools')}}><ControlIcon name="tools"/></button><button className="return78" aria-label="Return to study" onClick={()=>showBoard()}>↩ Study</button></div>:<div className="section-heading board-title"><div><small>{draft?'Unsaved study':meta84(game.headers.get('Event')===title?'':game.headers.get('Event'),game.headers.get('Date'),game.headers.get('Round'),game.headers.get('Result'))||'Study board'}</small><h2>{free?'Explore position':title}</h2></div>{(draft||temporary||originalPgn.current!==undefined&&originalPgn.current!==pgn)&&<button onClick={()=>void tool('Save analysis')}>Save game</button>}</div>}
        {cells.length > 0 && <div className="board-stage" data-drawing={drawing}>
        <div ref={wheel91} className="board" inert={!!reviewLine} data-coordinates={coordinates} aria-label="Chessboard"
          onContextMenu={e=>e.preventDefault()}
          onPointerDown={e=>{
            previewPiece.clear();dragUsed.current=false;dragStart.current=undefined
            if(drawing)return
            cancelHold();heldSquare.current=false;suppressTap.current=false
            const sq=(e.target as Element).closest<HTMLButtonElement>('button[data-square]')
            allowSwipe.current=!sq || cells[Number(sq.dataset.square)]==='.'
            if(sq && e.button===0 && e.isPrimary && !promotion && !palette){
              const i=Number(sq.dataset.square),piece=cells[i]
              if(piece!=='.' && (free || current && (piece===piece.toUpperCase())===(current.position.turn==='white'))){
                dragStart.current={i,x:e.clientX,y:e.clientY,id:e.pointerId}
              }
            }
            if(!sq || e.button!==0 || !e.isPrimary || training || promotion || !path.length || !current || current.blocked || cells[Number(sq.dataset.square)]!=='.')return
            origin.current={x:e.clientX,y:e.clientY}
            hold.current=setTimeout(()=>{ignoreReleaseClick.current=true;heldSquare.current=true;setFrom(undefined);setPlaying(false);setPalette(true)},520)
          }}
          onPointerMove={e=>{
            if(Math.hypot(e.clientX-origin.current.x,e.clientY-origin.current.y)>9)cancelHold()
            const d=dragStart.current
            if(!d || d.id!==e.pointerId || (!dragUsed.current && Math.hypot(e.clientX-d.x,e.clientY-d.y)<9))return
            if(!dragUsed.current){dragUsed.current=true;setPlaying(false);setFrom(squareName(d.i));e.currentTarget.setPointerCapture(e.pointerId)}
            const cell=e.currentTarget.querySelector<HTMLElement>('[data-square="'+d.i+'"]')
            if(cell)previewPiece.position(cell,e.clientX,e.clientY,e.pointerType==='touch')
          }}
          onPointerLeave={cancelHold} onPointerCancel={()=>{previewPiece.clear();if(dragUsed.current)setFrom(undefined);dragStart.current=undefined;cancelHold()}} onPointerUp={finishDrag}
          onTouchStart={e=>{
            const surface=e.currentTarget.querySelector('.drawing-layer')?.getBoundingClientRect()
            const finger=e.touches[0]
            marginTouch.current=!!surface && (finger.clientX<surface.left || finger.clientX>=surface.right || finger.clientY<surface.top || finger.clientY>=surface.bottom)
            if(marginTouch.current){cancelHold();setTemporary(undefined)}
            if(drawing)return
            suppressTap.current=false
            if(e.touches.length!==1){suppressTap.current=true;touchStart.current=undefined;return}
            const t=e.touches[0]
            touchStart.current=e.touches.length===1?{x:t.clientX,y:t.clientY,time:performance.now()}:undefined
          }}
          onTouchCancel={()=>{touchStart.current=undefined;suppressTap.current=true}}
          onTouchEnd={e=>{
            if(dragUsed.current){touchStart.current=undefined;suppressTap.current=true;return}
            if(drawing)return
            if(heldSquare.current || palette){touchStart.current=undefined;suppressTap.current=true;return}
            const start=touchStart.current
            touchStart.current=undefined
            if(!start || e.touches.length){suppressTap.current=true;return}
            const end=e.changedTouches[0], dx=end.clientX-start.x, dy=end.clientY-start.y
            suppressTap.current=true
            if(Math.hypot(dx,dy)<=14){
              if(marginTouch.current)return
              const square=(e.target as Element).closest<HTMLButtonElement>('button[data-square]')
              if(square)clickSquare(Number(square.dataset.square))
              else if(e.target===e.currentTarget)setTemporary(undefined)
              return
            }
            if(!allowSwipe.current)return
            const gesture=boardSwipe(dx,dy,performance.now()-start.time)
            if(gesture==='flip')setFlipped(value=>!value)
            else if(gesture && !training && !promotion && !choosing && !playing)void swipeGame(gesture==='next'?1:-1)
          }}
          onClickCapture={e=>{if((heldSquare.current || suppressTap.current) && e.detail && !(e.target as Element).closest('.symbol-grid')){e.stopPropagation();suppressTap.current=false}}}>{cells.map((_, visual) => {
          const i = (viewing?.flipped??flipped) ? 63 - visual : visual
          const piece = cells[i]
          const square = squareName(i)
          const pawnPromotion=from && /p/i.test(cells[(8-Number(from[1]))*8+files.indexOf(from[0])]) && /[18]$/.test(square)
          const candidate=from && parseUci(from+square+(pawnPromotion?'q':''))
          const legal=!free && candidate && current?.position.isLegal(candidate) && (piece==='.' || (piece===piece.toUpperCase())!==(current.position.turn==='white'))
          return <button key={square} data-square={i} className={'square ' + ((i + Math.floor(i / 8)) % 2 ? 'dark ' : 'light ') + (from === square ? 'selected ' : '')}
            aria-label={square + (piece === '.' ? '' : ' ' + piece)} onClick={() => {if(!drawing)clickSquare(i)}}>
            {legal && <span aria-hidden className={piece==='.'?'legal-dot':'legal-ring'}/>}
            {coordinates==='Inside' && visual % 8 === 0 && <span className="rank">{square[1]}</span>}
            {coordinates==='Inside' && visual >= 56 && <span className="file">{square[0]}</span>}
            {piece !== '.' && <Piece code={piece} style={pieceStyle} board/>}
          </button>
        })}<BoardAxes coordinates={coordinates} flipped={viewing?.flipped??flipped}/>
        {!reviewLine && !training && <BoardDrawings key={[positionKey,selected?.id,drawing,flipped].join(':')} look={arrowLook} colour={drawColour} best={engine&&showEngine&&showArrow&&!free&&!puzzle&&!panel&&bestMove?.fen===fen?bestMove?.uci:undefined} others={altArrows && !drawing ? bestMove?.others.slice(0,Math.max(0,lines-1)):undefined} onlyStrongMove={critical&&!!bestMove?.onlyStrongMove} shapes={temporary??storedShapes} flipped={flipped} enabled={drawing} change={setTemporary}/>}
        {palette && <div className="symbol-grid" role="group" aria-label="Move symbols">{marks.map(([id,symbol,label])=><button key={id} aria-label={label} onClick={()=>applyAnnotation(id)}>{symbol}</button>)}<button aria-label="Close symbols" onClick={()=>setPalette(false)}>×</button></div>}</div>
        {drawing&&!training&&<div className="draw-colours" role="group" aria-label="Drawing colours">{(['green','red','yellow'] as const).map(c=><button key={c} aria-label={c+' drawing colour'} aria-pressed={drawColour===c} data-colour={c} onClick={()=>setDrawColour(c)}>{drawColour===c?'✓':''}</button>)}</div>}
        </div>}
        {promotion && <div className="controls" aria-label="Promote pawn">{['q', 'r', 'b', 'n'].map(piece => <button key={piece} onClick={() => { move(promotion.from, promotion.to, piece); setPromotion(undefined) }}>{pieces[piece]}</button>)}</div>}
        {viewing?<div className="controls navigation previewNav78">
          <button aria-label="Flip preview" onClick={()=>setPreview({...viewing,flipped:!viewing.flipped})}><ControlIcon name="Flip board"/></button>
          <button aria-label="Previous move" disabled={!viewing.index} {...holdNavigation(()=>seekBoard(0))} onClick={()=>seekBoard(viewing.index-1)}><ControlIcon name="previous"/></button>
          <strong>{nameAt(viewing,viewing.index)}</strong>
          <button aria-label="Next move" disabled={viewing.index===viewing.positions.length-1} {...holdNavigation(()=>seekBoard(viewing.positions.length-1))} onClick={()=>seekBoard(viewing.index+1)}><ControlIcon name="next"/></button>
          <button aria-label="Open boards" onClick={()=>showPicker(true)}><svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="6" y="2" width="12" height="12" rx="2"/><path d="M3 6H2v12h12v-1"/></svg></button>
        </div>:training?<div className="training"><strong>Training · {training}</strong><p>{feedback || (current?.blocked?'Illegal continuation.':!current?.node.children.length?'End of line.':current.position.turn===training?'Play your move.':'Playing the recorded reply…')}</p>
        {feedback && !feedback.endsWith('…') && <button onClick={()=>{setFeedback('');jump([...path,0])}}>Continue game</button>}
        {session.attempts>0 && <small>{session.count?'Session '+Math.round(session.total/session.count)+'/100 · '+session.count+' graded · ':''}Game moves matched {session.matches}/{session.attempts}</small>}
        <button onClick={stopModes}>Exit training</button></div>:<div className="controls navigation">
          {choosing && current && <div className="next-choices" role="group" aria-label="Choose continuation">
            {current.node.children.map((child,index) => <button key={index} onClick={() => jump([...path,index])}>{labelMove(path.length,child.data.san)}{index === 0 && <small> · Main line</small>}</button>)}
          </div>}
          <button aria-label="Board tools" title="Board tools" onClick={()=>void tool('Board tools')}><ControlIcon name="tools"/></button>
          <div className="playback-buttons" role="group" aria-label="Game playback">
            <button aria-label="Previous move" title="Previous move · hold for start" disabled={free?!freePly:!previousPath}
              {...holdNavigation(()=>free?setFreeIndex(0):jump([]))}
              onKeyDown={e=>{if(e.key==='Home'){e.preventDefault();free?setFreeIndex(0):jump([])}}}
              onClick={()=>free?setFreeIndex(freePly-1):previousPath && jump(previousPath)}><ControlIcon name="previous"/></button>
            <button aria-label={playing?'Pause autoplay':'Play main line'} aria-pressed={playing}
              title={playing?'Pause autoplay':'Auto-play the main line'} disabled={!playing && (!nextPath || !!current?.blocked)}
              onClick={()=>{setChoosing(false);setPlaying(!playing)}}><ControlIcon name={playing?'pause':'play'}/></button>
            <button aria-label="Next move" title="Next move · hold for end of line" disabled={free?freePly>=freeLine.length:!nextPath}
              {...holdNavigation(()=>free?setFreeIndex(null):lastPath && jump(lastPath))}
              onKeyDown={e=>{if(e.key==='End'){e.preventDefault();free?setFreeIndex(null):lastPath && jump(lastPath)}}}
              onClick={()=>free?setFreeIndex(freePly+1):advance()} aria-expanded={choosing}><ControlIcon name="next"/></button>
          </div>
          <button className="board-shortcut" aria-pressed={shortcut==='Draw on board'?drawing:undefined} aria-label={shortcut} title={shortcut+' · Hold to customize'} {...holdNavigation(()=>void tool('Customize board shortcut'))}
            onKeyDown={e=>{if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();void tool('Customize board shortcut')}}}
            onClick={()=>{if(shortcut==='Flip board')setFlipped(!flipped)
              else if(shortcut==='Draw on board'){setFrom(undefined);setPlaying(false);setDrawing(!drawing)}
              else if(shortcut==='Full screen')changeFullBoard(!fullBoard)
              else void tool(shortcut==='Board editor'?'Edit position':shortcut)}}><ControlIcon name={shortcut}/></button>
          <span className={'turn '+(fen.split(' ')[1]==='b'?'black':'white')} role="img" aria-label={fen.split(' ')[1]==='b'?'Black to move':'White to move'} title={fen.split(' ')[1]==='b'?'Black to move':'White to move'}/>
        </div>}
      </section>
      {showNotation && !training && !fullBoard && mobileTab==='study' && <Divider/>}
      {viewing&&showNotation?<section className="card study">
        <div className="previewTabs78"><button aria-pressed={viewMoves} onClick={()=>displayMoves(true)}>Moves</button><button aria-pressed={!viewMoves} onClick={()=>displayMoves(false)}>Database</button>
        {!viewing.databaseGame&&viewing.origin===positionKey&&viewing.positions[0]===current?.fen&&<button disabled={!viewing.index} aria-label="Add line to notation" onClick={addDatabaseLine}>+ Add line</button>}</div>
        <div className="notation-scroll" ref={notationPane}>{viewMoves?<div className="preview78">{viewing.positions.map((_,i)=><button key={i} aria-current={i===viewing.index?'step':undefined} onClick={()=>seekBoard(i)}>{nameAt(viewing,i)}</button>)}</div>:mobileTab==='study'&&!panel&&!fullBoard&&<Database fen={viewing.positions[viewing.index]} onMove={exploreDatabase} onGame={openDatabaseGame}/>}</div>
      </section>:!training && showNotation && <section className="card study" onTouchStart={e=>{const t=e.touches[0];tabTouch.current=e.touches.length===1?{x:t.clientX,y:t.clientY}:null}} onTouchCancel={()=>{tabTouch.current=null}} onTouchEnd={e=>{const start=tabTouch.current;tabTouch.current=null;if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.x;if(Math.abs(dx)>48&&Math.abs(dx)>1.6*Math.abs(t.clientY-start.y)){switchTab(tabs[Math.max(0,Math.min(tabs.length-1,tabs.indexOf(notationTab)+(dx<0?1:-1)))])}}}>
        <div className="notation-heading"><div className="study-tabs">{tabs.map(label=><button key={label} className={label==='Opening Tree'?'tab-tree':label==='Database'?'tab-database':''} aria-label={label} title={label} aria-pressed={notationTab===label} onClick={()=>switchTab(label)}>{label==='Opening Tree'?<><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 4v12m0-8h7m-7 5h7m0-7v7m0-7h5m-5 7h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><circle cx="4" cy="4" r="2" fill="currentColor"/><circle cx="16" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="13" r="2" fill="currentColor"/></svg><span>Opening Tree</span></>:label==='Database'?<><svg aria-hidden="true" viewBox="0 0 20 20"><ellipse cx="10" cy="4" rx="7" ry="2.5" fill="none" stroke="currentColor" strokeWidth="1.7"/><path d="M3 4v5c0 1.4 3.1 2.5 7 2.5S17 10.4 17 9V4m-14 5v5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V9m-14 5v2c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-2" fill="none" stroke="currentColor" strokeWidth="1.7"/></svg><span>Database</span></>:label}</button>)}</div><button aria-label="Notation menu" onClick={()=>moveMenu(path)}><ControlIcon name="menu"/></button></div>
        <div className="notation-scroll" ref={notationPane}>{notationTab==='Database'&&mobileTab==='study'&&!fullBoard&&!panel&&guide<0&&<Database fen={!free&&!current?.blocked?(reviewLine?.databaseMoves&&!reviewLine.databaseGame?reviewLine.positions[reviewLine.index]:current?.fen):undefined} onMove={exploreDatabase} onGame={openDatabaseGame}/>} {notationTab==='Opening Tree'&&<OpeningTree position={!free&&!current?.blocked?current?.position:undefined} onMove={uci=>{setPlaying(false);move(uci.slice(0,2),uci.slice(2,4),uci.slice(4))}}/>}{!free&&<div hidden={notationTab==='Opening Tree'||notationTab==='Database'}><StudyReview completed={()=>void offerRating(()=>ratingReady.current)} changed={()=>setRevision(n=>n+1)} pack={active} focusedPly={markedReviewPly} pgn={pgn} gameId={selected?.id} review={reviewTab} pro={pro} setReview={setReviewTab} fullUrl={analysisSettings.lite?undefined:fullUrl} beforeStart={()=>{setEngine(false);setPreview(undefined)}} jump={i=>{jump(Array(i).fill(0));markReviewPly(i);setPreferredLine(Array(i+1).fill(0))}} explore={explore}/></div>}
        {free&&reviewTab&&<p>Full-game review needs a game with legal moves.</p>}
        {notationTab==='Moves'&&<>{opening && <p className="opening-name">{opening}</p>}
        {current?.blocked && <p role="alert">Illegal move {current.blocked}. Showing the last playable position. Play a legal replacement to repair this move. {notice}</p>}
        {study.error && <p role="alert">{free?'Explore position · ':''}{positionIssue(fen)?.reason??'This position cannot be analysed.'}{!diagramCells(fen).length?' · Showing the starting position.':''}</p>}
        <div className="move-list" aria-label="Game notation">
          {free && freeLine.map((step,i)=><button key={i} aria-current={freePly===i+1?"step":undefined} onClick={()=>setFreeIndex(i+1)}>{step}</button>)}
          {chapterNotes.map((note,i)=><p key={i} className="chapter-note">{note}</p>)}
          {!free && !line.length && !chapterNotes.length && <button {...moveGestures([])} onClick={()=>jump([])}>Starting position</button>}
          {line.map((entry, ply) => {
            const selectedIndex = entry.path[ply]
            const data = entry.siblings[selectedIndex].data
            const numbered = labelMove(ply, entry.san)
            const forkLabel = ply ? 'After ' + labelMove(ply - 1, line[ply - 1].san) : (initialPly % 2 ? 'Black' : 'White') + '’s first move'
            return <span key={entry.path.join('/')} className="notation-entry" data-reviewed={markedReviewPly===ply&&entry.path.every(n=>n===0)}>
              <button className={firstFork >= 0 && ply >= firstFork ? 'side-move' : 'main-move'} aria-current={path.length === ply + 1 ? 'step' : undefined}
                {...moveGestures(entry.path)}
                onClick={() => jump(entry.path)}>{(initialPly + ply) % 2 === 0 || !ply || selectedIndex ? numbered : entry.san}{data.nags?.map(n => glyph(n)).join('')}</button>
              {data.comments?.length ? <small className="inline-comment">{data.comments.join(' ').replace(/\[%[^\]]*\]/g,'').trim()}</small> : null}
              {entry.siblings.length > 1 && <span className="fork"><button className="fork-toggle" aria-expanded={openFork === entry.path.join('/')} onClick={() => setOpenFork(openFork === entry.path.join('/') ? undefined : entry.path.join('/'))}>{forkLabel} · {entry.siblings.length - 1} {entry.siblings.length === 2 ? 'alternative' : 'alternatives'}</button>
                {openFork === entry.path.join('/') && <span className="fork-options">{entry.siblings.map((child, i) => <button key={i} aria-label={labelMove(ply,child.data.san)} onClick={() => {
                  jump([...entry.path.slice(0,-1), i])
                }}><strong>{labelMove(ply,child.data.san)}</strong> {preview(child,ply).slice(labelMove(ply,child.data.san).length)}{i === 0 && <small> Main line</small>}</button>)}</span>}
              </span>}
            </span>
          })}
        </div>


      </>}</div></section>}
      {!puzzle && !training && showEngine && !viewing && <EnginePanel compare={showArrow&&critical} onBest={setBestMove} settings={analysisSettings} fullUrl={fullUrl} fen={allowEngine && current?current.fen:''} paused={engine&&navigation.low} enabled={navigation.active && allowEngine && !training && !playing && !puzzle && !['Puzzle packs','Puzzle collection','Training','Edit position'].includes(panel) && panel!=='Game review' && panel!=='Play against computer'} lines={lines} pack={active}
        onSettings={()=>void tool('Engine Manager')} onToggle={()=>{if(allowEngine)setEngine(!engine)}} onLines={changeLines}
        onMove={uci=>free?freeMove(uci.slice(0,2),uci.slice(2,4)):move(uci.slice(0,2),uci.slice(2,4),uci.slice(4))}/>}
    </main>
  </div>
}

if(window.AnalysisHost&&location.hash==='#batch-service')void serviceMain()
else{document.addEventListener('visibilitychange',()=>{if(!document.hidden)void reconnectBatch()});void reconnectBatch();createRoot(document.getElementById('root')!).render(<App />)}
