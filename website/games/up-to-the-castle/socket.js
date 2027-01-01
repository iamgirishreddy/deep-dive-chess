'use strict'
let socket=null,connecting=null,nextId=0,backoff=500,streamReady=false
const pending=new Map()
const netError=message=>Object.assign(Error(message),{code:503})
function disconnected(){
 if(!race||state==='results'&&serverTime()>race.finish+5000)return
 offline=true;streamReady=false
 if($('err'))$('err').textContent='Connection interrupted. Rejoining…'
 if(run)$('rank').textContent='Reconnecting…'
 clearTimeout(timer);timer=setTimeout(()=>tx('sync'),backoff);backoff=Math.min(8000,backoff*2)
}
function endSocket(){
 const ws=socket;socket=null;connecting=null;streamReady=false
 for(const p of pending.values())p.reject(netError('Disconnected.'))
 pending.clear()
 if(ws)ws.close()
}
function openSocket(){
 if(socket?.readyState===1)return Promise.resolve(socket)
 if(connecting)return connecting
 const url=window.CASTLE_SERVER
 if(!url)throw netError('Multiplayer is not configured. Run the Cloudflare setup first.')
 const ws=socket=new WebSocket(url)
 connecting=new Promise((resolve,reject)=>{
 const timeout=setTimeout(()=>{reject(netError('Connection timeout.'));ws.close()},12000)
 ws.onopen=()=>{clearTimeout(timeout);connecting=null;resolve(ws)}
 ws.onclose=()=>{
 clearTimeout(timeout);reject(netError('Could not connect to the race server.'))
 if(ws!==socket)return
 socket=null;connecting=null
 for(const p of pending.values())p.reject(netError('Connection lost.'))
 pending.clear();disconnected()
 }
 ws.onmessage=e=>{
 if(ws!==socket)return
 const o=JSON.parse(e.data)
 if(o.id!=null){
 const p=pending.get(o.id);if(!p)return
 if(o.error)p.reject(Object.assign(Error(o.error),{code:o.status}))
 else p.resolve(o.data)
 return
 }
 if(!race)return
 if(o.event==='closed'){closedRoom();return}
 if(o.event==='room'&&o.data.code===race.code&&race.config){
 Object.assign(race,o.data)
 renderRoom()
 }else if(o.event==='motion'){
 const other=race.players?.find(p=>p.name===o.name&&!p.me)
 if(other){
 if(o.best>other.best){
 other.best=o.best
 race.players.sort((a,b)=>b.best-a.best||(a.hp??99)-(b.hp??99))
 if(state==='game')renderRoom()
 }
 other.seen=serverTime();receivePose({name:o.name,motion:o.frames});trail[o.name].solving=o.solving;trail[o.name].skin=o.skin;if(o.view&&observer()){trail[o.name].view=o.view;trail[o.name].seen=serverTime()}}
 }
 }
 })
 return connecting
}
async function call(data){
 const ws=await openSocket(),id=++nextId,then=Date.now()
 const auth=data.op==='join'||race?.host===false&&['sync','leave'].includes(data.op)?undefined:coachKey
 let handle
 try{
 const o=await new Promise((resolve,reject)=>{
 pending.set(id,{resolve,reject})
 handle=setTimeout(()=>{reject(netError('Server timed out.'));ws.close()},12000)
 ws.send(JSON.stringify({...data,id,auth}))
 })
 if(o.now)skew=o.now-(then+Date.now())/2
 return o
 }finally{clearTimeout(handle);pending.delete(id)}
}
function closedRoom(){
 clearRace();run=null;roomBox('Race closed','<p>The room expired, the host closed it, or your place was removed.</p>');action('Main menu',home,'gold')
}
function schedule(){
 streamReady=true;backoff=500;clearTimeout(timer)
 if(!race||state==='results'&&serverTime()>race.finish+4000)return
 timer=setTimeout(()=>tx('sync'),state==='results'?1800:race.start?4700:5500)
}
async function tx(op,target,important=false){
 if(!race)return
 const tag=session,seq=++sent
 clearTimeout(timer)
 try{
 const o=await call({op,important,final:state==='results',key:race.key,code:race.code,target,havePack:!!race.config?.pack,position:run?position():null})
 if(tag!==session||seq!==sent)return
 if(o.left){home();return}
 if(!o.config.pack&&race.config?.pack)o.config.pack=race.config.pack
 offline=false;race=o;remember()
 if($('err'))$('err').textContent=''
 renderRoom();schedule()
 }catch(e){
 if(tag!==session||seq!==sent)return
 if([403,404].includes(e.code)){closedRoom();return}
 if(e.code===400||e.code===429){if($('err'))$('err').textContent=e.message;schedule();return}
 disconnected()
 }
}
addEventListener('online',()=>{if(race)tx('sync')})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&race)tx('sync')})
