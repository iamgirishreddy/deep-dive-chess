// Usage: node scripts/audit-blind-trials.mjs lab-export.json > report.json
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {scoreTrials,supportedPrediction} from '../src/validation-metrics.ts'

const kinds=['allowed mate','missed mate','hanging piece','unsafe capture','avoidable material loss','missed material win','material win','delivered mate','tactic taken','tactic missed']
const labels=new Set([...kinds,'none','unsure','written'])
function summary(trials){
 const pending=trials.filter(t=>!t.result).length
 const unsure=trials.filter(t=>t.result && t.expected==='unsure').length
 const disagreements=[]
 const evidenceVersions=new Map()
 for(const t of trials){
  if(!t.result || t.expected==='unsure'||t.expected==='written') continue
  const version=t.result.investigation?.version??'unrecorded'
  evidenceVersions.set(version,(evidenceVersions.get(version)??0)+1)
  const prediction=supportedPrediction(t) ?? 'none'
  if(t.expected===prediction) continue
  disagreements.push({fen:t.fen,played:t.san,reply:t.reply,source:t.source??null,
   expected:t.expected,prediction,engineAlternative:t.result.best?.uci??null,
   deeperCheckRecorded:t.result.checked??null,investigation:t.result.investigation??null,explanation:t.result.cause??null})
 }
 const detectors=kinds.map(kind=>{
  const {tp,fp,fn,scored,abstained}=scoreTrials(trials,kind)
  return {kind,scored,abstained,tp,fp,fn,precision:tp+fp?tp/(tp+fp):null,recall:tp+fn?tp/(tp+fn):null}
 })
 return {locked:trials.length,pending,completedUnsure:unsure,written:trials.filter(t=>t.result&&t.expected==='written').length,scored:trials.filter(t=>t.result&&!['unsure','written'].includes(t.expected)).length,evidenceVersions:Object.fromEntries(evidenceVersions),detectors,disagreements}
}
export function audit(dataset){
 if(dataset?.schema!==1 || !Array.isArray(dataset.blindTrials)) throw Error('Expected a schema 1 Lab export with blindTrials.')
 const groups=new Map(), seen=new Set()
 for(const [i,t] of dataset.blindTrials.entries()){
  if(!t || !labels.has(t.expected) || !t.engine || typeof t.fen!=='string' || !t.san || !t.locked)
   throw Error('Incomplete or unsupported locked trial at index '+i)
  const board=t.fen.trim().split(/\s+/).slice(0,4).join(' ')
  if(seen.has(board)) throw Error('Duplicate locked position at index '+i)
  seen.add(board)
  const cohort=t.source?.file?.match(/^(development|holdout)-(ordinary|tactical)\.pgn$/)?.[0]||(t.source?'PGN-sampled':'manual')
  const key=JSON.stringify([cohort,t.engine])
  if(!groups.has(key)) groups.set(key,[])
  groups.get(key).push(t)
 }
 return {locked:seen.size,groups:Array.from(groups,([key,trials])=>{
  const [cohort,engine]=JSON.parse(key)
  return {cohort,engine,...summary(trials)}
 })}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(audit(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2))}
 catch(error){console.error(error.message);process.exitCode=1}
}
