import {useState,useEffect,useRef} from 'react'
import {parsePgn} from 'chessops/pgn'
import {facts} from './eligible-games'
import {folders} from './library'
import {downloadPlayer} from './chesscom'
import {formatOf,personalKey,savePersonal,type PersonalGame} from './personal-games'
export function FindImports({complete,mentor}:{mentor:()=>void;complete:(key:string,message:string)=>void}){
 const [tab,change]=useState('Lichess'),[input,setInput]=useState(''),[profile,setProfile]=useState(localStorage.getItem('personalProfile')||'')
 const [limit,setLimit]=useState('50'),[custom,setCustom]=useState('75'),[speed,setSpeed]=useState(''),[rated,setRated]=useState(false)
 const [since,setSince]=useState(''),[until,setUntil]=useState('')
 const [games,setGames]=useState<PersonalGame[]>([]),[player,setPlayer]=useState(''),[excluded,exclude]=useState<Set<string>>(new Set()),[preview,setPreview]=useState(false)
 const [busy,setBusy]=useState(false),[msg,status]=useState('')
 const [confirmed,confirm]=useState(false),[skipped,setSkipped]=useState(0),[profiles,setProfiles]=useState<string[]>([])
 useEffect(()=>{void folders().then(fs=>setProfiles(fs.filter(f=>f.startsWith('Personal games · ')).map(f=>f.slice('Personal games · '.length))))},[])
 const req=useRef<AbortController|null>(null)
 useEffect(()=>()=>{req.current?.abort();req.current=null},[])
 const cc=tab==='Chess.com',qty=Number(limit==='custom'?custom:limit)
 const pattern=cc?/^(?:(?:https?:\/\/)?(?:www\.)?chess\.com\/member\/)?([\w-]{2,50})\/?$/i:/^(?:(?:https?:\/\/)?(?:www\.)?lichess\.org\/@\/|@)?([\w-]{2,30})\/?$/i
 const user=input.trim().match(pattern)?.[1]||''
 const from=since?Date.parse(since+'T00:00:00Z'):0,to=until?Date.parse(until+'T23:59:59.999Z'):Date.now()
 const options=cc?['bullet','blitz','rapid','daily']:['bullet','blitz','rapid','classical','correspondence']
  async function fetchText(url:string,signal:AbortSignal,label:string){
    const r=await fetch(url,{signal,headers:{Accept:'application/x-chess-pgn'}})
    if(r.status===429){
      const value=r.headers.get('Retry-After')||'60',wait=Number(value)||((Date.parse(value)-Date.now())/1000)||60
      const seconds=Math.max(60,Math.ceil(wait));localStorage.setItem('lichessRetryAfter',String(Date.now()+seconds*1000))
      throw Error('Lichess asked you to wait. Retry after '+seconds+' seconds.')
    }
    if(!r.ok)throw Error('Lichess returned '+r.status+'. Check the name and try again.')
    const reader=r.body?.getReader();if(!reader)throw Error('Download unavailable.')
    const decoder=new TextDecoder();let bytes=0,body=''
    for(;;){const {done,value}=await reader.read();if(done)break
      bytes+=value.length;if(bytes>24*1024*1024){await reader.cancel();throw Error('Download exceeds 24 MB. Choose a smaller collection.')}
      body+=decoder.decode(value,{stream:true});status(label+' · '+Math.ceil(bytes/1024)+' KB')
    }
    return body+decoder.decode()
  }
 async function prepare(){
  const token=new AbortController();req.current=token;setBusy(true);status('Reading games…')
  try{
   let raw=''
   if(cc)raw=await downloadPlayer(user,qty,speed,rated,token.signal,status,from,to)
   else{
    if(Number(localStorage.getItem('lichessRetryAfter'))>Date.now())throw Error('Please wait before retrying Lichess.')
    const q=new URLSearchParams({max:String(qty),clocks:'true',evals:'false',opening:'true',sort:'dateDesc'})
    if(speed)q.set('perfType',speed);if(rated)q.set('rated','true');if(since)q.set('since',String(from));if(until)q.set('until',String(to))
    raw=await fetchText('https://lichess.org/api/games/user/'+user+'?'+q,token.signal,'Downloading '+user)
   }
   if(token.signal.aborted)return
   const unique=new Map<string,PersonalGame>()
   let rejected=0;for(const g of parsePgn(raw)){
    if(!facts(g)){rejected++;continue}
    if(!g.moves.children.length||!['','standard','chess','from position'].includes((g.headers.get('Variant')||'').toLowerCase()))continue
    unique.set(personalKey(g),g)
   }
   const list=[...unique.values()];if(!list.length)throw Error('No eligible games found. Check the username or widen the filters.')
   const picked=list.flatMap(g=>['White','Black'].map(side=>g.headers.get(side))).find(name=>name?.toLowerCase()===user.toLowerCase())
   if(!picked)throw Error('No matching games for '+user+'. Check the username.')
   setSkipped(rejected);confirm(false);setGames(list);setPlayer(picked);if(!profile.trim())setProfile(picked);exclude(new Set());setPreview(true);status('')
  }catch(e){status(token.signal.aborted?'Cancelled':String(e))}
  finally{req.current=null;setBusy(false)}
 }
 const names=[...new Set(games.flatMap(g=>['White','Black'].map(k=>g.headers.get(k)||'?')))].filter(n=>n!=='?').sort()
 const matches=games.filter(g=>['White','Black'].some(k=>g.headers.get(k)?.toLowerCase()===player.toLowerCase()))
 const limited=matches.slice(0,qty)
 const group=(g:PersonalGame)=>speed?(speed==='daily'?'Correspondence':speed[0].toUpperCase()+speed.slice(1)):formatOf(g)
 const included=limited.filter(g=>!excluded.has(personalKey(g)))
 async function save(){
  setBusy(true)
  try{const result=await savePersonal(profile,player,included.map(game=>({game,format:group(game)})),qty,matches.length);localStorage.setItem('personalProfile',profile.trim());complete(result.first,result.added+' games added · '+(included.length-result.added)+' already saved')}
  catch(e){status(String(e));setBusy(false)}
 }
 return <div className="personal-import">{preview?<><h3>Confirm your games</h3><label>Your profile name<input list="known-profiles" value={profile} onChange={e=>{setProfile(e.target.value);confirm(false)}} maxLength={80}/></label><small><datalist id="known-profiles">{profiles.map(n=><option key={n} value={n}/>)}</datalist>Use the same profile name for your Lichess and Chess.com accounts.</small>
 <p role="status">Detected username: {player}</p><label>I played as<select disabled value={player}>{names.map(n=><option key={n} value={n}>{n} · {games.filter(g=>[g.headers.get("White"),g.headers.get("Black")].includes(n)).length} games</option>)}</select></label>
 <p>{qty} requested · {matches.length} eligible games found in this download · {included.length} selected · {profile||'Your profile'}</p><details><summary>Choose games to include</summary>{limited.map(g=>{const key=personalKey(g);return <label key={key}><input type="checkbox" checked={!excluded.has(key)} onChange={()=>{const next=new Set(excluded);if(next.has(key))next.delete(key);else next.add(key);exclude(next)}}/> {g.headers.get('White')} – {g.headers.get('Black')} · {group(g)} · {g.headers.get('Date')}</label>})}</details>
 <p>{skipped} entries excluded by starting-position or legal-game checks. {included.length<10?"This selection needs "+(10-included.length)+" more eligible games for Insights.":""}</p><label><input type="checkbox" checked={confirmed} onChange={e=>confirm(e.target.checked)}/>Confirm these games belong to this profile</label><button disabled={busy||!confirmed||!player||!included.length||!profile.trim()} onClick={save}>Save {included.length} games to {profile}</button><button disabled={busy} onClick={()=>setPreview(false)}>Back to sources</button></>:<>
 <h3>Choose a source</h3><div className="source-tabs">{['Lichess','Chess.com'].map(v=><button key={v} disabled={busy} aria-pressed={v===tab} onClick={()=>{change(v);setInput('');setSpeed('');status('')}}>{v}</button>)}<button disabled={busy} onClick={mentor}>PGN Mentor</button></div>
 <label>Username or profile link<input value={input} onChange={e=>setInput(e.target.value)} placeholder={cc?'chess.com/member/username':'lichess.org/@/username'}/></label>
 {user&&<small role="status">Username detected: {user}</small>}
 <label>Recent games<select value={limit} onChange={e=>setLimit(e.target.value)}>{[10,25,50,100,200].map(n=><option key={n} value={n}>{n}{n===50?' · recommended':''}</option>)}<option value="custom">Custom</option></select></label>
 {limit==='custom'&&<label>Number of games (1–1,000)<input type="number" min={1} max={1000} value={custom} onChange={e=>setCustom(e.target.value)}/></label>}
 <label>Time control<select value={speed} onChange={e=>setSpeed(e.target.value)}><option value="">All · save separately by format</option>{options.map(v=><option key={v}>{v}</option>)}</select></label>
 <details><summary>Date and rating filters</summary><label>From<input type="date" value={since} onChange={e=>setSince(e.target.value)}/></label><label>Through<input type="date" value={until} onChange={e=>setUntil(e.target.value)}/></label><label><input type="checkbox" checked={rated} onChange={e=>setRated(e.target.checked)}/> Rated games only</label></details>
 {cc&&<small>Deep Dive Chess is independent of Chess.com.</small>}
 <button disabled={busy||!Number.isInteger(qty)||qty<1||qty>1000||!user||from>to} onClick={prepare}>Preview games</button>{busy&&<button onClick={()=>req.current?.abort()}>Cancel</button>}</>}<p role="status">{msg}</p></div>
}
