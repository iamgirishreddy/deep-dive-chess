import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import { copyFile, mkdir, rm } from 'node:fs/promises'
const destination = new URL('../public/engine/', import.meta.url)
await mkdir(destination, { recursive: true })
for (const extension of ['js', 'wasm']) {
  await copyFile(
    new URL('../node_modules/stockfish/bin/stockfish-19-lite-single.' + extension, import.meta.url),
    new URL('stockfish.' + extension, destination),
  )
}

const licenses = new URL('../public/licenses/', import.meta.url)
const notices = {
  'chessops/LICENSE.txt': 'GPL-3.0.txt',
  'stockfish/Copying.txt': 'stockfish.txt',
  'react/LICENSE': 'react.txt',
  'react-dom/LICENSE': 'react-dom.txt',
  'scheduler/LICENSE': 'scheduler.txt',
  'idb/LICENSE': 'idb.txt',
  '@noble/hashes/LICENSE': 'noble-hashes.txt',
  '@badrap/result/LICENSE': 'badrap-result.txt',
  '@capacitor/core/LICENSE': 'capacitor-core.txt',
  '@capacitor/android/LICENSE': 'capacitor-android.txt',
}
await Promise.all(Object.entries(notices).map(([source, target]) =>
  copyFile(new URL('../node_modules/' + source, import.meta.url), new URL(target, licenses)),
))

for (const extension of ['js','wasm']) {
  const name = 'stockfish-19-single.' + extension
  if(process.argv.includes('--android') && extension==='wasm'){await rm(new URL(name,destination),{force:true});await import('./full-model.mjs');continue}
  if(extension==='wasm')await rm(new URL('full.layout',destination),{force:true})
  await copyFile(new URL('../node_modules/stockfish/bin/' + name, import.meta.url), new URL(name, destination))
}

const hash=createHash('sha256')
for(const ext of ['js','wasm'])hash.update(await readFile(new URL('stockfish.'+ext,destination)))
await writeFile(new URL('../src/insights-engine.json',import.meta.url),JSON.stringify({name:'SF19 Lite single',sha256:hash.digest('hex')}))
