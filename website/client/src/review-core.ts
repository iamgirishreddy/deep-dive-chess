import {verifyShortMate} from './short-mate'
import {INITIAL_FEN} from 'chessops/fen'
import {candidate as tacticalCandidate,verifyTactic,type Tactic} from './tactical'
import {standardUci,proposesMaterial,investigateMaterial,type Material} from './material'
import {useEffect,useMemo,useRef,useState} from 'react'
import {openDB} from 'idb'
import {saveCopy} from './analysis-save'
import type {EnginePack} from './engines'
import {makePgn,startingPosition} from 'chessops/pgn'
import {makeFen} from 'chessops/fen'
import {makeUci} from 'chessops/util'
import {makeSan,parseSan} from 'chessops/san'
import {readGame} from './chess'
import {notation} from './engine'
import {investigate} from './decision-evidence'
import {localEngine,type Analysis} from './local-engine'

export type Row={fen:string;side:'white'|'black';san:string;number:number;best:Analysis;played:Analysis;label:string;after?:string;uci?:string;evaluations?:string[];material?:Material;tactic?:Tactic;checked?:boolean;cause?:string;investigation?:ReturnType<typeof investigate>}
export {db} from './intelligence-db'
export const labels=['Best','Good','Inaccuracy','Mistake','Blunder']
const chance=(a:Analysis)=>100/(1+Math.exp(-.00368208*Math.max(-1000,Math.min(1000,a.score))))
const drop=(r:Row)=>Math.max(0,chance(r.best)-chance(r.played))
export const whiteChance=(r:Row)=>r.side==='white'?chance(r.played):100-chance(r.played)
export function accuracy(all:Row[],side:string){
  const width=Math.min(8,Math.max(2,Math.floor(all.length/10)))
  const points=[all[0].side==='white'?chance(all[0].best):100-chance(all[0].best),...all.map(whiteChance)]
  let sum=0,weights=0,inverse=0,count=0
  all.forEach((r,i)=>{
    if(r.side!==side)return
    const end=Math.min(points.length,Math.max(width,i+2))
    const window=points.slice(Math.max(0,end-width),end)
    const mean=window.reduce((a,b)=>a+b,0)/window.length
    const weight=Math.min(12,Math.max(.5,Math.sqrt(window.reduce((a,b)=>a+(b-mean)**2,0)/window.length)))
    const score=Math.max(0,Math.min(100,103.16681*Math.exp(-.04354415*drop(r))-3.166925+1))
    weights+=weight;sum+=score*weight;inverse+=1/score;count++
  })
  return count?((sum/weights+count/inverse)/2).toFixed(1)+'%':'—'
}

export function phase(fen:string){
  const [layout,,,,,number]=fen.split(' '),ranks=layout.split('/')
  const forces=(layout.match(/[brnq]/gi)||[]).length
  if(forces<=6)return 'Endgame'
  const home=(ranks[0].match(/[brnkq]/g)||[]).length+(ranks[7].match(/[BRNKQ]/g)||[]).length
  return forces<=10||home<=6||Number(number)>14?'Middlegame':'Opening'
}
// Port of the Lichess Scalachess Divider phase heuristic (Divider.scala).
export type LichessDivision={middle?:number;end?:number;plies:number}
function phaseBoard(fen:string){
  const ranks=fen.split(' ')[0]?.split('/')
  if(ranks?.length!==8)return null
  const board=Array<string>(64).fill('')
  for(let row=0;row<8;row++){
    let file=0
    for(const c of ranks[row]){
      if(/[1-8]/.test(c)){file+=Number(c);continue}
      if(file>=8)return null
      board[(7-row)*8+file]=c;file++
    }
    if(file!==8)return null
  }
  return board
}
function mixedness(board:string[]){
  const score=(y:number,w:number,b:number):number=>{
    if(w===0){if(b===1)return 1+y;if(b===2)return y<6?2+6-y:0;if(b===3)return y<7?3+7-y:0;if(b===4)return y<7?3+7-y:0;return 0}
    if(w===1){if(b===0)return 1+8-y;if(b===1)return 5+Math.abs(4-y);if(b===2)return 4+7-y;if(b===3)return 5+7-y;return 0}
    if(w===2){if(b===0)return y>2?2+y-2:0;if(b===1)return 4+y-1;if(b===2)return 7;return 0}
    if(w===3){if(b===0)return y>1?3+y-1:0;if(b===1)return 5+y-1;return 0}
    if(w===4)return b===0&&y>1?3+y-1:0
    return 0
  }
  let total=0
  for(let y=0;y<7;y++)for(let x=0;x<7;x++){
    let white=0,black=0
    for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
      const piece=board[(y+dy)*8+x+dx]
      if(/[A-Z]/.test(piece))white++
      else if(/[a-z]/.test(piece))black++
    }
    total+=score(y+1,white,black)
  }
  return total
}
export function lichessDivision(fens:string[]):LichessDivision{
  const boards=fens.map(phaseBoard)
  const pieces=(board:string[])=>board.filter(p=>/[qrbn]/i.test(p)).length
  const middle=boards.findIndex(board=>!!board&&(pieces(board)<=10||board.slice(0,8).filter(p=>/[A-Z]/.test(p)).length<4||board.slice(56).filter(p=>/[a-z]/.test(p)).length<4||mixedness(board)>150))
  const end=middle>=0?boards.findIndex(board=>!!board&&pieces(board)<=6):-1
  return {middle:middle>=0&&(end<0||middle<end)?middle:undefined,end:end>=0?end:undefined,plies:boards.length}
}
export function lichessPhaseAt(division:LichessDivision,ply:number){
  if(division.middle===undefined||ply<division.middle)return 'Opening'
  if(division.end!==undefined&&division.end<=ply)return 'Endgame'
  return 'Middlegame'
}
export function ending(fen:string){
 const pieces=(fen.split(' ')[0].toLowerCase().match(/[brnq]/g)||[]).join('')
 if(!pieces)return 'Pawn ending'
 if(/^r+$/.test(pieces))return 'Rook ending'
 if(/^q+$/.test(pieces))return 'Queen ending'
 if(/^[bn]+$/.test(pieces))return 'Minor-piece ending'
 return 'Mixed-piece ending'
}
export async function analyse(game:ReturnType<typeof readGame>,engine:ReturnType<typeof localEngine>,limit:string,signal:AbortSignal,progress:(rows:Row[],total:number)=>void|Promise<void>,saved:Row[]=[],verify=false,maxPlies=Infinity,withHistory=false){
 const moves=Array.from(game.moves.mainline(),n=>n.san),result:Row[]=[...saved]
 if(!moves.length)throw Error('No moves')
      const pos=startingPosition(game.headers).unwrap()
      const root=makeFen(pos.toSetup()),history:string[]=[]
      let captureSquare:number|undefined
      for(const [i,san] of moves.entries()){
        if(i>=maxPlies)break
        if(signal.aborted)throw Error('Stopped')
        const m=parseSan(pos,san);if(!m)throw Error('Illegal move '+san)
        const command=withHistory?'position fen '+root+(history.length?' moves '+history.join(' '):''):undefined
        const uci=standardUci(pos,m),previousCapture=captureSquare
        captureSquare=pos.board.get(m.to)?.color===(pos.turn==='white'?'black':'white')||('from' in m&&pos.board.get(m.from)?.role==='pawn'&&m.to===pos.epSquare)?m.to:undefined
        history.push(uci)
        if(i<saved.length){pos.play(m);continue}
        const fen=makeFen(pos.toSetup()),best=await engine.search(fen,limit,undefined,command)
        const bestSAN=notation(fen,best.uci).replace(/^\d+[.…]+\s*/,'')
        const same=best.uci===uci||bestSAN===makeSan(pos,m)
        let evaluatedBest=best
        let played=same?best:await engine.search(fen,limit,uci,command)
        let checked=false,investigation:ReturnType<typeof investigate>|undefined
        const quickPlayed=played,candidate=verify&&proposesMaterial(pos,m,best,played)
        const motif=verify&&tacticalCandidate(pos,best)
        let tactic:Tactic|undefined,material:Material|undefined
        if(verify&&(best.mate===2||motif||candidate||(!same&&chance(best)-chance(played)>=10))){
          const budget='movetime 650'
          const deeper=await engine.search(fen,budget,undefined,command)
          if(deeper.uci===uci){evaluatedBest=deeper;played=deeper}
          else{
            evaluatedBest=await engine.search(fen,budget,deeper.uci,command)
            played=await engine.search(fen,budget,uci,command)

          }
          investigation=investigate(pos,m,deeper.uci,chance(evaluatedBest)-chance(played)>=10,moves[i+1])
          if(candidate&&!investigation.explanation)material=await investigateMaterial(pos,m,best,quickPlayed,evaluatedBest,played,engine,command,previousCapture)
          if(motif&&!investigation.explanation&&material?.decision!=='supported')tactic=verifyTactic(pos,uci,best,quickPlayed,evaluatedBest,played)
          if(!investigation.explanation&&best.mate===2){
            tactic=verifyShortMate(pos,uci,best,quickPlayed,evaluatedBest,played)
            if(tactic)material=undefined
          }
          checked=true
        }
        const loss=chance(evaluatedBest)-chance(played)
        const label=fen===INITIAL_FEN&&uci==='e2e4'?'Opening move':evaluatedBest.uci===uci?'Best':loss>=15?'Blunder':loss>=10?'Mistake':loss>=5?'Inaccuracy':'Good'
        const child=pos.clone();child.play(m)
        result.push({fen,after:makeFen(child.toSetup()),uci,side:pos.turn,number:pos.fullmoves,san,best:evaluatedBest,played,label,checked,tactic,material,investigation,cause:investigation?.explanation||tactic?.reason||(material?.decision==='supported'?material.reason:undefined)})
        pos.play(m);await progress(result,moves.length)
      }
return result
}
