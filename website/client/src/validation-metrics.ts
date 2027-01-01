import type {Trial,Expected} from './blind-review'

export function supportedPrediction(t:Trial){
 if(['SF19 Lite RC43','SF19 Lite RC44'].includes(t.engine)){
  if(t.result?.investigation?.played.mate)return 'delivered mate'
  if(t.result?.tactic)return t.result.tactic.outcome==='taken'?'tactic taken':'tactic missed'
 }
 if(t.result?.material?.decision==='supported')return t.result.material.kind
 return t.result?.cause ? t.result.investigation?.findings.find(f=>f.decision==='supported')?.kind : undefined
}

export function scoreTrials(trials:Trial[],kind:Expected){
 let tp=0,fp=0,fn=0,scored=0,abstained=0
 for(const t of trials){
  if(!t.result||(t.expected==='unsure'||t.expected==='written'))continue
  if(!['SF19 Lite RC42','SF19 Lite RC43','SF19 Lite RC44'].includes(t.engine)&&!['allowed mate','missed mate'].includes(kind))continue
  if(!['SF19 Lite RC43','SF19 Lite RC44'].includes(t.engine)&&['delivered mate','tactic taken','tactic missed'].includes(kind))continue
  scored++
  const prediction=supportedPrediction(t)
  if(!prediction)abstained++
  if(prediction===kind){if(t.expected===kind)tp++;else fp++}
  else if(t.expected===kind)fn++
 }
 return {tp,fp,fn,scored,abstained}
}
