export const judgments = [
  [1,'!','Good'], [2,'?','Mistake'], [5,'!?','Interesting'], [6,'?!','Dubious'],
  [3,'!!','Brilliant'], [4,'??','Blunder'],
] as const
export const assessments = [
  [14,'+/=','White slightly better'], [16,'+/−','White advantage'], [18,'+−','White winning'],
  [10,'=','Even'], [13,'∞','Unclear'], [15,'=/+','Black slightly better'],
  [17,'−/+','Black advantage'], [19,'−+','Black winning'], [44,'=/∞','Compensation'],
] as const
export const marks = [...judgments,...assessments]
export function groupValue(ids: number[], group: readonly (readonly [number,string,string])[]) {
  return ids.find(n=>group.some(([id])=>id===n || (id===44 && n===45))) ?? 0
}
export function replaceGroup(ids:number[], group:readonly (readonly [number,string,string])[], value:number){
  const keep=ids.filter(n=>!group.some(([id])=>id===n || (id===44 && n===45)))
  return value?[...keep,value]:keep
}
export function glyph(n:number){return marks.find(([id])=>id===(n===45?44:n))?.[1]??'$'+n}
