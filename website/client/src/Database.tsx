import {useEffect,useState,useRef} from 'react'
import {Capacitor,registerPlugin,type PluginListenerHandle} from '@capacitor/core'

type Source='masters'|'lichess'
type Move={uci:string;san:string;white:number;draws:number;black:number}
type Example={id:string;white:{name:string};black:{name:string};year?:number;winner?:string}
type Stats={moves:Move[];topGames?:Example[];recentGames?:Example[]}
const gameCache=new Map<string,string>()
const login=registerPlugin<{
  session():Promise<{token?:string}>;connect():Promise<void>;disconnect():Promise<void>
  addListener(name:'complete',fn:(result:{ok:boolean})=>void):Promise<PluginListenerHandle>
}>('ExplorerLogin')
const cache=new Map<string,Stats>()
let pauseUntil=0
let lastFilters:{source:Source;speed:string;rating:string}={source:"masters",speed:"",rating:""}
export function Database({fen,onMove,onGame}:{fen?:string;onMove:(uci:string)=>void;onGame:(pgn:string,title:string,source:string)=>void}){
  const [source,setSource]=useState<Source>(lastFilters.source),[speed,setSpeed]=useState(lastFilters.speed),[rating,setRating]=useState(lastFilters.rating)
  useEffect(()=>{lastFilters={source,speed,rating}},[source,speed,rating])
  const [filters,setFilters]=useState(false),[loadingGame,setLoadingGame]=useState(''),[failedGame,setFailedGame]=useState<Example>()
  const [token,setToken]=useState(''),[message,setMessage]=useState(''),[attempt,retry]=useState(0)
  const [result,setResult]=useState<{key:string;data:Stats}>(),[visible,setVisible]=useState(!document.hidden)
  const android=Capacitor.getPlatform()==='android'
  const params=new URLSearchParams({fen:fen??'',moves:'12',topGames:'10'})
  if(source==='lichess'){params.set('recentGames','0');if(speed)params.set('speeds',speed);if(rating)params.set('ratings',rating)}
  const key=source+'?'+params
  useEffect(()=>{
    const change=()=>setVisible(!document.hidden)
    document.addEventListener('visibilitychange',change)
    return ()=>document.removeEventListener('visibilitychange',change)
  },[])
  useEffect(()=>{
    if(!android)return
    let live=true
    const refresh=()=>login.session().then(s=>{if(live)setToken(s.token??'')}).catch(()=>{if(live)setMessage('Could not read the saved connection.')})
    const listener=login.addListener('complete',event=>{if(live){setMessage(event.ok?'':'Sign-in was not completed. You can try again.');void refresh()}})
    void refresh()
    return ()=>{live=false;void listener.then(h=>h.remove())}
  },[android])
  useEffect(()=>{
    if(!visible||!fen||!token)return
    const cached=cache.get(key)
    if(cached){setResult({key,data:cached});setMessage('');return}
    if(Date.now()<pauseUntil){setMessage('Lichess has paused requests. Try again in a minute.');return}
    const controller=new AbortController()
    setMessage('Looking up this position…')
    const timer=setTimeout(async()=>{
      const timeout=setTimeout(()=>{controller.abort();setMessage('The lookup timed out. Try again.')},15000)
      try{
        const res=await fetch('https://explorer.lichess.org/'+key,{headers:{Authorization:'Bearer '+token},signal:controller.signal,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'})
        if(controller.signal.aborted)return
        if(res.status===401){await login.disconnect();cache.clear();setToken('');setMessage('Lichess needs you to connect again.');return}
        if(res.status===429){pauseUntil=Date.now()+Math.max(60,Number(res.headers.get('Retry-After'))||60)*1000;throw Error('Lichess has paused requests. Try again in a minute.')}
        if(!res.ok)throw Error('Lichess could not look up this position ('+res.status+').')
        const data:Stats=await res.json()
        if(controller.signal.aborted)return
        if(!Array.isArray(data.moves))throw Error('Lichess returned an unreadable response.')
        if(cache.size>=100)cache.delete(cache.keys().next().value!)
        cache.set(key,data);setResult({key,data});setMessage('')
      }catch(e){if(!controller.signal.aborted)setMessage(e instanceof TypeError?'Cannot reach Lichess. Check your connection.':String(e instanceof Error?e.message:e))}
      finally{clearTimeout(timeout)}
    },400)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[key,fen,token,visible,attempt])
  const data=result?.key===key?result.data:undefined
  const request=useRef<AbortController|null>(null)
  useEffect(()=>{setLoadingGame('');return()=>request.current?.abort()},[key,token])
  async function openExample(game:Example){
    if(loadingGame)return
    const controller=new AbortController()
    request.current=controller
    const title=game.white?.name+' – '+game.black?.name+(game.year?' · '+game.year:'')
    const gameKey=source+':'+game.id
    try{
      setLoadingGame(game.id);setFailedGame(undefined);setMessage('Loading example game…')
      let pgn=gameCache.get(gameKey)
      if(!pgn){
        const url=source==='masters'
          ?'https://explorer.lichess.org/masters/pgn/'+encodeURIComponent(game.id)
          :'https://lichess.org/game/export/'+encodeURIComponent(game.id)+'.pgn'
        const response=await fetch(url,{signal:controller.signal,
          headers:{Authorization:'Bearer '+token,Accept:'application/x-chess-pgn'},
          credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'
        })
        if(response.status===401){await login.disconnect();cache.clear();gameCache.clear();setToken('');throw Error('Lichess needs you to connect again.')}
        if(!response.ok)throw Error('Could not load this example game ('+response.status+').')
        pgn=await response.text()
        if(!/\[Event\s+"/.test(pgn)||!(/\r?\n\r?\n/.test(pgn)))throw Error('Lichess returned an unreadable game.')
        if(gameCache.size>=20)gameCache.delete(gameCache.keys().next().value!)
        gameCache.set(gameKey,pgn)
      }
      if(controller.signal.aborted)return
      onGame(pgn,title,gameKey);setMessage('')
    }catch(error){if(controller.signal.aborted)return;setFailedGame(game);setMessage(error instanceof Error?error.message:'Could not load this example game.')}
    finally{if(!controller.signal.aborted)setLoadingGame('')}
  }
  return <section className="explorer"><div className="controls">{(['masters','lichess'] as const).map(s=><button key={s} aria-pressed={s===source} onClick={()=>setSource(s)}>{s==='masters'?'Masters':'Lichess games'}</button>)}{source==='lichess'&&token&&<button aria-expanded={filters} onClick={()=>setFilters(!filters)}>Filters{speed||rating?' •':''}</button>}</div>
    {!android?<p>Connect to the database in the Android app.</p>:!token?<><p>Connect to look up this board position on Lichess. This tab uses internet data and sends the position and selected filters.</p><button onClick={()=>void login.connect().catch(()=>setMessage('Could not open the Lichess sign-in page.'))}>Connect to Lichess</button></>:<>
    {source==='lichess'&&filters&&<div className="controls"><label>Speed <select value={speed} onChange={e=>setSpeed(e.target.value)}><option value="">All defaults</option>{['bullet','blitz','rapid','classical','correspondence'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label>Rating group <select value={rating} onChange={e=>setRating(e.target.value)}><option value="">All defaults</option>{[1000,1200,1400,1600,1800,2000,2200,2500].map(v=><option key={v}>{v}</option>)}</select></label></div>}
    {!fen?<p>Open a legal study position to use Database.</p>:data&&<>{data.moves.length?<><table className="database-moves"><thead><tr><th>Move</th><th>Games</th><th>Results (%)</th></tr></thead><tbody>{data.moves.map(m=><tr key={m.uci}><td><button onClick={()=>onMove(m.uci)}>{m.san}</button></td><td>{(m.white+m.draws+m.black).toLocaleString()}</td><td><Results move={m}/></td></tr>)}</tbody></table><small className="result-key">White wins · Draws · Black wins</small></>:<p>No games found for this position and filter.</p>}
    {source==='masters'&&<small className="database-note">Opening statistics and a limited set of matching examples, not a complete searchable game archive.</small>}
    {!!data.topGames?.length&&<details className="example-games"><summary>Example games · limited sample</summary><div className="example-game-list">{data.topGames.map(g=><button className="example-game" key={g.id} disabled={!!loadingGame} onClick={()=>void openExample(g)}><span><strong>{g.white?.name??'White'} – {g.black?.name??'Black'}</strong><small>{g.year??'Year unknown'} · {g.winner==='white'?'1–0':g.winner==='black'?'0–1':'½–½'}</small></span><span className="example-open">{loadingGame===g.id?'Loading…':'View game ›'}</span></button>)}</div></details>}</>}
    <button onClick={()=>void login.disconnect().then(()=>{cache.clear();setToken('');setResult(undefined);setMessage('')})}>Disconnect this device</button></>}
    {message&&<p role="status">{message} {token&&fen&&message!=='Looking up this position…'&&<button onClick={()=>failedGame?void openExample(failedGame):retry(n=>n+1)}>Retry</button>}</p>}</section>
}

function Results({move}:{move:Move}){
  const counts=[move.white,move.draws,move.black],total=counts.reduce((a,b)=>a+b,0)
  if(!total)return <span>—</span>
  const raw=counts.map(n=>100*n/total),percent=raw.map(Math.floor)
  const order=[0,1,2].sort((a,b)=>(raw[b]-percent[b])-(raw[a]-percent[a]))
  const remainder=100-percent.reduce((a,b)=>a+b,0)
  for(const i of order.slice(0,remainder))percent[i]++
  const label=percent.map((p,i)=>['White wins','Draws','Black wins'][i]+' '+p+'%').join(', ')
  return <div className="db-bar" role="img" aria-label={label} title={label}>{percent.map((p,i)=><span key={i} style={{width:p+'%'}}>{p>=15?p:''}</span>)}</div>
}
