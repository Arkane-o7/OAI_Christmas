import {get,put,BlobPreconditionFailedError} from '@vercel/blob'
import {createHandler} from '../lib/tree-handler.mjs'
import {objectVersion,livePath as path} from '../lib/community.mjs'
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
   return true
  }catch(e){
   if(e instanceof BlobPreconditionFailedError||/ETag mismatch/i.test(e.message)||(!etag&&/already exists/i.test(e.message)))return false
   throw e
  }
 }
}
export default createHandler({store,coordinatorKey:process.env.TREE_COORDINATOR_KEY,
 signingSecret:process.env.BLOB_READ_WRITE_TOKEN})
