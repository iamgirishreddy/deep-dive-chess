import {getStore} from '@netlify/blobs'
import {randomInt,createHash,randomUUID} from 'node:crypto'
import {Chess,fen,parseUci,makeUci} from 'chessops'
import packs from '../../cards.mjs'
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
function round(r,t,extra=false){
 r.start=t+4000;r.end=r.start+(extra?60000:180000);r.extra=extra
 if(!extra)r.number++
 r.keys=[]
 const deck=bands[r.level].filter(k=>!r.used.includes(k))
 for(let i=0;i<(extra?1:8);i++){let k=deck.splice(randomInt(deck.length),1)[0];r.keys.push(k);r.used.push(k)}
 for(const a of r.players)Object.assign(a,{index:0,count:0,wrong:0,streak:0,damage:0,shield:false,done:0,ply:0})
}
function match(r,t){
 r.number=0;r.used=[];r.again=[];r.results=[];r.over=false;r.last=null;r.winner=null;r.match=randomUUID()
 r.players=r.players.map(a=>player(a.id,a.hero))
 round(r,t)
}
const better=(a,b)=>b.count-a.count||a.wrong-b.wrong||a.time-b.time
function periods(t){let d=new Date(t);return [d.toISOString().slice(0,10),new Date(t-(d.getUTCDay()+6)%7*86400000).toISOString().slice(0,10)+'w','all']}
async function change(db,k,fn){
 for(let n=0;n<6;n++){
 const old=await db.getWithMetadata(k,{type:'json'}),data=old?.data||{}
 const ret=await fn(data)
 if(!ret.write)return ret
 if((await db.setJSON(k,data,old?{onlyIfMatch:old.etag}:{onlyIfNew:true})).modified)return ret
 }
 throw Error('Retry')
}
async function post(db,r,a,t){
 const item={name:a.name,count:a.count,wrong:a.wrong,time:(a.done||r.end)-r.start}
 await change(db,'top'+r.level,board=>{
 for(const [i,key] of periods(t).entries()){
 const list=board[i]?.key===key?board[i].list:[]
 const old=list.find(s=>s.name===a.name)
 if(!old||better(item,old)<0){
 board[i]={key,list:[...list.filter(s=>s.name!==a.name),item].sort(better).slice(0,20)}
 }
 }
 return {write:true}
 })
}
async function advance(db,r,t){
 if(!r.start||r.over||t<r.start)return false
 const [a,b]=r.players
 if(t<r.end&&!r.players.every(p=>p.done)&&!(r.extra&&(a.count||b.count)))return false
 for(const p of r.players){
 p.clock+=(p.done||Math.min(t,r.end))-r.start
 for(const k of r.keys.slice(p.index))if(!p.missed.includes(k))p.missed.push(k)
 }
 let diff=b?a.count-b.count||b.wrong-a.wrong||(b.done||r.end)-(a.done||r.end):a.count>=4?1:-1
 if(!diff){
 if(r.extra){r.over=true;r.winner=-1;return true}
 round(r,t,true);return true
 }
 const winner=diff>0?0:1
 if(!b&&a.count&&r.ranked)await post(db,r,a,t)
 if(r.players[winner])r.players[winner].wins++
 else r.cpu++
 r.results.push({winner,scores:r.players.map(p=>p.count),extra:r.extra})
 if((r.players[winner]?.wins??r.cpu)>r.best/2){r.over=true;r.winner=winner}
 else round(r,t)
 return true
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
 if(a.index===r.keys.length)a.done=t
 return skip?'skip':'hit'
}
function snapshot(r,index,t,event){
 const players=r.players.map(({id,missed,...a},i)=>{
 const v={...a}
 if(i===index&&r.over)v.missed=missed
 if((index<0||i===index)&&!r.over&&r.keys&&t>=r.start&&!a.done){
 const {p,moves}=position(r.keys[a.index])
 for(let j=0;j<a.ply;j++)p.play(parseUci(moves[j]))
 v.fen=fen.makeFen(p.toSetup());v.last=a.ply?moves[a.ply-1]:cards.get(r.keys[a.index])[2].split(' ')[0]
 }
 return v
 })
 const {code,best,level,number,start,end,extra,over,winner,results,cpu,match,ranked}=r
 return {code,best,level,number,start,end,extra,over,winner,results,cpu,match,ranked,players,index,t,event,watch:index===0?r.watch:undefined,again:r.again?.length||0}
}
export async function handle(db,x){
 const t=Date.now(),op=x.op
 if(op==='top'){
 check([0,1,2].includes(x.level));let board=await db.get('top'+x.level,{type:'json'})||{}
 return periods(t).map((key,i)=>board[i]?.key===key?board[i].list:[])
 }
 check(typeof x.token==='string'&&/^[a-f0-9]{32}$/.test(x.token))
 const id=hash(x.token)
 if(op==='create'){
 check([0,1,2].includes(x.level)&&[1,3,5].includes(x.best))
 for(let i=0;i<8;i++){
 let code=String(randomInt(100000,1000000))
 let out=await change(db,'room'+code.slice(-4),r=>{
 if(r.expires>t)return {}
 for(const k in r)delete r[k]
 Object.assign(r,{code,level:x.level,best:x.best,players:[player(id,x.hero)],watch:randomUUID(),expires:t+600000,cpu:0,ranked:!!x.solo&&!!x.ranked})
 if(x.solo){match(r,t);r.expires=t+3600000}
 return {write:true,data:snapshot(r,0,t)}
 })
 if(out.data)return out.data
 }
 throw Error('No free room')
 }
 check(typeof x.code==='string'&&/^[0-9]{6}$/.test(x.code),'Enter six digits')
 return (await change(db,'room'+x.code.slice(-4),async r=>{
 check(r.code===x.code&&r.expires>t,'Room expired or code incorrect')
 let i=r.players.findIndex(p=>p.id===id),write=false,event
 if(op==='join'&&i===-1){
 check(!r.start,'Room is full')
 r.players.push(player(id,x.hero));i=1;match(r,t);write=true;r.expires=t+3600000
 }
 check(i>=0||x.watch===r.watch,'This room needs a spectator link')
 if(await advance(db,r,t))write=true
 if(i>=0&&op==='move'&&!r.over&&r.start){
 event=play(r,r.players[i],x,t)
 if(event){write=true;await advance(db,r,t)}
 }
 if(i>=0&&op==='again'&&r.over&&x.match===r.match&&!r.again.includes(i)){
 r.again.push(i);write=true
 if(r.again.length===r.players.length){r.cpu=0;match(r,t);r.expires=t+3600000}
 }
 return {write,data:snapshot(r,i,t,event)}
 })).data
}
export default async()=>Response.json({error:'This version has retired. Refresh Chess Combat.'},{status:410})
