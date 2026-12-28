'use strict'
let deckCycle=0,resumeSkip=0,race=null,roll=Math.random,deckRoll=Math.random
let state='home',minutes=10,mode='Mixed puzzles',muted=false,audio,bank=[],queue=[],current,selection,solved=false,stats,keys={},run,timeLeft,cam,peak,level,save,energy,hero,toast=0,clockTime=0,record=0,particles=[],last=0,buffer=0,grace=0,charging=false
try{record=Number(localStorage.adventureBest)||0}catch{}
const loading=Promise.all(['capture','mate'].map(x=>fetch(x+'.json').then(r=>r.json()))).then(a=>bank=a.flat())
function speaker(){
 $('sound').innerHTML='<svg viewBox="0 0 24 24"><path fill="white" d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(muted?'M16 9l6 6m-6 0 6-6':'M16 8q4 4 0 8m3-11q7 7 0 14')+'"/></svg>'
 $('sound').ariaLabel=muted?'Enable sound':'Mute sound'
}
speaker()
function note(hz,d=.1){
 if(muted||!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume()
 let o=audio.createOscillator(),v=audio.createGain();o.type='triangle';o.frequency.value=hz;v.gain.value=.095;v.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d);o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+d)
}
$('sound').onclick=()=>{muted=!muted;speaker();note(550)}
const names=['Mixed puzzles','Safe captures','Mate in one']
function screen(next){
 state=next;keys={};buffer=0
 document.querySelectorAll('.down').forEach(e=>e.classList.remove('down'))
 $('home').hidden=next!=='home';$('brand').hidden=!!run;$('score').hidden=!run
 $('help').hidden=!!run;$('pause').hidden=!run;$('playing').hidden=!run
 $('veil').hidden=next==='home'||next==='game'
 $('box').className=next==='chess'?'puzzle':''
 document.querySelector('header').inert=!$('veil').hidden
 $('playing').inert=!$('veil').hidden
 $('home').inert=!$('veil').hidden
 $('record').textContent=record?'Personal best · '+record+'%':''
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
let replying=false,battle=null,prepared=null,mistakes=[],reviewing=false,reviewIndex=0,suit=0,xp=0
const costumes=['Scarlet','Mint','Sky','Violet','Midnight','Sunlight'],costs=[0,3,8,15,25,40]
try{xp=+localStorage.castleStars||0;suit=+localStorage.castleSuit||0;if(!(costs[suit]<=xp))suit=0}catch{}
function wardrobe(){
 $('nickname').insertAdjacentHTML('afterend','<details class="ruleCard"><summary>Armour · '+costumes[suit]+' · '+xp+' solves</summary><select aria-label="Choose armour" id="armour"></select><p>Unlock colours by finishing puzzles on this device.</p></details>')
 costumes.forEach((name,i)=>{const opt=new Option(name+(xp<costs[i]?' · '+costs[i]+' solves':''),i);opt.disabled=xp<costs[i];$('armour').add(opt)})
 $('armour').value=suit;$('armour').onchange=e=>{suit=+e.target.value;try{localStorage.castleSuit=suit}catch{}e.target.closest('details').querySelector('summary').textContent='Armour · '+costumes[suit]+' · '+xp+' solves'}
}
function backToRace(){
 if(reviewing){home();return}
 if(battle)return
 screen('game');notify('')
}
function reviewButton(){
 if(!mistakes.length)return
 action('Retry mistakes · '+mistakes.length,()=>{if(race)clearRace();run=null;reviewing=true;reviewIndex=0;reviewCard()})
}
function reviewCard(){battle=null;
 replying=false
 pendingPuzzle={kind:'review',card:mistakes[reviewIndex],tries:0,hint:0,index:-1}
 screen('chess');nextPuzzle()
}
const box=$('box')
function action(label,cb,style=''){
 let b=document.createElement('button');b.textContent=label;b.onclick=cb;b.className=style;box.append(b);return b
}
function home(){battle=prepared=null;reviewing=false;soloPack=null;if(race)clearRace();run=null;roll=deckRoll=Math.random;$('rank').hidden=true;screen('home');$('config').textContent=minutes+' min · '+mode}
home()
function options(){
 screen('options');box.innerHTML='<h2>Climb settings</h2><label>Race duration</label>'
 for(let m of [1,3,5,10,15])action(m+' min',()=>{minutes=m;options()},m===minutes?'chosen':'')
 box.insertAdjacentHTML('beforeend','<label>Puzzle set</label>')
 names.forEach(n=>action(n,()=>{mode=n;options()},mode===n?'chosen':''))
 let msg=document.createElement('p');box.append(msg);const read=installRules(msg,soloRules)
 action('Done',()=>{try{soloRules=read();soloPack=null;home()}catch(e){msg.textContent=e.message}},'gold')
}
$('options').onclick=options
$('help').onclick=()=>{
 screen('help');box.innerHTML='<h2>How to climb</h2><p>Follow the arrows to Star Castle. Each landing advances your route. Red flags save your place every 5%, 8%, 12% or 20%. Hard and Extreme require you to release the arrow to land. Land up to two platforms ahead when shortcuts are enabled. Gold forks mark suggested leaps. Face the dragon at 95%. Solve a complete puzzle to take a heart.</p><p>Move with A / D or the arrows. Tap Space to jump. Tap again in the air to double jump. On touchscreens use the arrow buttons.</p><p>Jump costs and puzzle rewards depend on your settings. Press E or tap Solve to bank energy. The timer keeps running.</p><p>Jump quickly from cracked lava blocks. You have unlimited retries.</p>'
 action('Got it',home,'gold')
}
function pause(){
 if(state!=='game')return
 if(race){raceMenu();return}
 screen('pause');box.innerHTML='<h2>Climb paused</h2><p>Move with A / D or the arrows. Space twice to double jump. Press E or tap Solve to recharge.</p>'
 action('Resume',()=>screen('game'),'gold');action('Restart',start);action('Exit climb',home)
}
$('pause').onclick=pause
function notify(s,d=1.8){$('notice').textContent=s;toast=d}
let hud=''
function sync(){
 const signature=[state,level,peak,air,stats.chain,stats.coins,energy,Math.ceil(timeLeft)].join('/')
 if(signature===hud&&(!document.getElementById||!$('left')||$('left').textContent))return
 hud=signature
 $('high').textContent=peak+'%'
 $('land').textContent=(zone(level)+1)+' / 10  ·  '+lands[zone(level)]
 $('routeFill').style.width=peak+'%'
 $('boost').textContent=air?'Jump again!':rules.streaks&&stats.chain>=3?stats.chain+' streak':stats.coins+' coins'
 let s=Math.ceil(timeLeft)
 if(state==='chess'&&$('left'))$('left').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
 $('clock').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
 $('energyText').textContent=energy+(rules.cap?' / '+rules.cap:' energy')
 let v=$('bar').firstChild;v.style.width=Math.min(100,100*energy/(rules.cap||Math.max(1,rules.initial,rules.reward)))+'%';v.style.background=energy<rules.jump?'#ff7759':'#69ed99'
}
function start(){
 if(!bank.length){loading.then(start).catch(()=>{screen('error');box.innerHTML='<h2>Could not load puzzles</h2>';action('Refresh',()=>location.reload())});return}
 rules=race?race.config.rules||baseRules:soloRules
 playingPack=race?race.config.pack:soloPack;prepareDeck();deckCycle=0
 replying=false;hud='';mistakes=[];battle=null;reviewing=false;resumeSkip=0;pendingPuzzle=null;detail={ms:0,missed:[]}
 note(520);run=prepared&&race&&prepared.code===race.code&&prepared.seed===race.seed?prepared.path:course();prepared=null
 peak=level=save=cam=clockTime=0;stats={normal:0,chain:0,right:0,wrong:0,coins:0,falls:0,hints:0}
 particles=[];energy=rules.initial;timeLeft=minutes*60;queue=[];charging=false
 spawn();screen('game');sync();notify('Follow the golden arrows!',2)
}
$('start').onclick=start
function px(i){return run[i].x+(run[i].motion||0)*Math.sin((1.5+zone(i)*.13+(rules.terrain??1)*.2)*(race?.start?(serverTime()-race.start)/1000:clockTime)+i)}
function finish(){battle=null;
 if(race){raceFinish();return}
 if(state==='end')return
 let best=peak>record;record=Math.max(record,peak);try{localStorage.adventureBest=record}catch{}
 screen('end');note(940,.4)
 box.innerHTML='<h2>'+(peak===100?(rules.boss?'Castle conquered!':'Summit reached!'):"Time’s up!")+'</h2><div style="font-size:42px">'+peak+'%</div><p>'+(best?'New personal best!':'Best progress · '+record+'%')+'</p><p>'+stats.right+' puzzles solved · '+stats.coins+' coins<br>'+stats.wrong+' incorrect moves · '+stats.hints+' hints<br>'+Math.floor(save/interval())+' checkpoints · '+stats.falls+' falls</p>'
 if(stats.duel)box.insertAdjacentHTML('beforeend','<p>'+dragonSummary({me:true,best:peak})+'</p>')
 reviewButton();action('Climb again',start,'gold');action('Main menu',home)
}
const file=i=>'abcdefgh'[i%8]+(1+Math.floor(i/8))
$('energy').onclick=puzzle
function puzzle(){
 if(state!=='game')return
 if(rules.cap&&energy>=rules.cap){notify('Energy full. Jump to start spending it.');return}
 screen('chess');nextPuzzle()
}
function nextPuzzle(){
 if(!pendingPuzzle&&!queue.length){
 if(stats.normal&&rules.unique&&!resumeSkip){
  if(energy>=rules.jump){screen('game');notify('All puzzles solved! Use your banked energy.',3);return}
 if(!race){finish();box.querySelector('h2').textContent='Deck complete!';return}
 screen('summit');box.className='room';box.innerHTML='<h2>Deck complete!</h2><p>All puzzles solved. Watch the remaining race.</p><div id="watchclock"></div><div id="players" class="roster"></div>'
 if(race.host)action('End race for all',()=>tx('stop'));return
 }
 queue=climbDeck.slice()
 if(race&&resumeSkip)deckCycle=Math.floor(resumeSkip/queue.length)
 if(rules.shuffle===false)queue.reverse()
 else mixDeck(queue,race?rng((race.seed^8675309)+deckCycle):deckRoll)
 deckCycle++
 }
 if(resumeSkip&&queue.length){
 if(rules.unique&&resumeSkip>=queue.length){queue=[];resumeSkip=0;screen('game');notify('Deck complete');return}
 queue.length-=resumeSkip%queue.length;resumeSkip=0
 }
 if(!pendingPuzzle){
 const q=queue.pop()
 pendingPuzzle={card:q.fen?makeCard(q):q,index:(playingPack||bank).indexOf(q),tries:0,hint:0,bonus:false}
 }
 pendingPuzzle.origin??=pendingPuzzle.card;current=pendingPuzzle.card;sharedFrom=sharedTo=-1;selection=-1;solved=false
 const side=current.black?'Black':'White'
 box.innerHTML='<h2><small id="left"></small>'+(current.mode==='mate'?'Checkmate in one':current.mode==='capture'?'Win the queen safely':'Find the move')+'</h2><div id="board"></div><div id="feedback" aria-live="polite"></div><div id="promote"></div>'
 $('feedback').textContent=side+' to move · +'+Math.min(pendingPuzzle.usedHint?rules.hintReward:rules.reward,rules.cap?rules.cap-energy:Infinity)+' energy'
 action('Hint',showHint).id='hintBtn'
 const p=pendingPuzzle
 const back=action(reviewing?'Exit review':'Back to climb',backToRace);back.id='backGame'
 if(p.kind==='boss')battlePanel(side,back)
 if(reviewing){$('left').textContent=(reviewIndex+1)+' / '+mistakes.length;$('feedback').textContent=side+' · Retry without a timer'}
 for(let n=0;n<64;n++){
 const i=n^(current.black?7:56),b=document.createElement('button');b.id='sq'+i
 b.className=((i%8+Math.floor(i/8))%2===0?'dark':'')
 b.onclick=()=>choose(i);$('board').append(b)
 }
 paintBoard(current.a);hintState()
}
let pendingPuzzle=null,detail={ms:0,missed:[]}
let sharedBoard='',sharedFrom=-1,sharedTo=-1
function paintBoard(a){
 sharedBoard=typeof a==='string'?a:a.join('')
 for(let i=0;i<64;i++){
 let b=$('sq'+i),v=a[i],p=v.toUpperCase()
 b.ariaLabel=file(i)+(v==='.'?'':' '+(p===v?'white ':'black ')+({P:'pawn',B:'bishop',Q:'queen',R:'rook',N:'knight',K:'king'})[p])
 b.innerHTML=v==='.'?'':'<img draggable="false" alt="" src="pieces/'+(p===v?'w':'b')+p.toLowerCase()+'.svg">'
 }
}
function hintState(){
 const p=pendingPuzzle,b=$('hintBtn')
 const at=reviewing?1:battle&&!rules.bossHint?0:rules.hintAt;b.hidden=!at||p.tries<at
 b.disabled=p.hint>=3||p.hint>p.tries-at
 b.textContent=['Hint','Arrow','Solution','Shown'][p.hint]
}
function showHint(){
 let p=pendingPuzzle,[f,t]=current.ans
 if(!p.hint&&!reviewing)stats.hints++;p.usedHint=true
 p.hint++;choose(f,true)
 if(p.hint>=2){
 let to=$('sq'+t),from=$('sq'+f);to.classList.add('hint')
 const x=to.offsetLeft-from.offsetLeft,y=to.offsetTop-from.offsetTop
 const arrow=document.createElement('i');arrow.className='hintLine'
 arrow.style.cssText='width:'+Math.hypot(x,y)+'px;transform:rotate('+Math.atan2(y,x)+'rad)'
 from.append(arrow)
 }
 $('feedback').textContent=p.hint===1?'Try the marked piece':p.hint===2?'Follow the arrow':current.fen?describeUci(chessAt(current.fen),current.answers[0]):file(f)+' → '+file(t)
 hintState()
}
function choose(i,force=false,promo=''){
 if(solved||state!=='chess')return
 if(battle&&battleExpired())return
 let v=current.a[i],msg=$('feedback')
 $('promote').replaceChildren()
 if(v!=='.'&&(current.black?v===v.toLowerCase():v===v.toUpperCase())){
 selection=i===selection&&!force?-1:i
 document.querySelectorAll('#board button').forEach(b=>b.classList.remove('sel','dot','hint'))
 document.querySelector('.hintLine')?.remove()
 if(selection!==-1){$('sq'+i).classList.add('sel');for(let t of current.moves[i]||[])$('sq'+t).classList.add('dot')}
 msg.textContent=selection===-1?'Select your piece':'Choose a highlighted square';return
 }
 if(selection<0){msg.textContent='Choose your piece first';return}
 if(!current.moves[selection]?.includes(i)){msg.textContent='That move isn’t legal. Try again.';return}
 let u=file(selection)+file(i)
 if(!promo&&current.choices?.includes(u+'q')){
 msg.textContent='Promote to…'
 for(const [k,name] of Object.entries({q:'Queen',r:'Rook',b:'Bishop',n:'Knight'})){
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>choose(i,false,k);$('promote').append(b)
 }
 return
 }
 u+=promo;sharedFrom=selection;sharedTo=i
 const branch=current.fen?continuation(current,u):null
 if(current.answers?!branch:selection!==current.ans[0]||i!==current.ans[1]){
 if(!reviewing){
 stats.chain=0;stats.wrong++
 if(!pendingPuzzle.missed)mistakes.push(pendingPuzzle.origin)
 pendingPuzzle.missed=true;if(pendingPuzzle.index>=0)detail.missed.push(pendingPuzzle.index)
 }
 pendingPuzzle.tries++;hintState()
 const clue={mateIn1:'Check every escape square.',mateIn2:'What reply would stop your mate?',fork:'Can one piece attack two targets?',pin:'Which piece has a target behind it?',hangingPiece:'Which enemy piece has no defender?',skewer:'What will be exposed when the front piece moves?',backRankMate:'Can the king leave its back rank?',promotion:'Can your pawn reach the last rank?',deflection:'Can you pull a defender away?',sacrifice:'What can you give up to force a reply?'}
 note(172);if(battle){dragonMiss();return}msg.textContent=clue[pendingPuzzle.tag]||(current.fen?'Try checks, captures and threats.':current.mode==='mate'?'Check every escape square.':'Take the queen safely.');return
 }
 if(battle)battle.errors=0
 if(branch?.reply){
  if(battle)reactDragon('charge')
  const p=pendingPuzzle
  document.querySelector('.hintLine')?.remove()
  document.querySelectorAll('#board button').forEach(b=>b.classList.remove('sel','dot','hint','reply'))
  paintBoard(branch.taken);msg.textContent='Good move! Opponent thinking…';note(600)
  solved=true;replying=true;$('hintBtn').hidden=true;$('backGame').disabled=true
  setTimeout(()=>{
   if(p!==pendingPuzzle||state!=='chess'||(race&&serverTime()>=race.finish))return
   replying=false;$('backGame').disabled=false
   if(battle&&!branch.complete&&battleExpired())return
   if(branch.complete){credit(u,branch.after);return}
   p.card=branch.next;p.tries=0;p.hint=0;nextPuzzle()
   const {from,to}=ChessKit.parseUci(branch.reply);sharedFrom=from;sharedTo=to
   $('sq'+from).classList.add('reply');$('sq'+to).classList.add('reply')
   $('feedback').textContent='Keep going! Find the next move.';note(440)
  },420)
  return
 }
 credit(u)
}
function credit(u,finalBoard){
 const i=ChessKit.parseUci(u).to,msg=$('feedback')
 const p=pendingPuzzle
 let gain=0,bonus=''
 solved=true;pendingPuzzle=null;note(790,.3)
 if(!reviewing){
 stats.chain=p.missed||p.usedHint?0:stats.chain+1
 stats.streak=Math.max(stats.streak||0,stats.chain);stats.right++;xp++
 try{localStorage.castleStars=xp}catch{}
 const streak=rules.streaks?stats.chain:0
 if(!p.kind){gain=addEnergy(p.usedHint?rules.hintReward:rules.reward);stats.normal++}
 if(streak>=3)bonus=' · '+streak+' streak'
 if(costs.includes(xp))bonus+=' · Unlocked '+costumes[costs.indexOf(xp)]
 sync()
 }
 if(finalBoard)paintBoard(finalBoard);else if(current.fen){const pos=chessAt(current.fen);pos.play(ChessKit.parseUci(u));paintBoard(boardOf(pos))}
 else{const a=[...current.a];a[i]=a[selection];a[selection]='.';sharedBoard=a.join('')
 $('sq'+i).innerHTML=$('sq'+selection).innerHTML;$('sq'+selection).innerHTML=''}
 document.querySelector('.hintLine')?.remove()
 document.querySelectorAll('#board button').forEach(b=>b.classList.remove('sel','dot','hint'))
 msg.textContent='Correct! +'+gain+' energy'+bonus
 $('hintBtn').remove();$('backGame').className='gold'
 $('backGame').hidden=false
 if(p.kind==='boss'){dragonHit(!p.missed&&!p.usedHint);return}
 if(reviewing){
 msg.textContent='Solved!';if(reviewIndex+1<mistakes.length)action('Next retry',()=>{reviewIndex++;reviewCard()},'gold')
 else msg.textContent='All retries solved!'
 return
 }
 $('backGame').textContent='Back to climb';$('backGame').onclick=backToRace
 if(!p.kind&&(queue.length||!rules.unique)&&(!rules.cap||energy<rules.cap))action('Solve another',nextPuzzle,'gold')
 if(race)tx('sync',null,true)
}
const keyMap={KeyA:'l',KeyD:'r',ArrowLeft:'l',ArrowRight:'r',ArrowUp:'j',KeyW:'j',Space:'j'}
function press(k,on){if(!k)return;if(state==='game'&&on&&k==='j'&&!keys.j)buffer=.13;keys[k]=on}
addEventListener('keydown',e=>{
 if(e.code==='Escape'&&!e.repeat){
 if(state==='chess'){if(!replying)backToRace();return}
 if(race){if(state==='game')raceMenu();else if(['raceMenu','chess'].includes(state)){screen('game')};return}
 if(state==='game')pause();else if(['chess','pause'].includes(state))screen('game');else home();return
 }
 if(state!=='game')return
 if(e.code==='KeyE'&&!e.repeat){puzzle();return}
 if(keyMap[e.code]){e.preventDefault();if(!e.repeat)press(keyMap[e.code],true)}
})
addEventListener('keyup',e=>press(keyMap[e.code],false))
for(let b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.k,true);b.classList.add('down')}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{press(b.dataset.k,false);b.classList.remove('down')}
 b.oncontextmenu=e=>e.preventDefault()
}
function away(){keys={};if(!race&&state==='game')pause()}
addEventListener('blur',away);document.addEventListener('visibilitychange',()=>{if(document.hidden)away()})
let painted=-100,paintedState=""
function frame(ms){
 let dt=Math.max(0,(ms-last)/1000);last=ms
 if(race){raceFrame();if(race)samplePose(ms)}
 if(typeof guardianFrame==='function')guardianFrame(ms,dt)
 if(state==='watch')watchFrame(ms)
 if(state==='game'||state==='chess'&&!reviewing){
 if(state==='chess'&&!solved)detail.ms+=dt*1000
 timeLeft=Math.max(0,race?(race.finish-serverTime())/1000:timeLeft-dt)
 if(timeLeft<=0&&!(battle&&battle.hp===0))finish()
 if(state==='game'){
 toast-=dt;if(toast<=0&&$('notice').textContent)$('notice').textContent=''
 for(let left=Math.min(.15,dt);left>0&&state==='game';left-=1/120)step(Math.min(1/120,left))
 }
 sync()
 }
 if(state!==paintedState||(state==='game'&&ms-painted>=10)||(state==='home'&&ms-painted>=65)){
  painted=ms;paintedState=state
  if(run)draw(ms/1000);else if(state!=='count')cover(ms/1000)
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
