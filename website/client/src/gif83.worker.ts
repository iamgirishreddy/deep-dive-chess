import {GIFEncoder,applyPalette} from './gifenc/index.js'
self.onmessage=({data:d})=>{
 try{
  const {side,palette,boards,tiles}=d
  const gif=GIFEncoder(),size=side*8,buf=new Uint8Array(size*size)
  const indexed:Record<string,Uint8Array>={}
  for(const k in tiles)indexed[k]=applyPalette(tiles[k],palette)
  for(let i=0;i<boards.length;i++){
   for(let n=0;n<64;n++){
    const tile=indexed[boards[i][n]]
    let out=(n>>3)*size*side+(n%8)*side
    for(let y=0;y<side;y++,out+=size)buf.set(tile.subarray(y*side,(y+1)*side),out)
   }
   gif.writeFrame(buf,size,size,{palette:i?undefined:palette,delay:i===boards.length-1?3000:i?1000:1750,repeat:0})
   if(i%10===0)self.postMessage({i})
  }
  gif.finish()
  const bytes=gif.bytes()
  self.postMessage({bytes},{transfer:[bytes.buffer]})
 }catch{self.postMessage({error:true})}
}
