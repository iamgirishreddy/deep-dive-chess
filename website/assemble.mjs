import {cp, mkdir, readFile, writeFile, rm, lstat, realpath} from 'node:fs/promises'
import {resolve, dirname} from 'node:path'
import {combat, castle} from './validate.mjs'
const out = 'site-output'
await rm(out, {force:true, recursive:true})
const files = JSON.parse(await readFile('site-files.json', 'utf8'))
for (const name of files) {
  if (!/^(?:[a-zA-Z0-9_-]+\.(?:html|css|js|png|svg|csv)|_headers|_redirects|(?:assets|games|puzzles|licenses)\/[\w./ -]+)$/.test(name) ||
      name.split('/').some(s=>s.startsWith('.')) || /\.(zip|aab|apk|jks|pem|key|keystore|p12|toml|env)$/i.test(name) ||
      !(await lstat(name)).isFile() || await realpath(name) !== resolve(name)) throw new Error('Unexpected path '+name)
  const target = out+'/'+name
  await mkdir(dirname(target), {recursive:true})
  if (name === 'games/chess-combat/combat.js' || name === 'games/up-to-the-castle/config.js') {
    const data = await readFile(name,'utf8')
    const [marker,value] = name.endsWith('combat.js') ? ['__DDC_COMBAT__',combat] : ['__DDC_CASTLE__',castle]
    if (!data.includes(marker)) throw new Error('Missing endpoint marker in '+name)
    await writeFile(target,data.replace(marker,value))
  } else await cp(name,target)
}
await cp('client/dist',out+'/app',{recursive:true})
