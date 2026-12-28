import chess, csv, re, pathlib, json, hashlib, random, bisect
P=pathlib.Path
root=P('app/public')
out=P('publish72/puzzles/v1')
out.mkdir(parents=True,exist_ok=True)
ids=set()
positions=set()
for f in (root/'starter').glob('*.pgn'):
 s=f.read_text()
 ids.update(re.findall(r'lichess.org/training/(\w+)',s))
 positions.update(' '.join(v.split()[:4]) for v in re.findall(r'\[FEN "([^"]+)"',s))
for f in (root/'packs').glob('*.json'):
 for r in json.loads(f.read_text()):ids.add(r[0])
levels=['Beginner','Elementary','Intermediate','Advanced','Expert','Master challenge']
limits=[1500,1500,2000,2000,1500,1500]
packs=[[] for _ in levels]
for r in csv.DictReader(open('lichess_db_puzzle.csv')):
 try:
  n=int(r['Rating']);i=bisect.bisect([1000,1300,1600,1900,2200],n)
  if len(packs[i])>=limits[i] or int(r['Popularity'])<75 or int(r['NbPlays'])<50 or r['PuzzleId'] in ids:continue
  b=chess.Board(r['FEN'])
  if not b.is_valid():continue
  moves=r['Moves'].split()
  if len(moves)<2 or len(moves)%2:continue
  b.push_uci(moves[0]); key=' '.join(b.fen().split()[:4])
  if key in positions:continue
  for m in moves[1:]:b.push_uci(m)
  positions.add(key);ids.add(r['PuzzleId'])
  packs[i].append([r['PuzzleId'],r['FEN'],r['Moves'],n,r['Themes']])
  if list(map(len,packs))==limits:break
 except (TypeError,ValueError):continue
print(list(map(len,packs)),flush=True)
assert list(map(len,packs))==limits
def encode(obj):return json.dumps(obj,separators=(',',':')).encode()
meta=[]
for i,pack in enumerate(packs):
 random.Random(72+i).shuffle(pack)
 raw=encode(pack); sha=hashlib.sha256(raw).hexdigest();file=f'{i}-{sha[:12]}.json'
 (out/file).write_bytes(raw)
 meta.append(dict(file=file,name=levels[i],count=len(pack),sha=sha,size=len(raw)))
P('app/src/pack-index.json').write_bytes(encode(meta))
P('Deep-Dive-10000-Puzzles.json').write_bytes(encode(packs))
P('publish72/_headers').write_text('/puzzles/v1/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=604800\n')
