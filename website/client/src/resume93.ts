export type Last93={kind:'Endgame'|'Computer game'|'Analysis'|'Opening'|'Puzzle',label:string}
export function read93<T>(key:string):T|undefined{
 try{return JSON.parse(localStorage.getItem(key)||'null')??undefined}catch{return undefined}
}
export function latest93(kind:Last93['kind'],label:string){
 try{localStorage.last93=JSON.stringify({kind,label})}catch{}
}
