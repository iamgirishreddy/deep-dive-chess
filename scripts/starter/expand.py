"""From app root run python scripts/starter/expand.py puzzles.csv games.pgn
Requires chess 2.0.0. Inputs are the complete records from the first 5,000,000
compressed bytes of each CC0 export (see public/licenses/NOTICE.txt).
"""
import sys,csv,chess,chess.pgn,io,json,re,random
from pathlib import Path
from collections import defaultdict
dst=Path('public/starter')
manifest=json.loads((dst/'counts.json').read_text())
seen=set()
ids=set()
for p in dst.glob('*.pgn'):
 if p.stem in ('skills','finishes'):continue
 s=p.read_text()
 ids.update(re.findall('training/(\\w+)',s))
 for fen in re.findall(r'\[FEN "([^"]+)"',s):seen.add(chess.Board(fen).epd())
for p in Path('public/packs').glob('*.json'):
 for id,fen,line in json.loads(p.read_text()):
  ids.add(id)
  b=chess.Board(fen);b.push_uci(line.split()[0]);seen.add(b.epd())
def save(slug,name,games):
 (dst/(slug+'.pgn')).write_text('\n\n'.join(map(str,games))+'\n')
 manifest[slug]=dict(name=name,count=len(games))
tags=dict(quietMove='Quiet moves',intermezzo='In-between moves',trappedPiece='Trapped pieces',clearance='Clearance',defensiveMove='Defence',sacrifice='Sacrifices',pawnEndgame='Pawn endings',rookEndgame='Rook endings',deflection='Deflection',mateIn3='Mate in three')
levels=['Beginner','Intermediate','Advanced']
pool=defaultdict(list)
rng=random.Random(69)
for r in csv.DictReader(Path(sys.argv[1]).read_text().splitlines()[:-1]):
 n=int(r['Rating'])
 if not 700<=n<=2400 or int(r['Popularity'])<85 or int(r['NbPlays'])<100 or int(r['RatingDeviation'])>100:continue
 for k in set(r['Themes'].split())&tags.keys():pool[k,(n>=1400)+(n>=1950)].append(r)
out=[]
for i,level in enumerate(levels):
 block=[]
 for k,label in tags.items():
  a=pool[k,i];rng.shuffle(a);selected=[]
  for r in a:
   id=r['PuzzleId']
   if id in ids:continue
   b=chess.Board(r['FEN']);setup,*moves=r['Moves'].split();b.push_uci(setup)
   if not b.is_valid() or b.epd() in seen:continue
   g=chess.pgn.Game();g.setup(b);node=g;start=b.epd();side='White' if b.turn else 'Black'
   for u in moves:node=node.add_variation(b.push_uci(u))
   if k=='mateIn3' and (len(moves)!=5 or not b.is_checkmate()):continue
   g.headers.update(Site='https://lichess.org/training/'+id,Theme=label,Level=level,PuzzleRating=r['Rating'],License='CC0 1.0')
   selected.append((int(r['Rating']),g,side));seen.add(start);ids.add(id)
   if len(selected)==20:break
  assert len(selected)==20,(k,level,len(selected))
  block.extend(selected)
 for _,g,side in sorted(block,key=lambda e:e[0]):
  g.headers['Event']=f'Skill {len(out)+1:03} · {side} to move';out.append(g)
save('skills','Calculation Practice',out)
games=[];used=set();openings=set();count=[0,0]
for s in Path(sys.argv[2]).read_text().split('[Event ')[1:-1]:
 if '#' not in s or 'Time forfeit' in s:continue
 game=chess.pgn.read_game(io.StringIO('[Event '+s))
 h=game.headers;line=list(game.mainline_moves());b=game.end().board()
 if game.errors or not 24<=len(line)<=68 or not b.is_checkmate() or b.result()!=h['Result'] or h['ECO'] in openings or count[b.turn]>=50 or b.epd() in used:continue
 if not all(h.get(k,'').isdigit() for k in ('WhiteElo','BlackElo')):continue
 if min(int(h['WhiteElo']),int(h['BlackElo']))<1500:continue
 used.add(b.epd());openings.add(h['ECO']);count[b.turn]+=1
 g=chess.pgn.Game();g.add_line(line)
 g.headers.update(Event='Checkmate '+str(len(games)+1).zfill(3)+' · '+h['Opening'].split(':')[0],Site=h['Site'],Date=h['UTCDate'],ECO=h['ECO'],Opening=h['Opening'],Result=h['Result'],Theme='Black wins' if b.turn else 'White wins',License='CC0 1.0')
 games.append(g)
 if len(games)==100:break
print(len(out),len(games),count)
assert len(games)==100
save('finishes','Games to Checkmate',games)
(dst/'counts.json').write_text(json.dumps(manifest,indent=2)+'\n')
