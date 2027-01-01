import {makePgn, type ChildNode, type Node, type PgnNodeData} from 'chessops/pgn'
import {positionAt,readGame,type Path} from './chess'
import {library,recordNewFile,words,type GameRow} from './library'

export interface DraftOrigin {id:string;pgn:string;path:Path}
export interface Draft {pgn:string;origin?:DraftOrigin;folder?:string;file?:string}

function merge(parent:Node<PgnNodeData>,incoming:Node<PgnNodeData>){
  const pending=[[parent,incoming]]
  while(pending.length){
    const [target,source]=pending.pop()!
    for(const child of source.children){
      const existing=target.children.find(n=>n.data.san===child.data.san)
      if(!existing){target.children.push(child);continue}
      for(const key of ['comments','startingComments'] as const){
        if(child.data[key]?.length) existing.data[key]=[...new Set([...(existing.data[key]??[]),...child.data[key]!])]
      }
      if(child.data.nags?.length)existing.data.nags=[...new Set([...(existing.data.nags??[]),...child.data.nags])]
      pending.push([existing,child])
    }
  }
}

export async function saveLine(origin:DraftOrigin,draft:string,replace:number|null){
  const game=readGame(origin.pgn),anchor=positionAt(game,origin.path),line=readGame(draft)
  if(!line.moves.children.length || positionAt(line,[]).fen!==anchor.fen)throw Error('Start the analysis from the same position and enter a move first.')
  if(line.comments?.length){
    const owner:{comments?:string[]}=origin.path.length?(anchor.node as ChildNode<PgnNodeData>).data:game
    owner.comments=[...new Set([...(owner.comments??[]),...line.comments])]
  }
  if(replace===null)merge(anchor.node,line.moves)
  else{
    const target=anchor.node.children[replace]
    if(!target || line.moves.children.length!==1)throw Error('Replacement requires one first move in the draft.')
    const replacement=line.moves.children[0]
    if(anchor.node.children.some((c,i)=>i!==replace && c.data.san===replacement.data.san))throw Error('That move already exists. Use Add variation to merge your analysis.')
    anchor.node.children[replace]=replacement
  }
  const first=anchor.node.children.findIndex(n=>n.data.san===line.moves.children[0].data.san)
  const pgn=makePgn(game)
  const db=await library
  const tx=db.transaction(['games','catalog'],'readwrite')
  const row=await tx.objectStore('catalog').get(origin.id)
  if(!row || await tx.objectStore('games').get(origin.id)!==origin.pgn)throw Error('The original game changed. Save this analysis as a new game.')
  await tx.objectStore('games').put(pgn,origin.id)
  await tx.done
  return {row,pgn,path:[...origin.path,first]}
}

export async function saveCopy(pgn:string,name:string,folder:string,target?:{id:string;pgn:string}){
  const game=readGame(pgn)
  const event=game.headers.get('Event')??'?'
  const value=makePgn(game)
  const row:GameRow={id:target?.id??crypto.randomUUID(),event,source:name,date:game.headers.get('Date'),round:game.headers.get('Round'),white:game.headers.get('White')??'?',black:game.headers.get('Black')??'?',result:game.headers.get('Result')??'*',folder,terms:[]}
  row.terms=words([event,name,row.white,row.black,folder,game.headers.get('Opening'),game.headers.get('Date'),game.headers.get('ECO')].join(' '))
  const tx=(await library).transaction(['catalog','games','fileDates'],'readwrite')
  if(target && await tx.objectStore('games').get(target.id)!==target.pgn)throw Error('The saved game changed. Reopen the save dialog.')
  if(target){
    const old=await tx.objectStore('catalog').get(target.id)
    if(!old||old.source!==name||(old.folder??'')!==folder)throw Error('This game moved. Reopen the save dialog.')
    row.appendedAt=old.appendedAt;row.personalSide=old.personalSide
  }else{
    const siblings=await tx.objectStore('catalog').index('collection').getAll([folder,name])
    row.appendedAt=siblings.reduce((n,r)=>Math.max(n,r.appendedAt??0),Date.now())+1
  }
  await recordNewFile(tx.objectStore('catalog').index('collection'),tx.objectStore('fileDates'),folder,name)
  await Promise.all([tx.objectStore('catalog').put(row),tx.objectStore('games').put(value,row.id),tx.done])
  return {row,pgn:value,path:[]}
}
