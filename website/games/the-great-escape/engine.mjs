export const names={K:'King',N:'Knight',B:'Bishop',R:'Rook',Q:'Queen',P:'Pawn'}
export const file=i=>i%8,rank=i=>Math.floor(i/8),sq=(x,y)=>8*y+x
export function reach(t,a,b,m,enemy=false){
 if(a===b||b<0)return false
 const dx=file(b)-file(a),dy=rank(b)-rank(a),x=Math.abs(dx),y=Math.abs(dy)
 if(t==='P')return dy===-1&&(enemy?x===1:x===0)
 if(t==='K')return Math.max(x,y)===1
 if(t==='N')return x*y===2
 if(y>7||!(x===y&&t!=='R'||(!x||!y)&&t!=='B'))return false
 const step=Math.sign(dx)+Math.sign(dy)*8
 for(let i=a+step;i!==b;i+=step)if(m.has(i))return false
 return true
}
export function danger(b,m){
 for(const [i,t] of m)if(i!==b&&reach(t,i,b,m,true))return i
 return -1
}
import {layouts} from './layouts.mjs'
import {paths} from './paths.mjs'
export const speed=[1,1,1,1.2,1.4,1.6,1.85,2.1,1,1.09,1.18,1.27,1.36,1.45,1.54,1.63]
export const size=[40,40,40,60,60,60,80,80,80,100,120,140,160,180,200,220]
export const lengthOf=l=>size[l]||0
export const paceOf=l=>speed[l]||1
const points={P:10,N:30,B:30,R:50,Q:90}
export class Run{
 constructor(piece,seed,l=0,bonus=0,loop=''){
 this.bonus=bonus;this.loop=loop;this.sections=0
 this.order=loop==='mix'?[0,8,1,9,2,10,3,11,4,12,5,13,6,14,7,15]:loop==='escape'?[0,1,2,3,4,5,6,7]:loop==='hunt'?[8,9,10,11,12,13,14,15]:null
 if(this.order)l=this.order[0]
 this.piece=piece;this.seed=seed;this.level=l;this.start=0;this.end=this.distance(l)
 this.follow=0;this.pos=3;this.scroll=-2.45;this.score=this.captures=this.high=this.turns=this.time=0
 this.hunters=[];this.line=[3];this.speed=paceOf(l)+bonus;this.men=new Map();this.built=0;this.prev=-1;this.add();if(l>8)this.pursue(true)
 }
 distance(l){return this.loop?40+20*Math.floor((l%8)/3):lengthOf(l)}
 next(){return this.order?this.order[(this.sections+1)%this.order.length]:this.level+1}
 add(){
 while(this.built<this.high+40){
 const l=this.built>=this.end?this.next():this.level
 const kind=Math.min(l,15)%8
 const pool=layouts[this.piece][kind]
 this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0
 let j=(this.seed>>>16)%pool.length
 if(j===this.prev)j=(j+1)%pool.length
 this.prev=j;this.line.push(...paths[this.piece][kind][j].slice(1).map(i=>i+8*this.built))
 for(const [i,t] of pool[j])this.men.set(i+8*this.built,t)
 this.built+=20
 }
 if(this.loop&&this.line.length>170)this.line=this.line.filter(i=>rank(i)>=this.high-18)
 for(const i of this.men.keys())if(rank(i)<this.high-18)this.men.delete(i)
 }
 tick(dt,pace=1,override){
 this.time+=dt
 const target=override??(paceOf(this.level)+this.bonus),difference=this.speed-target,f=Math.exp(-dt/6)
 this.scroll+=(dt*target+6*difference*(1-f))*pace
 // The extra distance fades independently of frame rate. A sideways
 // move or retreat cancels the remaining catch-up immediately.
 const advance=this.follow*(-Math.expm1(-dt*4.6))
 this.follow-=advance
 this.scroll+=advance
 this.speed=target+difference*f
 return this.scroll>=rank(this.pos)+.36
 }
 legal(i){
 if(this.completed||this.men.get(i)==='K')return false
 return Number.isInteger(i)&&i>=0&&rank(i)+.5-this.scroll>.12&&rank(i)+.5-this.scroll<9.68&&
 (this.level%8!==7||rank(i)<=this.end)&&reach(this.piece,this.pos,i,this.men)&&danger(i,this.men)<0
 }
 // Keep a known continuation free while the player follows a verified route.
 // Off-route, seek a bounded local escape before permitting a pursuit.
 escapeLine(){
 const a=this.pos,y=rank(a),m=new Map(this.men)
 for(const h of this.hunters)m.delete(h.at)
 const ix=this.line.indexOf(a),route=[]
 if(ix>=0){
 const test=new Map(m)
 let from=a
 for(const b of this.line.slice(ix+1)){
 if(!reach(this.piece,from,b,test)||danger(b,test)>=0)break
 route.push(b);test.delete(b);from=b
 if(rank(b)>y+16||rank(b)===this.end&&this.level===15)break
 }
 if(route.length&&rank(route.at(-1))>=Math.min(y+12,this.end))return route
 }
 const depth=[2,2,3,3,4,4,5,6][this.level-8]||3
 let budget=75,best=[]
 const walk=(from,steps,board)=>{
 if(--budget<0)return false
 if(steps.length>best.length)best=steps
 if(steps.length>=depth||this.level===15&&rank(from)===this.end)return true
 for(const dy of [1,2,3,0,4,5,6,7]){
 const row=rank(from)+dy
 if(row>this.end&&this.level===15)continue
 if(!dy&&steps.length&&rank(steps.at(-2)??a)===row)continue
 for(const x of [3,4,2,5,1,6,0,7]){
 const b=sq(x,row)
 if(board.get(b)==='K'||b===a||steps.includes(b)||!reach(this.piece,from,b,board)||danger(b,board)>=0)continue
 if(!steps.length&&(rank(b)+.38<=this.scroll||danger(b,this.men)>=0))continue
 const next=new Map(board);next.delete(b)
 if(walk(b,[...steps,b],next))return true
 if(budget<=0)return false
 }
 }
 return false
 }
 walk(a,[],this.men)
 return best
 }
 pursue(spawnOnly=false){
 const m=this.men,a=this.pos,y=rank(a),stage=this.level-8
 const wanted=[0,1,2,3,4,5,6,8][stage]||0
 const team=[this.piece,this.piece==='K'?'N':this.piece,'B','R','P','B','R','Q']
 const moves=[],view=[],edge=Math.round(this.scroll*10000)/10000
 for(let r=Math.max(0,Math.floor(edge));r<edge+9.17;r++)for(let x=0;x<8;x++){
 const b=sq(x,r);if(b!==a&&r+.37>edge)view.push(b)
 }
 for(let j=0;j<this.hunters.length;j++){
 const h=this.hunters[j]
 if(h.at>=0&&(rank(h.at)+.36<=edge||j>=wanted)){m.delete(h.at);h.at=-1}
 }
 const line=this.escapeLine()
 if(!line.length)return moves
 const reserved=new Set(line),staticMen=new Map(m)
 for(const h of this.hunters)staticMen.delete(h.at)
 for(const b of line)staticMen.delete(b)
 let from=a
 if('RBQ'.includes(this.piece))for(const b of line){
 const inc=Math.sign(file(b)-file(from))+8*Math.sign(rank(b)-rank(from))
 for(let k=from+inc;k!==b;k+=inc)reserved.add(k)
 from=b
 }
 const memo=new Map()
 const player=this.piece
 function safe(t,b){
 if(t==='K'&&reach(player,a,b,m))return false
 if(player==='K'&&reach(t,b,a,staticMen,true))return false
 if(reserved.has(b))return false
 const key=t+b
 if(!memo.has(key))memo.set(key,!line.some(k=>reach(t,b,k,staticMen,true)))
 return memo.get(key)
 }
 // Stage one has one mobile pawn. Its move must preserve the route.
 if(!wanted&&!spawnOnly){
 for(const i of view){
 const b=i-8
 if(m.get(i)!=='P'||!view.includes(b)||m.has(b)||reserved.has(i)||!safe('P',b))continue
 const check=new Map(m);check.delete(i);check.set(b,'P')
 if(line.some(k=>{if(danger(k,check)>=0)return true;check.delete(k);return false}))continue
 m.delete(i);m.set(b,'P');moves.push({from:i,to:b,kind:'P'});break
 }
 return moves
 }
 for(let j=0;j<wanted;j++){
 const h=this.hunters[j]??={kind:team[j],at:-1,ready:0}
 if(h.at>=0||this.turns<h.ready)continue
 const candidates=view.filter(b=>!m.has(b)&&safe(h.kind,b)&&!reach(h.kind,b,a,m,true))
 const dist=b=>Math.abs(rank(b)-y-(h.kind==='P'?4:-1))*4+Math.abs(file(b)-(j%2?6:1))
 candidates.sort((b,c)=>dist(b)-dist(c))
 if(candidates.length){h.at=candidates[0];m.set(h.at,h.kind)}
 }
 if(spawnOnly)return moves
 const used=new Set()
 for(const [j,h] of this.hunters.entries()){
 const i=h.at,t=h.kind
 if(i<0)continue
 const occupied=new Map(m);occupied.set(a,'W')
 let best=-1,v=-Infinity
 const role=j%6,aim=line[Math.min(line.length-1,[0,2,1,0,3,1][role])]
 for(const b of view){
 if(used.has(b)||m.has(b)||!reach(t,i,b,occupied)||!safe(t,b))continue
 const x=file(b),r=rank(b)
 let value=-Math.abs(x-file(aim))-1.5*Math.abs(r-rank(aim))
 if(reach(t,b,a,staticMen,true))value+=role===0?7:2
 if(role===3&&this.hunters.some(other=>other!==h&&other.at>=0&&reach(t,b,other.at,staticMen,true)))value+=6
 if(role===5)value+=Math.abs(x-file(a))
 if(role===2||role===4)value+=reach(t,b,sq(file(a),y+1),staticMen,true)?5:0
 if(h.previous===b)value-=2
 if(value>v){best=b;v=value}
 }
 if(best>=0){
 used.add(i);m.delete(i);m.set(best,t);h.previous=i;h.at=best
 moves.push({from:i,to:best,kind:t,hunter:true})
 }
 }
 return moves
 }
 move(i){
 if(!this.legal(i))return null
 const from=this.pos,cap=this.men.get(i),mult=this.level>=8?2:1
 this.follow=rank(i)>rank(from)?Math.max(0,rank(i)-this.scroll-3.35):0
 this.pos=i;this.turns++
 if(cap){
 const h=this.hunters.find(h=>h.at===i)
 if(h){h.at=-1;h.ready=this.turns+5}
 else this.score+=mult*points[cap]
 this.captures++;this.men.delete(i)
 }
 this.score+=Math.max(0,rank(i)-this.high)*10*mult
 this.high=Math.max(this.high,rank(i))
 const crossed=this.high>=this.end
 if(crossed){
 this.score+=250
 if(this.level===15&&!this.loop){this.completed=true;return {from,cap,completed:true,replies:[]}}
 this.start=this.end;this.level=this.next();this.sections++;this.end+=this.distance(this.level)
 if(this.loop){
 for(const hunter of this.hunters)if(hunter.at>=0)this.men.delete(hunter.at)
 this.hunters=[]
 }
 if(this.level===8&&!this.loop){this.score+=1000;this.speed=1+this.bonus;this.follow=0}
 }
 this.add()
 const awake=crossed&&this.level===8&&!this.loop
 const replies=this.level>=8&&!awake?this.pursue():[]
 return {from,cap,crossed,awake,replies,reply:replies[0],check:danger(i,this.men)>=0}
 }
}
