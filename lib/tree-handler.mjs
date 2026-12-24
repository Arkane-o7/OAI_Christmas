import {randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {change,publicTree} from './community.mjs'

const secret=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
const digest=value=>createHash('sha256').update(value).digest('hex')
const equal=(a,b)=>secret(a)&&secret(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))
const week=7*24*60*60
const sign=(key,expires,host)=>createHmac('sha256',key).update('tree-coordinator/v1/'+host+'/'+expires).digest('hex')
function authorized(value,key,host){
 if(!secret(key)||typeof value!=='string')return false
 const parts=value.split('.')
 return parts.length===2&&/^\d{10}$/.test(parts[0])&&Number(parts[0])>Date.now()/1000&&
  equal(parts[1],sign(key,parts[0],host))
}

function cookies(req){
 if(req.cookies)return req.cookies
 return Object.fromEntries((req.headers.cookie??'').split(/;\s*/).map(entry=>entry.split('=')))
}

// Keep Blob access in the production adapter. Tests and local previews use
// this same request path with a separate, in-memory conditional store.
export function createHandler({store,coordinatorKey,signingSecret,local=false}){
 // No shared credential is built into the site. Misconfiguration disables only gifts.
 const token=coordinatorKey?.trim()
 const verifier=secret(token)?digest(token):''
 const signingKey=typeof signingSecret==='string'&&signingSecret.trim()?signingSecret:local?randomBytes(32):null
 const key=signingKey&&secret(verifier)?createHmac('sha256',signingKey)
  .update('virtual-christmas-tree/coordinator/v1/'+verifier).digest('hex'):null
 let cached=null,pending=null,generation=0
 // Only background version checks may be stale. A just-shared link or a
 // coordinator returning from ChatGPT can land on a different warm worker.
 function snapshot(pulse=false){
  if(pulse&&cached&&cached.expires>Date.now())return Promise.resolve(cached)
  if(pending&&pending.generation===generation)return pending.promise
  const entry={generation}
  pending=entry
  entry.promise=store.read().then(({rows,etag})=>{
   const data={rows,version:etag||'empty',expires:Date.now()+4000}
   if(entry.generation===generation)cached=data
   return data
  }).finally(()=>{if(entry===pending)pending=null})
  return entry.promise
 }

 return async function handler(req,res){
  const reply=(status,data)=>{
   res.statusCode=status
   if(data===undefined)return res.end()
   res.setHeader('Content-Type','application/json; charset=utf-8')
   return res.end(JSON.stringify(data))
  }
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  const host=req.headers.host
  const dev=local&&/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/.test(host)
  const origin=(dev?'http://':'https://')+host
  const write=req.method!=='GET'
  if(write&&!['POST','DELETE'].includes(req.method))return reply(405)
  if(write&&(!host||req.headers.origin!==origin||req.headers['content-type']?.split(';')[0]!=='application/json')){
   return reply(403,{error:'Use the editor on this site.'})
  }
  if(write&&(Number(req.headers['content-length'])>12000||Buffer.byteLength(JSON.stringify(req.body||{}))>12000)){
   return reply(413,{error:'Design too large.'})
  }
  const query=req.query??Object.fromEntries(new URL(req.url||'/','http://localhost').searchParams)
  if(!write&&query.pulse==='1'){
   try{
    const {version}=await snapshot(true)
    res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=8')
    res.setHeader('Cache-Control','public, max-age=0, must-revalidate')
    return reply(200,{version})
   }catch{return reply(503)}
  }

  const prefix=dev?'dev-tree-':'__Host-tree-'
  const setCookie=(name,value,ttl)=>res.setHeader('Set-Cookie',
   prefix+name+'='+value+(dev?'':'; Secure')+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+ttl)
  // The invite goes only in the POST body. A signed, expiring
  // grant survives the trip to ChatGPT; the original key is never in a cookie.
  if(req.method==='POST'&&Object.hasOwn(req.body??{},'invite')){
   if(!secret(key))return reply(503,{code:'INVITES_DISABLED',error:'Coordinator links aren’t set up on this tree yet.'})
   if(!secret(req.body.invite)||!equal(digest(req.body.invite),verifier))return reply(403,{code:'INVALID_INVITE',error:'That coordinator link is no longer valid.'})
   const expires=Math.floor(Date.now()/1000)+week
   setCookie('coordinator',expires+'.'+sign(key,expires,host),week)
   return reply(200,{coordinator:true})
  }

  const since=Number(query.after)
  const after=Number.isSafeInteger(since)&&since>0?since:0
  const jar=cookies(req)
  const coordinator=authorized(jar[prefix+'coordinator'],key,host)
  let token=jar[prefix+'owner']
  if(!secret(token)){
   if(write)return reply(403,{error:'Allow site cookies and reload to post on the tree.'})
   token=randomBytes(32).toString('hex')
   setCookie('owner',token,31536000)
  }
  const owner=digest(token)
  try{
   if(!write){
    const {rows,version}=await snapshot()
    return reply(200,{...publicTree(rows,owner,after,coordinator),pulse:version,invitesReady:!!key})
   }
   const [status,result]=await change(store,owner,req.method,req.body,after,coordinator)
   if(status===200){cached=null;generation++}
   return reply(status,result)
  }catch(e){
   console.error('Tree storage failed',e.name,e.code||'')
   return reply(503,{error:'Tree unavailable. Your changes were not confirmed. Please retry.'})
  }
 }
}
