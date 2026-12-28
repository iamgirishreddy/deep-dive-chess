export type Point=[number,number]
// Project the unit square onto four ordered corners of the playing area.
export function flatten(src:ImageData,points:Point[]){
 const [a,b,c,d]=points
 for(let i=0;i<4;i++){
  const [p,q,r]=[points[i],points[(i+1)%4],points[(i+2)%4]]
  if((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])<10000)
   throw Error('Select the four outer corners clockwise, starting at top left. Use a larger photo if needed.')
 }
 const x=b[0]-c[0],y=b[1]-c[1],u=d[0]-c[0],v=d[1]-c[1],dx=a[0]-b[0]+c[0]-d[0],dy=a[1]-b[1]+c[1]-d[1]
 const g=(dx*v-dy*u)/(x*v-y*u),h=(dy*x-dx*y)/(x*v-y*u)
 const out=new ImageData(512,512)
 for(let i=0;i<512*512;i++){
  const s=(i%512+.5)/512,t=((i>>9)+.5)/512
  function pos(k:number,n:number){return Math.max(0,Math.min(n-1,Math.floor((a[k]*(1-s-t)+b[k]*(1+g)*s+d[k]*(1+h)*t)/(1+g*s+h*t))))}
  const j=4*(pos(1,src.height)*src.width+pos(0,src.width))
  for(let k=0;k<4;k++)out.data[4*i+k]=src.data[j+k]
 }
 return out
}
// Compare silhouettes against the two empty-square colours of this set.
const start='rnbqkbnrpppppppp' + '.'.repeat(32)+'PPPPPPPPRNBQKBNR'
export function samples(board:ImageData){
 const features:number[][]=[]
 for(let i=0;i<64;i++){
  const tile:number[]=[]
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   let n=0
   for(let j=0;j<4;j++)for(let k=0;k<4;k++){
    const p=4*(((i>>3)*64+4*y+j)*512+(i%8)*64+4*x+k)
    n+=(board.data[p]+2*board.data[p+1]+board.data[p+2])/64
   }
   tile.push(n)
  }
  const rim=tile.filter((_,j)=>j%16<2||j%16>=14||j<32||j>=224).sort((a,b)=>a-b)
  const bg=rim[64]
  features.push(tile.map(n=>Math.max(-1,Math.min(1,(n-bg)/70))))
 }
 return features
}
export function physical(board:ImageData,ref:number[][]){
 const uncertain:number[]=[]
 const cells=samples(board).map((tile,i)=>{
  const best=new Map<string,number>()
  ref.forEach((other,j)=>{
   const label=start[j]
   let score=Infinity
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    let distance=0
    for(let y=1;y<15;y++)for(let x=1;x<15;x++){
     const diff=tile[y*16+x]-other[(y+dy)*16+x+dx]
     distance+=diff*diff
    }
    score=Math.min(score,distance/196)
   }
   if(((i%8+(i>>3))%2)!==((j%8+(j>>3))%2))score+=.012
   best.set(label,Math.min(best.get(label)??Infinity,score))
  })
  const [a,b]=[...best].sort((a,b)=>a[1]-b[1])
  if(a[0]!=='.'||a[1]>.035||b[1]-a[1]<.01)uncertain.push(i)
  return a[0]
 })
 const placement=cells.join('').match(/.{8}/g)!.join('/').replace(/\.+/g,s=>String(s.length))
 return {fen:placement+' w - - 0 1',uncertain}
}

// Assisted setup for uncalibrated sets. Use central colour and local edges
// to suggest occupied squares. Never infer piece identity from colour alone.
export function occupancy(board:ImageData){
 const cells:string[]=[]
 for(let i=0;i<64;i++){
  let black=0,light=0,edge=0,n=0
  for(let y=14;y<54;y++)for(let x=12;x<52;x++){
   if((x-32)**2+(y-34)**2>400)continue
   const j=4*((64*(i>>3)+y)*512+64*(i%8)+x)
   const r=board.data[j],g=board.data[j+1],b=board.data[j+2]
   if(Math.max(r,g,b)<70)black++
   if(r>142&&r>=g-10&&r>b-6)light++
   if(Math.abs(g-board.data[j-8])+Math.abs(g-board.data[j-4096])>30)edge++
   n++
  }
  cells.push(black/n>.36?'p':light/n>.33&&edge/n>.048?'P':'.')
 }
 return cells
}
