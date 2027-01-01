import {getStore} from '@netlify/blobs'
import {randomBytes,createHash} from 'node:crypto'
import {OAuth2Client} from 'google-auth-library'
const owners=new Set((process.env.DDC_OWNER_EMAILS || '').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))
const origin='https://deepdivechess.com'
const client=(process.env.DDC_GOOGLE_CLIENT_ID || '').trim()
const sha=s=>createHash('sha256').update(s).digest('hex')
const cookie='__Host-ddc'
const store=()=>getStore({name:'combat-accounts-v1',consistency:'strong'})
const random=()=>randomBytes(32).toString('hex')
const read=(db,k)=>db.get(k,{type:'json'})
const sid=req=>req.headers.get('cookie')?.match(/(?:^|; )__Host-ddc=([0-9a-f]{64})(?:;|$)/)?.[1]
function requireOk(ok,msg='Access denied'){if(!ok)throw new Error(msg,{cause:403})}
const key=s=>'session/'+sha(s)
async function getUser(db,s,hashed=false){
 if(!s)return null
 const record=await read(db,hashed?s:key(s))
 if(!record||record.until<Date.now())return null
 return read(db,'users/'+record.id)
}
const isOwner=u=>!!u&&owners.has(u.email)&&!u.disabled
function profile(u){return u?{nickname:u.nickname,alias:u.alias,owner:isOwner(u),disabled:!!u.disabled}:null}
function nickname(v){const s=String(v||'').trim().replace(/\s+/g,' ');requireOk(/^[\p{L}\p{M}\p{N} _-]{0,18}$/u.test(s),'Use up to 18 letters or numbers.');return s}
async function edit(db,id,patch){
 for(let i=0;i<6;i++){
 const k='users/'+id,old=await db.getWithMetadata(k,{type:'json'})
 const data={...old?.data,...patch}
 if((await db.setJSON(k,data,old?{onlyIfMatch:old.etag}:{onlyIfNew:true})).modified)return data
 }
 throw Error()
}
export async function access(req,x,viaWorker=false){
 requireOk(client,'Sign-in is unavailable.')
 const db=store()
 let s=sid(req)
 if(viaWorker){
 requireOk(/^[0-9a-f]{64}$/.test(x.ticket))
 const a=await read(db,'ticket/'+sha(x.ticket))
 requireOk(a&&a.until>Date.now()&&!!a.castle===(x.op==='castleVerify'),'Sign in again.')
 s=a.session
 }
 const u=await getUser(db,s,viaWorker)
 requireOk(u&&!u.disabled,'Sign in to play multiplayer, or ask your coach to restore access.')
 if(Date.now()-(u.active||0)>60000)await edit(db,u.id,{active:Date.now()})
 if(viaWorker&&x.op==='castleVerify')return {account:u.id.slice(0,32),admin:isOwner(u)}
 return {token:u.id.slice(0,32),name:u.nickname||u.alias}
}
export async function account(req){
 const out=(v,status=200,headers={})=>Response.json(v,{status,headers:{'cache-control':'private, no-store',...headers}})
 try{
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return out({},405)
 let body=await req.text();requireOk(body.length<10000)
 const x=JSON.parse(body)
 if(x.op==='verify'||x.op==='castleVerify')return out(await access(req,x,true))
 requireOk(req.headers.get('origin')===origin)
 if(!client)return out({configured:false},x.op==='status'?200:403)
 const db=store(),s=sid(req),u=await getUser(db,s)
 const set=(v,age)=>({'Set-Cookie':cookie+'='+v+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age})
 if(x.op==='status')return out({configured:true,client,user:profile(u)})
 if(x.op==='login'){
 const ticket=await new OAuth2Client().verifyIdToken({idToken:x.credential,audience:client})
 const p=ticket.getPayload()
 requireOk(p?.email_verified===true&&p.sub&&p.email)
 const id=sha('google/'+p.sub),email=p.email.toLowerCase()
 const user=await edit(db,id,{id,email,alias:'Knight-'+id.slice(-7),active:Date.now()})
 const fresh=random()
 await db.setJSON(key(fresh),{id,until:Date.now()+86400000})
 return out({user:profile(user)},200,set(fresh,86400))
 }
 if(x.op==='logout'){if(s)await db.delete(key(s));return out({},200,set('',0))}
 requireOk(u&&!u.disabled)
 if(x.op==='profile')return out({user:profile(await edit(db,u.id,{nickname:nickname(x.name)}))})
 if(x.op==='ticket'||x.op==='castleTicket'){
 const v=random()
 await db.setJSON('ticket/'+sha(v),{session:key(s),castle:x.op==='castleTicket',until:Date.now()+(x.op==='castleTicket'?7200000:3700000)})
 return out({ticket:v})
 }
 requireOk(isOwner(u))
 if(x.op==='list'){
 const {blobs}=await db.list({prefix:'users/'})
 const users=[]
 for(const b of blobs){const a=await read(db,b.key);if(a)users.push({id:a.id,email:a.email,name:a.nickname||a.alias,active:a.active,disabled:!!a.disabled,self:owners.has(a.email)})}
 return out({users:users.sort((a,b)=>b.active-a.active)})
 }
 if(x.op==='block'){
 requireOk(/^[a-f0-9]{64}$/.test(x.id)&&x.id!==u.id&&typeof x.disabled==='boolean')
 const a=await read(db,'users/'+x.id);requireOk(a&&!owners.has(a.email))
 await edit(db,x.id,{disabled:x.disabled});return out({ok:true})
 }
 return out({},403)
 }catch(e){return out({error:e.cause===403?e.message:'Cannot verify this request.'},403)}
}
