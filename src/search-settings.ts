export interface SearchSettings {
  mode: 'time' | 'depth' | 'infinite'
  seconds: number
  depth: number
  hash: number
  threads: number
  lite: boolean
}
export const defaults: SearchSettings = {mode:'time',seconds:30,depth:20,hash:32,threads:1,lite:true}
function saved():Partial<SearchSettings>{
  try {return JSON.parse(localStorage.getItem('searchSettings') || '{}')??{}}
  catch {return {}}
}
export function hasEngineChoice(){
  return typeof saved().lite==='boolean'||!!localStorage.getItem('initialEngine68')||!!localStorage.getItem('analysisEngine')
}
export function loadSettings():SearchSettings {
  const value=saved()
  return {...defaults,...value,lite:typeof value.lite==='boolean'?value.lite:localStorage.getItem('initialEngine68')!=='full'}
}
