import {Run,reach,danger,rank,file,sq,names,lengthOf,speed} from './engine.mjs'
const lessons={K:'Move one square in any direction.',B:'Follow a diagonal on your colour.',N:'Jump two squares and one across.',R:'Move along a rank or file.',Q:'Move straight or diagonally.'}
const $=s=>document.getElementById(s),canvas=$('scene'),c=canvas.getContext('2d',{alpha:false}),art={},tau=2*Math.PI
let clean=0,moves=0,lastGuard='',grace=0,paintedAt=-100
const explains={K:'Kings attack the squares next to them.',P:'Pawns guard the two forward diagonals.',N:'A knight jumps two squares and one across.',B:'Look along the open diagonal.',R:'Check the entire open rank or file.',Q:'Queens attack straight and diagonally.'}
const sprites=new Map()
function sprite(code){
 if(sprites.has(code))return sprites.get(code)
 const b=document.createElement('canvas');b.width=b.height=108
 const a=b.getContext('2d')
 a.shadowColor=code[0]==='w'?'#18645c':'#fff4dd';a.shadowBlur=5
 a.drawImage(art[code],6,6,96,96)
 sprites.set(code,b);return b
}
let piece='K',level=0,men,pos,options,targets,beam,focus=-1,state='menu',scroll,clock=0,last=0,captures=0,quiet=false,audio,until=0,toast='',effect,slide,back,tip='',previous='',enemySlide
const clan=['#ffb164','#cf94fb','#ff8782','#61e6cb','#a3dcff','#ffc95c']
const load=[]
for(const k of ['w','b'])for(const t of Object.keys(names)){
 const img=art[k+t]=new Image();img.src='../up-to-the-castle/pieces/'+k+t.toLowerCase()+'.svg';load.push(img.decode())
}
function sound(f){
 if(quiet)return
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()
 const o=audio.createOscillator(),g=audio.createGain(),a=audio.currentTime
 o.type='sine';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*1.5,a+.12)
 g.gain.setValueAtTime(.075,a);g.gain.exponentialRampToValueAtTime(.0001,a+.17)
 o.connect(g).connect(audio.destination);o.start();o.stop(a+.18)}catch{}
}
function poly(ctx,points,col){
 ctx.fillStyle=col;ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.closePath();ctx.fill()
}
function orb(ctx,x,y,r,col,h=r){ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,r,h,0,0,tau);ctx.fill()}
function landscape(){
 back=document.createElement('canvas');back.width=600;back.height=780
 const a=back.getContext('2d'),glow=clan[level%6],g=a.createLinearGradient(0,0,0,550)
 g.addColorStop(0,'#131736');g.addColorStop(.18,['#a84b67','#62448e','#934770','#176579','#416da5','#8f4354'][level%6]);g.addColorStop(.32,glow);g.addColorStop(.48,'#273857');g.addColorStop(1,'#071624');a.fillStyle=g;a.fillRect(0,0,600,780)
 for(let j=0;j<88;j++)orb(a,(j*103)%600,(j*j*19)%120,j%4===0?1.5:.75,'#fff1cbad')
 for(let r=115;r>55;r-=15)orb(a,300,119,r,glow+'25')
 orb(a,300,119,56,'#ffefbc')
 for(let j=0;j<3;j++){
 const v=[[0,520]]
 for(let x=0;x<=600;x+=10)v.push([x,148+26*j-65*Math.abs(300-x)/300+18*Math.sin(x*.03+j*2)+6*Math.sin(x*.16)])
 poly(a,[...v,[600,520]],['#55416499','#292a4ccd','#12243e'][j])
 }
 for(const x of [242,267,300,333,358]){
 const y=x===300?84:Math.abs(x-300)<40?108:130
 a.fillStyle='#14213b';a.fillRect(x-11,y,22,180-y)
 poly(a,[[x-16,y],[x,y-29],[x+16,y]],'#101b36')
 a.fillStyle=glow;a.fillRect(x-2,y+6,4,9);a.fillRect(x-2,y+23,4,7)
 if(x===300){a.fillRect(x,34,2,24);poly(a,[[x,34],[x+30,40],[x,47]],glow)}
 }
 for(let i=0;i<2;i++)for(let j=0;j<20;j++){
 const x=i?599-j*7:j*7,y=192+j*.8+22*Math.sin(j*5)
 for(let k=0;k<4;k++)poly(a,[[x,y+k*15],[x-15-k*5,y+36+k*18],[x+15+k*5,y+36+k*18]],'#0b1930')
 }
}
const span=10
function point(x,y){
 const s=Math.min(1,Math.max(0,(y-scroll)/span))
 return [300+(x-4)*73*(1-.62*s*s),780-609*(1.52*s-.52*s*s)]
}
function center(i){return point(file(i)+.5,rank(i)+.5)}
function cell(i,col){
 let x=file(i),y=rank(i)
 poly(c,[point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1)],col)
}
function visible(i){const v=rank(i)+.5-scroll;return v>.12&&v<span-.32}
function update(){
 pos=run.pos;level=run.level;men=run.men;scroll=run.scroll;captures=run.captures
 options=new Map();targets=new Map()
 for(let r=Math.max(0,rank(pos)-7);r<=rank(pos)+11;r++)for(let x=0;x<8;x++){
 const i=sq(x,r),guard=danger(i,men)
 if(guard>=0)targets.set(i,guard)
 if(men.get(i)!=='K'&&reach(piece,pos,i,men)&&(level%8!==7||r<=run.end))options.set(i,guard)
 }
}
function draw(){
 c.drawImage(back,0,0)
 if(background&&clock-background.changed<1){c.globalAlpha=1-(clock-background.changed);c.drawImage(background,0,0);c.globalAlpha=1}
 for(let i=0;i<30;i++)orb(c,(i*47+Math.sin(i+clock)*9)%600,770-((i*83+clock*23)%620),1.7,'#ffd785bb')
 const mode=+$('assist').value,hints=mode===0
 for(let y=Math.floor(scroll);y<scroll+span;y++)for(let x=0;x<8;x++){
 const i=sq(x,y),odd=(x+y)%2!==0
 cellAt(x,y,odd?'#507986':'#f5ddb0')
 if(y<0||(level%8===7&&y>run.end))cellAt(x,y,'#081933aa')
 if(y===run.end||y===run.start&&y>0)cellAt(x,y,odd?'#cc8437':'#ffcd70')
 if(y>=0&&targets.has(i)&&hints)cell(i,odd?'#b13d59cf':'#f08070dd')
 if(mode<2&&y>=0&&options.has(i)&&(!hints||options.get(i)===-1)&&visible(i)){
 const [u,v]=center(i),r=(point(x+1,y+.5)[0]-u)*.2
 if(men.has(i))cell(i,hints?'#38e3becc':'#62a2edcc')
 else{orb(c,u,v,r+1.8,'#0c4349');orb(c,u,v,r,hints?'#74ffe0':'#a4ccff')}
 }
 if(y>=0&&i===pos)cell(i,'#3ff3c5')
 if(y>=0&&visible(i)&&i===focus)cell(i,'#ffb33196')
 }
 if(beam&&clock<beam.until){
 cell(beam.to,'#f94952');c.strokeStyle='#ffcf8c';c.lineWidth=4;c.setLineDash([8,5]);c.beginPath();const [u,v]=center(beam.from),[a,b]=center(beam.to)
 c.moveTo(u,v)
 if(beam.kind==='N'){
   const turn=Math.abs(file(beam.from)-file(beam.to))===2?sq(file(beam.to),rank(beam.from)):sq(file(beam.from),rank(beam.to))
   c.lineTo(...center(turn))
 }
 c.lineTo(a,b);c.stroke();c.setLineDash([])
 }
 for(let y=Math.floor(scroll+span);y>=Math.max(0,Math.floor(scroll));y--){
 for(let x=0;x<8;x++){
 const i=sq(x,y)
 if(enemySlide&&(clock-enemySlide.t)*animScale<.27&&enemySlide.moves.some(m=>m.to===i))continue
 if(!men.has(i)||y+.5-scroll>span)continue
 paint('b'+men.get(i),x+.5,y+.5,false,0,run.hunters.some(h=>h.at===i))
 }}
 if(enemySlide&&(clock-enemySlide.t)*animScale<.27){
 const f=Math.max(0,((clock-enemySlide.t)*animScale-.08)/.19)
 for(const {from,to,kind,hunter} of enemySlide.moves)
 paint('b'+kind,.5+file(from)*(1-f)+file(to)*f,.5+rank(from)*(1-f)+rank(to)*f,false,Math.sin(f*Math.PI)*9,hunter)
 }
 let f=slide?Math.min(1,(clock-slide.t)*animScale/.115):1
 if(f<1)paint('w'+piece,.5+file(slide.from)*(1-f)+file(pos)*f,.5+rank(slide.from)*(1-f)+rank(pos)*f,true,Math.sin(Math.PI*f)*16)
 else paint('w'+piece,file(pos)+.5,rank(pos)+.5,true)
 if(effect&&clock-effect.t<.45){let a=(clock-effect.t)*2.22,[x,y]=center(pos);for(let k=0;k<12;k++)orb(c,x+Math.cos(k*tau/12)*a*62,y+Math.sin(k*tau/12)*a*62,4*(1-a),'#fff58c')}
 const fade=c.createLinearGradient(0,700,0,780);fade.addColorStop(0,'#10253a00');fade.addColorStop(1,rank(pos)-scroll<.9?'#e23857eb':'#10253ad6');c.fillStyle=fade;c.fillRect(0,700,600,80)
}
function cellAt(x,y,color){poly(c,[point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1)],color)}
function paint(code,x,y,white,jump=0,hunter=false){
 const [u,v]=point(x,y),w=(point(x+.5,y)[0]-u)*1.86
 if(v>=779||!art[code].naturalWidth)return
 orb(c,u,v+w*.16,w*.43,'#0a162995',w*.13)
 if(hunter){
 c.beginPath();c.ellipse(u,v+w*.16,w*.49,w*.19,0,0,tau);c.strokeStyle='#69142d';c.lineWidth=6;c.stroke();c.strokeStyle='#ff5b56';c.lineWidth=3;c.stroke()
 }
 c.drawImage(sprite(code),u-w*.5625,v-w*.8025-jump,w*1.125,w*1.125)
 if(white)poly(c,[[u-9,v+w*.33],[u+9,v+w*.33],[u,v+w*.47]],'#023e48')
}
function pick(e){
 const r=canvas.getBoundingClientRect(),x=600*(e.clientX-r.left)/r.width,y=780*(e.clientY-r.top)/r.height
 if(y<171||y>=780)return -1
 const s=(1.52-Math.sqrt(Math.max(0,1.52**2-2.08*(780-y)/609)))/1.04
 const a=Math.floor(4+(x-300)/(73*(1-.62*s*s))),b=Math.floor(scroll+s*span)
 return a<0||a>7||b<0?-1:sq(a,b)
}
canvas.onpointerdown=e=>{if(state==='play'&&e.isPrimary&&e.button===0){e.preventDefault();focus=-1;attempt(pick(e))}}
canvas.onpointermove=e=>{if(state==='play'&&e.pointerType==='mouse')focus=pick(e)}
canvas.onpointerleave=()=>focus=-1
document.addEventListener('keydown',e=>{
 if($('table').open)return

 if(state==='panel'&&e.key==='Escape'){e.preventDefault();$('dismiss').click();return}
 if(state!=='play')return
 if(e.target.tagName==='BUTTON'&&['Enter',' '].includes(e.key))return
 const k=e.key.toLowerCase()
 if(k==='escape'||k===' '){e.preventDefault();pause();return}
 if(k==='enter'&&focus>=0){e.preventDefault();attempt(focus);return}
 const dir={arrowup:[0,1],arrowdown:[0,-1],arrowleft:[-1,0],arrowright:[1,0],q:[-1,1],e:[1,1],z:[-1,-1],c:[1,-1]}[k]
 if(!dir)return
 e.preventDefault()
 const from=piece==='K'||focus<0?pos:focus,x=file(from)+dir[0],y=rank(from)+dir[1]
 if(x<0||x>7||y<0)return
 if(piece==='K')attempt(sq(x,y));else focus=sq(x,y)
})
const zones=['Saffron Bay','Violet Ridge','Lantern Cliffs','Emerald Reach','Frost Peak','Copper Keep','Ivory Gate','Crown Summit','The Awakening','Shadow Twin','Twin Shadows','Silent Spires','Rookwatch','Royal Guard','Last Stand','Midnight Throne']
const tips=['Watch the pawn diagonals.','Follow each bishop’s diagonal.','Count two and one for knight attacks.','Check the way out before you capture.','A queen sees straight and diagonal lines.','Try changing direction early.','Look for a narrow opening.','Reach the gold rank to finish Chapter 1.','Pawns can move after you.','A hunter moves just like you. Watch its red ring.','Two hunters can close an exit together.','Check the diagonal behind the knights.','Look beyond the rook’s file.','Plan an exit before taking a hunter.','Keep a second escape route.','Eight hunters. Reach the gold rank to open the gates.']
const zone=()=>zones[level]
let run,checkpoint,practice,log,session,alias,pace,lock=0,report,serial=0,background,lastSaved=0
const api=''
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const memory=new Map()
const bonus=()=>Number($('tempo').value)
const selection=()=>$('course').value==='forever'?$('variant').value:$('course').value
function storageKey(k){
 const group=['unlock','lastStage'].includes(k)?'shared':k==='boosts'?'speed'+bonus():[$('assist').value,bonus(),selection()].join('-')
 return 'great-escape-v5-'+group+'-'+k
}
function read(k,def){
 const key=storageKey(k)
 if(memory.has(key))return memory.get(key)
 try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}
}
function save(k,v){
 const key=storageKey(k);memory.set(key,v)
 try{localStorage.setItem(key,JSON.stringify(v))}catch{$('privacy').textContent='Storage unavailable. Progress lasts until this page closes.'}
}
function unlock(n){
 if(n>read('unlock',0))save('unlock',n)
 const choices=$('course').options
 for(const [i,label] of [[1,'The Awakening'],[2,'Run Forever']]){
 choices[i].disabled=read('unlock',0)<i
 choices[i].textContent=label+(choices[i].disabled?' · Locked':'')
 }
}
function refresh(){
 unlock(0)
 const endless=$('course').value==='forever'
 $('variants').hidden=!endless
 $('play').textContent=endless?'Run Forever →':$('course').value==='chapter'?'Enter The Awakening →':'Start escape →'
 $('unlock').textContent=endless?['Alternate between the maze and the hunt.','Keep escaping through fresh mazes.','Keep running from the hunters.'][$('variant').selectedIndex]:['Finish Chapter 1 to unlock The Awakening.','Finish The Awakening to unlock Run Forever.','Both chapters and Run Forever are unlocked.'][read('unlock',0)]
 record()
}
$('course').onchange=$('variant').onchange=refresh
$('tempo').onchange=()=>{overrides=read('boosts',{});refresh()}
function record(){
 const stats=read('stats',{})
 $('record').textContent=stats.level?'Best · '+read('best',0).toLocaleString()+' pts · L'+stats.level+'\n'+stats.distance+' ranks · '+stats.taken+' captures':'Best uninterrupted run · 0'
}
function say(s,d=1.8){toast=s;until=clock+d}
function hud(){
 const n=run.high-run.start,len=run.end-run.start
 $('progress').parentElement.setAttribute('aria-valuemax',len)
 $('progress').parentElement.setAttribute('aria-valuenow',n)
 $('progress').style.width=100*n/len+'%'
 $('taken').textContent=captures+' taken'
 $('rows').textContent=run.score.toLocaleString()+' pts'

 $('chapter').textContent=(practice?'Practice · ':run.loop?'∞ ':'')+stageName(level)+(level>8?' · '+run.hunters.filter(h=>h.at>=0).length+' hunting':'')
 $('topic').textContent=level>=8?'The Awakening':names[piece]+' escape'
 tip=tips[level]||'Predict their reply. Keep a second way out.'
 $('tip').textContent=tip+' '+lessons[piece]
}
function screen(s){
 state=s;$('setup').hidden=s!=='menu';$('flight').hidden=s==='menu'
 document.body.classList.toggle('active',s!=='menu')
 $('panel').hidden=s!=='panel';$('notice').textContent=''
 if(s==='play'){canvas.focus({preventScroll:true});window.scrollTo(0,0)}
}
function dialog(type,title,msg,action,fn,credits=false){
 $('forever').hidden=true;screen('panel');$('dismiss').onclick=()=>{if(type==='Paused')screen('play');else if(type.startsWith('Chapter 1 complete'))finish('',true);else home()};$('label').textContent=type;$('result').textContent=title;$('message').textContent=msg
 $('stats').textContent='';$('results').hidden=$('credit').hidden=true
 $('thanks').hidden=!credits;$('primary').textContent=action;$('primary').onclick=fn
 $('menu').hidden=type==='Field guide'||type==='Credits'
 $('menu').textContent='Back to start';$('panel').scrollTop=0
}
function reset(){
 background=effect=slide=beam=enemySlide=null;focus=-1;readyUntil=lock=until=0;lastGuard=''
 update();landscape();hud();draw()
}
function home(){
 serial++;finished=testing=false;screen('menu');$('menu').onclick=home;practice=false;run=new Run(piece,398);reset();refresh()
 $('rule').textContent=lessons[piece]
 for(const b of $('pieces').children)b.setAttribute('aria-pressed',b.dataset.t===piece)
}
const copy=r=>Object.assign(Object.create(Run.prototype),r,{men:new Map(r.men),line:[...r.line],hunters:r.hunters.map(h=>({...h}))})
async function request(path,data){
 const res=await fetch(api+path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(4200)})
 if(!res.ok)throw Error('offline')
 return res.json()
}
async function start(){
 const id=++serial
 pace=1;practice=testing=finished=false;log=[];session=null
 alias=$('nick').value.replace(/[^a-zA-Z0-9_]/g,'').slice(0,16)
 if(api&&alias.length>=3&&!practice&&selection()==='story'&&bonus()===0){
 $('play').disabled=true
 try{session=await request('/start',{piece,mode:+$('assist').value})}catch{}
 $('play').disabled=false
 }
 if(id!==serial)return
 const course=selection()
 run=new Run(piece,session?.seed??random(),course==='chapter'?8:0,bonus(),['mix','escape','hunt'].includes(course)?course:'')
 checkpoint=copy(run);reset();readyUntil=clock+1;screen('play')
 say(stageName(level)+' · '+rateText(run.speed));sound(440)
}
function retry(){
 $('menu').onclick=home
 practice=true;session=null;run=copy(checkpoint);run.scroll=rank(run.pos)-2.45;run.follow=0;run.speed=testing?rateFor(level):base(level)
 reset();readyUntil=clock+1.2;screen('play');say('Checkpoint practice')
}
function pause(){
 if(state!=='play')return
 dialog('Paused',zone(),tip+' '+lessons[piece],'Resume',()=>screen('play'))
}
function badges(){
 if(run.loop)return []
 return [[1,'First Escape'],[5,'Untouchable'],[8,'Escape Artist'],[9,'The Hunted'],[16,'Grandmaster Escape']].filter(([n])=>level+Number(finished)>=n&&!practice).map(x=>x[1])
}
function finish(reason,won=false){
 const r=report={alias:alias||'Guest',score:run.score,level:run.loop?run.sections+1:level+1-(won&&!finished?1:0),piece,captures,at:Date.now(),distance:run.high,practice}
 if(!practice&&r.score){
 const previous=read('stats',{});save('stats',{level:Math.max(r.level,previous.level||0),distance:Math.max(r.distance,previous.distance||0),taken:Math.max(r.captures,previous.taken||0)})
 save('best',Math.max(read('best',0),r.score))
 save('local',[r,...read('local',[])].sort((a,b)=>b.score-a.score).slice(0,200))
 }
 const title=finished?'The Great Escape':won?'You made it!':captures?'Nice catch!':run.high>=5?'Great moves!':'Good try!'
 const msg=finished&&!testing?'You unlocked Run Forever! Ready for a real game?':finished?(practice?'You made it past eight hunters! Ready for a real game?':'You escaped all 16 stages! Try your next move on Lichess.'):reason==='Attacked'?lastGuard+' Try spotting that in a real game.':won?'You reached the castle! Ready for a real game?':captures?'You spotted a safe capture. Can you find one in a real game?':run.high>=5?'You found a way past the traps. Try those moves on Lichess!':'Before you move, look for danger. Ready to try a real game?'
 dialog((practice?'Practice · ':'')+'Level '+r.level+' · '+(finished?'Castle reached':won?'Chapter 1 complete':reason==='Attacked'?'Attacked square':reason==='No safe squares left'?'Path blocked':'Tide caught up'),title,msg,won?'New adventure':'Practise from checkpoint',won?home:retry)
 for(const [num,label] of [[r.score,'Points'],[captures,'Captures'],[read('best',0),'Best']]){
 const tile=document.createElement('div'),value=document.createElement('strong')
 value.textContent=num.toLocaleString();tile.append(value,label);$('stats').append(tile)
 }
 if(badges().length){const badge=document.createElement('small');badge.textContent=badges().at(-1);$('stats').append(badge)}
 $('results').hidden=$('credit').hidden=false
 $('forever').hidden=!finished||testing
 $('forever').onclick=()=>{home();$('course').value='forever';$('variant').value='mix';refresh();start()}
 $('menu').textContent=won?'Change piece':'Restart adventure'
 $('menu').onclick=()=>{home();if(!won)start()}
 $('submit').hidden=!session||practice||!run.score||log.length>5000
 $('submit').disabled=false;$('submit').textContent='Post publicly as '+r.alias
 $('status').textContent=''
 $('submit').onclick=async()=>{
 $('submit').disabled=true
 try{
 const res=await request('/finish',{id:session.id,alias,log,completed:won})
 r.place=res.rank
 if(report===r){$('status').textContent='Worldwide rank #'+r.place;$('submit').hidden=true}
 }catch{if(report===r){$('status').textContent='Saved here. Global submission unavailable.';$('submit').disabled=false}}
 }
 sound(won?780:130)
}
function attempt(i){
 if(state!=='play'||clock<lock||!Number.isInteger(i)||i<0||!visible(i)||i===pos)return
 if(men.get(i)==='K'){say('Kings cannot be captured. Find another square.');return}
 if(!options.has(i)){say(lessons[piece]);return}
 const d=options.get(i)
 if(d!==-1){
 lastGuard=men.get(d)==='K'&&piece==='K'?'Kings must stay one square apart.':explains[men.get(d)]||'Watch the next square.';$('tip').textContent=lastGuard
 beam={from:d,to:i,kind:men.get(d),until:clock+1.25}
 if($('assist').value==='2'){
   draw();state='review';$('notice').textContent=names[men.get(d)]+' guards that square'
   setTimeout(()=>{if(state==='review')finish('Attacked')},1250);return
 }
 say(men.get(d)==='K'?lastGuard:names[men.get(d)]+' guards that square!',1.2);sound(128);return
 }
 const event=run.move(i)
 if(!event)return
 if(session&&!practice&&log.length<=5000)log.push([run.time*1000,i])
 update();beam=null;focus=-1;slide={from:event.from,t:clock}
 enemySlide=event.replies.length?{moves:event.replies,t:clock}:null
 readyUntil=0;animScale=Math.max(1,run.speed/2.1);lock=clock+(event.reply ? (event.check ? .3 : .27) : .105)/animScale
 if(event.cap){effect={t:clock};sound(805);say('Safe capture',.65)}else sound(330+file(i)*30)
 if(event.check)say('Under attack · Move to safety',1)
 if(event.completed){if(!testing)unlock(2);slide=null;hud();draw();gate();return}
 if(event.crossed){
 if(testing)run.speed=rateFor(level)
 checkpoint=copy(run);background=back;landscape();background.changed=clock
 say('Checkpoint · '+stageName(level)+' · '+zone(),2.5)
 sound(720)
 }
 hud()
 if(event.awake){
 if(!testing)unlock(1);
 readyUntil=clock+1;
 slide=null;
 draw();dialog('Chapter 1 complete · '+run.score+' pts','You escaped. Or did you?','The pieces are waking up. The tide slows, but now they move after you. Continue at your own risk.','Enter Chapter 2',()=>{$('menu').onclick=home;screen('play');say('The Awakening · Watch their reply',2.5)})
 $('credit').hidden=false
 $('stats').innerHTML='<img class="wake" alt="Black pawn advances" width="40" height="40" src="'+art.bP.src+'">'
 $('menu').textContent='Finish adventure';$('menu').onclick=()=>{$('menu').onclick=home;finish('',true)}
 return
 }
 if(![...options].some(([b,g])=>g<0&&rank(b)+.38>scroll))finish('No safe squares left')
}
function animate(ms){
 const dt=Math.max(0,Math.min(.15,(ms-last)/1000));last=ms
 if(state==='play'){
 clock+=dt
 if(run.tick(clock<readyUntil?0:dt,pace,testing?rateFor(level):undefined)){finish('The tide caught up')}
 else{
 scroll=run.scroll
 const text=rank(pos)-scroll<.65?'Move now!':clock<until?toast:zone()+' · '+(run.follow>.25?'Fast roll':rateText(run.speed*pace))
 $('notice').style.opacity=text===toast?Math.min(1,(until-clock)*3):1
 if($('notice').textContent!==text)$('notice').textContent=text
 if(ms-paintedAt>=14){draw();paintedAt=ms}
 }}
 requestAnimationFrame(animate)
}
let view=0
async function leaderboard(weekly=false){
 const id=++view
 if(!$('table').open)$('table').showModal()
 $('scores').replaceChildren();$('scope').textContent='Loading scores…';$('mine').textContent=''
 $('week').setAttribute('aria-pressed',weekly);$('all').setAttribute('aria-pressed',!weekly)
 let rows
 if(api&&selection()==='story'&&bonus()===0)try{rows=await request('/scores?weekly='+Number(weekly)+'&mode='+$('assist').value)}catch{}
 if(id!==view)return
 const local=!rows
 if(local){
 const monday=new Date();monday.setUTCHours(0,0,0,0);monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7)
 rows=read('local',[]).filter(x=>!weekly||x.at>=+monday).slice(0,20)
 }
 $('scope').textContent=(local?'This device only':'Worldwide')+(weekly?' · Since Monday, 00:00 UTC':' · All time')
 for(const row of rows){
 const li=document.createElement('li'),b=document.createElement('b')
 b.textContent=row.score.toLocaleString();li.append(b,row.alias+' · L'+row.level+' · '+names[row.piece]);$('scores').append(li)
 }
 $('scope').textContent+=' · '+$('assist').selectedOptions[0].textContent
 if(!rows.length)$('scope').textContent+=' · No scores yet'
 if(!weekly&&!local&&report?.place)$('mine').textContent='Your last submission · #'+report.place
}
function card(){
 const b=document.createElement('canvas');b.width=1080;b.height=1350
 const ctx=b.getContext('2d');ctx.drawImage(back,0,0,1080,1404)
 ctx.fillStyle='#09182ce8';ctx.fillRect(0,398,1080,952)
 ctx.textAlign='center'
 function line(s,y,f,color='#fff0d4'){ctx.fillStyle=color;ctx.font=f;ctx.fillText(s,540,y,970)}
 line('D E E P   D I V E   C H E S S',492,'bold 30px sans-serif','#79e5d1')
 line(finished?'Castle Champion':'The Great Escape',614,'bold 96px Georgia')
 line(report.alias+'  ·  '+names[report.piece],718,'46px sans-serif')
 line(report.score.toLocaleString()+' pts',897,'bold 118px Georgia','#ffbf71')
 line('Level '+report.level+'   /   '+captures+' captures',1000,'46px sans-serif')
 line(report.practice?'Practice':report.place?'Worldwide #'+report.place:'Ready for a real game?',1124,'40px Georgia','#86e7d1')
 line('deepdivechess.com/games',1260,'36px sans-serif')
 const a=document.createElement('a');a.download='My-Escape.png';a.href=b.toDataURL();a.click()
}
for(const t of 'KNBRQ'){
 const btn=document.createElement('button');btn.dataset.t=t;btn.append(art['w'+t],names[t]);btn.onclick=()=>{piece=t;home()};$('pieces').append(btn)
}
let overrides=read('boosts',{})
const base=n=>Number((speed[n]+bonus()).toFixed(2))
const stageName=n=>(n<8?'Escape':'Awakening')+' '+(n%8+1)
const rateFor=n=>overrides[n]??base(n)
const rateText=v=>Number(v.toFixed(2))+'×'
let beforeBoost,testing=false,finished=false,readyUntil=0,animScale=1
function gate(){
 screen('ending');$('panel').hidden=true
 $('castle').hidden=false
 $('castle').classList.add('open')
 sound(690)
 setTimeout(()=>{if(state!=='ending')return
 $('castle').hidden=true;$('castle').classList.remove('open');finished=true;finish('',true)},1850)
}

$('assist').onchange=()=>{
 $('guide').textContent=['Green dots show safe moves. Red squares are attacked.','Blue dots show how to move. You decide what’s safe.','No hints. Stepping onto an attacked square ends your run.'][+$('assist').value]
 record();if(run){hud();draw()}
}
$('assist').onchange()
$('sound').onclick=()=>{quiet=!quiet;$('sound').textContent=quiet?'Sound off':'Sound on';sound(410)}
$('menu').onclick=home;$('pause').onclick=pause;$('play').onclick=start
$('how').onclick=()=>dialog('Field guide','Stay ahead of the tide','Tap a green dot to move or a green square to capture. Red means danger. Look two moves ahead. A safe square can lead to a trap. Lines extend up to seven squares. Cross gold ranks for automatic checkpoints. In Chapter 2, enemies reply if an escape remains. Arrows move the king, Q E Z C move diagonally. For other pieces use arrows and Enter. Space pauses. Red rings mark hunters. They return five moves after capture. Faster starts and Run Forever have separate local scores. Completing the story, including checkpoint retries, unlocks Run Forever.','Got it',home)
$('credits').onclick=()=>dialog('Credits','The Great Escape','An original rolling chess adventure by Deep Dive Chess.','Back',home,true)
$('leaders').onclick=$('top').onclick=$('all').onclick=()=>leaderboard()
$('week').onclick=()=>leaderboard(true);$('close').onclick=()=>$('table').close();$('share').onclick=card
if(api)$('privacy').textContent='Use a made-up name (3–16 letters, numbers or _). Posting a Classic score is optional and public.'
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
Promise.all(load).then(()=>{home();$('play').disabled=false;requestAnimationFrame(animate)}).catch(e=>{console.error(e);$('rule').textContent='Pieces could not load. Please reopen the full game file.'})
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
