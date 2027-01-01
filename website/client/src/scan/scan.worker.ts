import {frames} from './page'
import {findBoardByFrame,findBoardByPattern} from './pattern'
import {rgbaToGray,extractTiles} from './tiles'
import {findChessboardCorners,snapCorners} from './detect'
import {probsToPlacement,resolveOrientation} from './fen'
self.onmessage=async({data}:{data:{image:ImageData;root:string;batch?:boolean;manual:boolean;print:boolean}})=>{
 try{
  const img=rgbaToGray(data.image.data,data.image.width,data.image.height)
  const boxes=data.batch?frames(img):[]
  const frame=!boxes.length&&data.print&&!data.manual?findBoardByFrame(img):null
  const rect=data.manual?{x0:0,y0:0,x1:img.width,y1:img.height}:boxes[0]||frame||findChessboardCorners(img)||findBoardByPattern(img)?.box
  if(!rect)throw Error('No board found. Crop to a straight-on diagram.')
  const asset=(name:string)=>fetch(new URL('scan/'+name,data.root)).then(r=>{if(!r.ok)throw Error('Scanner assets unavailable');return r.arrayBuffer()})
  const [module,weights]=await Promise.all([asset('classifier.wasm'),asset(data.print?'print.bin':'weights.bin')])
  const {instance}=await WebAssembly.instantiate(module)
  const net=instance.exports as unknown as {memory:WebAssembly.Memory;weight_ptr:()=>number;input_ptr:()=>number;predict:()=>number}
  const mem=new Float32Array(net.memory.buffer);mem.set(new Float32Array(weights),net.weight_ptr()/4)
  function classify(box:NonNullable<typeof rect>){
   const tiles=extractTiles(img,box),prob=new Float32Array(64*13)
   for(let i=0;i<64;i++){
    mem.set(tiles.subarray(i*1024,(i+1)*1024),net.input_ptr()/4)
    const o=net.predict()/4,logits=mem.subarray(o,o+13),max=Math.max(...logits)
    const exp=logits.map(x=>Math.exp(x-max)),sum=exp.reduce((a,b)=>a+b,0)
    prob.set(exp.map(x=>x/sum),13*i)
   }
   return probsToPlacement(prob)
  }
  if(data.batch){
   const items=[]
   if(boxes.length>24)throw Error('Too many possible boards. Try a smaller section.')
   const candidates=boxes.length?boxes:[rect]
   for(const [i,box] of candidates.entries()){
    postMessage({progress:'Reading diagram '+(i+1)+' of '+candidates.length+'…'})
    let best=classify(box)
    function score(v:typeof best){return v.meanConfidence-.12*['k','K'].filter(c=>v.placement.split(c).length!==2).length}
    for(const factor of [.009,.017,-.006]){
     if(best.minConfidence>.96)break
     const d=factor*(box.x1-box.x0)
     const trial=classify({x0:box.x0+d,y0:box.y0+d,x1:box.x1-d,y1:box.y1-d})
     if(score(trial)>score(best))best=trial
    }
    if(!/[kK]/.test(best.placement))continue
    const result=resolveOrientation(best.placement)
    const uncertain=best.confidences.flatMap((p,i)=>p<.9?[result.orientation==='white'?(i^56):(i^7)]:[])
    items.push({fen:result.placement+' w - - 0 1',uncertain,box:[box.x0/img.width,box.y0/img.height,box.x1/img.width,box.y1/img.height]})
   }
   if(!items.length)throw Error('No diagrams recognised. Mark a board manually.')
   postMessage({items});return
  }
  let read=classify(rect)
  if(!data.manual&&read.minConfidence<.85){
   const alt=data.print?findBoardByPattern(img):null
   function score(r:typeof read){return r.meanConfidence-(['k','K'].filter(c=>r.placement.split(c).length!==2).length*.12)}
   for(const box of [alt&&alt.fit>.82?alt.box:null,frame?findChessboardCorners(img):null,snapCorners(img,rect)]){
    if(!box)continue
    const other=classify(box)
    if(score(other)>score(read))read=other
    if(read.minConfidence>.9)break
   }
  }
  if(!/[kK]/.test(read.placement)&&read.meanConfidence<.8)throw Error('Try marking all four corners or switching diagram type.')
  const result=resolveOrientation(read.placement)
  const uncertain=read.confidences.flatMap((p,i)=>p<.9?[result.orientation==='white'?(i^56):(i^7)]:[])
  postMessage({fen:result.placement+' w - - 0 1',uncertain})
 }catch(e){postMessage({error:String(e)})}
}
