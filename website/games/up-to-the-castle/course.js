'use strict'
const lands=['Sunny Meadow','Broken Bridge','Sky Gardens','Frost Peaks','Rainbow Falls','Glow Cavern','Royal Ramparts','Ember Valley','Cloud Parade','Star Castle']
const zone=i=>Math.min(9,Math.floor(i/10))
const way=i=>run?.[i+1]?.dir||1
const interval=()=>[5,8,12,20][rules.terrain??1]
const checkpoint=i=>i===100?100:i-i%interval()
let viewX=0,air=false,launch=0,boostWait=0,crumble=-1
function course(){
 const route=[{x:0,y:0,w:115}],d=rules.terrain??1
 let dir=1,nextTurn=10
 const pick=(a,b)=>a+Math.floor(roll()*(b-a+1))
 for(let i=1;i<=100;i++){
  const prev=route[i-1],z=zone(i-1),flag=checkpoint(i)===i,turn=i===nextTurn
  if(turn){dir=-dir;nextTurn+=pick(4,8-d)}
  const before=i===nextTurn-1
  const lift=turn||before||[13,17,31,51,71,91].includes(i)
  const big=!lift&&i>2&&roll()<.20+z*.023+d*.13
  const dy=i===1?16:turn?pick(53,62):lift?pick(40,51):big?pick(4,27):roll()<.23?pick(-22,-7):pick(10,32)
  const moving=!flag&&i>10&&!turn&&!before&&roll()<.12+.09*d+z*.013
  const motion=moving?pick(4,6+3*d):0
  const width=i===100?98:flag?60:Math.max(16,pick(50,65)-d*10-z-(big?4:0))
  const dx=i===1?84:lift?pick(53,69):big?pick(88,99)+d*8+Math.floor(z*.65):pick(62,79)+d*5+Math.floor(z*.55)
  let span=Math.max(dx,Math.ceil((width+prev.w)/2+7+motion+(prev.motion||0)))
  // Reserve landing room even when adjacent platforms move apart.
  span=Math.min(span,(lift?91:118)+Math.floor(width*.25)-motion-(prev.motion||0))
  const high=lift||big||span+motion+(prev.motion||0)>Math.min(84,Math.floor(116*(278+Math.sqrt(278**2-1600*dy))/800+width/2-5))
  const fragile=!flag&&!prev.fragile&&(i===72||i>24&&i!==71&&roll()<[.035,.1,.19,.25][d])
  route.push({x:prev.x+dir*span,y:prev.y+dy,w:width,dir,motion,coin:!flag,high,fragile})
 }
 decorateRoute(route,d)
 return route
}
function decorateRoute(path,d){
 const kinds=['ice','spring','bridge','lift','wind','vanish','rock','fire','drop','blade','lava']
 const safe=i=>i<3||i>=99||checkpoint(i)===i||i===95
 for(let i=0;i<path.length;i++){
  const p=path[i]
  if(i===95&&rules.boss){p.fragile=false;p.motion=0;p.w=Math.max(p.w,54)}
 }
 // Each long leap has a real middle landing. A direct jump skips just that pad.
 for(let i=4;i<98;i++){
  const a=path[i],b=path[i+1],c=path[i+2]
  if(safe(i+1)||a.fork||a.middle||b.dir!==c.dir||c.y-a.y>49||c.y<a.y+4||roll()>.23)continue
  a.fork=true;b.middle=true;c.merge=true;b.w=42
  for(const u of [a,b,c]){u.motion=0;u.fragile=false}
  const span=[56,59,61,64][d],delta=a.x+span*2*b.dir-c.x
  b.x=a.x+span*b.dir;b.y=Math.floor((a.y+c.y)/2)
  for(let j=i+2;j<=100;j++)path[j].x+=delta
  i+=2
 }
 let k=Math.floor(roll()*kinds.length)
 for(let i=4;i<99;i++){
  const p=path[i],next=path[i+1],last=path[i-1]
  if(safe(i)||p.fork||p.middle||p.merge||p.fragile||p.motion||last.fragile||roll()>[.15,.31,.52,.76][d])continue
  let type=kinds[k++%kinds.length]
  if(d===0&&['blade','fire','lava','rock','vanish'].includes(type))type='spring'
  if(['blade','rock','fire','lava','vanish'].includes(type)&&(last.kind||next.fragile))type='ice'
  p.kind=type
  if(type==='bridge'||type==='drop')p.fragile=true
  if(type==='lift'){
   p.amplitude=5+d
   if(Math.abs(p.y-last.y)>40||Math.abs(p.y-next.y)>40||last.amplitude)p.amplitude=0
   if(!p.amplitude)p.kind='ice'
   else {p.high=true;next.high=true}
  }
  if(type==='wind')next.high=true
 }
}
function courseTime(){return race?.start?(serverTime()-race.start)/1000:clockTime}
function py(i,t=courseTime()){
 const p=run[i]
 return p.y+(p.amplitude?Math.sin(t*1.85+i)*p.amplitude:0)-(p.kind==='drop'&&i===level&&crumble>0?Math.max(0,1-(crumble-clockTime)/dropTime())*10:0)
}
function dropTime(){return [2.35,1.7,1.2,.9][rules.terrain??1]}
function phase(i){return (courseTime()*(.67+.075*(rules.terrain??1))+i*.39)%3}
function hiddenPad(i){return run[i].kind==='vanish'&&phase(i)>2.16}
function obstacle(i){
 const p=run[i],k=p.kind,a=phase(i),x=px(i),y=py(i)
 if(k==='fire')return [x+(a-1.5)*48,y+11,6]
 if(k==='rock')return [x,y+90-a*55,7]
 if(k==='blade')return [x+Math.cos(a*2.094)*19,y+12+Math.sin(a*2.094)*17,6]
 if(k==='lava')return [x,y-5+Math.max(0,Math.sin(a*2.094))*19,a<1.5?8:0]
}
function fall(reason){
 stats.falls++;stats.recoverAt=save;spawn();notify(reason+' · '+save+'%',1.1)
}
function spawn(){
 level=save;hero={x:px(save),y:py(save),v:0,f:way(save),ground:true,walk:0}
 cam=hero.y;viewX=hero.x+way(save)*Math.min(52,W*.14)
 grace=.1;buffer=0;air=false;boostWait=0;crumble=-1;charging=false
}
function burst(x,y,n){
 for(let j=0;j<n;j++)particles.push({x,y,vx:random()*85-42,vy:random()*75,t:.35})
}
function step(dt){
 const h=hero,old=h.y,x0=px(level),ground=h.ground
 clockTime+=dt
 if(h.ground){grace=.095;h.x+=px(level)-x0;h.y=py(level)}else grace-=dt
 if(buffer>0&&grace>0){
  buffer=0
  if(energy<rules.jump){puzzle();return}
  energy-=rules.jump;h.v=run[level].kind==="spring"?330:278;h.ground=false;grace=0;air=true;launch=clockTime;boostWait=0;note(410)
 }else if(buffer>0&&air){
  buffer=0;boostWait=1
 }
 if(air&&boostWait&&clockTime-launch>.14){
  if(energy<rules.extra){boostWait=0;notify("Recharge for a double jump",1)}else{energy-=rules.extra;air=false;boostWait=0;h.v=290;burst(h.x,h.y,12);note(640)}
 }
 buffer-=dt
 const dir=Number(!!keys.r)-Number(!!keys.l)
 // Let a child keep holding the arrow during a tall double jump.
 const next=run[level+1],heading=way(level)
 const limit=Math.min(rules.boss?95:100,level+(rules.skipPad===false?1:2))
 const beyond=run[limit]
 const shortcut=limit===level+2&&beyond.dir===heading&&Math.abs(beyond.x-h.x)<165&&beyond.y-run[level].y<100
 const brake=!shortcut&&(rules.terrain??1)<2&&!run[level].fork&&next?.high&&!h.ground&&dir===heading&&(h.x-next.x)*heading>=0
 if(!brake){
  const power=1
  if(h.ground&&run[level].kind==='ice')h.slide=(h.slide||0)*Math.pow(.03,dt)+dir*116*(1-Math.pow(.03,dt))
  else h.slide=dir*116
  const breeze=!h.ground&&run[level].kind==='wind'?Math.sin(courseTime()*2)*12:0
  h.x+=(h.slide*power+breeze)*dt
 }
 if(level<9&&next.y>old&&dir>0&&h.x<next.x){
  const edge=next.x-next.w/2-4
  if(h.x>edge&&h.x-edge<2)h.x=edge
 }
 if(dir)h.f=dir
 h.walk=dir&&h.ground?Math.round(Math.sin(clockTime*23)*2):0
 if(ground&&h.v===0&&hiddenPad(level))grace=0;h.v-=800*dt;h.y+=h.v*dt;h.ground=false
 if(h.v<=0){
  let hit=-1
  for(let i=Math.max(save,level-2);i<=limit;i++){
   const p=run[i]
   if(p.gone>clockTime||hiddenPad(i)||(!(ground&&i===level)&&old<py(i,courseTime()-dt))||h.y>py(i)||Math.abs(h.x-px(i))>p.w/2+2)continue
   if(hit<0||py(i)>py(hit))hit=i
  }
  if(hit>=0){
   if(!ground&&h.v<-70)burst(h.x,py(hit),5)
   if(hit===level+2){notify('Shortcut! +2 platforms',.85);burst(h.x,py(hit),6)}
   if(hit!==level)crumble=-1
   h.y=py(hit);h.v=0;h.ground=true;air=false;level=hit
   if(run[hit].fragile&&crumble<0)crumble=clockTime+dropTime()
   if(!run[hit].fragile)crumble=-1
   if(hit>peak){
    peak=hit;if(stats.recoverAt!=null)stats.recovery=Math.max(stats.recovery||0,peak-stats.recoverAt)
    if(checkpoint(peak)>save){save=checkpoint(peak);burst(h.x,h.y+8,18);notify('Checkpoint · '+save+'%',1.3);note(820,.25)}
   }
   if(hit===100){finish();return}
   if(hit===95&&rules.boss&&state==='game'){beginBattle();return}
   if(rules.boss&&hit===peak)story(hit)
  }
 }
 if((stats.safeUntil||0)<clockTime){
  for(let j=Math.max(1,level-1);j<=Math.min(100,Math.max(limit,level+1));j++){
   if(!run[j].kind)continue;const o=obstacle(j)
   if(o&&o[2]&&Math.abs(o[0]-h.x)<o[2]+5&&o[1]>h.y-o[2]&&o[1]<h.y+19+o[2]){fall('Watch the timing');return}
  }
 }
 if(crumble>0&&clockTime>=crumble){
  if(h.ground&&run[level].fragile){run[level].gone=clockTime+1.6;h.ground=false;burst(h.x,h.y,15)}
  crumble=-1
 }
 for(let i=Math.max(1,level-1);i<=Math.min(100,level+1);i++){
  let p=run[i]
  if(p.coin&&Math.abs(h.x-px(i))<13&&Math.abs(h.y-p.y)<18){
   p.coin=false;stats.coins++;note(1040);burst(h.x,h.y+10,9)
  }
 }
 const look=way(level)*Math.min(52,W*.14)
 viewX+=(h.x+look-viewX)*dt*5
 cam+=(Math.max(h.y-34,run[level].y)-cam)*dt*5
 if(h.y<run[level].y-72||Math.abs(h.x-run[level].x)>175){
  fall('Try again');return
 }
 if(h.ground&&energy<rules.jump&&state==='game'&&!charging){charging=true;puzzle()}
 if(energy>=rules.jump)charging=false
 for(let p of particles){p.x+=dt*p.vx;p.y+=p.vy*dt;p.vy-=140*dt;p.t-=dt}
 particles=particles.filter(p=>p.t>0)
}
