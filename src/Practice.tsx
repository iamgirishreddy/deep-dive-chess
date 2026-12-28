import {BoardOptions,Marks} from './Room80'
import {useDragPreview} from './DragPreview'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Chess} from 'chessops/chess'
import {parseFen,makeFen,INITIAL_FEN} from 'chessops/fen'
import {parseUci,parseSquare} from 'chessops/util'
import {makeSan} from 'chessops/san'
import {ChildNode,makePgn} from 'chessops/pgn'
import {boardCells,readGame} from './chess'
import {localEngine} from './local-engine'
import {saveCopy} from './analysis-save'
import {Piece} from './Piece'

type Position=Parameters<typeof boardCells>[0]
const square=(i:number)=>'abcdefgh'[i%8]+(8-(i>>3))
export function MiniBoard({pos,style,flip,from,pick,drop,draw=false,locked=false}:{draw?:boolean;locked?:boolean;pos:Position;style:string;flip?:boolean;from?:string;pick?:(s:string)=>void;drop?:(a:string,b:string)=>void}){
  const cells=boardCells(pos)
  const preview=useDragPreview(),[lifted,setLifted]=useState('')
  const selected=lifted || from
  const start=useRef<{s:string;x:number;y:number}|undefined>(undefined)
  const suppress=useRef(false)
  return <div className="practice-board" onPointerDown={e=>{
    suppress.current=false
    const s=(e.target as Element).closest<HTMLElement>('[data-name]')?.dataset.name
    if(s && !draw && !locked && pos.board.getColor(parseSquare(s as Parameters<typeof parseSquare>[0])!)===pos.turn && e.button===0 && e.isPrimary)start.current={s,x:e.clientX,y:e.clientY}
  }} onPointerMove={e=>{
    const d=start.current
    if(!d || Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)return
    const cell=e.currentTarget.querySelector<HTMLElement>('[data-name="'+d.s+'"]')
    if(cell){if(!suppress.current){e.currentTarget.setPointerCapture(e.pointerId);setLifted(d.s);suppress.current=true}preview.position(cell,e.clientX,e.clientY,e.pointerType==='touch')}
  }} onPointerCancel={()=>{preview.clear();setLifted('');start.current=undefined}} onPointerUp={e=>{
    preview.clear();setLifted('');const p=start.current;start.current=undefined
    if(!p || Math.hypot(e.clientX-p.x,e.clientY-p.y)<9)return
    const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-name]')
    suppress.current=true
    if(cell && e.currentTarget.contains(cell))drop?.(p.s,cell.dataset.name!)
  }}>
  {cells.map((_,v)=>{const i=flip?63-v:v,s=square(i);const promotion=selected && pos.board.getRole(parseSquare(selected as Parameters<typeof parseSquare>[0])!)==='pawn' && /[18]$/.test(s)
    const candidate=selected && parseUci(selected+s+(promotion?'q':''))
    const legal=candidate && pos.isLegal(candidate)
    return <button key={s} data-name={s} aria-label={s} onClick={()=>{if(!draw && !suppress.current)pick?.(s);suppress.current=false}} className={'square '+((i%8+(i>>3))%2?'dark':'light')+(s===selected?' selected':'')}>
    {legal && <span aria-hidden className={cells[i]==='.'?'legal-dot':'legal-ring'}/>}{cells[i]!=='.' && <Piece code={cells[i]} style={style} board/>}{v%8===0 && <span className="rank">{s[1]}</span>}{v>=56 && <span className="file">{s[0]}</span>}</button>})}<Marks key={makeFen(pos.toSetup())+draw} enabled={draw} flip={!!flip}/></div>
}
export function Computer({onReview,fen,style,fullUrl,dirty,libraryChanged}:{onReview:(pgn:string)=>void;fen?:string;style:string;fullUrl?:string;dirty:{current:boolean};libraryChanged:()=>void}){
 const [start,setStart]=useState(fen??INITIAL_FEN),[side,setSide]=useState(fen?.split(' ')[1]==='b'?'black':'white'),[level,setLevel]=useState(localStorage.getItem('computerLevel80')||'Club'),[full,setFull]=useState(false)
 const [running,setRunning]=useState(false),[turns,setTurns]=useState<string[]>([]),[from,setFrom]=useState(''),[promo,setPromo]=useState(''),[msg,setMsg]=useState(''),[retry,setRetry]=useState(0),[saved,setSaved]=useState(-1)
 const [resigned,resign]=useState(false),[turned,flip]=useState(false),[draw,mark]=useState(false),[hint,request]=useState(false)
 const saveLock=useRef(false)
 useEffect(()=>{dirty.current=turns.length>0 && saved!==turns.length;return ()=>{dirty.current=false}},[dirty,turns,saved])
 const {pos,game,repeats}=useMemo(()=>{
   const game=readGame('*'),pos=Chess.fromSetup(parseFen(start).unwrap()).unwrap(),counts=new Map<string,number>()
   function count(){const k=makeFen(pos.toSetup()).split(' ').slice(0,4).join(' ');counts.set(k,(counts.get(k)??0)+1);return counts.get(k)!}
   let repeats=count(),node=game.moves
   if(start!==INITIAL_FEN){game.headers.set('SetUp','1');game.headers.set('FEN',start)}
   game.headers.set('Event','Practice game');game.headers.set('White',side==='white'?'Player':'SF 19');game.headers.set('Black',side==='black'?'Player':'SF 19')
   for(const uci of turns){const m=parseUci(uci)!;const child=new ChildNode({san:makeSan(pos,m)});node.children.push(child);node=child;pos.play(m);repeats=count()}
   return {pos,game,repeats}
 },[start,side,turns])
 const outcome=pos.outcome(),result=resigned?(side==='white'?'0-1':'1-0'):outcome?.winner==='white'?'1-0':outcome?.winner==='black'?'0-1':outcome || repeats>=3 || pos.halfmoves>=100?'1/2-1/2':'*'
 game.headers.set('Result',result)
 const [useLiteFallback,setLiteFallback]=useState(false)
 const [awake,wake]=useState(!document.hidden)
 useEffect(()=>{const sync=()=>wake(!document.hidden);sync();document.addEventListener('visibilitychange',sync);return ()=>document.removeEventListener('visibilitychange',sync)},[])
 const thinking=running && pos.turn!==side && result==='*'
 useEffect(()=>{
   if(!awake||!thinking&&!hint)return
   const token=new AbortController(),engine=localEngine(token.signal,full&&!useLiteFallback?fullUrl:undefined,level==='Strong'?20:level==='Club'?10:0,undefined,()=>setLiteFallback(true))
   void engine.search(makeFen(pos.toSetup()),'movetime '+(level==='Strong'?1800:level==='Club'?500:150)).then(a=>{
     if(token.signal.aborted)return
     if(hint){setMsg('Try '+a.uci.slice(0,2)+' → '+a.uci.slice(2));request(false);return}
     const m=parseUci(a.uci);if(!m || !pos.isLegal(m))throw Error('Engine returned an unavailable move.')
     setTurns(prev=>[...prev,a.uci]);setMsg('')
   }).catch(e=>{if(!token.signal.aborted){request(false);setMsg(String(e))}}).finally(()=>engine.close())
   return ()=>token.abort()
 },[awake,thinking,hint,pos,level,full,fullUrl,retry])
 function play(a:string,b:string,p=''){
   if(draw||promo&&!p||thinking || result!=='*')return
   const m=parseUci(a+b+p)
   if(!m || !('from' in m))return
   if(!p && pos.board.getRole(m.from)==='pawn' && /[18]$/.test(b) && pos.isLegal(parseUci(a+b+'q')!)){setPromo(a+b);return}
   if(pos.isLegal(m)){request(false);setSaved(-1);setTurns([...turns,a+b+p]);setPromo('');setFrom('');setMsg('')}
   else setFrom('')
 }
 const undo=pos.turn!==side?1:2
 function clear(){mark(false);setPromo('');setFrom('');setMsg('');request(false);setSaved(-1);resign(false)}
 function restart(switchSide=false){
   if(turns.length&&saved!==turns.length&&!confirm('Discard this unsaved game?'))return
   clear();setTurns([]);flip(false)
   if(switchSide)setSide(side==='white'?'black':'white')
 }
 if(!running)return <><h2>Play against computer</h2><label>Start from<select value={start} onChange={e=>setStart(e.target.value)}><option value={INITIAL_FEN}>Starting position</option>{fen && fen!==INITIAL_FEN && <option value={fen}>Selected position</option>}</select></label>
 <label>Your colour<select value={side} onChange={e=>setSide(e.target.value)}><option value="white">White</option><option value="black">Black</option><option value="random">Random</option></select></label>
 <label>Opponent<select value={full?'full':'lite'} onChange={e=>setFull(e.target.value==='full')}><option value="lite">SF 19 Lite</option>{fullUrl && <option value="full">SF 19 Full</option>}</select></label>
 <label>Level<select value={level} onChange={e=>setLevel(e.target.value)}>{['Beginner','Club','Strong'].map(s=><option key={s}>{s}</option>)}</select></label><button className="primary" onClick={()=>{localStorage.setItem("computerLevel80",level);if(side==="random")setSide(Math.random()<.5?"black":"white");setRunning(true)}}>Start practice</button></>
 return <>{useLiteFallback&&<small>Full unavailable. Using Lite for this game.</small>}<strong>{level} · {result!=='*'?(resigned?'Resigned · ':'Result ')+result:thinking?'Stockfish is thinking…':'Your move'}</strong><MiniBoard locked={thinking || !!promo || result!=='*'} pos={pos} style={style} draw={draw} flip={(side==='black')!==turned} from={from} pick={s=>{
 if(draw||thinking || promo||result!=='*')return
 const i=(8-Number(s[1]))*8+'abcdefgh'.indexOf(s[0]),piece=boardCells(pos)[i]
 if(piece!=='.' && (piece===piece.toUpperCase())===(side==='white'))setFrom(s===from?'':s)
 else if(from)play(from,s)
 }} drop={play}/>
 {promo && <div className="actions80">{['q','r','b','n'].map(p=><button key={p} onClick={()=>play(promo.slice(0,2),promo.slice(2),p)}>{p.toUpperCase()}</button>)}<button onClick={()=>setPromo('')}>Cancel</button></div>}
 <div className="actions80 play80">
 <button disabled={turns.length<undo||resigned} onClick={()=>{clear();setTurns(turns.slice(0,-undo))}}>Take back</button>
 {result==='*'?<button disabled={thinking||hint||!!promo} onClick={()=>request(true)}>{hint?'Thinking…':'Hint'}</button>:<button onClick={()=>restart(true)}>Rematch</button>}
 <button aria-pressed={draw} onClick={()=>mark(!draw)}>{draw?'Stop drawing':'Draw arrows'}</button></div>
 <div className="score80" ref={el=>{if(el)el.scrollTop=el.scrollHeight}}>{Array.from(game.moves.mainline()).map((n,i)=>{
 const offset=i+(start.split(' ')[1]==='b'?1:0)
 return <span key={i}>{offset%2===0||!i?String(Number(start.split(' ')[5])+Math.floor(offset/2))+(offset%2?'… ':'. '):''}{n.san} </span>})}</div>
 {msg&&<small role="status">{msg}</small>}
 {thinking && msg && <button onClick={()=>{setMsg('');setRetry(retry+1)}}>Retry reply</button>}
 <div className="actions80"><button disabled={!turns.length || saved===turns.length} onClick={async()=>{if(saveLock.current)return;saveLock.current=true;try{await saveCopy(makePgn(game),'Computer games.pgn','');setSaved(turns.length);libraryChanged();setMsg('Saved to Computer games.pgn.')}catch(e){setMsg(String(e))}finally{saveLock.current=false}}}>Save game</button>
 <button disabled={!turns.length} onClick={()=>onReview(makePgn(game))}>Review this game</button></div>
 <BoardOptions fen={makeFen(pos.toSetup())} pgn={makePgn(game)} flip={(side==='black')!==turned} change={()=>flip(!turned)}>
 <button onClick={()=>restart()}>Restart</button>
 <button onClick={()=>restart(true)}>Restart as {side==='white'?'Black':'White'}</button>
 <button onClick={()=>{if(!turns.length||saved===turns.length||confirm('Discard this unsaved game?')){clear();setTurns([]);setRunning(false);flip(false)}}}>New game</button>
 <button disabled={result!=='*'} onClick={()=>{if(confirm('Resign this game?')){clear();resign(true)}}}>Resign</button>
 </BoardOptions></>
}
