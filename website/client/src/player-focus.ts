import type {Evidence} from './insight-summary'

const guidance = {
 'hanging piece':['Check which piece can be taken','Look for a legal capture by your opponent and test your recapture.'],
 'unsafe capture':['Check the cost of a capture','Compare what you take with what your opponent can take in reply.'],
 'avoidable material loss':['Check the whole exchange','Play through the legal captures and recaptures before committing.'],
 'missed material win':['Check profitable captures','Compare the available capture with your move and test the opponent’s best reply.'],
 'allowed mate': ['Prevent mate on the next move', 'Before committing to your move, look for the opponent’s checking replies. Check whether your king can escape, capture the checker or block the check.'],
 'missed mate': ['Look for a check that ends the game', 'When the opposing king has few escape squares, compare your forcing checks before choosing a quieter move.'],
 advantage: ['Keep the advantage you built', 'Replay the position before your move. Compare the opponent’s strongest reply in the played line with the reply after the alternative.'],
 defence: ['Find the move that keeps the game balanced', 'Compare the two continuations from the same position. Look for what the opponent gains after your move and what the alternative preserves.'],
 comparison: ['Review a turning point', 'Follow the two lines from the same board and compare the positions they reach. The specific cause is still open.'],
} as const

function classify(e:Evidence){
 const r=e.row
 if(r.material?.decision==='supported'&&r.material.kind!=='material win')return r.material.kind
 if(!r.checked||!['Mistake','Blunder'].includes(r.label))return
 const finding=r.investigation?.findings.find(f=>f.decision==='supported'&&f.evidence===r.cause)
 if(finding)return finding.kind
 const a=r.best,b=r.played
 if(a.mate===undefined && b.mate===undefined && Number.isFinite(a.score)&&Number.isFinite(b.score)){
  if(a.score>=175 && b.score<=50)return 'advantage'
  if(Math.abs(a.score)<=50 && b.score<=-175)return 'defence'
 }
 return 'comparison'
}

export function playerFocus(evidence:Evidence[]){
 const groups=new Map<keyof typeof guidance,Evidence[]>()
 for(const e of evidence){
  const kind=classify(e)
  if(!kind)continue
  const items=groups.get(kind)??[]
  groups.set(kind,items)
  items.push(e)
 }
 return Array.from(groups,([kind,items])=>{
  const games=new Set(items.map(e=>e.game.id))
  const positions=new Set(items.map(e=>e.row.fen.split(' ').slice(0,4).join(' ')))
  const recurring=kind!=='comparison'&&games.size>=3&&positions.size>=3
  const examples=Array.from(new Map(items.map(e=>[e.game.id,e])).values())
  return {kind,title:guidance[kind][0],advice:guidance[kind][1],games:games.size,recurring,examples}
 }).sort((a,b)=>Number(b.recurring)-Number(a.recurring)||Number(a.kind==='comparison')-Number(b.kind==='comparison')||b.games-a.games)
}
