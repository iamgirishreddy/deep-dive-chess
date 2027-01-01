'use strict'
let coachKey=sessionStorage.getItem("castleHostV7")||""
let session=0,timer,skew=0,sent=0,offline=false,trail=Object.create(null),lastPlace='',requested=false
const serverTime=()=>Date.now()+skew
function rng(n){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
function clearRace(){
 session++;clearTimeout(timer);race=null;endSocket();requested=false;offline=false;trail=Object.create(null);lastPlace=''
 $('pause').ariaLabel='Pause game';$('pause').textContent='Ⅱ'
 try{sessionStorage.removeItem('castleRoomV7')}catch{}
}
function roomBox(title,info=''){
 screen('room');box.className='room';box.innerHTML='<h2>'+title+'</h2>'+info
}
function setup(host,code='',useLibrary=false,solo=false){
 if(host&&!coach)return
 roomBox(solo?'Practice setup':host?'Host a race':'Join a race','<p>'+ (host?'Everyone gets the same climb and puzzles. Up to 10 racers.':'Enter your coach’s code and a nickname. The coach can see your gameplay and chess moves. Rejoin with the same nickname in this browser.')+'</p>')
 let f=document.createElement('form')
 f.innerHTML=(host?'':'<label for="roomCode">Room code</label><input id="roomCode" inputmode="numeric" required pattern="[0-9]{6}" maxlength="6" autocomplete="off" placeholder="6 digits">')+
 '<label for="nickname">Nickname</label><input id="nickname" maxlength="14" required autocomplete="off" placeholder="Pick a playful alias">'+
 (host?'<div class="pair"><label>Time<select id="raceTime">'+[1,3,5,10,15].map(m=>'<option value="'+m+'" '+(m===minutes?'selected':'')+'>'+m+' min</option>').join('')+'</select></label><label>Puzzles<select id="raceMode">'+names.map((n,i)=>'<option value="'+i+'" '+(mode===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label></div><label for="hostRole">My role</label><select id="hostRole"><option>Race with players</option><option>Watch and manage</option></select>':'')+
 '<p id="err" role="alert"></p><div style="text-align:center"><button type="button">Back</button><button class="gold" type="submit">'+(host?'Create room':'Join room')+'</button></div>'
 if(!host)box.classList.add('joinPane')
 box.append(f);wardrobe();if(!host)$('roomCode').value=code
 const nickname=$('nickname')
 nickname.value=host?'Coach':''
 f.querySelector('button').onclick=()=>{session++;home()}
 let readRules,selectPuzzles
 if(host){
 installSets(f)
 const lib=document.createElement('button');lib.type='button';lib.textContent='PGN library';lib.onclick=library;f.querySelector('.setTools').append(lib)
 const pack=racePack()
 if(pack.length&&pack.length<=500){
 $('raceMode').add(new Option('Library · '+pack.length,'library'))
 if(useLibrary)$('raceMode').value='library'
 }
 readRules=installRules($('err'))
 selectPuzzles=selectionUI(f,useLibrary)
 if(solo){
 f.querySelector('label[for=nickname]').hidden=nickname.hidden=true
 f.querySelector('label[for=hostRole]').hidden=$('hostRole').hidden=true
 f.querySelector('[type=submit]').textContent='Play solo'
 box.querySelector('p').textContent='Choose your training puzzles and course.'
 }
 f.noValidate=true
 }
 f.onsubmit=async e=>{
  e.preventDefault()
  primeSound();let tag=++session
  let data={name:nickname.value.trim(),...(host?{op:'create',minutes:+$('raceTime').value,mode:+$('raceMode').value,watch:$('hostRole').selectedIndex===1}:{op:'join',code:$('roomCode').value})}
  if(host){
   try{if($('raceMode').value==='lc'&&!catalog.length){$('err').textContent='Preparing puzzles…';await loadCatalog();if(!f.isConnected||session!==tag)return;$('err').textContent=''}data.rules=readRules();selectPuzzles(data)}catch(err){$('err').textContent=err.message;return}
   if($('raceMode').value==='library'){data.mode=4;data.pack=racePack()}
  }
  if(host&&data.mode>=3&&!data.pack){data.set=sets[data.mode-3];data.mode=3}
  if(host){
    try{await loading;if(tag!==session||!checkDeck(data))return}
    catch(e){$('err').textContent=e.message;return}
  }
  if(solo){
    soloRules=data.rules;minutes=data.minutes;mode=names[data.mode]||names[0];soloPack=data.pack||null
    if(data.set){await loading;soloPack=data.set.ids.map(i=>bank[i])}
    await loading;if(tag===session)soloIntro();return
  }
  f.lastChild.lastChild.disabled=true
  try{
   await loading
   if(!host)data.resume=resumeToken(data.code,data.name)
   let o=await call(data)
   if(tag!==session||!f.isConnected)return
   race=o;remember();renderRoom();schedule()
  }catch(e){if(f.isConnected){$('err').textContent=e.code?e.message:'Could not connect. Try again.';f.lastChild.lastChild.disabled=false}}
 }
}
$('host').onclick=()=>setup(true)
$('join').onclick=()=>setup(false)
function remember(){
 rememberSeat()
 try{sessionStorage.setItem('castleRoomV7',JSON.stringify({key:race.key,code:race.code}))}catch{}
}
const observer=()=>race.host&&race.config.watch
const position=()=>({best:peak,x:Math.round(hero.x),y:Math.round(hero.y),solved:stats.right,misses:stats.wrong,battle:battle?battleWire():stats.victory,detail:{normal:stats.normal,streak:stats.streak,recovery:stats.recovery,hints:stats.hints,ms:detail.ms,missed:detail.missed.slice(-500),energy}})
function rows(short=false){
 return race.players.map((p,i)=>{
 let idle=serverTime()-p.seen>12000&&(!race.start||serverTime()<race.finish)&&!p.done
 let item='<div class="racer '+(p.me?'me ':'')+(idle?'dim':'')+'">'+(race.start?'<b>'+(i+1)+'</b>':'')+'<span>'+p.name+(p.me?' · You':'')+'</span>'
 if(race.start)item+='<small>'+(p.hp!=null&&p.best===95?'♥ '+p.hp+' · ':'')+p.solved+' solved</small><b>'+p.best+'%</b><div class="track" style="width:'+p.best+'%"></div>'
 else item+='<small>'+(idle?'Away':'Ready')+'</small>'+(race.host&&!p.me?'<button class="remove" data-kick="'+i+'">Remove</button>':'')
 return item+'</div>'
 }).filter((row,i)=>!short||i<3||race.players[i].me).join('')||'<p>Waiting for players…</p>'
}
function lobby(){
 roomBox('Race lobby','<small>ROOM CODE</small><div class="code">'+race.code+'</div><p>'+minutes+' min · '+(race.config.pack?(race.config.source==='Lichess'?'Lichess · ':'PGN · ')+race.config.pack.length:race.config.set?race.config.set.title+' ('+race.config.set.ids.length+')':mode)+' · '+(observer()?'Watching':'Racing')+'</p><div id="copyRow"></div><div id="players" class="roster"></div><p id="err" role="status"></p>')
 state='lobby';prepareRace()
 if(race.config.rules){const r=race.config.rules;$('copyRow').insertAdjacentHTML('beforebegin','<p>⚡ '+r.initial+' start · +'+r.reward+' per solve · '+r.jump+' per jump</p>')}
 let copy=action('Copy invite',async()=>{
  let link=location.origin+'/games/up-to-the-castle/?join='+race.code
  try{await navigator.clipboard.writeText(link);copy.textContent='Copied!'}catch{let i=document.createElement('input');i.value=link;$('copyRow').replaceChildren(i);i.select()}
 })
 $('copyRow').append(copy)
 action(race.host?'Close room':'Leave',()=>tx(race.host?'close':'leave'))
 if(race.host)action('Start race',()=>tx('start'),'gold').id='go'
 else box.insertAdjacentHTML('beforeend','<p>Waiting for the host to start…</p>')
}
function renderRoom(){
 let c=race.config;minutes=c.minutes;mode=names[c.mode]||names[0]
 if(!race.start){
  if(state!=='lobby')lobby()
  $('players').innerHTML=rows()
  $('players').querySelectorAll('[data-kick]').forEach(b=>b.onclick=()=>tx('kick',race.players[+b.dataset.kick].name))
  if($('go'))$('go').disabled=race.players.filter(p=>serverTime()-p.seen<12000).length<(observer()?1:2)
  return
 }
 if(race.finish<=serverTime()){const final=state!=='results';results();if(final&&run)tx('sync');return}
 if(serverTime()<race.start){
 if(state!=='count'){prepareRace();intro(race.start,race.config.rules)}
 return
 }
 if(observer()){
 if(state!=='watch'){
 startWatching()
 }
 updateWatch();return
 }
 if(!run){
 if(!prepared)prepareRace()
 roll=rng(race.seed);deckRoll=rng(race.seed^8675309);start()
 $('pause').ariaLabel='Race menu';$('pause').textContent='☰'
 let me=race.players.find(p=>p.me)
 if(me){peak=me.best;save=checkpoint(peak);stats.streak=me.badges?.streak||0;stats.recovery=me.badges?.recovery||0;stats.right=me.solved;resumeSkip=stats.normal=me.detail?.normal??me.solved;stats.wrong=me.misses;if(me.detail?.ms!=null){stats.hints=me.detail.hints;detail.ms=me.detail.ms;detail.missed=me.detail.missed;energy=me.detail.energy}
 spawn()
 if(rules.boss&&peak===95){level=95;hero.x=px(95);hero.y=py(95);beginBattle(me)}
 if(peak===100){stats.victory={hp:0,duel:me.duel};stats.duel=me.duel;raceFinish()}
 for(let i=1;i<=peak;i++)run[i].coin=false}
 timeLeft=(race.finish-serverTime())/1000
 }
 if(state==='summit'){$('players').innerHTML=rows();return}
 const mine=race.players.find(p=>p.me);if(mine&&peak>mine.best){mine.best=peak;race.players.sort((a,b)=>b.best-a.best)}
 let place=race.players.findIndex(p=>p.me)+1
 $('rank').hidden=false
 $('rank').innerHTML='<strong>Rank '+place+' / '+race.players.length+'</strong>'+rows(true)
 if(state==='raceMenu')$('players').innerHTML=rows()
}
function raceFrame(){
 let now=serverTime()
 if(state==='raceMenu'&&race.finish){timeLeft=Math.max(0,(race.finish-now)/1000);sync()}
 if(!race.start)return
 if(now>=race.finish){
  if(state!=='results'){results();tx('sync')}
  return
 }
 if(state==='count'){
 if(now>=race.start){renderRoom();return}
 const val=Math.ceil((race.start-now)/1000)
 if($('count').textContent!==String(val)){note(480);$('count').textContent=val}
 }
 if(state==='watch'||state==='summit'){
 let n=Math.ceil((race.finish-now)/1000);$('watchclock').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
 }
}
function raceMenu(){
 screen('raceMenu');box.className='room';box.innerHTML='<h2>Race standings</h2><p>The clock keeps running.</p><div id="players" class="roster">'+rows()+'</div><p id="err"></p>'
 action('Resume',()=>screen('game'),'gold')
 action(race.host?'End race for all':'Leave race',()=>tx(race.host?'stop':'leave'))
}
function raceFinish(){
 if(state==='summit'||state==='results')return
 if(peak===100&&serverTime()<race.finish){
 screen('summit');box.className='room';box.innerHTML='<h2>'+(rules.boss?'Castle conquered!':'Summit reached!')+'</h2><div id="watchclock"></div><div id="players" class="roster"></div>'
 if(race.host)action('End race for all',()=>tx('stop'))
 tx('sync');return
 }
 results()
}
function results(){
 if(state!=='results'){
 if(observer())trail=Object.create(null)
 if(run){record=Math.max(record,peak);try{localStorage.adventureBest=record}catch{}}
 screen('results');box.className='room finale';box.innerHTML='<h2>Race complete!</h2><section id="podium"></section><p>Most course progress wins. At 95%, fewer hearts left wins. Finishers rank by arrival time.</p><div id="players" class="roster"></div><p id="err"></p>'
 $('playing').hidden=true;$('score').hidden=true;$('pause').hidden=true
 if(race.host){
 box.insertAdjacentHTML('beforeend','<section id="report"></section>')
 action('Download CSV',()=>downloadText('Up-to-the-Castle-'+race.code+'.csv',reportRows().map(row=>row.join(',')).join('\r\n')))
 }
 if(run)reviewButton();action(race.host?'Host again':'Join another',()=>{const host=race.host;home();setup(host)},'gold')
 action('Main menu',home);note(820,.38);celebrate()
 }
 $('players').innerHTML=rows()
 showPodium();if(race.host)renderReport()
}
let code=new URLSearchParams(location.search).get('join')
if(code&&/^\d{6}$/.test(code)){
 history.replaceState(null,'',location.pathname)
 setup(false,code)
}else{
 try{
 let saved=JSON.parse(sessionStorage.castleRoomV7||'null')
 if(saved?.key){
 roomBox('Rejoin race?','<p>Return to room '+String(Number(saved.code))+' at your last checkpoint.</p><p id="err"></p>')
 action('Rejoin',async()=>{await loading;race=saved;tx('sync')},'gold')
 action('Main menu',()=>{clearRace();home()})
 }
 }catch{}
}
function reportRows(){
 return [['Nickname','Progress','Solved','Mistakes','Accuracy','Hints','Puzzle seconds','Seconds per solve','Missed positions','Dragon first try','Dragon seconds'],...race.players.map(p=>{
 const sec=Math.round((p.detail?.ms||0)/1000)
 return [p.name,p.best+'%',p.solved,p.misses,p.solved+p.misses?Math.round(100*p.solved/(p.solved+p.misses))+'%':'—',p.detail?.hints||0,sec,p.solved?(sec/p.solved).toFixed(1):'—',(p.detail?.missed||[]).map(i=>i+1).join(' '),p.duel?.clean??'',p.best===100&&p.duel?Math.ceil(p.duel.ms/1000):'']
 })]
}
function renderReport(){
 const rows=reportRows(),counts=new Map()
 for(let p of race.players)for(let i of p.detail?.missed||[])counts.set(i,(counts.get(i)||0)+1)
 const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,3)
 const award=race.players.filter(p=>p.solved>=3).sort((a,b)=>b.solved/(b.solved+b.misses)-a.solved/(a.solved+a.misses)||b.solved-a.solved)[0]
 $('report').innerHTML='<h3>Coach report</h3>'+(award?'<p>★ Accuracy leader · '+award.name+'</p>':'')+'<div class="reportScroll"><table>'+rows.map((row,i)=>'<tr>'+row.slice(0,-1).map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table></div><p>Accuracy is solves divided by solves plus wrong moves. Hints are included. The accuracy award needs three solves.</p>'
 if(top.length){
 const list=document.createElement('details');list.innerHTML='<summary>Most missed puzzles</summary>'
 for(let [i,n] of top){
 const item=race.config.pack?.[i]||bank[i]
 if(!item)continue
 const row=document.createElement('p')
 row.textContent='#'+(i+1)+' · '+n+' misses · '+(item.fen?item.fen:item.a.match(/.{8}/g).reverse().join('/').replace(/\.+/g,m=>m.length)+' w - - 0 1')
 list.append(row)
 }
 $('report').append(list)
 }
}
$('openLibrary').onclick=library
async function lockAccess(){
 try{await castleAccount('logout')}catch{alert('Sign out failed. Try again.');return}
 sessionStorage.removeItem('castleHostV7');sessionStorage.removeItem('castleRoomV7')
 location.replace('/games/up-to-the-castle/')
}
$('lockAccess').onclick=lockAccess
function unlock(admin=false){
 $('lockAccess').hidden=false
 coach=true;$('home').classList.remove('locked')
 $('coachLogin').hidden=true;$('insights').hidden=!admin
}
async function castleAccount(op,data={}){
 const response=await fetch('/.netlify/functions/account',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,...data})})
 const value=await response.json()
 if(!response.ok)throw Error(value.error||'Sign in again.')
 return value
}
let castleAuthAttempt=0
$('coachLogin').onclick=async e=>{
 e.preventDefault()
 const attempt=++castleAuthAttempt
 roomBox('Host a race','<p>Hosts sign in with Google. Racers only need a room code.</p><div id="castleGoogle" style="display:flex;justify-content:center"></div><p id="err" role="alert">Checking access…</p>')
 const panel=$('castleGoogle'),err=$('err')
 const active=()=>attempt===castleAuthAttempt&&panel.isConnected
 action('Back',()=>{castleAuthAttempt++;home()})
 try{
 coachKey=''
 const service=await call({op:'role'})
 if(!active())return
 if(!service.google){legacyCastleAccess();return}
 const {user,client}=await castleAccount('status')
 if(!active())return
 err.textContent=''
 if(!user){
 if(!window.google?.accounts?.id)await new Promise((resolve,reject)=>{
 const script=document.createElement('script')
 script.src='https://accounts.google.com/gsi/client'
 script.onload=resolve;script.onerror=()=>reject(Error('Allow Google sign-in in this browser and try again.'))
 document.head.append(script)
 })
 if(!active())return
 google.accounts.id.initialize({client_id:client,callback:async({credential})=>{
 if(!active())return
 try{await castleAccount('login',{credential});if(active())$('coachLogin').click()}catch(e){err.textContent=e.message}
 }})
 google.accounts.id.renderButton(panel,{theme:'outline',size:'large'})
 return
 }
 action('Sign out',lockAccess)
 if(user.disabled)throw Error('Hosting is suspended. Contact Deep Dive Chess.')
 if(wantsOwner&&!user.owner)throw Error('Only admins can open insights.')
 const {ticket}=await castleAccount('castleTicket')
 if(!active())return
 coachKey='G:'+ticket
 const status=await call({op:'role'})
 if(!active())return
 if(!status.coach||wantsOwner&&!status.admin)throw Error('Sign in again to host.')
 sessionStorage.castleHostV7=coachKey
 unlock(status.admin);home();if(wantsOwner)insights();else setup(true)
 }catch(e){if(active()){coachKey='';err.textContent=e.message}}
}
function legacyCastleAccess(){
 roomBox('Coach access','<p>Enter your private coach or owner key. Players only need a room code.</p><input type="password" id="coachPass" placeholder="Coach key" autocomplete="off"><p id="err"></p>')
 action('Back',home)
 action('Unlock',async()=>{
 coachKey=$('coachPass').value.trim()
 try{const status=await call({op:'role'});if(!status.coach)throw Error('Check your coach or owner key.')
 if(wantsOwner&&!status.admin)throw Error('Use your separate owner key for insights.');sessionStorage.castleHostV7=coachKey;unlock(status.admin);home();if(wantsOwner)insights();else setup(true)
 }catch(e){coachKey='';if($('err'))$('err').textContent=e.message}
 },'gold')
}
const panelName=new URLSearchParams(location.search).get('panel'),wantsOwner=panelName==='insights',wantsHost=panelName==='host'||wantsOwner
$('insights').onclick=insights
if(coachKey&&!code)call({op:'role'}).then(status=>{
 if(status.coach&&(!wantsOwner||status.admin)){unlock(status.admin);if(wantsHost&&!code&&!sessionStorage.castleRoomV7){home();wantsOwner?insights():setup(true)}}
 else if(wantsHost&&!code&&!sessionStorage.castleRoomV7)$('coachLogin').click()
}).catch(()=>{if(wantsHost)$('coachLogin').click()})
else if(wantsHost&&!code&&!sessionStorage.castleRoomV7)$('coachLogin').click()
$('options').onclick=()=>setup(true,'',false,true)
$('start').onclick=()=>setup(true,'',false,true)
const fullButton=$('fullScreen')
if(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen){
 fullButton.hidden=false
 fullButton.onclick=async()=>{
 try{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
 }catch{fullButton.hidden=true}
 }
}
