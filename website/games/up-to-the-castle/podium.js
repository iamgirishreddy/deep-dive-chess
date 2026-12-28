'use strict'
function celebrate(){
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(let i=0;i<44;i++){
 const c=document.createElement('i');c.className='paper';c.style.cssText='left:'+Math.random()*98+'%;background:'+['#ffe066','#57ecce','#ff8295','#8ebdff'][i%4]+';animation-delay:'+Math.random()*.9+'s'
 document.body.append(c);setTimeout(()=>c.remove(),3300)
 }
}
function showPodium(){
 const a=race.players
 if(!a.length)return
 const rate=p=>p.solved?Math.round(100*p.solved/(p.solved+p.misses))+'%':'—'
 const win=(label,score,min=1)=>{
 const list=a.filter(p=>p.solved>=min&&score(p)>0).sort((x,y)=>score(y)-score(x))
 if(!list.length)return ''
 return '<div>'+label+'<strong>'+list.filter(p=>score(p)===score(list[0])).map(p=>p.name).join(', ')+'</strong></div>'
 }
 $('podium').innerHTML='<div class="winners">'+a.slice(0,3).map((p,i)=>'<div><b>'+['👑 Winner','🥈 2nd','🥉 3rd'][i]+'</b><strong>'+p.name+'</strong>'+p.best+'%</div>').join('')+'</div><div class="badges">'+
 win('🧠 Most solved',p=>p.solved)+win('🎯 Accuracy',p=>p.solved/(p.solved+p.misses),3)+win('⚡ Quick thinker',p=>p.badges?.seconds?p.solved/p.badges.seconds:0,3)+win('🔥 Best streak',p=>p.badges?.streak)+win('🌱 Comeback',p=>p.badges?.recovery,0)+'</div><h3>All climbers</h3>'
 $('players').innerHTML=a.map((p,i)=>'<div class="racer '+(p.me?'me':'')+'"><b>'+(i+1)+'</b><span>'+p.name+(p.me?' · You':'')+'</span><small>'+(p.hp!=null&&p.best===95?'♥ '+p.hp+' · ':'')+p.solved+' solved · '+rate(p)+(dragonSummary(p)?'<br>'+dragonSummary(p):'')+'</small><b>'+p.best+'%</b></div>').join('')+'<p>Accuracy = solves ÷ (solves + wrong moves). Speed and accuracy awards need three solves.</p>'
}
async function insights(){
 roomBox('Owner insights','<div id="insData">Fetching room totals…</div>')
 const out=$('insData')
 action('Refresh',insights);action('Back',home)
 action('Lock hosting',lockAccess)
 try{
 const {rooms,now,limit,games,joins,messages}=await call({op:'insights'})
 const live=rooms.filter(r=>!r.start||r.finish>now),total=(list,k)=>list.reduce((n,r)=>n+(r[k]||0),0)
 const vals=[['Races today · IST',games],['Entries today',joins],['Open rooms',live.length],['Connected racers',total(live.filter(r=>now-r.stamp<15000),'online')],['Recent solves',total(rooms,'solved')],['Incoming messages today',messages]]
 out.innerHTML='<div class="badges">'+vals.map(([label,n])=>'<div>'+label+'<strong>'+n+'</strong></div>').join('')+'</div><p>Room snapshots · use Refresh for updates. Finished rooms remain for 15 minutes. Check Cloudflare for billable usage. Message totals are approximate.</p>'+rooms.sort((a,b)=>b.stamp-a.stamp).map(r=>'<p>'+(!r.start?'Lobby':r.finish>now?'Racing':'Finished')+' · '+r.players+' racers · '+r.solved+' solves</p>').join('')
 out.insertAdjacentHTML('beforeend','<label>Maximum open rooms<select id="roomLimit">'+Array.from({length:11},(_,i)=>'<option value="'+i+'" '+(i===limit?'selected':'')+'>'+(i||'Pause new rooms')+'</option>').join('')+'</select></label><button id="limitApply">Apply limit</button>')
 out.querySelector('#limitApply').onclick=async()=>{try{await call({op:'limits',limit:+$('roomLimit').value});await insights()}catch(err){out.textContent=err.message}}
 }catch(e){out.textContent=e.message}
}
