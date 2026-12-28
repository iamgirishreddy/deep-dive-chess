// Usage: pass the folder of three private, unmodified photos. No images in release.
import {flatten,occupancy} from '../src/scan/physical.ts'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
global.ImageData=class{constructor(width,height){this.width=width;this.height=height;this.data=new Uint8ClampedArray(width*height*4)}}
const a='r1bq1rk1/ppp2ppp/2n5/3p4/3Pn3/2PB1N2/P4PPP/R1BQ1RK1'
const b='r4rk1/ppp2ppp/2n5/5b2/3Pp2q/2P5/PB1N1PPP/R2Q1RK1'
for(const [name,corners,pos] of [[28795,[[378,276],[1063,284],[1204,979],[254,1004]],a],[28796,[[378,212],[1144,223],[1422,920],[72,902]],b],[28797,[[346,105],[1167,144],[1184,963],[314,970]],b]]){
 const img=new ImageData(1536,1152)
 img.data.set(execFileSync('python',['-c','import sys,PIL.Image as I;sys.stdout.buffer.write(I.open(sys.argv[1]).convert("RGBA").tobytes())',process.argv[2]+'/'+name+'.jpg'],{maxBuffer:8000000}))
 const cells=occupancy(flatten(img,corners)).reverse()
 const expected=pos.replaceAll('/','').replace(/[1-8]/g,n=>'.'.repeat(+n)).replace(/[A-Z]/g,'P').replace(/[a-z]/g,'p')
 const errors=cells.flatMap((c,i)=>c===expected[i]?[]:['abcdefgh'[i%8]+(8-(i>>3))+expected[i]+'->'+c])
 console.log(name,64-errors.length,'/64 occupancy & colour',errors)
 assert.ok(errors.length<=8);assert.equal(cells.length,64)
}
