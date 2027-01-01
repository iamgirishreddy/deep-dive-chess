export function sharedPGN(pgn:string){
 const tag='[SharedBy "Deep Dive Chess"]'
 if(/^\[SharedBy "Deep Dive Chess"\]/m.test(pgn))return pgn
 const label=/^\[SharedBy /m.test(pgn)?'[ExportedBy "Deep Dive Chess"]':tag
 if(pgn.includes(label))return pgn
 const raw=pgn.trimStart()
 const end=raw.match(/^(?:\[[^\r\n]*\][ \t]*\r?\n)+/)?.[0]
 return end?end+label+'\n'+raw.slice(end.length):label+'\n\n'+raw
}
