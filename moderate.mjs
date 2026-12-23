// Owner-only command line tool. Never included in the browser build.
import {get,put} from '@vercel/blob'
import {objectVersion,livePath as path} from './lib/community.mjs'
const [task,id,confirm]=process.argv.slice(2)
if(task!=='list'&&!(task==='remove'&&id&&confirm==='--confirm')){
 console.error('Use node moderate.mjs list or node moderate.mjs remove <revision> --confirm')
 process.exit(1)
}
const blob=await get(path,{access:'private',useCache:false})
if(!blob&&task==='list')process.exit(0)
if(!blob?.blob?.etag||blob.statusCode!==200)throw Error('No current tree')
const rows=await new Response(blob.stream).json()
if(task==='list'){
 for(const {revision,slot,design:{name,title,story}} of rows)console.log(JSON.stringify({revision,slot,name,title,story}))
}else{
 const kept=rows.filter(r=>r.revision!==id)
 if(kept.length!==rows.length-1)throw Error('No unique current revision. Check list again.')
 await put(path,JSON.stringify(kept),{access:'private',addRandomSuffix:false,contentType:'application/json',ifMatch:objectVersion(blob.blob.etag)})
 console.log('Removed the selected revision')
}
