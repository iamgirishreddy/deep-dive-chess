'use strict'
let climbDeck, dragonDeck
function positionKey(q){
 return q.fen?q.fen.trim().split(/\s+/).slice(0,4).join(' '):String(q.a)
}
function sourceDeck(pack,set,label){
 return pack|| (set?set.ids.map(i=>bank[i]):bank.filter(q=>label===names[0]||q.mode===(label===names[1]?'capture':'mate')))
}
function uniqueDeck(deck){
 const seen=new Set()
 return deck.filter(q=>{const k=positionKey(q);if(seen.has(k))return false;seen.add(k);return true})
}
function mixDeck(deck,rand){
 for(let i=deck.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 return deck
}
function reserveSize(n,r){
 return Math.min(n-1,Math.max(r.hearts,Math.min(r.hearts*3,Math.floor(n/3))))
}
function checkDeck(data){
 const r=data.rules
 if(!r.boss||r.reserve===false)return true
 const n=uniqueDeck(sourceDeck(data.pack,data.set,names[data.mode])).length
 if(n<=r.hearts)throw Error('Only '+n+' distinct positions. Select at least '+(r.hearts+1)+', reduce hearts or turn off the reserve.')
 const count=reserveSize(n,r)
 if(count<r.hearts*2||n-count<10)
 return window.confirm('Only '+(n-count)+' climbing and '+count+' dragon puzzles. Timeouts or healing may exhaust the reserve and require review. Continue?')
 return true
}
function prepareDeck(){
 const pack=sourceDeck(playingPack,race?.config.set,mode)
 climbDeck=pack;dragonDeck=[]
 if(!rules.boss)return
 const seed=race?.seed??(Math.random()*2**31|0)
 const distinct=uniqueDeck(pack)
 if(rules.shuffle!==false)mixDeck(distinct,rng(seed^91327))
 if(rules.reserve!==false&&distinct.length>rules.hearts){
   dragonDeck=distinct.splice(-reserveSize(distinct.length,rules))
   climbDeck=distinct
 }else dragonDeck=distinct
 if(rules.common===false&&race){
   let salt=seed
   for(const ch of race.key||'')salt=Math.imul(salt^ch.charCodeAt(0),16777619)
   mixDeck(dragonDeck,rng(salt))
 }
 if(rules.progressive!==false&&dragonDeck.every(q=>Number.isFinite(q.rating))){
   dragonDeck.sort((a,b)=>a.rating-b.rating)
   // Use a spread of ratings on the first pass, leave other positions for timeouts.
   const hearts=Math.min(rules.hearts,dragonDeck.length)
   const first=Array.from({length:hearts},(_,i)=>dragonDeck[Math.floor(i*(dragonDeck.length-1)/Math.max(1,hearts-1))])
   if(rules.common===false&&race&&hearts>1){
     // Pick a private alternative within each ascending rating band.
     const seed2=[...(race.key||'')].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),31),seed)
     const r=rng(seed2)
     for(let i=0;i<hearts;i++){
       const low=Math.floor(i*dragonDeck.length/hearts)
       const high=Math.floor((i+1)*dragonDeck.length/hearts)
       first[i]=dragonDeck[low+Math.floor(r()*(high-low))]
     }
   }
   dragonDeck=first.concat(dragonDeck.filter(q=>!first.includes(q)))
 }
}
function dragonSummary(p){
 const d=p.duel||(p.me?stats?.duel:null)
 if(!d)return ''
 return 'Dragon · '+d.clean+' first try'+(p.best===100?' · '+Math.ceil(d.ms/1000)+'s':'')
}
