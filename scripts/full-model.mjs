// SF19 19.0.1 stores the NNUE network in active WASM data segments.
// Retain all code and segment headers. Record the offsets of the model bytes.
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
const wasm=await readFile(new URL('../node_modules/stockfish/bin/stockfish-19-single.wasm',import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
if(sha(wasm)!=='991bede2f253ebb08ff01fcc48270f4b9c8e66b12d5bd5f8d6f52eb3e3b3a740')throw Error('Review SF19 layout before updating')
const base=35488, net=Buffer.alloc(98511183), parts=[]
let i=8,last=0,end=0
function number(){let v=0,s=0,b;do{b=wasm[i++];v+=(b&127)*2**s;s+=7}while(b&128);return v}
function int(v){const b=Buffer.alloc(4);b.writeInt32BE(v);parts.push(b)}
while(i<wasm.length){
 const type=wasm[i++],size=number()
 if(type!==11){i+=size;continue}
 for(let n=number();n;n--){
  if(number()!==0||wasm[i++]!==65)throw Error('data')
  const pos=number()-base
  if(wasm[i++]!==11)throw Error('offset')
  const len=number(),start=Math.max(0,pos),stop=Math.min(net.length,pos+len)
  if(stop>start){
   if(start<end)throw Error('overlap')
   const at=i+start-pos
   int(at-last);parts.push(wasm.subarray(last,at));int(start-end);int(stop-start)
   last=at+stop-start;end=stop;wasm.copy(net,start,at,last)
  }
  i+=len
 }
 break
}
if(sha(net)!=='1a298aa575a085434d29027978dc36867fe9c5bcea9376654b7a8eba1e52dfc2')throw Error('NNUE mismatch')
int(wasm.length-last);parts.push(wasm.subarray(last));int(net.length-end);int(0)
await writeFile(new URL('../public/engine/full.layout',import.meta.url),Buffer.concat(parts))
