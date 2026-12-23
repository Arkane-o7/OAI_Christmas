import {get,put,BlobPreconditionFailedError} from '@vercel/blob'
import {randomBytes,createHash} from 'node:crypto'
import {change,publicTree,objectVersion} from '../lib/community.mjs'
const path='winter/community-v1.json'
const store={
 batchDelay:220,
 async read(){
  const file=await get(path,{access:'private',useCache:false})
  if(!file)return {rows:[],etag:null}
  if(!file.blob?.etag||file.statusCode!==200)throw Error('Missing version')
  return {rows:await new Response(file.stream).json(),etag:objectVersion(file.blob.etag)}
 },
 async write(rows,etag){
  try{
   await put(path,JSON.stringify(rows),{access:'private',contentType:'application/json',addRandomSuffix:false,...(etag?{ifMatch:etag}:{allowOverwrite:false})})
   cached=null;generation++
   return true
  }catch(e){
   if(e instanceof BlobPreconditionFailedError||/ETag mismatch/i.test(e.message)||(!etag&&/already exists/i.test(e.message)))return false
   throw e
  }
 }
}
let cached=null,pending=null,generation=0
function snapshot(){
 if(cached&&cached.expires>Date.now())return Promise.resolve(cached)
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
const cookie='__Host-tree-owner'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 const write=req.method!=='GET'
 if(write&&!['POST','DELETE'].includes(req.method))return res.status(405).end()
 if(write&&(req.headers.origin!=='https://'+req.headers.host||req.headers['content-type']?.split(';')[0]!=='application/json'))return res.status(403).json({error:'Use the editor on this site.'})
 if(!write&&req.query?.pulse==='1'){
  try{
   const {version}=await snapshot()
   res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=8')
   res.setHeader('Cache-Control','public, max-age=0, must-revalidate')
   return res.status(200).json({version})
  }catch{return res.status(503).end()}
 }
 const since=Number(req.query?.after)
 const after=Number.isSafeInteger(since)&&since>0?since:0
 let token=req.cookies?.[cookie]
 if(!/^[a-f0-9]{64}$/.test(token||'')){
  if(write)return res.status(403).json({error:'Allow site cookies and reload to hang an ornament.'})
  token=randomBytes(32).toString('hex')
  res.setHeader('Set-Cookie',cookie+'='+token+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000')
 }
 const owner=createHash('sha256').update(token).digest('hex')
 try{
  if(!write){
   const {rows,version}=await snapshot()
   return res.status(200).json({...publicTree(rows,owner,after),pulse:version})
  }
  if(Number(req.headers['content-length'])>12000||JSON.stringify(req.body||{}).length>12000)return res.status(413).json({error:'Design too large.'})
  const [status,result]=await change(store,owner,req.method,req.body,after)
  return res.status(status).json(result)
 }catch(e){
  console.error('Tree storage failed',e.name,e.code||'')
  return res.status(503).json({error:'Tree unavailable. Your changes were not confirmed. Please retry.'})
 }
}
