async function account(op,data={}){
 const res=await fetch('/.netlify/functions/account',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,...data})})
 const v=await res.json();if(!res.ok)throw Error(v.error||'Sign-in unavailable.');return v
}
const gate=document.querySelector('#gate'),people=document.querySelector('#people')
let session={},ticket=''
function buttonFor(parent,label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{try{await fn()}catch(e){alert(e.message)}};parent.append(b)
}
async function directory(){
 people.replaceChildren()
 try{
 const {users}=await account('list')
 people.append(users.length+' accounts · '+users.filter(p=>Date.now()-p.active<120000).length+' active in the last 2 minutes')
 for(const p of users){
 const row=document.createElement('article')
 row.textContent=p.name+' · '+p.email+' · Last seen '+new Date(p.active).toLocaleString()+' · '+(p.disabled?'Suspended':'Active')
 if(!p.self)buttonFor(row,p.disabled?'Restore':'Suspend',async()=>{
 if(confirm((p.disabled?'Restore':'Suspend')+' multiplayer for '+p.name+'?')){await account('block',{id:p.id,disabled:!p.disabled});directory()}
 })
 people.append(row)
 }
 }catch{people.textContent='Owner access required.'}
}
async function initAccount(){
 try{
 session=await account('status')
 if(!session.configured){gate.textContent=people?'Owner sign-in is not configured. Access is locked.':'';return}
 const u=session.user
 gate.replaceChildren()
 if(!u){
 const target=document.createElement('div');gate.append(target)
 const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client'
 script.onerror=()=>{gate.textContent='Google sign-in could not load. Allow accounts.google.com and reload.'}
 script.onload=()=>{
 google.accounts.id.initialize({client_id:session.client,callback:async({credential})=>{
 try{await account('login',{credential});location.reload()}catch{alert('Could not verify sign-in.')}
 }})
 google.accounts.id.renderButton(target,{theme:'filled_blue',size:'medium'})
 }
 document.head.append(script)
 }else{
 gate.append(u.disabled?'Multiplayer suspended':u.nickname||u.alias)
 buttonFor(gate,'Sign out',async()=>{await account('logout');location.reload()})
 if(people){
 if(!u.owner){people.textContent='Owner access required.';return}
 buttonFor(gate,'Refresh',directory);await directory()
 }else{
 document.querySelector('#nick').value=u.nickname||''
 if(u.owner)buttonFor(gate,'Manage players',()=>location.assign('/admin'))
 }
 }
 }catch{gate.textContent=people?'Access locked.':'Sign-in temporarily unavailable.'}
}
const readyAccount=initAccount()
