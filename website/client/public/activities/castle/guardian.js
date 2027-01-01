'use strict'
const nowGame=()=>race?serverTime():Date.now()
let introEnd=0,flySound=false,slow=0,lastWing=0,lastStory=-1,storyAt=0,windNoise
function primeSound(){
 if(muted||!window.AudioContext)return
 try{
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume().catch(()=>{})
 if(!windNoise){
 windNoise=audio.createBuffer(1,audio.sampleRate*.85|0,audio.sampleRate)
 const samples=windNoise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 }
 }catch{}
}
function rush(roar=false){
 if(muted||!audio||!windNoise)return
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),vol=audio.createGain(),t=audio.currentTime
 src.buffer=windNoise;filter.type='bandpass';filter.Q.value=roar?4:1.4
 filter.frequency.setValueAtTime(roar?330:1900,t);filter.frequency.exponentialRampToValueAtTime(roar?80:190,t+.78)
 vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(roar?.62:.26,t+.23);vol.gain.linearRampToValueAtTime(0,t+.8)
 src.connect(filter);filter.connect(vol);vol.connect(audio.destination);src.start()
}
function prepareRace(){
 if(!race||prepared?.code===race.code&&prepared.seed===race.seed)return
 const prev=rules,old=roll
 rules=race.config.rules;roll=rng(race.seed)
 try{prepared={code:race.code,seed:race.seed,path:course()}}finally{rules=prev;roll=old}
 warmArt()
}
function warmArt(){
 lastStory=-1;slow=0;warmMeadow()
 if(typeof Image!=='undefined')for(const colour of 'wb')for(const piece of 'KQRBNP'){
 const img=new Image();img.src='pieces/'+colour+piece.toLowerCase()+'.svg';img.decode?.().catch(()=>{})
 }
 sprites()
}
function intro(end,r){
 introEnd=end;flySound=false;lastWing=0
 roomBox(r.boss?'Up to the Castle!':'Get ready!',(r.boss?'<canvas id="flight" width="200" height="84" aria-label="The guardian flies towards the castle"></canvas><p id="taunt">A shadow passes overhead…</p>':'')+'<div id="count"></div><p>Double jump with two taps · Solve to recharge</p>')
 state='count';$('count').textContent=Math.max(1,Math.ceil((end-nowGame())/1000))
 if(r.boss)paintIntro(end-nowGame())
}
function soloIntro(){
 warmArt()
 if(!soloRules.boss){start();return}
 intro(Date.now()+5000,soloRules)
 action('Skip intro',start)
}
function story(i){
 if(i<=lastStory||![30,50,70,85].includes(i))return
 lastStory=i;storyAt=clockTime
 if(i===50)rush(true)
}
function skyDragon(t){
 const age=clockTime-storyAt
 if(lastStory===30&&age<4)drawBeast(g,W*(1.12-age*.32),H*.23,0.52,t,1,'shadow')
 if(level>=70&&level<85)for(let j=0;j<9;j++){
 const a=(t*.32+j/9)%1;blob(W*.77+Math.sin(a*6)*7,H*(.32-a*.23),3+a*6,'#50385655',4)
 }
 if(level>=85&&level<95)drawBeast(g,W*(.55+.27*Math.sin(t)),H*.22+7*Math.cos(t*2),.72,t,1,'fly',Math.cos(t)>0)
}
function battleWire(){return {hp:battle.hp,index:battle.index,errors:battle.errors,deadline:battle.deadline,duel:stats.duel}}
function beginBattle(me){
 const pack=dragonDeck,order=Array.from(pack.keys())
 const old=me?.duel
 stats.duel={start:old?.start||nowGame(),clean:old?.clean||0,ms:0,dirty:!!old?.dirty||!!me?.battle?.errors}
  battle={hp:me?.hp??rules.hearts,index:me?.battle?.index??0,errors:me?.battle?.errors??0,pack,order,deadline:me?.battle?.deadline||0,fx:'idle',stamp:0}
 rush(true);bossCard(true)
}
function bossCard(resume=false){
 const b=battle,index=b.order[b.index%b.order.length],q=b.pack[index]
 if(!resume||!b.deadline)b.deadline=rules.seconds?nowGame()+rules.seconds*1000:0
 replying=false;b.fx='idle';b.advance=0
 pendingPuzzle={kind:'boss',card:q.fen?makeCard(q):q,index:playingPack?index:bank.indexOf(q),tries:0,hint:0}
 screen('chess');nextPuzzle()
 if(b.index>=b.order.length)$('challengeText').textContent='Reserve complete · Review round'
 else $('challengeText').textContent='Puzzle '+(b.index+1)+' of '+b.order.length+' · Solve the full line'
 if(race)tx('sync',null,true)
}
function battlePanel(side,back){
 box.classList.add('duel')
 const boardSide=document.createElement('section');boardSide.className='battleBoard'
 boardSide.append(...box.children)
 box.append(boardSide)
 box.insertAdjacentHTML('beforeend','<aside id="den"><div class="bossTitle">CASTLE GUARDIAN</div><canvas id="beast" width="200" height="84" aria-label="Dragon guarding the castle"></canvas><div id="hp" role="status"></div><div id="hpBar"><i></i></div><div id="fightClock"></div><div id="challengeText">Solve the full line to strike!</div></aside>')
 $('feedback').textContent=side+' to move'
 back.textContent=race?(race.host?'End race':'Leave race'):'Exit climb'
 back.onclick=()=>{if(window.confirm(back.textContent+'?')){if(race)tx(race.host?'stop':'leave');else home()}}
 paintHealth();paintBattle(performance.now()/1000)
}
function paintHealth(){
 const n=battle.hp
 $('hp').textContent='♥'.repeat(n)+'♡'.repeat(rules.hearts-n)+'  '+n+'/'+rules.hearts
 $('hpBar').firstChild.style.width=100*n/rules.hearts+'%'
}
function reactDragon(fx){
 battle.fx=fx;battle.stamp=performance.now()/1000
 if(fx==='charge')$('challengeText').textContent='Good move! Keep going.'
}
function dragonMiss(){
 stats.duel.dirty=true
 const b=battle
 reactDragon('fire');b.errors++
 let message='Try another move.'
 if(b.errors>=3){
 if(rules.regen&&b.hp<rules.hearts){b.hp++;message='The dragon healed one heart!';paintHealth()}
 b.errors=0
 }
 $('feedback').textContent=message
 $('challengeText').textContent=rules.regen?'Wrong moves in a row · '+b.errors+'/3':'Look for a stronger move.'
 if(race)tx('sync',null,true)
}
function dragonHit(clean){
 const d=stats.duel
 if(clean&&!d.dirty&&battle.index<battle.order.length)d.clean++
 d.dirty=false;d.ms=Math.max(0,nowGame()-d.start)
 const b=battle;b.hp--;b.errors=0;b.deadline=0;b.index++
 paintHealth();reactDragon('hit')
 $('backGame').hidden=true
 $('challengeText').textContent=b.hp?'Direct hit!':'Castle conquered!'
 $('feedback').textContent=b.hp?'One heart down!':'The gates are open!'
 b.advance=nowGame()+(b.hp?920:1690)
 if(!b.hp){peak=100;stats.victory=battleWire();note(1175,.45)}
 if(race)tx('sync',null,true)
}
function battleExpired(){
 const b=battle
 if(!b.deadline||nowGame()<b.deadline)return false
 if(!pendingPuzzle.missed)mistakes.push(pendingPuzzle.origin)
 stats.chain=0;stats.wrong++;detail.missed.push(pendingPuzzle.index)
 stats.duel.dirty=false;b.index++;b.errors=0;bossCard()
 $('challengeText').textContent='Time! New puzzle · no heart lost'
 return true
}
function guardianFrame(ms,dt){
 if(state==='count'){
 const left=introEnd-nowGame()
 if(!race&&left<=0){start();return}
 if(!race&&$('count').textContent!==String(Math.ceil(left/1000)))$('count').textContent=Math.ceil(left/1000)
 if(dt>.055)slow++
 if($('flight')&&left>0&&ms-lastWing>(slow>3?110:42)){lastWing=ms;paintIntro(left)}
 }
 if(!battle||state!=='chess'||reviewing)return
 const b=battle
 if(b.advance&&nowGame()>=b.advance){
 if(!b.hp){finish();return}
 bossCard();return
 }
 if(!solved&&battleExpired())return
 if(ms-lastWing>60){lastWing=ms;paintBattle(ms/1000)}
}
// Paint three frames of original pixel art once for the whole race.
const dragons=[]
function sprites(){
 if(dragons.length)return
 for(const wing of [0,7,15]){
 const c=document.createElement('canvas');c.width=84;c.height=58
 const a=c.getContext('2d'),ink='#180f38',plum='#582052',red='#c83151',rose='#ff5850',sun='#ffbf53',light='#fff6ad'
 const r=(x,y,w,h,color)=>{a.fillStyle=color;a.fillRect(x,y,w,h)}
 function poly(color,...p){
 a.fillStyle=color
 for(let y=Math.min(...p.map(q=>q[1]));y<Math.max(...p.map(q=>q[1]));y++){
 const v=[]
 p.forEach(([x1,y1],j)=>{const [x2,y2]=p[(j+1)%p.length]
 if((y1>y)!==(y2>y))v.push(Math.round(x1+(x2-x1)*(y-y1)/(y2-y1)))})
 v.sort((x,y)=>x-y);for(let j=0;j<v.length;j+=2)a.fillRect(v[j],y,v[j+1]-v[j],1)
 }
 }
 for(let j=0;j<2;j++){
 const x=40+j*8,y=wing+3+j*2
 poly(ink,[x-7,34],[x-4,y+7],[x+4,y-2],[x+28,y+1],[x+17,y+7],[x+23,y+23],[x+11,y+17],[x+7,y+26],[x+2,y+19],[x-3,39])
 poly(j?plum:'#391949',[x-5,32],[x-2,y+7],[x+5,y],[x+21,y+2],[x+14,y+6],[x+20,y+19],[x+11,y+14],[x+7,y+22],[x+2,y+15])
 poly(red,[x-5,32],[x-2,y+7],[x+5,y],[x+21,y+2],[x+5,y+4],[x+11,y+15],[x+2,y+6])
 poly(rose,[x-4,y+11],[x+5,y],[x+19,y+2],[x+5,y+2])
 }
 poly(ink,[45,35],[62,40],[72,36],[76,28],[81,35],[76,46],[63,50],[47,48])
 poly(red,[49,38],[64,43],[74,37],[76,32],[78,36],[74,43],[65,48],[49,47])
 for(let j=0;j<5;j++)poly(sun,[36+j*5,34+j],[37+j*5,24+j*2],[30+j*5,31+j])
 poly(ink,[18,24],[30,16],[42,33],[53,32],[64,42],[59,52],[31,52],[20,43])
 poly(red,[20,24],[30,20],[40,35],[53,34],[60,43],[56,50],[30,49],[22,42])
 poly(rose,[26,24],[31,23],[39,36],[53,34],[57,39],[35,40])
 poly(sun,[22,26],[28,29],[30,40],[45,50],[31,50],[22,42])
 for(let i=0;i<3;i++)r(23+i,35+i*4,7+i*2,1,'#cd633e')
 for(const x of [34,52]){
 r(x,43,8,12,ink);r(x-4,50,10,5,ink);r(x+1,42,6,10,plum);r(x-2,50,6,3,red)
 for(let i=0;i<2;i++)r(x-3+i*4,52,3,2,light)
 }
 poly(ink,[11,18],[12,8],[22,15],[36,5],[32,17],[42,14],[32,27],[23,34],[4,34],[1,24],[10,22])
 poly(sun,[13,18],[14,12],[20,18],[34,9],[27,19])
 poly(rose,[11,23],[15,16],[28,17],[25,22],[37,17],[29,27],[22,32],[6,32],[4,25])
 r(4,27,21,4,ink);r(6,25,3,2,ink);r(8,28,2,3,light);r(18,28,2,2,light)
 r(14,19,10,6,plum);r(15,21,7,4,light);r(16,21,2,4,ink)
 poly(ink,[12,17],[24,19],[15,22]);r(7,23,6,1,sun)
 dragons.push(c)
 }
}
function drawBeast(a,x,y,s,t,hp,fx,mirror=false){
 sprites();const still=reducedMotion?.matches
 const frame=still?1:Math.round(1+Math.sin(t*(fx==='fly'||fx==='shadow'?11:3)))
 a.save();a.translate(Math.round(x),Math.round(y+(still?0:Math.sin(t*3)*1.5)));a.scale(mirror?-s:s,s)
 a.imageSmoothingEnabled=false
 if(fx==='shadow'){a.filter='brightness(0.16)';a.globalAlpha=.55}
 a.drawImage(dragons[frame],-42,-29)
 if(hp<=.34&&fx!=='shadow'){a.fillStyle='#ff7320';a.fillRect(-27,-8,6,3)}
 a.restore()
}
function night(a,open=0){
 const r=(x,y,w,h,c)=>{a.fillStyle=c;a.fillRect(Math.floor(x),Math.floor(y),w,h)}
 for(let i=0;i<7;i++)r(0,i*12,200,12,['#121038','#1b1648','#291a57','#382063','#583173','#9b4370','#e87962'][i])
 for(let i=0;i<54;i++)r(i*47%200,i*i*13%55,1,1,'#ffecb7')
 for(let y=-13;y<=13;y++){const x=Math.round(Math.sqrt(169-y*y));r(39-x,23+y,x*2,1,'#ffda90')}
 for(let x=0;x<200;x+=2){const h=Math.floor(11+Math.cos(x/9)*7+Math.sin(x/4)*3);r(x,69-h,2,h+8,'#332056')}
 for(const x of [12,52,155,182]){
 r(x,39,12,32,'#201c45');r(x-2,38,16,4,'#514073')
 for(let i=0;i<3;i++)r(x-2+i*6,34,4,5,'#514073')
 for(let i=0;i<2;i++)r(x+5,45+i*10,2,5,'#ffbd61')
 }
 r(0,70,200,14,'#161635');r(0,69,200,2,'#a17398')
 for(let i=0;i<12;i++)r(17*i,73,15,2,'#3c2e56')
 if(open){
 r(82,29,36,41,'#171333');r(78,27,44,6,'#705090');r(87,37,26,33,'#ffdf7c')
 const w=Math.ceil(13*(1-open));r(87,37,w,33,'#79385b');r(113-w,37,w,33,'#79385b')
 }
}
function paintIntro(left){
 const a=$('flight').getContext('2d'),t=5-left/1000,still=reducedMotion?.matches||slow>6
 night(a)
 if(t>=.6&&!flySound){flySound=true;if(t<2.3)rush()}
 const p=Math.max(0,Math.min(1,(t-.55)/2.65))
 a.fillStyle='#0e0a29';a.fillRect(195-165*Math.min(1,(t+1)/2.5),75,42,3)
 if(still)drawBeast(a,106,40,1,0,1,'fly')
 else if(t>=.5&&p<1)drawBeast(a,218-p*190,48-70*p*p,1.23-p*.84,t,1,'fly')
 else if(t<.5)drawBeast(a,144-80*t,44,.85,t,1,'shadow')
 const line=t<.5?'A shadow passes overhead…':t<2.7?'“I’ll be waiting at the top!”':'Reach 95% to face the dragon!'
 if($('taunt').textContent!==line)$('taunt').textContent=line
}
function paintBattle(t){
 const a=$('beast').getContext('2d'),b=battle,d=t-b.stamp,still=reducedMotion?.matches
 const hit=b.fx==='hit'&&d<.58,fire=b.fx==='fire'&&d<.65,charge=b.fx==='charge'&&d<.6
 night(a,!b.hp?Math.max(.01,Math.min(1,(d-.45)*1.6)):0)
 if(b.hp||d<.85){
 const shake=hit&&!still?Math.sin(d*55)*4:0
 drawBeast(a,119+shake,43+(b.hp?0:Math.floor(d*37)),1,t,b.hp/rules.hearts,'idle')
 }
 const r=(x,y,w,h,c)=>{a.fillStyle=c;a.fillRect(Math.round(x),Math.round(y),w,h)}
 const prev=ctx
 ctx=a
 const kx=!b.hp?38+Math.min(61,Math.max(0,Math.round(90*(d-.8)))):hit&&!still?38+Math.round(39*Math.sin(d*5.4)):38
 knight(kx,70,1,1,0,false,suit);ctx=prev
 for(let i=0;i<13;i++)r(kx+9+i,64-i,2,3,charge?'#57faff':'#ecfbff')
 r(kx+7,61,8,2,'#ffc43b')
 if(fire)for(let i=0;i<26;i++)r(82-i*2,40+Math.sin(i+t*24)*2,4,2+i*.26,i%2?'#ff5d34':'#ffe362')
 if(hit||charge)for(let i=0;i<30;i++)r((hit?97:34)+i,62-i*1.4,3,4,i%3?'#fffde8':'#56ffef')
 if(!b.hp&&d>.65)for(let i=0;i<21;i++)r((i*47)%200,(t*61+i*13)%75,2,3,i%2?'#ffdf69':'#6dfbda')
 const label=!b.hp?'Victory!':b.deadline?'Puzzle · '+Math.max(0,Math.ceil((b.deadline-nowGame())/1000))+'s':b.advance?'Next puzzle…':'No puzzle timer'
 if($('fightClock').textContent!==label)$('fightClock').textContent=label
}
