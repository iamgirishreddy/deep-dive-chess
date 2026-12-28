'use strict'
// Sky, haze, distant hills, near hills, foliage, highlights.
const paints=[
 ['#3893f5','#bcf5ff','#83cedd','#47acc1','#198964','#a0e53c'],
 ['#ff8877','#ffedb4','#efa492','#ad7197','#834633','#ffca68'],
 ['#477cef','#aaf3ff','#80b3ed','#607ac6','#169d91','#8eff91'],
 ['#4876da','#ddffff','#82bcf3','#416fbc','#598ec5','#f4feff'],
 ['#358fe1','#abfff2','#57cbd2','#239cad','#147665','#8fec69'],
 ['#181345','#674aab','#553599','#30235e','#6954ba','#54f9ed'],
 ['#8554c8','#ffd4ad','#ce83ac','#864c95','#774f97','#ffcc87'],
 ['#411748','#ff7655','#bd455e','#742854','#71304f','#ffac24'],
 ['#746cf0','#ffdeed','#cd9bdb','#9388d1','#77aeef','#ffffff'],
 ['#111944','#523599','#473390','#332369','#7d57c8','#ffdf53']]
function puff(x,y,r,c){
 blob(x,y,r*2,c,4);blob(x-8,y-3,r*.8,c,7);blob(x+4,y-6,r,c,11);blob(x+15,y-3,8,c,6)
}
function balloon(x,y,t){
 y+=Math.sin(t*1.4)*3
 rect(x-4,y+8,1,11,'#804862');rect(x+3,y+8,1,11,'#804862')
 rect(x-4,y+17,8,6,'#81475c');rect(x-3,y+17,5,5,'#dd8751');rect(x-5,y+16,10,2,'#ffcb67')
 for(let k=0;k<23;k++){
  let w=k>15?Math.round(11-(k-15)*1.15):Math.round(Math.sqrt(1-((k-10)/11)**2)*12)
  rect(x-w,y+k-11,w*2,1,'#bc3c65');rect(x-w+1,y+k-11,w*1.6,1,'#ff5360')
  rect(x-w*.77,y+k-11,w*.45,1,'#ffedab');rect(x+w*.2,y+k-11,w*.42,1,'#ffbd54')
 }
 rect(x-4,y+11,8,2,'#782e55');star(x-6,y-6,2,'#ffffff')
}
function orchard(x,y,r){
 rect(x-3,y-r,6,r,'#633854');rect(x-2,y-r,2,r,'#bb644c')
 for(let [a,b,s] of [[0,-2,18],[-14,3,11],[12,2,13],[2,-13,12]]){
  blob(x+a,y-r+b,s,'#08676a',s-2);blob(x+a-2,y-r+b-4,s-1,'#14a766',s-3)
  blob(x+a-4,y-r+b-7,s*.73,'#66ce44',s-6)
  rect(x+a-6,y-r+b-12,5,2,'#c3f65a');blob(x+a+3,y-r+b,2,'#ff5250')
 }
}
function rainbow(x,y){
 ctx.save();ctx.globalAlpha=.58;ctx.lineWidth=4
 ;['#ff5c85','#ffb234','#ffec5c','#6aefa6','#55cafa','#a57cf1'].forEach((c,i)=>{
  ctx.beginPath();ctx.strokeStyle=c;ctx.arc(x,y,74-4*i,Math.PI,2*Math.PI);ctx.stroke()
 });ctx.restore()
}
let meadow
function warmMeadow(){
 if(meadow?.width===W+600&&meadow.height===H)return
 const original=ctx,width=W,x=viewX
 meadow=document.createElement('canvas')
 meadow.width=W+600;meadow.height=H
 try{ctx=meadow.getContext('2d');W=width+600;viewX=0;sceneryLayer(0,0,width)}
 finally{ctx=original;W=width;viewX=x}
}
let terrainCache=null
function backdrop(z,t){
 if(z!==0){
 // Cache only the current decorative layer. Physics and hazards always run live.
 let c=terrainCache
 if(!c||c.width!==W||c.height!==H){
   c=terrainCache=document.createElement('canvas');c.width=W;c.height=H
 }
 if(c.zone!==z||Math.abs(viewX-c.cam)>14||Math.abs(t-c.time)>.095){
   const target=ctx
   try{ctx=c.getContext('2d');sceneryLayer(z,t,W);c.zone=z;c.cam=viewX;c.time=t}
   finally{ctx=target}
 }
 g.drawImage(c,0,0);return
 }
 warmMeadow()
 g.drawImage(meadow,-Math.min(600,Math.max(0,Math.round(viewX*.31))),0)
 balloon((W*.21-viewX*.13+t*3+W*2)%(W+50)-25,H*.32,t)
}
function sceneryLayer(z,t,visible){
 const [skyC,haze,far,near]=paints[z],night=z===5||z===9,hot=z===7
 let grad=ctx.createLinearGradient(0,0,0,H*.73)
 grad.addColorStop(0,skyC);grad.addColorStop(1,haze);rect(0,0,W,H,grad)
 const wrap=(x,w)=>((x%w)+w)%w
 if(z!==5){
  const x=visible*.74-viewX*.016,y=H*.27
  blob(x,y,29,'#fff9ab2a');blob(x,y,22,'#fff9ab55');blob(x,y,16,night?'#fff3e2':'#fff49f')
  if(!night&&!hot)for(let i=0;i<9;i++){
   let a=wrap(i*123-viewX*.085-t*(i%3+1),W+110)-55,b=H*(.13+(i*37%45)/100)
   puff(a,b+3,14,'#ffffff70');puff(a,b,14,'#fffdfa')
  }
 }
 if([0,4,8].includes(z))rainbow(visible*.25-viewX*.028,H*.55)
 if([1,2,8].includes(z))balloon(wrap(W*.21-viewX*.13,W+50)-25,H*.32,t)
 for(let j=0;j<2;j++){
  let c=j?near:far
  for(let i=-2;i<W/78+3;i++){
   const n=i+Math.floor(viewX*(.12+j*.12)/78),x=i*78-wrap(viewX*(.12+j*.12),78)
   let y=Math.floor(H*(.48+j*.18)+24*Math.sin(n*2+j*5)+Math.cos(n*9)*13)
   if([0,2,4,8].includes(z)){
    blob(x,y+49,62,c,49);rect(x-60,y+48,120,H,c)
    if(z===4){rect(x-8,y,16,H,'#8afaf5');rect(x-7,y+2,8,H,'#43daee')
     for(let k=0;k<8;k++)rect(x-6+k%4*3,y+wrap(35*k+t*67,210),2,13,'#daffff')}
   }else{
    for(let a=0;a<78;a+=2){
     let b=Math.floor(y+Math.abs(a-39)*1.24)
     rect(x+a,b,2,H,c)
     if(z===3&&b-y<13+3*Math.sin(a))rect(x+a,b,2,13+3*Math.sin(a)-(b-y),'#fffaff')
     if(hot&&a%17===0)rect(x+a,b,2,18,'#ff833e')
    }
   }
   if([6,9].includes(z)&&j===0)tower(x+39,y+8,25+Math.abs(n%4)*9,8)
   if(z===5){let d=40+20*Math.cos(n);rect(x,0,78,22,near)
    for(let k=0;k<78;k+=3)rect(x+k,18,3,d*(1-k%15/15),near)
   }
  }
 }
 for(let i=0;i<34;i++){
  let x=wrap(i*71-viewX*.42+t*2,W),y=wrap(i*43-t*(hot?18:3),H)
  star(x,y,Math.sin(t*3+i)>0.8?2:0,hot?'#ffd550':'#fffce1')
 }
 if(z===0||z===3||z===4){
  for(let i=-1;i<W/18+2;i++){
   let x=i*18-wrap(viewX*.45,18),y=H*.91+10*Math.sin(i+Math.floor(viewX*.45/18))
   rect(x-10,y,21,H,'#195881');pine(x,y+4,30+12*Math.cos(x*.02),'#195881','#237894')
  }
 }
 if(hot||z===4||z===1){
  rect(0,H*.88,W,H,hot?'#e03736':'#178dce')
  for(let i=0;i<W;i+=4){
   let y=H*.88+Math.sin(i*.09+t*3)*2
   rect(i,y-3,4,8,hot?'#ffa11e':'#43dbe7');rect(i,y-3,4,2,hot?'#fff57a':'#f5ffff')
  }
 }
}
function platform(i,x,y,t){
 const p=run[i],z=zone(i),a=x-p.w/2,w=p.w,[,,,,dark,lit]=paints[z]
 if(p.gone>clockTime)return
 if(hiddenPad(i)){for(let k=0;k<w;k+=5)rect(a+k,y,3,2,'#c9cbff');return}
 if(i===0)orchard(x-42,y,48)
 if(i===6||i===9)orchard(x-19,y,32)
 if(i===100){for(let k=-2;k<=2;k++)tower(x+k*15,y,50-Math.abs(k)*11,9)}
 if(z===0){
  rect(a-2,y,w+5,H,'#513251');rect(a,y+4,w+2,H,'#a75542')
  for(let k=0;k<w-5;k+=8)for(let j=8;j<Math.min(H-y,54);j+=9){
   rect(a+k,y+j,7,8,(k+j)%5<2?'#c07147':'#b96241')
   rect(a+k+1,y+j+2,3,2,'#dd8552')
  }
  if(i%2===1&&i<6){
   rect(a+1,y+4,w-2,14,'#73344a');rect(a+2,y+6,w-4,9,'#fff1b0')
   for(let k=3;k<w-9;k+=14)for(let j=0;j<9;j++)rect(a+k+j*.6,y+6+j,7,1,'#f44841')
  }
 }else if(z===1){
  for(let k=0;k<w;k+=10){rect(a+k,y,9,10,'#643749');rect(a+k+1,y+2,7,5,'#d17845')}
  for(let k of [a+4,a+w-6]){rect(k,y-11,4,25,'#693049');rect(k,y-9,4,3,'#ffd989')}
 }else if(z===8){puff(x,y+13,13,'#87cdfd');puff(x,y+10,13,'#fffdfd')}
 else if(z===6||z===9){
  for(let j=0;j<3;j++)for(let k=0;k<w-10;k+=12){
   rect(a+k+j*2,y+j*6,12,6,'#362554');rect(a+k+j*2,y+j*6,11,5,j===0?'#bf96d4':'#845bb1')
  }
 }else island(x,y,w,15,i+10)
 rect(a-1,y-1,w+2,6,'#152448');rect(a,y,w,4,dark);rect(a,y-1,w,2,lit)
 if(z===0||z===2||z===4){
  for(let k=2;k<w-2;k+=4){
   rect(a+k,y-2,2,2,lit);rect(a+k,y+3,3,2+k%5,dark)
  }
  for(let k=0;k<3;k++){
   let b=a+w-5-k*4;rect(b,y-6+k%2,1,5,'#146a56');rect(b-1,y-7+k%2,3,3,['#fff9de','#ff5c9d','#ffe34d'][k])
  }
 }
 if(z===5||z===3)for(let k=0;k<4;k++)for(let j=0;j<6;j++)rect(a+6+k*10+j*.5,y+6+j,6-j,1,lit)
 if(p.motion)for(let k of [-1,1]){rect(x+k*14-4,y+6,8,2,'#75ffff');star(x+k*18,y+7,2)}
 if(p.fragile){
  rect(a,y-1,w,6,'#ff5747')
  for(let k=3;k<w;k+=10)rect(a+k,y,6,3,'#ffdf65')
  if(i===level&&crumble>0)rect(a,y-2,w*Math.max(0,(crumble-clockTime)/dropTime()),2,'#fff')
 }
 // Mark the actual landing surface, leaving hazard colours visible.
 if(i>=level&&i<=level+2){
   const tint=p.fragile?'#ffbc75':i===level?'#fff9de':i===level+1?'#71fff0':'#ffd673'
   if(i===level||i===level+1||(rules.skipPad!==false&&(!rules.boss||i<=95))){
     for(let edge of [a,a+w-3]){
       rect(edge-1,y-4,5,5,'#132849');rect(edge,y-3,3,3,tint)
     }
     if(!p.fragile&&!p.kind)rect(a+3,y,w-6,1,tint)
   }
 }
 if(checkpoint(i)===i&&i)flag(x-w*.32,y-1,t)
 if(p.coin)crystal(x,y-21+Math.sin(t*3+i)*2)
}
function guide(x,y,t){
 const dir=way(level),high=run[level+1]?.high
 const msg=run[level].fork&&rules.skipPad!==false?'Double jump shortcut!':rules.boss&&level===94?'Face the Guardian!':({blade:'Dodge the blade',wind:'Wind drift',rock:'Watch the rock',vanish:'Timed landing',lava:'Wait for cool lava',fire:'Dodge the flame',ice:'Slippery ice',spring:'Spring jump',lift:'Rising platform',drop:'Sinking ledge',bridge:'Weak bridge'})[run[level+1]?.kind]|| (level===0?'Jump over the hurdles':high?'Double jump here!':run[level+1]?.fragile?'Cracked blocks fall!':level===20?'Ride the platforms':level===5?'Solve to recharge':level===99?'Star Castle!':'')
 if(msg){
  g.save();g.font='bold 9px F, sans-serif';g.textAlign='center'
  let w=Math.ceil(g.measureText(msg).width)+14
  x=Math.max(w/2+2,Math.min(W-w/2-2,x))
  rect(x-w/2-1,y-1,w+2,18,'#14234a');rect(x-w/2,y,w,15,'#293e78');rect(x-w/2,y,w,1,'#a3d9ff')
  g.fillStyle='#fff09a';g.fillText(msg,x,y+11);g.restore()
 }
 x+=dir*(msg?0:6);y+=22+Math.sin(t*4)*2
 for(let j=-6;j<=6;j++){
  let n=6-Math.abs(j);rect(x+dir*(n-3)-3,y+j,7,1,'#49294e')
  if(Math.abs(j)<6)rect(x+dir*(n-3)-1,y+j,4,1,'#ffde2e')
 }
}
function draw(t){
 const z=zone(level),base=H*.68+cam,ox=W/2-viewX
 backdrop(z,t);weather(z,t);if(rules.boss&&typeof skyDragon==='function')skyDragon(t)
 for(let i=Math.max(0,level-10);i<=Math.min(100,level+10);i++){
  let p=run[i],x=ox+px(i),y=base-py(i)
  if(x<-80||x>W+80||y<-90||y>H+30)continue
  platform(i,x,y,t);feature(i,x,y,t,ox,base)
 }
 if(level<100&&hero.ground)guide(ox+px(level)+way(level)*31,base-py(level)-(run[level+1].high?111:81),t)
 for(let p of particles)star(ox+p.x,base-p.y,1)
 if(race&&state!=='watch')drawOthers(base)
 const x=ox+hero.x,y=base-hero.y
 if(!hero.ground&&hero.v>0)for(let i=1;i<=4;i++)rect(x-hero.f*i*3,y+i*2,5-i,1,i%2?'#fff6bb':'#9fe9ff')
 if(hero.ground)blob(x,y+1,9,'#15244188',2)
 if(air)for(let k of [-1,1])star(x+k*7,y+3,2,'#7ffffe')
 if(rules.streaks&&stats.chain>=3)for(let j=-1;j<=1;j++)star(x+j*7,y-30+Math.sin(t*6+j)*2,2,'#ffe646')
 knight(x,y-1,1,hero.f,hero.walk,!hero.ground,suit)
}
function feature(i,x,y,t,ox,base){
 const p=run[i],k=p.kind,a=x-p.w/2
 if(hiddenPad(i)||p.gone>clockTime)return
 const hue={ice:'#87edff',lift:'#69fcaf',spring:'#ff66aa',wind:'#89e7ff',blade:'#ed4c70',lava:'#ff762b',fire:'#ff4b3e',rock:'#e44660',vanish:'#bb80ff'}[k]
 if(hue){
 rect(a,y,p.w,4,hue)
 for(let j=0;j<p.w-4;j+=7)rect(a+j,y,4,1,'#fff')
 if(k==='spring'||k==='lift')for(let b=-1;b<=1;b++)for(let j=-4;j<=4;j++)rect(x+j,y+Math.abs(j)+b*3-6,1,2,'#fff2a0')
 if(k==='wind')for(let j=0;j<4;j++)rect(x+Math.sin(courseTime()*2+j*.15)*14-6,y-6-j*4,12,1,'#eaffff')
 if(k==='vanish'&&phase(i)>1.65)rect(a,y,p.w,4,Math.sin(t*36)>0?'#fff':'#773666')
 }
 if(p.fork&&rules.skipPad!==false)for(let j=1;j<6;j++)star(x+way(i)*j*9,y-10-j*6,1+(j%2),'#ffed67')
 const o=obstacle(i)
 if(!o||!o[2])return
 const u=o[0]+ox,v=base-o[1],r=o[2]
 if(k==='blade')for(let j=0;j<6;j++)rect(u+Math.cos(t*7+j*1.047)*6-2,v+Math.sin(t*7+j*1.047)*6-2,4,4,'#e9f5ff')
 blob(u,v,r,'#54213e',r);blob(u,v,r-1,k==='rock'?'#9a6e75':'#ff5020',r-1);rect(u-3,v-3,5,3,'#ffefb1')
}
// Draw foreground weather in logical pixels so tablet resolution never multiplies the work.
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
function weather(z,t){
 if(reducedMotion?.matches)return
 const c=['#fff5b1','#ffcf89','#fcceec','#ffffff','#c6fdff','#9bf8ff','#ffe5a4','#ffac48','#e0ddff','#ffed95'][z]
 for(let i=0;i<22;i++){
 const speed=7+i%6*4,fall=z===3||z===4||z===2
 const x=((i*91+Math.sin(t+i)*8-viewX*.32)%W+W)%W
 const y=((i*53+(fall?1:-1)*t*speed+cam*.14)%H+H)%H
 if(z===4)rect(x,y,1,5,c)
 else if(i%4===0&&Math.sin(t*3+i)>.4)star(x,y,1,c)
 else rect(x,y,1+i%2,1+i%2,c)
 }
}
