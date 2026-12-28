import {chromium} from '@playwright/test'
import {verifyNavigation} from './study-navigation.mjs'
import {verifyEngines} from './engines.mjs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const url=process.env.PROTOTYPE_URL
assert(url,'Start a local server for dist and set PROTOTYPE_URL')
for(const spec of ['rc48-content','rc69','rc69-rating','rc52-import','rc53-collections','rc48-library','rc49-online']){
 const r=spawnSync(process.execPath,['tests/'+spec+'.mjs'],{stdio:'inherit'})
 assert.equal(r.status,0,spec)
}
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
 await verifyNavigation(b,url)
 await verifyEngines(b,url)
}finally{await b.close()}
