import {randomInt,createHash,randomUUID} from 'node:crypto'
import {Chess,fen,parseUci,makeUci} from 'chessops'
import packs from './cards.mjs'
const bands=[[],[],[]],cards=new Map()
for(const pack of packs)for(const row of pack){
 if(row[3]<400)continue
 bands[row[3]<1200?0:row[3]<1800?1:2].push(row[0]);cards.set(row[0],row)
}
const check=(ok,msg='Invalid request')=>{if(!ok)throw new Error(msg,{cause:400})}
const hash=s=>createHash('sha256').update(s).digest('hex')
const position=id=>{let r=cards.get(id),p=Chess.fromSetup(fen.parseFen(r[1]).unwrap()).unwrap(),moves=r[2].split(' ');p.play(parseUci(moves.shift()));return {p,moves}}
function player(id,hero){
 check(Number.isInteger(hero)&&hero>=0&&hero<6)
 return {id,hero,wins:0,total:0,errors:0,clock:0,missed:[],name:['Swift','Silver','Brave','Misty','Solar','Lunar'][parseInt(id.slice(0,2),16)%6]+['Fox','Owl','Tiger','Hawk','Wolf','Lynx'][parseInt(id.slice(2,4),16)%6]+'-'+id.slice(4,9).toUpperCase()}
}
const better=(a,b)=>b.points-a.points||b.count-a.count||a.wrong-b.wrong||a.time-b.time
function periods(t){let d=new Date(t);return [d.toISOString().slice(0,10),new Date(t-(d.getUTCDay()+6)%7*86400000).toISOString().slice(0,10)+'w','all']}
async function change(db,k,fn){
 for(let n=0;n<12;n++){
 const old=await db.getWithMetadata(k,{type:'json'}),data=old?.data||{}
 const ret=await fn(data)
 if(!ret.write)return ret
 if((await db.setJSON(k,data,old?{onlyIfMatch:old.etag}:{onlyIfNew:true})).modified)return ret
 }
 throw Error('Retry')
}
async function post(db,r,a,t){
 const item={points:a.points,name:a.name,uid:hash("scores/"+a.id),count:a.count,wrong:a.wrong,time:(a.done||r.end)-r.start}
 await change(db,'top'+r.level+'-'+r.minutes,board=>{
 for(const [i,key] of periods(t).entries()){
 const list=board[i]?.key===key?board[i].list:[]
 const old=list.find(s=>s.uid===item.uid)
 if(!old||better(item,old)<0){
 board[i]={key,list:[...list.filter(s=>s.uid!==item.uid),item].sort(better).slice(0,20)}
 }
 }
 return {write:true}
 })
}
function play(r,a,x,t){
 const id=r.keys[a.index]
 if(!id||x.match!==r.match||x.start!==r.start||x.index!==a.index||a.ply!==x.ply||a.wrong!==x.wrong||t<r.start)return false
 let {p,moves}=position(id)
 for(let i=0;i<a.ply;i++)p.play(parseUci(moves[i]))
 const skip=x.move==='skip'
 if(!skip){
 check(typeof x.move==='string'&&x.move.length<=5)
 let m=parseUci(x.move)
 check(m&&p.isLegal(m),'Illegal move')
 p.play(m)
 if(x.move!==moves[a.ply]&&!p.isCheckmate()){
 const expected=position(id).p
 for(let i=0;i<a.ply;i++)expected.play(parseUci(moves[i]))
 expected.play(parseUci(moves[a.ply]))
 if(fen.makeFen(p.toSetup())!==fen.makeFen(expected.toSetup())){
 if(a.shield){a.shield=false;a.errors++;a.wrong++;if(!a.missed.includes(id))a.missed.push(id);return 'block'}
 a.streak=0;a.errors++;a.wrong++;if(!a.missed.includes(id))a.missed.push(id)
 return 'miss'
 }
 }
 a.ply++
 if(a.ply<moves.length&&!p.isCheckmate()){p.play(parseUci(moves[a.ply++]));if(a.ply<moves.length)return 'reply'}
 a.count++;a.total++;a.streak++;a.bestStreak=Math.max(a.bestStreak||0,a.streak)
 if(cards.get(id)[4].includes('defensiveMove'))a.shield=true
 a.damage+=a.streak%5===0?45:a.streak%4===0?35:a.streak%3===0?30:a.streak%2===0?25:moves.length>=5?25:20
 }else{a.streak=0;a.errors++;a.wrong++;if(!a.missed.includes(id))a.missed.push(id)}
 a.index++;a.ply=0
 if(a.index===r.keys.length)more(r)
 return skip?'skip':'hit'
}
function seat(r,id,x){
 const p=player(id,x.hero),alias=p.name
 const name=String(x.name||'').trim().replace(/\s+/g,' ')||alias
 check(/^[\p{L}\p{M}\p{N} _-]{1,18}$/u.test(name),'Use a short nickname with letters or numbers.')
 check(!r.players.some(a=>a.name.toLowerCase()===name.toLowerCase()),'Nickname taken. Pick another.')
 const wish=['A','B'].includes(x.team)?x.team:''
 const a=r.players.filter(z=>z.team==='A').length
 r.players.push({...p,name,alias,wish,team:wish||(a*2<=r.players.length?'A':'B'),key:randomUUID()})
}
function more(r){
 const used=new Set(r.keys),pool=bands[r.level].filter(k=>!used.has(k))
 if(!pool.length)pool.push(...bands[r.level])
 for(let i=0;i<64&&pool.length;i++)r.keys.push(pool.splice(randomInt(pool.length),1)[0])
}
function begin(r,t,first){
 if(first){
 check(r.players.length>=(r.solo?1:2),'Wait for at least two players.')
 if(r.teams)check(['A','B'].every(k=>r.players.some(p=>p.team===k)),'Move at least one player to each team.')
 r.match=randomUUID();r.results=[];r.number=0;r.review=null;r.used=[];r.expires=t+3600000
 for(const a of r.players)Object.assign(a,{total:0,errors:0,missed:[],bestStreak:0,fast:0,sum:0})
 }
 r.status='play';r.number++;r.start=t+(first?4000:10000);r.end=r.start+r.minutes*60000
 r.keys=[...r.used];more(r);r.keys=r.keys.slice(r.used.length)
 for(const a of r.players)Object.assign(a,{index:0,count:0,wrong:0,streak:0,damage:0,shield:false,ply:0,points:0,since:r.start})
}
async function closeRound(db,r,t,stop){
 const team={}
 for(const key of ['A','B']){
 const group=r.players.filter(p=>p.team===key)
 if(group.length)team[key]=group.reduce((n,p)=>n+p.points,0)/group.length
 }
 const high=Math.max(...r.players.map(p=>p.points))
 const winners=r.teams?Object.keys(team).filter(k=>team[k]===Math.max(...Object.values(team))):r.players.filter(p=>p.points===high).map(p=>p.name)
 r.results.push({team,winners,scores:r.players.map(p=>({name:p.name,points:p.points,count:p.count}))})
 if(r.ranked&&!stop&&r.players[0].count)await post(db,r,r.players[0],t)
 r.used.push(...r.keys.slice(0,1+Math.max(...r.players.map(p=>p.index))))
 if(!stop&&r.number<r.rounds)begin(r,r.end,false)
 else{r.status='end';r.end=t}
}
function snapshot(r,id,t,event){
 const coach=id===r.host,index=r.players.findIndex(a=>a.id===id)
 const players=r.players.map(({id,alias,since,missed,...p},i)=>{
 if(index===i||coach&&r.status==='end')p.missed=missed
 if(index===i&&r.solo)p.alias=alias
 if(r.status==='play'&&t>=r.start&&(index===i||coach&&index===-1)){
 let {p:b,moves}=position(r.keys[p.index])
 for(let j=0;j<p.ply;j++)b.play(parseUci(moves[j]))
 p.fen=fen.makeFen(b.toSetup());p.last=p.ply?moves[p.ply-1]:cards.get(r.keys[p.index])[2].split(' ')[0]
 }
 return p
 })
 const {code,solo,status,match,number,rounds,teams,level,minutes,start,end,results,review}=r
 return {code,solo,status,match,number,rounds,teams,level,minutes,start,end,results,review,players,coach,index,event,t}
}
export async function handle(db,x,authorize=async()=>({guest:true})){
 const t=Date.now(),op=x.op
 const valid=[0,1,2].includes(x.level)&&[1,2,3,5,10].includes(x.minutes)
 if(op==='world'){
 const all=[[],[],[]]
 await Promise.all([0,1,2].map(async level=>{for(const minutes of [1,2,3,5,10]){
 const data=await db.get('top'+level+'-'+minutes,{type:'json'})
 if(data)periods(t).forEach((key,i)=>{if(data[i]?.key===key)for(const row of data[i].list)all[i].push({...row,level,minutes})})
 }}))
 return all.map(rows=>{const seen=new Set();return rows.sort((a,b)=>b.points/b.minutes-a.points/a.minutes||b.count-a.count||a.wrong-b.wrong).filter(a=>{let k=a.uid||a.name;if(seen.has(k))return false;seen.add(k);return true}).slice(0,20).map(({uid,...p})=>p)})
 }
 if(op==='top'){
 check(valid);const board=await db.get('top'+x.level+'-'+x.minutes,{type:'json'})||{}
 return periods(t).map((key,i)=>board[i]?.key===key?board[i].list.map(({uid,...p})=>p):[])
 }
 check(typeof x.token==='string'&&/^[a-f0-9]{32}$/.test(x.token))
 let id=hash(x.token)
 async function login(){const info=await authorize();if(!info.guest){id=hash(info.token);x.name=info.name}}
 if(op==='create'&&!x.solo)await login()
 if(op==='create'){
 check(valid&&[1,3].includes(x.rounds))
 for(let i=0;i<8;i++){
 const code=String(randomInt(100000,900000))
 const out=await change(db,'room'+code.slice(-4),r=>{
 if(r.expires>t)return {}
 for(const k of Object.keys(r))delete r[k]
 Object.assign(r,{code,host:id,solo:!!x.solo,teams:!x.solo&&!!x.teams,level:x.level,rounds:x.rounds,minutes:x.minutes,players:[],expires:t+1800000,status:'lobby',ranked:!!x.solo&&!!x.ranked,blocked:[]})
 if(r.solo||x.play)seat(r,id,x)
 if(r.solo)begin(r,t,true)
 return {write:true,data:snapshot(r,id,t)}
 })
 if(out.data)return out.data
 }
 throw Error('No vacant codes')
 }
 check(typeof x.code==='string'&&/^\d{6}$/.test(x.code),'Enter the six-digit code.')
 return (await change(db,'room'+x.code.slice(-4),async r=>{
 check(r.code===x.code&&t<r.expires,'Room expired or code incorrect.')
 if(!r.solo)await login()
 const coach=r.host===id
 let a=r.players.find(p=>p.id===id),write=false,event
 if(op==='join'&&!coach&&!a){
 check(!r.solo&&r.status==='lobby','This battle has started.')
 check(!r.blocked.includes(id),'The host removed you.')
 check(r.players.length<6,'Room full. Six players are already here.')
 seat(r,id,x);a=r.players.at(-1);write=true
 }
 check(coach||a,'You are no longer in this room.')
 while(r.status==='play'&&r.end<=t){await closeRound(db,r,r.end,false);write=true}
 if(['assign','kick','start','stop','again','review'].includes(op)){
 check(coach,'Only the host can do that.')
 if(r.status==='lobby'){
 if(op==='start'){begin(r,t,true);write=true}
 if(['assign','kick'].includes(op)){
 const p=r.players.find(z=>z.key===x.key);check(p,'Player left.')
 if(op==='kick'){check(p.id!==r.host);r.blocked.push(p.id);r.players.splice(r.players.indexOf(p),1)}
 else{check(r.teams&&['A','B'].includes(x.team));p.team=x.team;p.fixed=true}
 write=true
 }
 }
 if(op==='stop'&&r.status==='play'&&x.match===r.match){await closeRound(db,r,t,true);write=true}
 if(op==='again'&&r.status==='end'&&x.match===r.match){
 if(r.solo)begin(r,t,true)
 else{r.status='lobby';r.review=null;r.results=[];r.expires=t+1800000}
 write=true
 }
 if(op==='review'&&r.status==='end'){
 const freq=new Map()
 for(const p of r.players)for(const k of p.missed)freq.set(k,(freq.get(k)||0)+1)
 const best=[...freq].sort((a,b)=>b[1]-a[1])[0]
 if(best){const [k,count]=best;r.review=x.clear?null:{id:k,count,fen:fen.makeFen(position(k).p.toSetup()),last:cards.get(k)[2].split(' ')[0]};write=true}
 }
 }
 if(op==='leave'&&a&&!coach&&r.status==='lobby'){r.players.splice(r.players.indexOf(a),1);write=true}
 if(op==='move'&&a&&r.status==='play'){
 event=play(r,a,x,t)
 if(event){
 let gain=event==='skip'?-10:['miss','block'].includes(event)?-20:0
 if(event==='hit'){
 gain=[0,100,110,120,130,150][Math.min(5,a.streak)]
 const ms=t-a.since;a.fast=Math.min(a.fast||ms,ms)
 }
 if(['hit','skip'].includes(event))a.since=t
 const before=a.points;a.points=Math.max(0,before+gain);a.sum+=a.points-before;write=true
 }
 }
 return {write,data:snapshot(r,id,t,event)}
 })).data
}
