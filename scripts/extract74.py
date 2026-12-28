# Run from project root with the Fenshot model directory as argument.
import sys,pathlib
def fields(b):
 i=0
 def var():
  nonlocal i
  v=s=0
  while True:
   x=b[i]; i+=1; v|=(x&127)<<s; s+=7
   if x<128:return v
 while i<len(b):
  tag=var(); t=tag&7
  if not t:v=var()
  else:
   size=var() if t==2 else {5:4,1:8}[t];v=b[i:i+size];i+=size
  yield tag>>3,v
for src,dest in [('chess-tiles-print-v1','print'),('chess-tiles-v2','weights')]:
 g=dict(fields((pathlib.Path(sys.argv[1])/(src+'.onnx')).read_bytes()))[7]
 d={p[8].decode():p.get(9,b'') for k,f in fields(g) if k==5 for p in [dict(fields(f))]}
 print({k:len(v) for k,v in d.items()})
 w=b''.join(d['net.'+layer+'.'+part] for layer in ['conv1','conv2','conv3','fc1','fc2'] for part in ['weight','bias'])
 assert len(w)==321485*4
 pathlib.Path('public/scan/'+dest+'.bin').write_bytes(w)
