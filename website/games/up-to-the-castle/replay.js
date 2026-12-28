'use strict'
let poses=[],poseStart=0,lastPose=-100,lastSend=-100,previousPose,wasSolving,lastView=""
function samplePose(){
 if(!run||!hero||!race.start||observer()||serverTime()>=race.finish)return
 if(poseStart!==race.start){poseStart=race.start;poses=[];lastPose=lastSend=-100;previousPose=null}
 const t=Math.round(serverTime()-race.start)
 if(t<0||t-lastPose<48)return
 const v=[t,Math.round(hero.x),Math.round(hero.y),hero.f,hero.ground?1:0,level,stats.falls]
 lastPose=t
 const solving=state==='chess'
 const view=race.config?.watch&&typeof coachView==='function'?coachView(solving):undefined
 const stamp=view&&solving?JSON.stringify(view):''
 const changed=stamp!==lastView||!previousPose||v.slice(1).some((x,i)=>previousPose[i+1]!==x)||solving!==wasSolving
 const edge=previousPose&&(v[4]!==previousPose[4]||v[6]!==previousPose[6]||solving!==wasSolving)
 if(changed||poses.length||t-lastSend>=1200)poses.push(v)
 previousPose=v;wasSolving=solving
 if(poses.length>5)poses.shift()
 if(!poses.length||!streamReady||socket?.readyState!==1||socket.bufferedAmount>16384)return
 if((t-lastSend>=143||edge)&&t-lastSend>=45){
 socket.send(JSON.stringify({op:'move',frames:poses,skin:typeof suit==='number'?suit:0,best:peak,solving,view}))
 lastSend=t;lastView=stamp;poses=[]
 }
}
function receivePose(p){
 const track=trail[p.name]??={samples:[],t:-1}
 for(const v of p.motion||[]){
 const last=track.samples.at(-1)
 if(last&&v[0]<=last[0])continue
 if(last&&v[0]-last[0]>350){track.samples=[];track.t=-1}
 track.samples.push(v)
 }
 if(track.samples.length>34)track.samples.splice(0,track.samples.length-34)
}
function replay(track,now){
 const a=track?.samples
 if(!a?.length)return null
 const end=a.at(-1)[0],target=now-race.start-225
 if(track.t<0||end-track.t>800)track.t=Math.max(a[0][0],Math.min(target,end))
 else track.t=Math.max(track.t,Math.min(target,end))
 const t=track.t
 while(a.length>1&&a[1][0]<=t)a.shift()
 const [u,v=u]=a
 const cut=u[6]!==v[6]||v[0]-u[0]>210
 const f=cut?0:(t-u[0])/Math.max(1,v[0]-u[0])
 const foot=!!u[4]&&(f===0||!!v[4])
 if(!foot&&now>race.start+end+500)return null
 if(track.foot===false&&foot&&!cut)track.land=now
 track.foot=foot
 return {x:u[1]+(v[1]-u[1])*f,y:u[2]+(v[2]-u[2])*f,face:u[3],foot,level:u[5],dust:now-(track.land||0),
 walk:foot&&Math.abs(v[1]-u[1])>2?Math.round(Math.sin(t*.024)*2):0}
}
function drawOthers(base){
 for(const p of race.players){
 if(p.me||serverTime()-p.seen>8500)continue
 const m=replay(trail[p.name],serverTime())
 if(!m)continue
 const platform=run[m.level]
 if(m.foot&&platform?.motion)m.x+=px(m.level)-platform.x-platform.motion*Math.sin((1.5+zone(m.level)*.13+(rules.terrain??1)*.2)*trail[p.name].t/1000+m.level)
 if(m.foot&&platform?.amplitude)m.y=py(m.level)
 const x=W/2+m.x-viewX,y=base-m.y
 if(x<-15||x>W+15||y<0||y>H+32)continue
 g.save();g.globalAlpha=Math.abs(x-(W/2+hero.x-viewX))<13?.54:.9
 if(m.dust<185)for(let i of [-1,1])blob(x+i*(5+m.dust*.04),y-2-m.dust*.022,2,'#ffe7a7',1)
 if(m.foot)blob(x,y,8,'#10193588',2)
 const color=trail[p.name].skin||1+(p.name.charCodeAt(0)+p.name.length)%5
 knight(x,y-1,1,m.face,m.walk,!m.foot,color)
 g.font='bold 7px sans-serif';g.textAlign='center'
 const label=(trail[p.name].solving?'♟ ':'')+p.name;const w=g.measureText(label).width+6;rect(x-w/2,y-35,w,10,'#132852');g.fillStyle='#8ef8ee';g.fillText(label,x,y-27);g.restore()
 }
}
