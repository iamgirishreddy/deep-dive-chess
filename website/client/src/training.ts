import {launch} from './engines'
import {evaluation,notation} from './engine'
type Score={kind:string;value:number}
function chance(s:Score){return s.kind==='mate'?(s.value>0?100:0):100/(1+Math.exp(-0.00368208*s.value))}
export function gradeMove(fen:string,uci:string,played:string,recorded:string,forced:boolean,report:(text:string,marks?:number)=>void){
  let depth=10,best:Score|undefined,last:Score|undefined,bestMove=''
  const white=fen.split(' ')[1]==='w'
  const game=played===recorded?'Game move.':'Game played '+recorded+'.'
  const finish=(label:string,marks?:number)=>{clearTimeout(timer);worker.close();report(label+' '+game,marks)}
  const search=(only=false)=>{worker.send('position fen '+fen);worker.send('go depth '+depth+(only?' searchmoves '+uci:''))}
  const worker=launch(undefined,s=>{
    if(s==='uciok'){search();return}
    const info=s.match(/^info depth (\d+).*? score (cp|mate) (-?\d+) /)
    if(info && +info[1]===depth && !/bound/.test(s))last={kind:info[2],value:+info[3]}
    if(!s.startsWith('bestmove '))return
    if(!last){finish('Evaluation unavailable.');return}
    if(!best){
      best=last;bestMove=s.split(' ')[1]
      if(bestMove!==uci){last=undefined;search(true);return}
    }
    const marks=Math.round(Math.max(0,100-3*Math.max(0,chance(best)-chance(last))))
    if(marks<50 && depth===10){depth=12;last=undefined;best=undefined;search();return}
    const label=forced?'Only legal move':bestMove===uci?'Engine’s top choice':marks>=90?'Strong alternative':marks>=70?'Good move':marks>=50?'Inaccuracy':marks>=25?'Mistake':'Blunder'
    const value=evaluation(last.kind,last.value,white)
    const comparison=bestMove===uci?'':' · Best '+notation(fen,bestMove)+' ('+evaluation(best.kind,best.value,white)+')'
    finish(label+(forced?'':' · '+marks+'/100')+'. '+played+' ('+value+')'+comparison+'.',forced?undefined:marks)
  },()=>finish('Evaluation unavailable.'))
  const timer=setTimeout(()=>finish('Evaluation unavailable.'),30000)
  worker.send('uci')
  return ()=>{clearTimeout(timer);worker.close()}
}
