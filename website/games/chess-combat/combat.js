'use strict'
const $=id=>document.getElementById(id), {Chess,fen,parseUci,makeSquare,roleToChar}=ChessKit
const files=['0-b0627fb10a0c','1-5fde7fae1be2','2-8017eaa2420a','3-49a590c063be','4-8a8fae64fd08','5-0f965649c03c']
const levels=['Easy · 400–1199','Medium · 1200–1799','Difficult · 1800+']
levels.forEach((s,i)=>$('level').add(new Option(s,i)))
let seed,mode='solo',difficulty,deck,idx,player,score,first,pos,line,side,selected,last,locked=true,running=false,remaining,stamp,phase=0,muted=false,ctx,shared
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
$('stars').innerHTML=Array.from({length:54},(_,i)=>'<circle fill="#fff7d6" opacity=".68" cx="'+(i*337%720)+'" cy="'+(i*i*17%135)+'" r="'+(i%2+0.6)+'"/>').join('')
function sound(hit=false){
 if(muted||!ctx)return
 const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime
 o.type=hit?'triangle':'sine';o.frequency.setValueAtTime(hit?290:670,t);o.frequency.exponentialRampToValueAtTime(hit?38:470,t+(hit?.24:.08));v.gain.setValueAtTime(hit?.46:.08,t);v.gain.exponentialRampToValueAtTime(.001,t+(hit?.38:.12));o.connect(v).connect(ctx.destination);o.start();o.stop(t+.4)
}
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Sound off':'Sound on'}
function view(id){for(const n of ['home','game','end'])$(n).hidden=n!==id}
function names(a,b,x=100,y=100){
 $('left').textContent=a;$('right').textContent=b
 document.querySelectorAll('#hud u').forEach((u,i)=>u.style.width=Math.max(0,Math.min(100,i?y:x))+'%')
}
function strike(good,text){
 sound(true)
 const actor=$(good?'a':'b'),target=$(good?'b':'a')
 if(!reduced){
 actor.animate([{transform:'translateX(0)'},{transform:'translateX(225px) rotate(9deg)',offset:.37},{transform:'translateX(205px)',offset:.55},{transform:'translateX(0)'}],{duration:540,easing:'ease-in-out'})
 target.animate([{transform:'translateX(0)'},{transform:'translateX(-40px) rotate(-8deg)',filter:'brightness(4)'},{transform:'translateX(0)'}],{delay:170,duration:330})
 }
 $('hit').textContent=text
 $('hit').getAnimations().forEach(a=>a.cancel())
 $('hit').animate([{opacity:0},{opacity:1,offset:.22},{opacity:1,offset:.77},{opacity:0}],{duration:820,fill:'forwards'})
}
function delay(ms,fn){const p=phase;setTimeout(()=>{if(p===phase)fn()},ms)}
function modal(title,body,options){
 const d=$('modal');d.replaceChildren()
 for(const [tag,s] of [['h2',title],['p',body]]){let el=document.createElement(tag);el.textContent=s;d.append(el)}
 for(const [s,fn] of options){let el=document.createElement('button');el.textContent=s;el.onclick=()=>{d.close();fn()};d.append(el)}
 d.showModal()
}
$('modal').oncancel=e=>e.preventDefault()
function draw(){
 const box=$('board');box.replaceChildren()
 for(let j=0;j<64;j++){
 const i=side==='white'?j^56:j^7,p=pos.board.get(i),b=document.createElement('button')
 b.dataset.sq=makeSquare(i);b.setAttribute('aria-label',makeSquare(i)+(p?' '+p.color+' '+p.role:''))
 if(!((i%8+Math.floor(i/8))%2))b.className='dark'
 if(i===last.from||i===last.to)b.classList.add('last')
 if(i===selected)b.classList.add('pick')
 if(selected!=null){
 let targets=pos.dests(selected)
 if(pos.board.get(selected).role==='king'&&[4,60].includes(selected)&&Math.abs(i-selected)===2){
 if(targets.has(selected+(i>selected?3:-4)))b.classList.add('dot')
 }else if(targets.has(i)&&p?.color!==side)b.classList.add('dot')
 }
 if(p){const img=new Image();img.src='../up-to-the-castle/pieces/'+p.color[0]+roleToChar(p.role)+'.svg';img.alt='';img.draggable=false;b.append(img)}
 b.onclick=()=>tap(i);box.append(b)
 }
}
function tap(i){
 if(locked||!running)return
 if(watching)return
 if(pos.board.get(i)?.color===side){selected=i===selected?null:i;draw();return}
 if(selected==null)return
 let from=selected,to=i
 if(pos.board.get(from).role==='king'&&Math.abs(i-from)===2&&[4,60].includes(from))to=from+(i>from?3:-4)
 if(!pos.dests(from).has(to)){$('note').textContent='That move is illegal. Try again.';return}
 let s=makeSquare(from)+makeSquare(i)
 if(pos.board.get(from).role==='pawn'&&(i<8||i>55)){
 modal('Promote pawn','Choose a piece.',[['Queen','q'],['Rook','r'],['Bishop','b'],['Knight','n']].map(([label,c])=>[label,()=>attempt(s+c)]).concat([['Cancel',()=>{}]]))
 }else attempt(s)
}
const heroes=['Azure Knight','Ember Rook','Shadow Bishop','Frost Queen','Golden King','Rebel Pawn']
heroes.forEach((s,i)=>$('hero').add(new Option(s,i)))
const colors=[['#1765b0','#65edff'],['#b42942','#ff8464'],['#602497','#db99ff'],['#4978ac','#c5fcff'],['#ac590a','#ffde77'],['#108069','#85ff98']]
function suit(id,i){
 const g=$(id).parentNode
 g.style.setProperty('--mid',colors[i][0]);g.style.setProperty('--light',colors[i][1])
 let badge=g.querySelector('image')
 if(!badge){badge=document.createElementNS('http://www.w3.org/2000/svg','image');for(const [k,v] of Object.entries({x:-11,y:-90,width:27,height:27}))badge.setAttribute(k,v);g.querySelector('.idle').append(badge)}
 badge.setAttribute('href','../up-to-the-castle/pieces/w'+'nrbqkp'[i]+'.svg')
}
function get(k,d){try{return JSON.parse(localStorage[k])??d}catch{return d}}
function save(k,v){try{localStorage[k]=JSON.stringify(v)}catch{}}
const token=get('combatIdentity',Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''))
save('combatIdentity',token)
function add(tag,s,fn,box=$('end')){
 const el=document.createElement(tag);el.textContent=s;if(fn)el.onclick=fn;box.append(el);return el
}
function screen(title){
 view('end');$('end').replaceChildren();add('small','CHESS COMBAT');add('h2',title)
}
function homeButton(){add('button','Back to arena',reset).className='gold'}
function record(summary,ids){
 save('ccPast',[{date:new Date().toLocaleDateString(),summary,ids},...get('ccPast',[])].slice(0,10))
}
$('history').onclick=()=>{
 screen('Recent battles');const list=get('ccPast',[])
 if(!list.length)add('p','Your last ten matches will appear here on this device.')
 for(const a of list){add('p',a.date+' · '+a.summary);if(a.ids.length)add('button','Practise mistakes',()=>loadLocal(a.ids))}
 homeButton()
}
async function ranks(){
 const lv=+$('level').value,ph=++phase
 screen('World top 20');add('p','Solo · Points per minute · All levels · UTC')
 const row=add('div','');row.className='tabs'
 const list=add('div','Loading…');list.className='ranks'
 homeButton()
 try{
 const groups=await api('world');if(phase!==ph)return
 function show(i){
 list.replaceChildren()
 Array.from(row.children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 if(!groups[i].length)list.textContent='No scores yet. Finish a solo round with sharing enabled.'
 groups[i].forEach((p,j)=>add('p',(j+1)+'. '+p.name+' · '+(p.points/p.minutes).toFixed(1)+' pts/min · '+levels[p.level].split(' ·')[0]+' · '+p.minutes+' min',null,list))
 }
 ;['Today','Week','All time'].forEach((s,i)=>add('button',s,()=>show(i),row));show(2)
 }catch{list.textContent='Could not load rankings. Try again later.'}
}
function review(ids){
 if(ids.length)add('button','Practise mistakes · '+ids.length,()=>loadLocal(ids))
 add('p','Ready for a game?');const a=add('a','Play on Lichess ↗');a.href='https://lichess.org/';a.target='_blank';a.rel='noopener'
}
function clock(ms){return Math.floor(Math.ceil(ms/1000)/60)+':'+String(Math.ceil(ms/1000)%60).padStart(2,'0')}
function board(f,move){
 pos=Chess.fromSetup(fen.parseFen(f).unwrap()).unwrap();side=pos.turn;last=parseUci(move);selected=null
 $('turn').textContent=side==='white'?'White to move':'Black to move';draw()
}
async function loadLocal(ids){
 clearTimeout(timer);disconnect();version++;pending='';watching=false;$('stand').hidden=true;$('pass').hidden=false;state=null;room='';local=true;practice=!!ids;first=null
 const ph=++phase
 screen('Preparing puzzles…')
 try{
 const lv=+$('level').value
 const rows=(await Promise.all(files.map(async f=>(await fetch('/puzzles/v1/'+f+'.json')).json()))).flat()
 if(ph!==phase)return
 if(ids)deck=ids.map(k=>rows.find(r=>r[0]===k)).filter(Boolean)
 else{
 deck=rows.filter(r=>r[3]>=400&&(r[3]<1200?0:r[3]<1800?1:2)===lv)
 for(let i=deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 deck=deck.slice(0,500)
 }
 localStart(1)
 }catch{screen('Download failed');homeButton()}
}
function localStart(n){
 player=n;idx=0;score={right:0,wrong:0,missed:[]};deadline=Date.now()+(+$('minutes').value*60000)
 $('pass').textContent='Skip';$('pause').textContent='⋯';localNext()
}
function localNext(){
 if(idx===deck.length||(!practice&&Date.now()>=deadline))return localEnd()
 view('game')
 const r=deck[idx],p=Chess.fromSetup(fen.parseFen(r[1]).unwrap()).unwrap()
 line=r[2].split(' ');const m=line.shift();p.play(parseUci(m));board(fen.makeFen(p.toSetup()),m)
 names(practice?'Practice':'Player '+player,'Solved '+score.right)
 $('note').textContent='Find the best move.';$('combo').textContent=practice?(idx+1)+' / '+deck.length:'Solved '+score.right;running=true;locked=false
}
function localMove(m){
 const skip=m==='skip',p=pos.clone()
 if(!skip){
 const mv=parseUci(m);if(!p.isLegal(mv))return
 p.play(mv)
 if(m!==line[0]&&!p.isCheckmate()){
 const other=pos.clone();other.play(parseUci(line[0]))
 if(fen.makeFen(p.toSetup())!==fen.makeFen(other.toSetup())){
 score.wrong++;score.missed.push(deck[idx][0]);selected=null;draw();$('note').textContent='Try again.';strike(false,'MISS');return
 }
 }
 line.shift()
 if(line.length&&!p.isCheckmate()){
 const reply=line.shift();p.play(parseUci(reply))
 if(line.length){board(fen.makeFen(p.toSetup()),reply);$('note').textContent='Keep going!';return}
 }
 }
 if(skip){score.missed.push(deck[idx][0]);score.wrong++}else score.right++
 idx++;locked=true;strike(!skip,skip?'MISS':'HIT!');delay(700,localNext)
}
function localEnd(){
 running=false;locked=true;phase++;if($('modal').open)$('modal').close();score.time=Math.min((+$('minutes').value*60000),(+$('minutes').value*60000)+Date.now()-deadline)
 const detail=p=>p.right+' solved · '+p.wrong+' miss'+(p.wrong===1?'':'es')+' · '+fmt(p.time)
 if(practice){screen('Practice complete');add('p',score.right+' of '+deck.length+' solved');homeButton();return}
 if(!first){first=score;screen('Pass the device');add('p','Player 1, look away.');add('button','Start player 2',()=>localStart(2)).className='gold';homeButton();return}
 const diff=score.right-first.right||first.wrong-score.wrong||first.time-score.time
 const title=diff?diff>0?'Player 2 wins!':'Player 1 wins!':'Draw!'
 if(diff)coronation({name:diff>0?'Player 2':'Player 1',hero:diff>0?1:0},{name:diff>0?'Player 1':'Player 2',hero:diff>0?0:1});screen(title);add('p','P1 · '+detail(first));add('p','P2 · '+detail(score))
 const ids=[...new Set([...first.missed,...score.missed])]
 record(title+' · '+first.right+' – '+score.right,ids);review(ids);homeButton()
}
let socket,channel='',waiting=new Map(),counter=0
const originCF='__DDC_COMBAT__'
const cloud=originCF.replace('https:','wss:')
async function available(){
 if(!originCF)return false
 try{const r=await fetch(originCF+'/health',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(3500)});return r.ok&&(session.configured?['combat-4']:['combat-3','combat-4']).includes(await r.text())}catch{return false}
}
function route(code){return code.startsWith('9')?'ws':'net'}
function disconnect(){if(socket)socket.close();socket=null;channel=''}
function socketRequest(body){
 if(!originCF)return Promise.reject(new Error('Multiplayer is not configured.'))
 return new Promise((resolve,reject)=>{
 const dest=room||'new',n=++counter
 if(!socket||channel!==dest||socket.readyState>1){
 disconnect();channel=dest
 const ws=socket=new WebSocket(cloud+'/'+dest)
 ws.onmessage=e=>{
 if(ws!==socket)return
 const packet=JSON.parse(e.data)
 if(packet.refresh){if(!pending&&room&&!document.hidden)schedule(300);return}
 const cb=waiting.get(packet.n);if(cb){waiting.delete(packet.n);cb(packet)}
 }
 ws.onclose=()=>{if(socket===ws){socket=null;if(!pending)schedule(2000)}}
 }
 const ws=socket,send=()=>ws.send(JSON.stringify({n,body}))
 const stop=setTimeout(()=>{waiting.delete(n);reject(Error('Disconnected'))},10000)
 waiting.set(n,p=>{clearTimeout(stop);if(p.error)reject(Object.assign(Error(p.error),{known:true}));else resolve(p.data)})
 if(ws.readyState===1)send();else ws.addEventListener('open',send,{once:true})
 })
}
let state,offset=0,timer,watching=false,local=false,practice=false,deadline=0,room='',boardKey='',focusKey='',version=0,pending='',signature='',transport=''
const fmt=ms=>(ms/1000).toFixed(1)+'s'
const str=n=>Number(n.toFixed(1))
const sorted=(s,field='points')=>[...s.players].sort((a,b)=>b[field]-a[field]||b.total-a.total)
function teamScores(s,field='points'){
 return ['A','B'].map(k=>{const a=s.players.filter(p=>p.team===k);return a.reduce((v,p)=>v+p[field],0)/(a.length||1)})
}
function label(s,field='points'){
 const [a,b]=teamScores(s,field)
 return 'Team A '+str(a)+' · Team B '+str(b)+'  (average)'
}
function reset(){clearCrown();
 clearTimeout(timer);version++;phase++;disconnect();pending=room=signature=boardKey=focusKey=transport='';state=null;running=watching=local=practice=false;locked=true
 $('stand').hidden=true;$('setup').hidden=true;$('modal').close();$('msg').textContent='';$('hit').textContent='';$('code').value='';history.replaceState(null,'',location.pathname);view('home');names('Azure Knight','Ember Rook')
 for(const k of ['join','solo','create','top','duel'])$(k).setAttribute('aria-pressed',false)
}
function setup(n){
 mode=n;$('setup').hidden=false;$('msg').textContent=''
 const host=n==='create',play=host&&$('role').value==='play',join=n==='join',top=n==='top'
 for(const k of ['join','solo','create','top','duel'])$(k).setAttribute('aria-pressed',k===n)
 for(const [k,show] of Object.entries({roleRow:host,kindRow:host,codeRow:join,nickRow:join||play||n==='solo',wishRow:join||play&&$('kind').value==='teams',levelRow:!join,lengthRow:!join,roundRow:host||n==='solo',fighter:play||join||n==='solo',ranking:n==='solo'}))$(k).hidden=!show
 $('about').textContent=host?($('kind').value==='teams'?'You choose the final teams. Average points decide the winner.':'2–6 players. Everyone plays until time is up.')+(play?' You take one seat.':' You manage only.'):join?'Use a nickname. The host starts the battle and decides final teams.':top?'Compare solo scores for the same time and difficulty.':n==='duel'?'One device, two turns. Most solves wins.':'Aim for one solve per minute. Streaks earn up to 150 points.'
 $('play').textContent=({create:'Create room',join:'Join battle',top:'View rankings',solo:'Start battle',duel:'Start player 1'})[n]+' →'
}
for(const n of ['join','solo','create','top','duel'])$(n).onclick=()=>n==='top'?ranks():setup(n)
$('role').onchange=$('kind').onchange=()=>setup(mode)
$('play').onclick=async()=>{
 try{ctx??=new AudioContext();ctx.resume()}catch{}
 if(mode==='top')return ranks()
 if(mode==='duel')return loadLocal()
 const joining=mode==='join';room=joining?$('code').value.trim():''
 if(joining&&!/^\d{6}$/.test(room)){$('msg').textContent='Enter the six-digit room code.';return}
 const solo=mode==='solo'
 await readyAccount
 if(!solo&&(!session.user||session.user.disabled)){$('msg').textContent='Sign in with an active Google account to play online.';return}
 const nick=$('nick').value.trim()
 try{
 if(session.user&&!session.user.disabled){
 if(nick!==(session.user.nickname||''))session.user=(await account('profile',{name:nick})).user
 ticket=''
 }else save('combatNick',nick)
 }catch(e){$('msg').textContent=e.message;return}
 transport=solo?'net':route(room)
 screen('Connecting…');homeButton()
 const ph=phase
 if(joining&&transport==='ws'&&!await available()){screen('Room unavailable');add('p','Ask your host to create a new room.');homeButton();return}
 if(!solo&&!joining&&await available()){if(ph!==phase)return;room=String(900000+crypto.getRandomValues(new Uint32Array(1))[0]%100000);transport='ws'}
 if(ph!==phase)return
 request(joining?'join':'create',{solo,play:$('role').value==='play',teams:$('kind').value==='teams',name:$('nick').value.trim(),hero:+$('hero').value,team:$('wish').value,level:+$('level').value,minutes:+$('minutes').value,rounds:+$('rounds').value,ranked:$('publish').checked})
}
async function api(op,data={}){
 if(transport==='ws'&&!ticket&&op!=='world'){await readyAccount;if(!session.user||session.user.disabled||!await available())throw Error('Room unavailable');ticket=(await account('ticket')).ticket}
 const body=JSON.stringify({op,code:room,token,ticket,...data})
 if(transport==='ws'&&!['top','world'].includes(op))return socketRequest(body)
 const r=await fetch('/.netlify/functions/combat',{method:'POST',headers:{'content-type':'application/json'},body,signal:AbortSignal.timeout(12000)})
 const s=await r.json();if(!r.ok)throw Object.assign(Error(s.error),{known:r.status===400})
 return s
}
function schedule(ms){
 clearTimeout(timer)
 if(room&&!document.hidden)timer=setTimeout(()=>request('poll'),Math.max(ms,250))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else if(room&&!pending)request('poll')})
async function request(op,data={}){
 if(pending&&!(pending==='poll'&&op!=='poll'))return
 pending=op;clearTimeout(timer);const serial=++version,started=Date.now()
 try{
 const s=await api(op,data)
 if(serial!==version)return
 const old=state;state=s;room=s.code;offset=s.t-(started+Date.now())/2
 save('combatRoom3',{room,transport,expires:Date.now()+3600000})
 if(old?.status!==s.status||old?.number!==s.number||old?.match!==s.match){$('modal').close();signature=boardKey='';focusKey='';$('hit').textContent=''}
 render(s,old)
 }catch(e){
 if(serial!==version)return
 if(!state||e.known&&(op==='poll'||/sign in|access|suspend/i.test(e.message))){
 screen('Connection');add('p',e.known?e.message:'Could not connect. Please retry.');homeButton();room='';return
 }
 if(e.known)modal('Battle update',e.message,[['OK',()=>{}]])
 else if(!$('game').hidden)$('note').textContent='Reconnecting…'
 else if(!$('retry'))add('p','Reconnecting…').id='retry'
 boardKey='';schedule(1600)
 }finally{if(serial===version)pending=''}
}
function lobby(s){
 if(signature===JSON.stringify(s.players))return
 signature=JSON.stringify(s.players);screen(s.code.slice(0,3)+' '+s.code.slice(3));$('end').firstElementChild.textContent='BATTLE CODE · '+s.players.length+' / 6'
 add('p',(s.teams?'Team battle':'Free-for-all')+' · '+s.rounds+' × '+s.minutes+' min · '+levels[s.level].split(' ·')[0])
 if(s.coach){
 add('small',transport==='ws'?'LIVE · CLOUDFLARE':'LIVE · NETLIFY');add('br','')
 add('button','Copy player invite',async e=>{
 const btn=e.currentTarget,v=location.origin+location.pathname+'#join-'+room
 try{await navigator.clipboard.writeText(v);btn.textContent='Copied!'}catch{prompt('Send this link to players',v)}
 })
 add('p',s.index<0?'Host only · You are watching.':'You are playing and hosting.')
 }
 if(s.teams)add('p','Team score = average points per player. '+(s.coach?'Tap a team to move a player.':'The host decides the final teams.'))
 s.players.forEach((p,i)=>{
 const row=add('div','');row.className='seat'
 add('b',p.name+(s.index===i?' (you)':'')+(s.teams&&p.wish?' · wants '+p.wish:''),null,row)
 if(s.teams){
 if(s.coach)for(const k of ['A','B'])add('button',k,()=>request('assign',{key:p.key,team:k}),row).setAttribute('aria-pressed',p.team===k)
 else add('b','Team '+p.team,null,row)
 }
 if(s.coach&&s.index!==i)add('button','×',()=>modal('Remove '+p.name+'?','They cannot rejoin this room.',[['Cancel',()=>{}],['Remove',()=>request('kick',{key:p.key})]]),row).setAttribute('aria-label','Remove '+p.name)
 })
 if(s.coach){
 const ready=s.players.length>=2&&(!s.teams||new Set(s.players.map(p=>p.team)).size===2)
 const start=add('button',ready?'Start battle':s.players.length<2?'Waiting for 2 players':'Assign both teams',()=>request('start'));start.disabled=!ready;start.className='gold'
 }else add('p','You’re in! Waiting for the host to start.')
 add('button',s.coach?'Exit dashboard':'Leave room',async()=>{if(!s.coach){try{await api('leave')}catch{}}reset()})
}
function table(s,box,field,select=false){
 const list=sorted(s,field)
 if(s.teams)add('p',label(s,field),null,box)
 list.forEach((p,i)=>{
 const row=add('div','',null,box);row.className='seat'
 add('span',(i+1)+'. '+(s.teams?p.team+' · ':'')+p.name,null,row)
 add('b',p[field]+' pts',null,row)
 add('small',p.total+' solved · '+p.errors+' misses',null,row)
 if(select)add('button',focusKey===p.key?'Watching':'Watch',()=>{focusKey=p.key;boardKey='';render(state,state)},row)
 })
}
function results(s){
 const key=JSON.stringify([s.match,s.review])
 if(signature===key)return
 signature=key;const me=s.players[s.index]
 const list=sorted(s,'sum'),[a,b]=teamScores(s,'sum')
 const won=s.solo?me.total>=s.minutes*s.rounds:s.teams?me?.team===(a>b?'A':'B'):me?.sum===list[0].sum
 const tied=!s.solo&&(s.teams?a===b:list[0].sum===list[1].sum)
 const title=s.solo?won?'Target reached!':'Time’s up!':tied?'Shared victory!':(s.teams?'Team '+(a>b?'A':'B'):list[0].name)+' wins!'
 if(!tied&&(!s.solo||won)&&!$('ceremony')){
 const winner=s.teams?list.find(p=>p.team===(a>b?'A':'B')):list[0]
 coronation(winner,list.find(p=>s.teams?p.team!==winner.team:p!==winner)||{name:'Ember',hero:1})
 }
 screen(title);$('end').firstElementChild.textContent='BATTLE COMPLETE'
 if(me&&!s.solo)add('p',tied?'Top scores tied.':won?'You won!':'Good fight! You finished '+(list.indexOf(me)+1)+' of '+list.length+'.')
 table(s,$('end'),'sum')
 if(s.rounds>1)for(const [i,res] of s.results.entries())add('p','Round '+(i+1)+' · '+res.winners.join(' & '))
 if(me){
 add('p',(me.total+me.errors?Math.round(me.total*100/(me.total+me.errors)):0)+'% accuracy · Best streak '+me.bestStreak+(me.fast?' · Fastest '+fmt(me.fast):''))
 if(get('last3','')!==s.match){record(title+' · '+me.sum+' pts',me.missed);save('last3',s.match)}
 }
 if(!s.solo){
 const awards=[['Longest streak',p=>p.bestStreak],['Most solves',p=>p.total],['Fastest solve',p=>p.fast?1/p.fast:0],['Most accurate',p=>p.total/(p.total+p.errors||1)]]
 for(const [name,fn] of awards){const best=Math.max(...list.map(fn));if(best)add('p',name+' · '+list.filter(p=>fn(p)===best).map(p=>p.name).join(', '))}
 }
 if(s.coach){
 add('button',s.solo?'Play again':'New battle · same players',()=>request('again',{match:s.match})).className='gold'
 if(!s.solo&&list.some(p=>p.missed?.length))add('button',s.review?'Close review':'Review together',()=>request('review',{clear:!!s.review}))
 }else add('p','Waiting for the host. Stay here for the next battle.')
 if(s.review){
 const area=add('div','');area.className='review'
 add('p','Review together · '+s.review.count+' missed this puzzle',null,area)
 board(s.review.fen,s.review.last);add('p',$('turn').textContent,null,area)
 const copy=$('board').cloneNode(true);copy.removeAttribute('id');copy.className='sample';copy.inert=true;area.append(copy)
 if(s.coach){const link=add('a','Open solution on Lichess ↗',null,area);link.href='https://lichess.org/training/'+s.review.id;link.target='_blank';link.rel='noopener'}
 area.scrollIntoView({block:'nearest'})
 }
 if(me)review(me.missed)
 if(s.coach&&!me)for(const p of list)if(p.missed.length)add('button',p.name+' · '+p.missed.length+' missed',()=>loadLocal(p.missed))
 add('button','Leave room',reset)
}
function render(s,old){
 $('retry')?.remove()
 const now=s.t,me=s.players[s.index],host=s.coach
 locked=true;running=false;watching=s.index<0
 $('stand').hidden=true
 if(s.status==='lobby'){clearCrown();lobby(s);schedule(transport==='ws'?20000:3000);return}
 if(s.status==='end'){results(s);if(!s.solo&&now-s.end<600000)schedule(transport==='ws'?20000:5000);return}
 if(now<s.start){clearCrown();
 if(!$('countdown')){
 const prev=s.results.at(-1)
 screen(prev?'Round '+(s.number-1)+' complete':'Get ready!')
 if(prev){add('p','Winner · '+prev.winners.join(' & '));for(const p of prev.scores)add('div',p.name+' · '+p.points+' pts')}
 add('p','Round '+s.number+' of '+s.rounds+' starts in');add('h2',Math.ceil((s.start-now)/1000)).id='countdown'
 add('p','Solve the whole line. Wrong move −20 · Skip −10.')
 }
 schedule(s.start-now+50);return
 }
 const list=sorted(s),a=me||list.find(p=>p.key===focusKey)||list[0]
 focusKey=a.key
 const b=list.filter(p=>p!==a&&(!s.teams||p.team!==a.team)).sort((x,y)=>Math.abs(x.points-a.points)-Math.abs(y.points-a.points))[0]
 view('game');$('stand').hidden=false
 const summary=[focusKey,...list.map(p=>[p.key,p.points,p.total,p.errors])].join('|')
 if(signature!==summary){
 signature=summary;$('stand').replaceChildren()
 if(watching)add('b','Coach · Watching '+a.name,null,$('stand'))
 if(!s.solo)table(s,$('stand'),'points',watching)
 else add('p','Target · '+s.minutes*s.rounds+' solves in this match',null,$('stand'))
 if(host)add('button','End battle',()=>modal('End battle?','Everyone will see the results.',[['Keep playing',()=>{}],['End now',()=>request('stop',{match:s.match})]]),$('stand'))
 }
 suit('a',a.hero);suit('b',b?.hero??(a.hero===1?0:1))
 const max=Math.max(100,a.points,b?.points||0)
 names(a.name+' · '+a.points,b?b.name+' · '+b.points:'Target · '+s.minutes,100*a.points/max,b?100*b.points/max:100)
 $('pause').textContent='⋯';$('pause').setAttribute('aria-label','Match options');$('pass').hidden=watching;$('pass').textContent='Skip'
 deadline=s.end-offset;$('time').textContent=clock(Math.max(0,s.end-now))
 const key=[s.match,s.number,a.key,a.index,a.ply,a.wrong].join('-')
 if(key!==boardKey){
 boardKey=key;board(a.fen,a.last)
 $('note').textContent=watching?'Watching '+a.name:s.event==='miss'?'Try a different move.':a.ply?'Opponent replied. Keep going!':'Find the best move.'
 }
 if(s.event==='hit')strike(true,(a.streak>=5?'ULTIMATE ':a.streak>1?'COMBO ':'HIT ')+'+'+(a.points-(old?.players[s.index]?.points||0)))
 else if(s.event==='miss'||s.event==='skip')strike(false,s.event==='skip'?'SKIP':'MISS')
 else if(s.event==='block')strike(true,'SHIELD')
 else if(b&&old?.players.some(p=>p.key===b.key&&p.total<b.total))strike(false,'HIT!')
 $('combo').textContent='R'+s.number+'/'+s.rounds+' · '+a.count+' solved · '+a.streak+'×'
 running=!watching;locked=watching
 schedule(Math.min(s.solo||transport==='ws'?20000:3000,s.end-now+60))
}
function attempt(move){
 if(locked||!running||pending&&pending!=='poll')return
 if(local)return localMove(move)
 const a=state.players[state.index];locked=true;$('note').textContent='Checking…'
 if(move!=='skip'){const m=parseUci(move);if(m&&pos.isLegal(m)){pos.play(m);last=m;selected=null;draw();sound()}}
 request('move',{match:state.match,start:state.start,index:a.index,ply:a.ply,wrong:a.wrong,move})
}
$('pass').onclick=()=>attempt('skip')
$('pause').onclick=()=>modal('Match options',practice?'Practise the full line.':'The timer continues while you are away.',[['Continue',()=>{}],['Leave',reset]])
setInterval(()=>{
 if($('countdown')&&state)$('countdown').textContent=Math.max(0,Math.ceil((state.start-Date.now()-offset)/1000))
 if($('game').hidden)return
 const left=Math.max(0,deadline-Date.now())
 $('time').textContent=practice?'Practice':clock(left)
 if(!left&&!practice&&local&&running)localEnd()
 if(!left&&!local&&state){locked=true;$('note').textContent='Time’s up! Calculating results…'}
},200)
const invite=location.hash.match(/^#join-(\d{6})$/)
if(invite){$('code').value=invite[1];setup('join')}
const previous=get('combatRoom3',null)
if(previous?.expires>Date.now())add('button','Reopen last room',()=>{room=previous.room;transport=previous.transport;screen('Connecting…');request('poll')},$('home'))

$('nick').value=get('combatNick','')
function coronation(winner,loser){
 const scene=$('scene')
 scene.querySelector('#ceremony')?.remove()
 const win=$('a').parentNode,other=$('b').parentNode
 suit('a',winner.hero);suit('b',loser.hero)
 names(winner.name,loser.name)
 const g=document.createElementNS(scene.namespaceURI,'g');g.id='ceremony'
 g.innerHTML='<g id="mentor" stroke="#100f27" stroke-width="4"><path fill="#655297" d="M490 255L510 173L552 173L576 255Z"/><path fill="#f8c881" d="M498 151Q530 109 559 151V179L530 199L501 176Z"/><path fill="#fff4da" d="M498 148Q520 95 559 141L562 162L543 143L497 160ZM500 165L530 182L558 165L550 192L530 215L505 190Z"/><path d="M513 160h10m12 0h10M514 183L531 186L544 182"/><path stroke="#e2a455" stroke-width="9" d="M516 204L467 180L452 141"/></g><g id="diadem" fill="#ffcc4a" stroke="#804418" stroke-width="4"><path d="M318 80L340 100L360 68L380 100L402 80L392 122H328Z"/><path stroke="#ffec92" d="M330 112H390"/><path fill="#28c8eb" d="M360 86L369 99L360 109L351 99Z"/><circle cx="360" cy="68" r="6"/></g>'
 scene.append(g)
 const run=(el,frames,ms)=>el.animate(frames,{duration:reduced?1:ms,fill:'forwards',easing:'ease-in-out'})
 run(other,[{transform:'translate(545px,282px) scaleX(-1)'},{transform:'translate(551px,282px) scaleX(-1) rotate(15deg)'},{transform:'translate(890px,282px) scaleX(-1)'}],1250)
 run(win,[{transform:'translate(175px,282px)'},{transform:'translate(175px,282px)',offset:.3},{transform:'translate(360px,282px)'}],1750)
 run(g.firstChild,[{transform:'translateX(300px)',opacity:0},{transform:'translateX(300px)',opacity:0,offset:.34},{transform:'none',opacity:1,offset:.55},{transform:'none',opacity:1,offset:.85},{transform:'translateX(40px)',opacity:0}],3800)
 run(g.lastChild,[{transform:'translate(110px,-35px)',opacity:0},{transform:'translate(110px,-35px)',opacity:0,offset:.61},{transform:'translate(65px,-23px)',opacity:1,offset:.78},{transform:'none',opacity:1}],2950)
}
function clearCrown(){
 $('ceremony')?.remove()
 for(const id of ['a','b'])$(id).parentNode.getAnimations().forEach(x=>x.cancel())
}
