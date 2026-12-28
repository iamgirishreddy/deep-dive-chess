import {library,words,type GameRow} from './library'
import {entries} from './starter'
self.onmessage=async({data:{q,files,extra,page}})=>{
 try{
  const parts=words(q)
  const test=(list:string[])=>parts.every(t=>list.some(w=>w.startsWith(t)))
  const filename=(k:string)=>test(words(JSON.parse(k).join(' ')))
  const matches:string[]=[],rows:GameRow[]=[]
  let skip=page*30,skipFile=page*15
  for(const key of [...files,...extra])if(filename(key)&&skipFile--<=0){matches.push(key);if(matches.length>15)break}
  function accept(r:GameRow){
   if(test([...r.terms,...words([r.folder,r.source,r.result].join(' '))])&&skip--<=0)rows.push(r)
   return rows.length>30
  }
  const db=await library
  // Folder names and results may be missing from older terms indexes.
  const names=new Set<string>()
  for(const key of files)for(const word of words(JSON.parse(key).join(' ')))names.add(word)
  const first=parts.filter(t=>!['0','1','2'].includes(t)&&![...names].some(n=>n.startsWith(t))).sort((a,b)=>b.length-a.length)[0]
  let scan=true
  if(first){
   const probe=await db.getAllFromIndex('catalog','terms',IDBKeyRange.bound(first,first+'\uffff'),128)
   const unique=new Map(probe.map(r=>[r.id,r]))
   if(probe.length<128){Array.from(unique.values()).some(accept);scan=false}
  }
  let after:string|undefined
  while(scan&&rows.length<=30){
   const batch:GameRow[]=await db.getAll('catalog',after?IDBKeyRange.lowerBound(after,true):undefined,512)
   if(batch.some(accept)||batch.length<512)break
   after=batch[511].id
  }
  for(const key of extra){
   if(rows.length>30)break
   const records=await entries(key)
   if(records.some(r=>accept(r.row)))break
  }
  self.postMessage({matches,rows})
 }catch{self.postMessage({error:true})}
}
