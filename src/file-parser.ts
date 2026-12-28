import {PgnParser,makePgn,type Game,type PgnNodeData} from 'chessops/pgn'
import {PgnText} from './pgn-text'

// Preserve the old IDs of later games when an earlier damaged header is repaired.
export function fileParser(accept:(game:Game<PgnNodeData>,ordinal:number,fragments:string[])=>void){
 const cleaned=new PgnText(),original=new PgnText(false)
 let ordinal=0,lines:string[]=[],changed=false,error:Error|undefined
 const parser=new PgnParser((game,err)=>{
   if(err){error=err;return}
   const fragments:string[]=[]
   if(changed){
     const legacy=new PgnParser((g,e)=>{
       if(e){error=e;return}
       g.headers.delete('PocketPGNSource');g.headers.delete('PocketPGNFolder')
       fragments.push(makePgn(g))
     },undefined,32_000_000)
     legacy.parse(lines.join('\n'))
   }
   accept(game,ordinal,fragments)
   ordinal+=Math.max(1,fragments.length)
   lines=[];changed=false
 },undefined,32_000_000)
 return (raw:string,final=false)=>{
   const a=cleaned.push(raw,final).split('\n'),b=original.push(raw,final).split('\n')
   for(let i=0;i<a.length-(final?0:1);i++){
     if(lines.length||b[i].trim())lines.push(b[i])
     changed ||= a[i]!==b[i]
     parser.parse(a[i]+'\n',{stream:true})
     if(error)throw error
   }
   if(final){parser.parse('');if(error)throw error}
 }
}
