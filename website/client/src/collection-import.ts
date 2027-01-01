import {makePgn} from 'chessops/pgn'
import {sha256} from '@noble/hashes/sha2.js'
import {bytesToHex} from '@noble/hashes/utils.js'
import {library,words,type GameRow} from './library'
import {fileParser} from './file-parser'
const limit=24*1024*1024
const checksumTable=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?(n>>>1)^0xedb88320:n>>>1;return n>>>0})
async function archive(file:File){
  if(file.size>limit)throw Error('ZIP exceeds the 24 MB test import limit.')
  const data=await file.arrayBuffer(),v=new DataView(data)
  const u16=(p:number)=>v.getUint16(p,true),u32=(p:number)=>v.getUint32(p,true)
  let end=data.byteLength-22
  while(end>=Math.max(0,data.byteLength-65557)&&u32(end)!==0x06054b50)end--
  if(end<0||u32(end)!==0x06054b50)throw Error('Invalid ZIP directory.')
  const entries=u16(end+10)
  if(entries>512||u16(end+4)||u16(end+6))throw Error('Unsupported or oversized ZIP directory.')
  let offset=u32(end+16),total=0
  const files:File[]=[]
  for(let i=0;i<entries;i++){
    if(u32(offset)!==0x02014b50)throw Error('Corrupt ZIP directory.')
    const method=u16(offset+10),crc=u32(offset+16),packed=u32(offset+20),size=u32(offset+24),nameLen=u16(offset+28)
    const local=u32(offset+42),flags=u16(offset+8)
    const path=new TextDecoder().decode(data.slice(offset+46,offset+46+nameLen))
    offset+=46+nameLen+u16(offset+30)+u16(offset+32)
    if(!/\.pgn$/i.test(path)||path.startsWith('__MACOSX/'))continue
    total+=size
    if(total>limit||files.length>=100)throw Error('ZIP expands beyond 24 MB or 100 PGNs.')
    if(flags&1||![0,8].includes(method)||u32(local)!==0x04034b50)throw Error('Encrypted or unsupported ZIP entry.')
    const start=local+30+u16(local+26)+u16(local+28)
    if(start+packed>end)throw Error('Truncated ZIP entry.')
    const raw=file.slice(start,start+packed).stream()
    const reader=(method===8?raw.pipeThrough(new DecompressionStream('deflate-raw')):raw).getReader()
    const parts:ArrayBuffer[]=[];let length=0,check=-1
    for(;;){const {value,done}=await reader.read();if(done)break
      length+=value.length;if(length>size){await reader.cancel();throw Error('Invalid ZIP expanded length.')}
      for(const byte of value)check=checksumTable[(check^byte)&255]^(check>>>8)
      parts.push(new Uint8Array(value).buffer)
    }
    if(length!==size||((check^-1)>>>0)!==crc)throw Error('ZIP integrity check failed.')
    files.push(new File(parts,path.split(/[\\/]/).at(-1)!))
  }
  if(!files.length)throw Error('This ZIP contains no PGN files.')
  return files
}
export async function importCollection(file:File){
  const zipped=/\.zip$/i.test(file.name)
  if(zipped)postMessage({stage:'Extracting '+file.name+'…'})
  const files=zipped?await archive(file):[file]
  const pending=new Map<string,{row:GameRow;pgn:string}>()
  const originals=new Map<string,File>()
  let parsed=0
  for(const part of files){
    if(part.size>limit)throw Error('Collection exceeds 24 MB.')
    const raw=await part.arrayBuffer()
    const prefix=JSON.stringify([part.name,bytesToHex(sha256(new Uint8Array(raw)))])
    const source=part.name,folder='',seq={n:0}
    originals.set(prefix,part)
    const parse=fileParser((g,ordinal)=>{
      seq.n++
      if(++parsed>25000)throw Error('Too many games in this collection.')
      const id=prefix+'/'+ordinal
      const white=g.headers.get('White')||'?',black=g.headers.get('Black')||'?',event=g.headers.get('Event')||'?'
      pending.set(id,{row:{id,white,black,event,source,folder,result:g.headers.get('Result')||'*',terms:words([white,black,event,source,g.headers.get('Opening'),g.headers.get('Date'),g.headers.get('ECO')].join(' '))},pgn:makePgn(g)})
    })
    parse(new TextDecoder().decode(raw),true)
    if(!seq.n)throw Error('No games in '+source)
  }
  if(!pending.size)throw Error('No public games found.')
  postMessage({stage:'Adding to Library…'})
  const tx=(await library).transaction(['catalog','games','fileDates','originals'],'readwrite')
  let added=0
  try{
    for(const [key,blob] of originals)await tx.objectStore('originals').put(blob,key)
    for(const {row,pgn} of pending.values()){
      if(await tx.objectStore('catalog').getKey(row.id)!==undefined)continue
      if(await tx.objectStore('catalog').index('collection').getKey(['',row.source])===undefined)await tx.objectStore('fileDates').put(Date.now(),JSON.stringify(['',row.source]))
      await tx.objectStore('catalog').add(row);await tx.objectStore('games').add(pgn,row.id);added++
    }
    await tx.done
  }catch(e){try{tx.abort()}catch{}throw e}
  const first=[...pending.values()][0].row
  postMessage({done:true,added,parsed,firstId:first.id,firstCollection:JSON.stringify(['',first.source])})
}
