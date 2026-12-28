// Run from project root with node --experimental-strip-types tests/physical74.mjs
import {samples,physical,flatten} from '../src/scan/physical.ts'
import assert from 'node:assert/strict'
global.ImageData=class{constructor(width,height){this.width=width;this.height=height;this.data=new Uint8ClampedArray(width*height*4)}}
const start='rnbqkbnrpppppppp'+'.'.repeat(32)+'PPPPPPPPRNBQKBNR'
function sample(cells){
 const img=new ImageData(512,512)
 for(let i=0;i<64;i++){
  const name=cells[i],r='pnbrqk'.indexOf(name.toLowerCase())
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const p=((64*(i>>3)+y)*512+64*(i%8)+x)*4
   const occupied=r>=0&&Math.hypot(x-32,y-32)<10+3*r
   const v=occupied?(name===name.toUpperCase()?245:12):((i%8+(i>>3))%2?92:165)
   img.data.set([v,v,v,255],p)
  }
 }
 return flatten(img,[[0,0],[512,0],[512,512],[0,512]])
}
const other=start.split('')
other[36]='P';other[52]='.';other[28]='p';other[12]='.'
const r=physical(sample(other),samples(sample(start)))
assert.equal(r.fen,'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w - - 0 1')
assert.throws(()=>flatten(sample(start),[[0,0],[0,512],[512,512],[512,0]]))
console.log('PASS synthetic calibration and changed position 1.e4 e5, invalid corner order rejected')
