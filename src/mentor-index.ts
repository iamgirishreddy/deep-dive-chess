const pieces:Record<string,string>={Knight:'N',Bishop:'B',Rook:'R',Queen:'Q',King:'K',Pawn:''}
function plain(html:string){
 return html.replace(/<img\b[^>]*\balt="(\w+)"[^>]*>/gi,(_,x)=>pieces[x]??'')
 .replace(/<[^>]*>/g,' ').replace(/&(?:#(\d+)|amp|apos|quot|nbsp|ndash|#x([a-f0-9]+));/gi,(s,d,h)=>d||h?String.fromCharCode(d?Number(d):parseInt(h,16)):s==='&amp;'?'&':s==='&apos;'?"'":s==='&quot;'?'"':s==='&ndash;'?'–':' ').replace(/\s+/g,' ').trim()
}
export const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
export type MentorRow={path:string,title:string,extra:string,type:string,count:number,words:string}
export function mentorIndex(html:string){
 const data:MentorRow[]=[],seen=new Set<string>()
 const candidates=html.indexOf('id="interzonal"'),world=html.indexOf('id="world"')
 for(const hit of html.matchAll(/href="((players|openings|events)\/[a-z0-9_-]{1,150}\.(?:zip|pgn))"/gi)){
   const [,path,kind]=hit
   if(seen.has(path))continue
   const start=hit.index!,end=html.indexOf('</tr>',start)
   if(end<0||end-start>8000)continue
   const cells=html.slice(start,end).split(/<\/td>\s*<td\b[^>]*>/i)
   if(cells.length<2)continue
   const name=plain(cells[1]),extra=plain(cells[2]||'')
   const count=Number(name.match(/([\d,]+) games?$/i)?.[1].replace(/,/g,''))||0
   const title=name.replace(/,?\s*[\d,]+ games?$/i,'').trim()
   if(!title)continue
   const type=kind==='players'?'Player':kind==='openings'?'Opening':world>=0&&start>world?'World Championship':candidates>=0&&start>candidates?'Candidates & Interzonals':'Tournament'
   seen.add(path)
   data.push({path,title,extra,type,count,words:normalize([title,extra,type,kind==='events'?'event':'',path.split('/')[1].split('.')[0],/wijk aan zee/i.test(title)?'Tata Steel':''].join(' '))})
 }
 if(!data.length)throw Error('The PGN Mentor catalogue format has changed. Open the website instead.')
 return data
}
