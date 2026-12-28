import {cp,readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const out='site-output'
await mkdir(out,{recursive:true})
await cp('website',out,{recursive:true})
await cp('dist',join(out,'app'),{recursive:true})
const manifest=await readFile('website/archives.sha256','utf8')
for(const row of manifest.trim().split('\n')){
  const [hash,file]=row.split(/ +/)
  if (!/^[a-zA-Z0-9.-]+\.zip$/.test(file)) throw Error('Invalid archive name')
  const source=process.env.ARCHIVES_DIR
  let bytes
  if(source) bytes=await readFile(join(source,file))
  else {
    const response=await fetch('https://deepdivechess.com/'+file)
    if(!response.ok)throw Error('Missing historical release '+file)
    bytes=Buffer.from(await response.arrayBuffer())
  }
  if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Archive mismatch: '+file)
  await writeFile(join(out,file),bytes)
}
