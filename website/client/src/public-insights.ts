import type {Row} from './review-core'

export const betaNotice = 'Insights is in active development. Automated observations may be incomplete.'
// Project stored evidence for the public report. The Lab retains the original row.
export function publicInsightRow(row:Row):Row {
 const supported = row.checked && ['Mistake','Blunder'].includes(row.label)
   ? row.investigation?.findings.find(f => f.decision==='supported' && (f.kind==='allowed mate'||f.kind==='missed mate') && f.evidence===row.investigation?.explanation)
   : undefined
 return {...row, cause:supported?.evidence, material:undefined, tactic:undefined}
}
