'use strict'
// Only short-lived guest credentials are saved here. A nickname cannot claim a seat.
function seats(){
 try{
 const all=JSON.parse(localStorage.castleSeats9||'[]').filter(x=>x.until>Date.now())
 localStorage.castleSeats9=JSON.stringify(all)
 return all
 }catch{return []}
}
function resumeToken(code,name){return seats().find(x=>x.code===code&&x.name===name.toLowerCase())?.key}
function rememberSeat(){
 if(!race||race.host)return
 const p=race.players?.find(p=>p.me)
 if(!p)return
 try{
 const all=seats().filter(x=>x.code!==race.code||x.key!==race.key)
 if(!race.finish||race.finish>serverTime())all.push({code:race.code,name:p.name.toLowerCase(),key:race.key,until:Date.now()+(race.finish?race.finish-serverTime():3600000)})
 localStorage.castleSeats9=JSON.stringify(all.slice(-20))
 }catch{}
}
function coachView(solving){
 const v={energy,paused:state==='raceMenu',chain:stats.chain,crack:Math.max(0,crumble-clockTime)}
 if(solving&&current)Object.assign(v,{board:sharedBoard,black:current.black,selected:solved?-1:selection,from:sharedFrom,to:sharedTo,label:$('feedback')?.textContent,hp:battle?.hp})
 return v
}
let following='',lastWatch=-100,boardStamp='',watchPath
function startWatching(){
 prepareRace();watchPath=prepared.path
 roomBox('Watch live','<div id="manageHead"><b id="watchclock"></b><strong>Room '+race.code+'</strong></div><div id="watchLayout"><section><label>Following <select id="follow" aria-label="Follow student"></select></label><div id="lens"><canvas id="watchSky" width="360" height="225"></canvas><div id="watchBoard" hidden></div><div id="watchBeast" hidden><canvas id="watchDragon" width="200" height="84"></canvas><div id="watchHealth"></div></div></div><p id="nowDoing" aria-live="polite"></p></section><section><h3>Standings</h3><div id="players" class="roster"></div><p id="err" role="status"></p></section></div>')
 box.classList.add('watchDesk');state='watch';following='';boardStamp=''
 $('follow').onchange=e=>followStudent(e.target.value)
 action('Copy invite',async()=>{
 const link=location.origin+'/games/up-to-the-castle/?join='+race.code
 try{await navigator.clipboard.writeText(link);$('err').textContent='Invite copied'}catch{$('err').textContent=link}
 })
 action('Remove player',()=>{if(following&&confirm('Remove '+following+' and their score?'))tx('kick',following)})
 action('End race for all',()=>tx('stop'),'gold')
}
function followStudent(name){
 following=name;boardStamp='';$('follow').value=name
 for(const b of $('players').children)b.classList.toggle('me',b.dataset.name===name)
 lastWatch=-100;watchFrame(performance.now())
}
function updateWatch(){
 const names=race.players.map(p=>p.name)
 for(const name of Object.keys(trail))if(!names.includes(name))delete trail[name]
 if(!names.includes(following))following=names[0]||''
 const select=$('follow'),ordered=names.slice().sort()
 if(JSON.stringify(ordered)!==select.dataset.list){
 select.replaceChildren(...ordered.map(n=>new Option(n,n)))
 select.dataset.list=JSON.stringify(ordered)
 }
 select.value=following
 const roster=$('players'),scroll=roster.scrollTop
 roster.replaceChildren(...race.players.map((p,i)=>{
 const b=document.createElement('button');b.className='racer'+(p.name===following?' me':'')
 b.dataset.name=p.name;b.onclick=()=>followStudent(p.name)
 const name=document.createElement('span'),score=document.createElement('small')
 name.textContent=(i+1)+'. '+p.name
 score.textContent=(p.best===95&&p.hp!=null?'♥ '+p.hp+' · ':'')+p.solved+' solved · '+p.best+'%'+(serverTime()-p.seen>10000?' · Away':'')
 b.append(name,score);return b
 }))
 roster.scrollTop=scroll
}
function mirrorBoard(v){
 const key=[following,v.board,v.black,v.selected,v.from,v.to].join('/')
 if(boardStamp===key)return
 boardStamp=key
 const board=$('watchBoard');board.replaceChildren()
 for(let n=0;n<64;n++){
 const i=n^(v.black?7:56),p=v.board[i],cell=document.createElement('span')
 cell.className=((i%8+(i>>3))%2?'':'dark ')+(v.selected===i?'picked':i===v.from||i===v.to?'recent':'')
 if(p!=='.'){
 const img=document.createElement('img')
 img.alt=p;img.src='pieces/'+(p===p.toUpperCase()?'w':'b')+p.toLowerCase()+'.svg';cell.append(img)
 }
 board.append(cell)
 }
}
// Reconstruct gameplay without streaming camera or screen content.
function followClimb(p,m,v,ms){
 const old=[g,ctx,W,H,run,rules,level,hero,viewX,cam,stats,clockTime,air,particles,suit,crumble,lastStory]
 try{
 const c=$('watchSky')
 g=ctx=c.getContext('2d');W=c.width;H=c.height;run=watchPath;rules=race.config.rules
 level=m.level;hero={x:m.x,y:m.y,ground:m.foot,f:m.face,walk:m.walk,v:0}
 cam=Math.max(run[level].y,hero.y-34);viewX=hero.x+way(level)*48
 stats={chain:v.chain};clockTime=(serverTime()-race.start)/1000;air=false;particles=[];suit=trail[p.name]?.skin||0
 crumble=v.crack?clockTime+v.crack:-1;lastStory=-1
 draw(ms/1000)
 }finally{
 ;[g,ctx,W,H,run,rules,level,hero,viewX,cam,stats,clockTime,air,particles,suit,crumble,lastStory]=old
 }
}
function watchFrame(ms){
 if(state!=='watch'||ms-lastWatch<32)return
 lastWatch=ms
 const p=race.players.find(p=>p.name===following),track=trail[following],v=track?.view
 const away=!v||serverTime()-track.seen>6000
 const board=$('watchBoard'),canvas=$('watchSky')
 board.hidden=away||!v.board;canvas.hidden=away||!!v.board
 const fight=!away&&v.board&&v.hp!=null
 $('watchBeast').hidden=!fight
 $('lens').classList.toggle('spectateBoss',!!fight)
 if(fight){
 const a=$('watchDragon').getContext('2d')
 night(a,v.hp?0:1)
 if(v.hp)drawBeast(a,110,43,1,ms/1000,v.hp/race.config.rules.hearts,'idle')
 const hearts='♥'.repeat(v.hp)+'♡'.repeat(race.config.rules.hearts-v.hp)
 if($('watchHealth').textContent!==hearts)$('watchHealth').textContent=hearts
 }
 let message='Waiting for a player…'
 if(p){
 if(away)message=p.done?'Castle reached!':serverTime()-p.seen>6000?'Disconnected · waiting for rejoin':'Waiting for live play…'
 else if(v.board){
 mirrorBoard(v)
 message=(v.hp!=null?'Dragon ♥ '+v.hp+'/'+race.config.rules.hearts+' · ':'')+v.label
 }else{
 const m=replay(track,serverTime())||track.last
 if(m){track.last=m;followClimb(p,m,v,ms)}
 message=p.done?'Castle reached!':(v.paused?'Race menu':m?.foot?'On platform '+m.level:'Jumping')+' · '+v.energy+' energy'
 }
 }
 if($('nowDoing').textContent!==message)$('nowDoing').textContent=message
}
