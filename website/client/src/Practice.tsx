import {groups,probe,topicsByFamily,families98,family98,themes98} from './lessons95'
import {Desk96} from './Desk96'
import {playable,drills,forget94,type Run94} from './rook94'
import {latest93,read93} from './resume93'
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
export function MiniBoard({last,swipe,pos,style,flip,from,pick,drop,draw=false,locked=false} :{last?:string;swipe?:(delta:number)=>void;draw?:boolean;locked?:boolean;pos:Position;style:string;flip?:boolean;from?:string;pick?:(s:string)=>void;drop?:(a:string,b:string)=>void}){
  const cells=boardCells(pos)
  const preview=useDragPreview(),[lifted,setLifted]=useState('')
  const selected=lifted || from
  const start=useRef<{s:string;x:number;y:number}|undefined>(undefined)
  const gesture=useRef<{x:number;y:number;t:number}|null>(null)
  const suppress=useRef(false)
  return <div className="practice-board" onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{
    gesture.current=swipe&&e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,t:e.timeStamp}:null
    suppress.current=false
    const s=(e.target as Element).closest<HTMLElement>('[data-name]')?.dataset.name
    if(s && !draw && !locked && pos.board.getColor(parseSquare(s as Parameters<typeof parseSquare>[0])!)===pos.turn && e.button===0 && e.isPrimary)start.current={s,x:e.clientX,y:e.clientY}
  }} onPointerMove={e=>{
    const d=start.current
    if(!d || Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)return
    const cell=e.currentTarget.querySelector<HTMLElement>('[data-name="'+d.s+'"]')
    if(cell){if(!suppress.current){e.currentTarget.setPointerCapture(e.pointerId);setLifted(d.s);suppress.current=true}preview.position(cell,e.clientX,e.clientY,e.pointerType==='touch')}
  }} onPointerCancel={()=>{gesture.current=null;preview.clear();setLifted('');start.current=undefined}} onPointerUp={e=>{
    preview.clear();setLifted('');const p=start.current;start.current=undefined
    const g=gesture.current
    gesture.current=null
    if(g&&!p&&swipe&&e.timeStamp-g.t<750){
      const dx=e.clientX-g.x
      if(Math.abs(dx)>Math.max(56,Math.abs(e.clientY-g.y)*1.6)){
        suppress.current=true
        swipe(dx<0?1:-1)
        return
      }
    }
    if(!p || Math.hypot(e.clientX-p.x,e.clientY-p.y)<9)return
    const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-name]')
    suppress.current=true
    if(cell && e.currentTarget.contains(cell))drop?.(p.s,cell.dataset.name!)
  }}>
  {cells.map((_,v)=>{const i=flip?63-v:v,s=square(i);const promotion=selected && pos.board.getRole(parseSquare(selected as Parameters<typeof parseSquare>[0])!)==='pawn' && /[18]$/.test(s)
    const candidate=selected && parseUci(selected+s+(promotion?'q':''))
    const legal=candidate && pos.isLegal(candidate)
    return <button key={s} data-last100={last?.slice(0,2)===s||last?.slice(2,4)===s} data-name={s} aria-label={s} onClick={()=>{if(!draw && !suppress.current)pick?.(s);suppress.current=false}} className={'square '+((i%8+(i>>3))%2?'dark':'light')+(s===selected?' selected':'')}>
    {legal && <span aria-hidden className={cells[i]==='.'?'legal-dot':'legal-ring'}/>}{cells[i]!=='.' && <Piece code={cells[i]} style={style} board/>}{v%8===0 && <span className="rank">{s[1]}</span>}{v>=56 && <span className="file">{s[0]}</span>}</button>})}<Marks key={makeFen(pos.toSetup())+draw} enabled={draw} flip={!!flip}/></div>
}
export function Computer({options={},onReview,fen,style,fullUrl,dirty,libraryChanged }:{options?:{resume?:boolean;rook?:boolean;opening?:{fen:string;name:string;side:string};sources?:[string,string][]};onReview:(pgn:string)=>void;fen?:string;style:string;fullUrl?:string;dirty:{current:boolean};libraryChanged:()=>void}){
 const end=!!options.rook,key=end?'rookRun95':'run94'
 const [resume,setResume]=useState(()=>{const x=read93<Run94>(key);return x&&end===(x.drill>=0)?x:undefined})
 const [family,setFamily]=useState(-1),[topic,setTopic]=useState(-1)
 const [progress,update]=useState(()=>read93<Record<number,string>>('progress95')??{})
 const retryProbeAt=useRef(0)
 const [cursor,go]=useState(-1)
 const [note,notify]=useState('')
 const openingSide=(f?:string)=>f&&options.opening?.fen===f?options.opening.side:f?.split(' ')[1]==='b'?'black':'white'

 const r=options.resume?resume:undefined
 const [source,pickSource]=useState(options.rook?'rook':fen&&fen!==INITIAL_FEN?fen:INITIAL_FEN)
 const [paste,input]=useState('')
 const [start,setStart]=useState(r?.start??INITIAL_FEN),[side,setSide]=useState(r?.side??openingSide(fen)),[level,setLevel]=useState(r?.level??(Number(localStorage.skill94)||5)),[full,setFull]=useState(r?.full??false)
 const [running,setRunning]=useState(!!r),[turns,setTurns]=useState<string[]>(r?.turns??[]),[from,setFrom]=useState(''),[promo,setPromo]=useState(''),[msg,setMsg]=useState(''),[retry,setRetry]=useState(0),[saved,setSaved]=useState(-1)
 const [resigned,resign]=useState(false),[turned,flip]=useState(false),[draw,mark]=useState(false),[hint,request]=useState(false)
 const [clock,timing]=useState(r?.clock??'0+0'),[flag,timeout]=useState(-1)
 const [activeDrill,assign]=useState(r?.drill??-1)
 const left=useRef(r?.left??[0,0]),history=useRef<number[][]>(r?.history??[])
 const [,refresh]=useState(0)
 const candidate=useMemo(()=>running?undefined:playable(source==='paste'?paste:source),[running,source,paste])
 const preview=candidate?Chess.fromSetup(parseFen(candidate).unwrap()).unwrap():undefined
 function resetClock(t=clock){const base=Number(t.split('+')[0])*60000;left.current=[base,base];history.current=[];timeout(-1)}
 function restoreGame(v:Run94){
   flip(false);go(-1);
   setStart(v.start);setTurns(v.turns);setLevel(v.level);setFull(v.full);setSide(v.side);timing(v.clock);left.current=v.left;history.current=v.history;assign(v.drill);setRunning(true)
 }
 function time(ms:number){const sec=Math.ceil(ms/1000);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
 const saveLock=useRef(false)
 useEffect(()=>{dirty.current=turns.length>0 && saved!==turns.length;return ()=>{dirty.current=false}},[dirty,turns,saved])
 const {pos,game,repeats}=useMemo(()=>{
   const game=readGame('*'),pos=Chess.fromSetup(parseFen(start).unwrap()).unwrap(),counts=new Map<string,number>()
   function count(){const k=makeFen(pos.toSetup()).split(' ').slice(0,4).join(' ');counts.set(k,(counts.get(k)??0)+1);return counts.get(k)!}
   let repeats=count(),node=game.moves
   if(start!==INITIAL_FEN){game.headers.set('SetUp','1');game.headers.set('FEN',start)}
   game.headers.set('Event',activeDrill>=0?drills[activeDrill][0]:'Practice game');game.headers.set('TimeControl',clock==='0+0'?'-':Number(clock.split('+')[0])*60+'+'+clock.split('+')[1]);game.headers.set('White',side==='white'?'Player':'SF 19');game.headers.set('Black',side==='black'?'Player':'SF 19')
   for(const uci of turns){const m=parseUci(uci)!;const child=new ChildNode({san:makeSan(pos,m)});node.children.push(child);node=child;pos.play(m);repeats=count()}
   return {pos,game,repeats}
 },[start,side,turns,clock,activeDrill])
 const outcome=pos.outcome(),result=flag>=0?(pos.hasInsufficientMaterial(flag===0?'black':'white')?'1/2-1/2':flag===0?'0-1':'1-0'):resigned?(side==='white'?'0-1':'1-0'):outcome?.winner==='white'?'1-0':outcome?.winner==='black'?'0-1':outcome || repeats>=3 || pos.halfmoves>=100?'1/2-1/2':'*'
 game.headers.set('Result',result)
 const [useLiteFallback,setLiteFallback]=useState(false)
 const [awake,wake]=useState(!document.hidden)
 useEffect(()=>{const sync=()=>wake(!document.hidden);sync();document.addEventListener('visibilitychange',sync);return ()=>document.removeEventListener('visibilitychange',sync)},[])
 const seat=pos.turn==='white'?0:1
 const stamp=useRef(0)
 function charge(){
   if(!stamp.current)return true
   const now=performance.now()
   left.current[seat]=Math.max(0,left.current[seat]-(now-stamp.current));stamp.current=now
   if(!left.current[seat]){timeout(seat);return false}
   return true
 }
 function commit(uci:string){
   if(!charge())return
   history.current.push([...left.current])
   left.current[seat]+=Number(clock.split('+')[1])*1000
   stamp.current=0
   setTurns(prev=>[...prev,uci]);setMsg('')
 }
 useEffect(()=>{
   if(!running)return
   if(end){
     const success=side===drills[activeDrill][2]&&(result==='1/2-1/2'?drills[activeDrill][4]!=='Win':result===(side==='white'?'1-0':'0-1'))
     const status=result==='*'?'In progress':success?'Completed':'Retry'
     const record={...progress,[activeDrill]:progress[activeDrill]==='Completed'?'Completed':status}
     update(record)
     try{localStorage.progress95=JSON.stringify(record);localStorage.end95=result==='*'?makeFen(pos.toSetup()):''}catch{}
   }
   if(result!=='*'){
     if(end){localStorage.removeItem(key);latest93('Endgame','Choose another exercise')}else forget94()
     setResume(undefined);return
   }
   function save(){
    try{localStorage[key]=JSON.stringify({start,turns,side,clock,level,full,drill:activeDrill,left:left.current,history:history.current})
     latest93(end?'Endgame':'Computer game',end?drills[activeDrill][0]:'Level '+level+' · '+turns.length+' moves played')
    }catch{setMsg('Unable to save progress on this device.')}
   }
   save()
   const timed=clock!=='0+0'&&awake
   stamp.current=timed?performance.now():0
   const timer=timed?setInterval(()=>{const before=Math.ceil(left.current[seat]/1000);charge();if(before!==Math.ceil(left.current[seat]/1000))refresh(n=>n+1)},200):undefined
   const cache=timed?setInterval(save,2000):undefined
   function hide(){if(document.hidden){charge();stamp.current=0;save()}}
   document.addEventListener('visibilitychange',hide)
   return ()=>{document.removeEventListener('visibilitychange',hide);clearInterval(timer);clearInterval(cache);stamp.current=0}
 },[running,result,start,side,turns,clock,level,full,awake,activeDrill])
 const thinking=running && pos.turn!==side && result==='*'
 const shown=useMemo(()=>{
   if(cursor<0)return pos
   const p=Chess.fromSetup(parseFen(start).unwrap()).unwrap()
   for(const u of turns.slice(0,cursor))p.play(parseUci(u)!)
   return p
 },[cursor,pos,start,turns])
 function navigate(n:number){setFrom('');go(n>=turns.length?-1:Math.max(0,n))}
 const at=cursor<0?turns.length:cursor
 useEffect(()=>{
   if(!awake||result!=='*'||!thinking&&!hint)return
   const token=new AbortController()
   async function move(){
     if(end&&navigator.onLine&&Date.now()>=retryProbeAt.current&&pos.board.occupied.size()<=7){
       try{
         const uci=await probe(makeFen(pos.toSetup()),token.signal)
         const m=parseUci(uci)
         if(!m||!pos.isLegal(m))throw Error()
         notify('')
         return {uci,pv:uci}
       }catch{if(token.signal.aborted)return;retryProbeAt.current=Date.now()+30000}
     }
     if(end)notify('Tablebase unavailable · Using Stockfish')
     const engine=localEngine(token.signal,full&&!useLiteFallback?fullUrl:undefined,end?20:Math.round((level-1)*20/9),undefined,()=>setLiteFallback(true))
     try{return await engine.search(makeFen(pos.toSetup()),'movetime '+(end?850:Math.max(60,Math.min(100+level*level*15,clock==='0+0'?2000:left.current[seat]/12))|0))}
     finally{engine.close()}
   }
   void move().then(a=>{
     if(!a||token.signal.aborted)return
     if(hint){setMsg('Try '+a.uci.slice(0,2)+' → '+a.uci.slice(2));request(false);return}
     const m=parseUci(a.uci);if(!m || !pos.isLegal(m))throw Error('Engine returned an unavailable move.')
     commit(a.uci)
   }).catch(e=>{if(!token.signal.aborted){request(false);setMsg(String(e))}})
   return ()=>token.abort()
 },[result,awake,thinking,hint,pos,level,full,fullUrl,retry,end])
 function play(a:string,b:string,p=''){
   if(draw||promo&&!p||thinking || result!=='*')return
   const m=parseUci(a+b+p)
   if(!m || !('from' in m))return
   if(!p && pos.board.getRole(m.from)==='pawn' && /[18]$/.test(b) && pos.isLegal(parseUci(a+b+'q')!)){setPromo(a+b);return}
   if(pos.isLegal(m)){request(false);setSaved(-1);commit(a+b+p);setPromo('');setFrom('');setMsg('')}
   else setFrom('')
 }
 const undo=pos.turn!==side?1:2
 function clear(){go(-1);notify("");mark(false);setPromo('');setFrom('');setMsg('');request(false);setSaved(-1);resign(false)}
 function restart(switchSide=false){
   if(turns.length&&saved!==turns.length&&!confirm('Discard this unsaved game?'))return
   clear();resetClock();setTurns([]);flip(false)
   if(switchSide)setSide(side==='white'?'black':'white')
 }
 function exercise(i:number){
   if(running&&turns.length&&result==='*'&&saved!==turns.length&&!confirm('Leave this attempt and start a new exercise?'))return
   clear();setResume(undefined);resetClock('0+0');timing('0+0');setTurns([]);setStart(drills[i][1]);setTopic(Math.floor(i/5));assign(i);setSide(drills[i][2]);setRunning(true);flip(false)
   document.querySelector('.room80:has(.catalog95)')?.scrollTo(0,0)
 }
 const topics98=topicsByFamily[family]??[]
 if(!running&&end)return <div key={family+'-'+topic} className="catalog95">
 <small>ENDGAME PRACTICE</small>
 {family<0&&<small>Online practice sends exercise positions to Lichess for exact replies. Stockfish plays when unavailable.</small>}
 {family>=0&&<button className="back96" onClick={()=>topic>=0&&topics98.length>1?setTopic(-1):(setFamily(-1),setTopic(-1))}>‹ {topic>=0&&topics98.length>1?families98[family]:'All endings'}</button>}
 <h2>{topic>=0?groups[topic]:family>=0?families98[family]:'Choose an ending'}</h2>
 {family<0&&resume&&<button className="primary" onClick={()=>restoreGame(resume)}>Continue · {drills[resume.drill][0]}</button>}
 {family<0?<>{
 families98.map((label,j)=>{
 const topics=topicsByFamily[j]
 const total=topics.length*5,count=topics.reduce((sum,t)=>sum+[0,1,2,3,4].filter(k=>progress[t*5+k]==='Completed').length,0)
 return <button className="category96" key={j} onClick={()=>{setFamily(j);setTopic(topics.length===1?topics[0]:-1)}}><span>{['♜','♟','♚','♟','♝','♞','♛','♜'][j]}</span><strong>{label}<progress max={total} value={count}/></strong><small>{count}/{total} ›</small></button>})}
 </>:topic<0?topics98.map(i=><button className="category96 topic96" key={i} onClick={()=>setTopic(i)}><strong>{groups[i]}{themes98[i-8]&&<small>{themes98[i-8][2]}</small>}</strong><small>{drills.slice(i*5,i*5+5).filter((_,k)=>progress[i*5+k]==='Completed').length}/5 ›</small></button>):drills.slice(topic*5,topic*5+5).map(([title,f,seat,,goal],j)=>{
 const i=topic*5+j,cells=boardCells(Chess.fromSetup(parseFen(f).unwrap()).unwrap())
 return <button key={i} className="category96" onClick={()=>{
 if(resume&&resume.drill===i)restoreGame(resume)
 else if(!resume||confirm('Replace the current endgame attempt?'))exercise(i)
 }}><span className="thumb96" aria-hidden>{Array.from(cells).map((_,k)=>{const c=cells[seat==='white'?k:63-k];return <i key={k} className={(k%8+(k>>3))%2?'d':''}>{c!=='.'&&<Piece style={style} code={c} board/>}</i>})}</span><strong>{title}<small>{seat==='white'?'White':'Black'} · {goal}</small></strong><small>{progress[i]||'Start'} ›</small></button>
 })}</div>
 if(!running)return <div className="setup94">
 {resume&&<button onClick={()=>restoreGame(resume)}>Continue saved game · Level {resume.level}</button>}
 <label>Start from<select value={source} onChange={e=>{pickSource(e.target.value);setSide(openingSide(e.target.value))}}>
 <option value={INITIAL_FEN}>Starting position</option>
 {options.sources?.map(([label,f])=><option key={f} value={f}>{label}</option>)}
 <option value="paste">Paste FEN</option></select></label>
 {source==='paste'&&<textarea aria-label="Position FEN" placeholder="Paste the position in FEN format" value={paste} onChange={e=>{input(e.target.value);setSide(openingSide(e.target.value.trim()))}}/>}
 {preview?<div className="preview94"><MiniBoard style={style} locked flip={side==='black'} pos={preview}/><b>{preview.turn==='white'?'White':'Black'} to move</b></div>:<small>Enter a legal position with moves remaining.</small>}
 <label>Play as<select value={side} onChange={e=>setSide(e.target.value)}><option value="white">White</option><option value="black">Black</option><option value="random">Random</option></select></label>
 <label>Opponent<select value={full?'full':'lite'} onChange={e=>setFull(e.target.value==='full')}><option value="lite">Stockfish 19 Lite</option>{fullUrl&&<option value="full">Stockfish 19 Full</option>}</select></label>
 <label>Level {level}<input aria-label="Level" type="range" min="1" max="10" value={level} onChange={e=>setLevel(+e.target.value)}/></label>
 <label>Clock<select value={clock} onChange={e=>timing(e.target.value)}>{['0+0','5+3','10+0','15+10'].map(t=><option key={t} value={t}>{t==='0+0'?'Unlimited':t}</option>)}</select></label>
 <button className="primary" disabled={!candidate} onClick={()=>{
 if(!candidate||!preview||resume&&!confirm('Replace your saved computer game?'))return
 clear();setResume(undefined);resetClock();setStart(candidate);assign(-1)
 localStorage.skill94=String(level)
 if(side==='random')setSide(Math.random()<.5?'black':'white')

 setRunning(true)
 }}>Start practice</button></div>
 return <Desk96 name={end?"session96 ending97":"session96"} flip={(side==='black')!==turned} black={shown.turn==='black'} at={at} max={turns.length} jump={navigate} change={()=>flip(!turned)}
 title={end?drills[activeDrill][0]+(side===drills[activeDrill][2]&&drills[activeDrill][4]!=='Practise'?' · '+drills[activeDrill][4]:''):'Stockfish 19 · Level '+level}
 meta={(end?groups[Math.floor(activeDrill/5)]+' · '+(activeDrill%5+1)+'/5':'Play computer')+' · '+(side==='white'?'White':'Black')} tabs={end?'Practice':'Game'} board={ <MiniBoard swipe={end&&!promo?d=>{const i=activeDrill+d;if(i>=0&&i<drills.length)exercise(i)}:undefined} locked={cursor>=0||thinking || !!promo || result!=='*'} pos={shown} style={style} draw={draw} flip={(side==='black')!==turned} from={from} pick={s=>{
 if(cursor>=0||draw||thinking || promo||result!=='*')return
 const i=(8-Number(s[1]))*8+'abcdefgh'.indexOf(s[0]),piece=boardCells(pos)[i]
 if(piece!=='.' && (piece===piece.toUpperCase())===(side==='white'))setFrom(s===from?'':s)
 else if(from)play(from,s)
 }} drop={cursor<0?play:undefined}/>}>
 <button hidden data-prev100="" onClick={()=>{if(end&&activeDrill>0&&!promo)exercise(activeDrill-1)}}/>
 <button hidden data-next100="" onClick={()=>{if(end&&activeDrill+1<drills.length&&!promo)exercise(activeDrill+1)}}/>
 <button hidden data-edit100="" onClick={()=>window.dispatchEvent(new CustomEvent('edit100',{detail:makeFen(shown.toSetup())}))}/>
 <button hidden data-save100="" onClick={async()=>{try{await saveCopy(makePgn(game),'Computer games.pgn','');libraryChanged();setSaved(turns.length);setMsg('Game saved')}catch{setMsg('Could not save game')}}}/>
 {useLiteFallback&&<small>Full unavailable. Using Lite for this game.</small>}
 {clock!=='0+0'&&<div className="clock94">{left.current.map((v,i)=><b key={i} data-active={i===seat}>{i?'Black':'White'} {time(v)}</b>)}</div>}
 <strong>{cursor>=0?'Review · '+cursor+'/'+turns.length:pos.turn==='white'?'White to move':'Black to move'} · {flag>=0?'Time expired · ':''} {result!=='*'?(resigned?'Resigned · ':'Result ')+result:cursor>=0?'Reviewing':thinking?'Thinking…':'Your move'}</strong>
 {cursor>=0&&<button className="primary" onClick={()=>go(-1)}>Return to live position</button>}
 {promo && <div className="actions80">{['q','r','b','n'].map(p=><button key={p} onClick={()=>play(promo.slice(0,2),promo.slice(2),p)}>{p.toUpperCase()}</button>)}<button onClick={()=>setPromo('')}>Cancel</button></div>}
 <div className="score80" onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();(e.target as HTMLElement).click()}}}>{Array.from(game.moves.mainline()).map((n,i)=>{
 const offset=i+(start.split(' ')[1]==='b'?1:0)
 return <span key={i} role="button" tabIndex={0} aria-current={i+1===at} onClick={()=>navigate(i+1)}>{offset%2===0||!i?String(Number(start.split(' ')[5])+Math.floor(offset/2))+(offset%2?'… ':'. '):''}{n.san} </span>})}</div>
 {end&&turns.length===0&&<small className="empty97">Play a move to see the notation.</small>}
 <div className="practice97"><div className="actions80 play80">
 <button disabled={cursor>=0||turns.length<undo||resigned||flag>=0} onClick={()=>{clear();left.current=history.current[turns.length-undo]??left.current;history.current=history.current.slice(0,-undo);setTurns(turns.slice(0,-undo))}}>Take back</button>
 {result==='*'?<button disabled={cursor>=0||thinking||hint||!!promo} onClick={()=>request(true)}>{hint?'Thinking…':'Hint'}</button>:<button onClick={()=>restart(true)}>Rematch</button>}
 {end?<button onClick={()=>restart()}>Retry</button>:<button aria-pressed={draw} onClick={()=>mark(!draw)}>{draw?'Stop drawing':'Draw arrows'}</button>}</div>
 {end&&<><div className="actions80"><button onClick={()=>{setResume(read93<Run94>(key));setTopic(Math.floor(activeDrill/5));setFamily(family98(Math.floor(activeDrill/5)));setRunning(false);clear()}}>Exercises</button><button disabled={activeDrill===drills.length-1} onClick={()=>exercise(activeDrill+1)}>Next exercise</button></div>
 {note&&<small>{note}</small>}</>}
 </div>
 {msg&&<small role="status">{msg}</small>}
 {thinking && msg && <button onClick={()=>{setMsg('');setRetry(retry+1)}}>Retry reply</button>}
 {!!turns.length&&<div className="actions80"><button disabled={!turns.length || saved===turns.length} onClick={async()=>{if(saveLock.current)return;saveLock.current=true;try{await saveCopy(makePgn(game),'Computer games.pgn','');setSaved(turns.length);libraryChanged();setMsg('Saved to Computer games.pgn.')}catch(e){setMsg(String(e))}finally{saveLock.current=false}}}>Save game</button>
 <button disabled={!turns.length} onClick={()=>onReview(makePgn(game))}>Analyse game</button></div>}
 <BoardOptions fen={makeFen(shown.toSetup())} pgn={makePgn(game)} flip={(side==='black')!==turned} change={end?undefined:()=>flip(!turned)}>
 {!end&&<>
 <label>Level {level}<input type="range" min="1" max="10" value={level} onChange={e=>{setLevel(+e.target.value);localStorage.skill94=e.target.value}}/></label>
 {result==='*'&&<button onClick={()=>{clear();setSide(side==='white'?'black':'white');flip(false)}}>Switch sides</button>}
 {!end&&<button onClick={()=>restart()}>Retry position</button>}
 <button onClick={()=>restart(true)}>Restart as {side==='white'?'Black':'White'}</button>
 {!end&&<button onClick={()=>{if(!turns.length||saved===turns.length||confirm('Discard this unsaved game?')){clear();forget94();setResume(undefined);resetClock();setTurns([]);setSide(openingSide(source));setRunning(false);flip(false)}}}>New game</button>}
 <button disabled={result!=='*'} onClick={()=>{if(confirm('Resign this game?')){clear();resign(true)}}}>Resign</button>
 </>}</BoardOptions></Desk96>
}
