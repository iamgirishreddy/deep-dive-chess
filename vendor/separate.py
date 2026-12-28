import zipfile,hashlib,struct,pathlib
f=pathlib.Path('leela/upstream.apk')
assert hashlib.sha256(f.read_bytes()).hexdigest()=='1ceb6ac5dd454fd41417debebc1ecd40172f0a83d451b67a9fd1fa1e30470a34'
z=zipfile.ZipFile(f)
for n in z.namelist():
 if not n.startswith('lib/'):continue
 b=z.read(n);print(n,len(b),b[-4:])
 if not n.endswith('liblc0.so'):continue
 assert b[-4:]==b'Lc0!'
 i=struct.unpack('<I',b[-8:-4])[0]
 print(i,hashlib.sha256(b[-i-8:-8]).hexdigest())
 dest=pathlib.Path('app/android/app/src/main/jniLibs')/n[4:]
 dest.parent.mkdir(parents=True,exist_ok=True)
 dest.write_bytes(b[:-i-8])
