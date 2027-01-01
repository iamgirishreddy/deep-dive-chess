import assert from 'node:assert/strict'
import {readFile, stat, readdir} from 'node:fs/promises'
const read = file => readFile('site-output/'+file,'utf8')
const check = async file => assert((await stat('site-output/'+file)).size>0,file)
const home = await read('index.html')
assert(home.includes('href="/app/"') && home.includes('href="/games/"'))
for (const [,file] of home.matchAll(/<img[^>]* src="([^"]+)"/g)) if(!/^https?:/.test(file)) await check(file.replace(/^\//,''))
assert.match(await read('privacy.html'),/Deep Dive Chess privacy policy/i)
assert.match(await read('_redirects'),/^\/privacy\s+\/privacy.html\s+200/m)
for(const file of ['help.html','source.html','history.html','combat-admin.html','_headers','games/index.html',
  ...['8-queens','chess-combat','knight-tour','the-great-escape','up-to-the-castle'].map(n=>'games/'+n+'/index.html'),
  'app/help.html','app/engine/stockfish.wasm','app/engine/stockfish-19-single.wasm','app/scan/weights.bin','app/openings.json']) await check(file)
const app = await read('app/index.html')
assert.match(app,/\.\/assets\/index-.*\.js/)
for(const [,file] of app.matchAll(/(?:href|src)="\.\/([^"]+)"/g)) await check('app/'+file)
for(const file of await readdir('site-output',{recursive:true}))
  assert(!/(^|\/)(node_modules|netlify|\.env|accounts\.mjs|package(-lock)?\.json)(\/|$)|\.(zip|pem|jks|aab|apk|keystore|p12)$/i.test(file),file)
for (const [name,status] of [['account',405],['arena',410],['combat',405]]) {
  const fn = (await import('./netlify/functions/'+name+'.mjs')).default
  const res = await fn(new Request('https://example.invalid/'))
  assert.equal(res.status,status,name)
}
console.log('Full-site checks passed, including all three function entry points.')
