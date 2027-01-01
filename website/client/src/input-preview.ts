import {makePgn,startingPosition,type Game,type PgnNodeData,type Node} from 'chessops/pgn'
import {playStudyMove} from './study-move'
import {parseFen} from 'chessops/fen'
import {fileParser} from './file-parser'
import {parseGameLink} from './game-link'

export interface ImportEntry {pgn:string;white:string;black:string;event:string;result:string}
export interface InputPreview {entries?:ImportEntry[];invalid?:string[];count:number;single?:string;link?:string;error?:string}

function checkGame(game:Game<PgnNodeData>){
  if(game.headers.get('DeepDiveMode')==='Free'&&!game.moves.children.length){
    const setup=game.headers.get('FEN')
    if(setup&&parseFen(setup).isOk&&/^(?:[a-h][1-8][a-h][1-8](?:\s+|$))*$/.test((game.headers.get('DeepDiveMoves')??'').trim()))return
    throw Error('The free-study position or recorded moves are malformed.')
  }
  const start=startingPosition(game.headers)
  if(start.isErr)throw Error('The starting position is invalid. Check the FEN before importing.')
  const namedStudy=['Event','White','Black'].some(tag=>{const name=game.headers.get(tag);return name&&name!=='?'})
  if(!game.moves.children.length&&!game.headers.has('FEN')&&!(namedStudy&&game.comments?.length))
    throw Error('No moves or starting position found. Paste a PGN score or a FEN position.')
  const pending:{node:Node<PgnNodeData>;position:typeof start.value}[]=[{node:game.moves,position:start.value}]
  while(pending.length){
    const {node,position}=pending.pop()!
    for(const child of node.children){
      // chessops 0.15.1 applies castling normalisation to the numeric pass.
      if(child.data.san==='OOOO')child.data.san='--'
      const next=position.clone()
      if(!playStudyMove(next,child.data.san))throw Error('Cannot play '+position.fullmoves+(position.turn==='white'?'. ':'... ')+child.data.san+'. Check the score or variation.')
      pending.push({node:child,position:next})
    }
  }
}

// chessops deliberately ignores unrecognised text. Check gaps before its tolerant
// parser normalises them away, while allowing annotations and PGN escape lines.
function checkNotation(){
  let tail='',comment=false,branches=0
  const token=/\s+|\[\s*[A-Za-z0-9_]+\s+"(?:[^"\\]|\\.)*"\s*\]|\d+\.(?:\.\.)?|\.{3}|--|Z0|0000|@@@@|1[-–—]0|0[-–—]1|1\/2[-–—]1\/2|\*|(?:[NBKRQ]?[a-h]?[1-8]?[-x]?[a-h][1-8](?:=?[nbrqkNBRQK])?|[pnbrqkPNBRQK]?@[a-h][1-8]|[O0o][-–—][O0o](?:[-–—][O0o])?)[+#]?|\$\d{1,4}|[?!]{1,2}|[()]/y
  return (chunk:string,final=false)=>{
    const lines=(tail+chunk).split('\n')
    tail=final?'':lines.pop()??''
    for(const line of lines){
      if(!comment&&line.startsWith('%'))continue
      for(let i=0;i<line.length;){
        if(comment){const end=line.indexOf('}',i);if(end<0)break;comment=false;i=end+1;continue}
        if(line[i]===';')break
        if(line[i]==='{'){comment=true;i++;continue}
        token.lastIndex=i
        const match=token.exec(line)
        if(!match)throw Error('Unrecognised PGN text near “'+line.slice(i,i+22).trim()+'”. Paste the score, including its move numbers.')
        if(match[0]==='(')branches++
        if(match[0]===')'&&--branches<0)throw Error('Unexpected closing parenthesis in a variation.')
        i=token.lastIndex
      }
    }
    if(final&&(comment||branches))throw Error('An annotation or variation is unfinished. Check the end of the PGN.')
  }
}

export async function previewInput(blob:Blob):Promise<InputPreview>{
  let count=0
  const entries:ImportEntry[]=[],invalid:string[]=[]
  try{
    if(blob.size<4096){
      const value=(await blob.text()).trim()
      if(/^https?:\/\/\S+$/i.test(value)){parseGameLink(value);return {link:value,count:0}}
      if(!value.includes('\n')&&value.split(/\s/)[0].split('/').length===8){
        if(parseFen(value).isErr)throw Error('Check the FEN and side to move.')
        blob=new Blob(['[SetUp "1"]\n[FEN "'+value+'"]\n\n*'])
      }
    }
    const parse=fileParser(game=>{
      count++
      try{checkGame(game)}catch(e){invalid.push('Game '+count+': '+(e instanceof Error?e.message:String(e)));return}
      const h=game.headers
      entries.push({pgn:makePgn(game),white:h.get('White')||'?',black:h.get('Black')||'?',event:h.get('Event')||'?',result:h.get('Result')||'*'})
    })
    const syntax=checkNotation()
    const feed=(chunk:string,final=false)=>{syntax(chunk,final);parse(chunk,final)}
    const decoder=new TextDecoder()
    for(let offset=0;offset<blob.size;offset+=65536)feed(decoder.decode(await blob.slice(offset,offset+65536).arrayBuffer(),{stream:true}))
    feed(decoder.decode(),true)
    if(!count)throw Error('No game found. Paste the moves or a starting position.')
    if(invalid.length===count)return {count:0,error:invalid.join(' ')}
    return {count,entries,invalid,single:count===1?entries[0].pgn:undefined}
  }catch(error){return {count:0,error:(count?'Game '+count+': ':'')+(error instanceof Error?error.message:String(error))}}
}
