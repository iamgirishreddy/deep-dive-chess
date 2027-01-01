import {access} from '../../accounts.mjs'
import {getStore} from '@netlify/blobs'
import {handle} from '../../engine3.mjs'
export default async req=>{
 const out=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store'}})
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return out({error:'POST JSON only'},405)
 try{
 const body=await req.text();if(body.length>1024)return out({error:"Request too large"},400)
 return out(await handle(getStore({name:'combat3',consistency:'strong'}),JSON.parse(body),()=>access(req,{})))
 }catch(e){return out({error:[400,403].includes(e.cause)?e.message:'Connection interrupted. Retry shortly.'},[400,403].includes(e.cause)?400:503)}
}
