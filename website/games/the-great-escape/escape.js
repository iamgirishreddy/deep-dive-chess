'use strict'
const $=s=>document.getElementById(s),canvas=$('scene'),c=canvas.getContext('2d'),art={},tau=2*Math.PI
let clean=0,moves=0,lastGuard='',grace=0,paintedAt=-100
const explains={P:'Pawns guard the two forward diagonals.',N:'A knight jumps two squares and one across.',B:'Look along the open diagonal.',R:'Check the entire open rank or file.',Q:'Queens attack straight and diagonally.'}
const sprites=new Map()
function sprite(code){
 if(sprites.has(code))return sprites.get(code)
 const b=document.createElement('canvas');b.width=b.height=108
 const a=b.getContext('2d')
 a.shadowColor=code[0]==='w'?'#18645c':'#fff4dd';a.shadowBlur=5
 a.drawImage(art[code],6,6,96,96)
 sprites.set(code,b);return b
}
let piece='K',level=0,men,pos,options,targets,beam,focus=-1,state='menu',scroll,clock=0,last=0,variant=0,strikes,captures,bestRow,total=0,started=0,passStart=0,quiet=false,audio,until=0,toast='',effect,slide,back,tip='',previous='',checkpoint=0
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
 const a=back.getContext('2d'),glow=clan[level],g=a.createLinearGradient(0,0,0,550)
 g.addColorStop(0,'#131736');g.addColorStop(.18,['#a84b67','#62448e','#934770','#176579','#416da5','#8f4354'][level]);g.addColorStop(.32,glow);g.addColorStop(.48,'#273857');g.addColorStop(1,'#071624');a.fillStyle=g;a.fillRect(0,0,600,780)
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
 options=new Map(moveList(piece,pos,men));targets=new Map()
 for(let i=0;i<152;i++){let threat=danger(i,men);if(threat>=0)targets.set(i,threat)}
}
function draw(){
 c.drawImage(back,0,0)
 for(let i=0;i<30;i++)orb(c,(i*47+Math.sin(i+clock)*9)%600,770-((i*83+clock*23)%620),1.7,'#ffd785bb')
 const hints=$('assist').checked
 for(let y=Math.floor(scroll);y<scroll+span;y++)for(let x=0;x<8;x++){
 const i=sq(x,y),odd=(x+y)%2!==0
 cellAt(x,y,odd?'#507986':'#f5ddb0')
 if(y<0||y>end)cellAt(x,y,'#081933aa')
 if(y===end)cellAt(x,y,odd?'#cc8437':'#ffcd70')
 if(y>=0&&y<=end&&targets.has(i)&&hints)cell(i,odd?'#b13d59cf':'#f08070dd')
 if(hints&&y>=0&&options.get(i)===-1&&visible(i)){
 const [u,v]=center(i),r=(point(x+1,y+.5)[0]-u)*.2
 if(men.has(i))cell(i,'#38e3becc')
 else{orb(c,u,v,r+1.8,'#0c4349');orb(c,u,v,r,'#74ffe0')}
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
 for(let y=Math.min(end,Math.floor(scroll+span));y>=Math.max(0,Math.floor(scroll));y--){
 for(let x=0;x<8;x++){
 const i=sq(x,y)
 if(!men.has(i)||y+.5-scroll>span)continue
 paint('b'+men.get(i),x+.5,y+.5,false)
 }}
 let f=slide?Math.min(1,(clock-slide.t)/.115):1
 if(f<1)paint('w'+piece,.5+file(slide.from)*(1-f)+file(pos)*f,.5+rank(slide.from)*(1-f)+rank(pos)*f,true,Math.sin(Math.PI*f)*16)
 else paint('w'+piece,file(pos)+.5,rank(pos)+.5,true)
 if(effect&&clock-effect.t<.45){let a=(clock-effect.t)*2.22,[x,y]=center(pos);for(let k=0;k<12;k++)orb(c,x+Math.cos(k*tau/12)*a*62,y+Math.sin(k*tau/12)*a*62,4*(1-a),'#fff58c')}
 const fade=c.createLinearGradient(0,700,0,780);fade.addColorStop(0,'#10253a00');fade.addColorStop(1,rank(pos)-scroll<.9?'#e23857eb':'#10253ad6');c.fillStyle=fade;c.fillRect(0,700,600,80)
}
function cellAt(x,y,color){poly(c,[point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1)],color)}
function paint(code,x,y,white,jump=0){
 const [u,v]=point(x,y),w=(point(x+.5,y)[0]-u)*1.86
 if(v>=779||!art[code].naturalWidth)return
 orb(c,u,v+w*.16,w*.43,'#0a162995',w*.13)
 c.drawImage(sprite(code),u-w*.5625,v-w*.8025-jump,w*1.125,w*1.125)
 if(white)poly(c,[[u-9,v+w*.33],[u+9,v+w*.33],[u,v+w*.47]],'#023e48')
}
function storeKey(){return 'ddc-escape-11-'+piece+'-'+$('pace').value}
function record(write=false){
 let best=0
 try{best=Number(localStorage.getItem(storeKey()))||0
 if(write&&started===0&&checkpoint>best)localStorage.setItem(storeKey(),best=checkpoint)}catch{}
 $('record').textContent='Best from Pass 1 · '+best+' / 108 ranks'
}
function say(s,d=1.8){toast=s;until=clock+d}
function hud(){
 $('progress').parentElement.setAttribute('aria-valuenow',bestRow)
 $('progress').style.width=100*bestRow/end+'%'
 $('taken').textContent=captures+' captured'
 $('rows').textContent='Rank '+bestRow+' / '+end
 $('eye').textContent=$('assist').checked?'Threats on':'Threats off'
}
function reset(){
 pos=3;scroll=-2.45;men=new Map(maps[piece][level][variant]);bestRow=0;captures=0;strikes=0;clean=0;moves=0;grace=1.25;lastGuard='';effect=slide=beam=null;focus=-1
 update();landscape();hud()
 const [name,title,text]=stages[level]
 $('chapter').textContent=(level+1)+' / 6 · '+name
 $('topic').textContent=title;$('tip').textContent=text+' '+lessons[piece]
 tip=text
}
function choose(t){
 piece=t;level=+$('stage').value;variant=0;reset()
 $('rule').textContent=lessons[t]
 for(const b of $('pieces').children)b.setAttribute('aria-pressed',b.dataset.t===piece)
 record()
}
function screen(s){
 state=s;$('setup').hidden=s!=='menu';$('flight').hidden=s==='menu'
 document.body.classList.toggle('active',s!=='menu')
 $('panel').hidden=s==='play'||s==='menu'
 $('notice').textContent=''
 if(s==='play')canvas.focus({preventScroll:true})
}
function start(retry=false){
 if(!retry)variant=Math.floor(Math.random()*maps[piece][level].length)
 reset();screen('play');sound(430);say(stages[level][1]+' · '+names[piece],1.6)
}
function dialog(type,title,msg,action,fn,credits=false){
 screen('panel');$('label').textContent=type;$('result').textContent=title;$('message').textContent=msg
 $('thanks').hidden=!credits;$('primary').textContent=action;$('primary').onclick=fn
 $('menu').hidden=type==='Field guide'||type==='Credits'
 $('panel').scrollTop=0
}
function home(){screen('menu');choose(piece);draw()}
function pause(){
 if(state!=='play')return
 dialog('Paused',stages[level][0],tip+' '+lessons[piece],'Resume',()=>screen('play'))
}
function loss(why){
 sound(110);record(true)
 dialog('Pass '+(level+1)+' · '+bestRow+' / 18 ranks','Caught by the tide',why+' '+(lastGuard||tip),'Retry this pass',()=>start(true),true)
}
function clearPass(){
 total+=captures;sound(760);record(true)
 const final=level===5
 dialog('Pass '+(level+1)+' complete',final?'You escaped!':stages[level][0]+' cleared',captures+' captured · '+moves+' moves · '+(strikes===0?'Perfect pass! ':strikes+' unsafe attempts. '+lastGuard+' ')+(final?'Try the route with a different piece.':'Next up — '+stages[level+1][2]),final?'Play again':'Next pass →',()=>{
 if(final){$('stage').value='0';home()}else{level++;start()}},final)
}
function attempt(i){
 if(state!=='play'||!Number.isInteger(i)||i<0||i>=152||!visible(i)||i===pos)return
 if(!options.has(i)){say(lessons[piece]);return}
 const d=options.get(i)
 if(d!==-1){
   strikes++;clean=0;lastGuard=explains[men.get(d)]
   $('tip').textContent=lastGuard
   beam={from:d,to:i,kind:men.get(d),until:clock+1.25}
   say(names[men.get(d)]+' guards that square!',1.3);sound(128);return
 }
 moves++;clean++;beam=null
 if(men.delete(i)){captures++;effect={t:clock};sound(805);say('Safe capture · '+captures,.75)}
 else{sound(330+file(i)*30);until=0;if(clean%5===0)say(clean+' safe moves in a row',.9)}
 slide={t:clock,from:pos};pos=i;focus=-1
 bestRow=Math.max(bestRow,rank(pos));checkpoint=Math.max(checkpoint,level*end+bestRow)
 hud();update()
 if(rank(pos)===end){draw();clearPass();return}
 if(![...options.values()].includes(-1))loss('You ran out of safe moves.')
}
function pick(e){
 const r=canvas.getBoundingClientRect(),x=600*(e.clientX-r.left)/r.width,y=780*(e.clientY-r.top)/r.height
 if(y<171||y>=780)return -1
 const s=(1.52-Math.sqrt(Math.max(0,1.52**2-2.08*(780-y)/609)))/1.04
 const a=Math.floor(4+(x-300)/(73*(1-.62*s*s))),b=Math.floor(scroll+s*span)
 return a<0||a>7||b<0||b>end?-1:sq(a,b)
}
canvas.onpointerdown=e=>{if(state==='play'){e.preventDefault();attempt(pick(e))}}
canvas.onpointermove=e=>{if(state==='play'&&e.pointerType==='mouse')focus=pick(e)}
canvas.onpointerleave=()=>focus=-1
document.addEventListener('keydown',e=>{
 if(state==='panel'&&$('label').textContent==='Paused'&&e.key==='Escape'){screen('play');return}
 if(state!=='play')return
 const k=e.key.toLowerCase()
 if(k==='escape'||k===' '){e.preventDefault();pause();return}
 if(k==='enter'&&focus>=0){e.preventDefault();attempt(focus);return}
 const dir={arrowup:[0,1],arrowdown:[0,-1],arrowleft:[-1,0],arrowright:[1,0],q:[-1,1],e:[1,1],z:[-1,-1],c:[1,-1]}[k]
 if(!dir)return
 e.preventDefault()
 const from=piece==='K'||focus<0?pos:focus,x=file(from)+dir[0],y=rank(from)+dir[1]
 if(x<0||x>7||y<0||y>end)return
 if(piece==='K')attempt(sq(x,y));else focus=sq(x,y)
})
function animate(ms){
 const dt=Math.min(.15,(ms-last)/1000);last=ms
 if(state==='play'){
 clock+=dt
 grace=Math.max(0,grace-dt)
 const speed=stages[level][4]*+$('pace').value
 const ramp=1+bestRow/60+(level>=3?Math.max(0,bestRow-11)*.025:0)
 scroll+=dt*(speed*ramp*(grace>0&&moves===0?.18:1)+Math.max(0,rank(pos)-scroll-4)*3.1)
 if(scroll>=rank(pos)+.36)loss('Your piece slipped off the board.')
 else{
 const text=rank(pos)-scroll<.65?'Move now!':clock<until?toast:rank(pos)>11?'Reach the gold rank':stages[level][0]+'  ·  '+(level+1)+'/6'
 if(text!==previous||!$('notice').textContent)$('notice').textContent=previous=text
 if(ms-paintedAt>=12){draw();paintedAt=ms}
 }}
 requestAnimationFrame(animate)
}
for(let i=0;i<6;i++)$('stage').add(new Option((i+1)+' · '+stages[i][0],i))
for(const t of 'KNBRQ'){
 const btn=document.createElement('button');btn.dataset.t=t;btn.append(art['w'+t],names[t]);btn.onclick=()=>{choose(t);draw()};$('pieces').append(btn)
}
$('stage').onchange=()=>{choose(piece);draw()};$('pace').onchange=()=>record()
$('assist').onchange=()=>{hud();draw()}
$('eye').onclick=()=>{$('assist').checked=!$('assist').checked;$('assist').onchange()}
$('sound').onclick=()=>{quiet=!quiet;$('sound').textContent=quiet?'Sound off':'Sound on';sound(410)}
$('menu').onclick=home;$('pause').onclick=pause
$('play').onclick=()=>{level=started=+$('stage').value;checkpoint=total=0;start()}
$('how').onclick=()=>dialog('Field guide','Stay ahead of the tide','Tap a destination. Mint dots mark safe moves and mint tiles mark captures. Red means attacked. Reach the gold rank before you fall behind. Enemies keep their squares as the board rolls. Every piece must stay safe. Use arrows for the king, Q E Z C for diagonals. For other pieces move the cursor with arrows and press Enter. Space pauses.','Got it',home)
$('credits').onclick=()=>dialog('Credits','The Great Escape','An original rolling chess adventure by Deep Dive Chess.','Back',home,true)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
Promise.all(load).then(()=>{home();$('play').disabled=false;requestAnimationFrame(animate)}).catch(()=>{$('rule').textContent='Pieces could not load. Please reopen the full game file.'})
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
