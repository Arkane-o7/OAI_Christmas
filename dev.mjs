// Loopback only. Keep both member data and invites separate from hosted data.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {createHandler} from './lib/tree-handler.mjs'
import {capacity} from './lib/tree-state.mjs'
import {demoRows} from './demo-data.mjs'
const count=(n,cap)=>Math.min(cap,Math.max(0,parseInt(n,10)||0))
const n=count(process.argv[2],capacity),g=count(process.argv[3],48)
const key=randomBytes(32).toString('hex')
// A normal launch has no participants. Only explicit demo counts populate it.
let rows=n||g?demoRows(n,g):[]
let etag='1'
const store={read:async()=>({rows,etag}),write:async(next,old)=>{if(old!==etag)return false;rows=next;etag=String(Number(etag)+1);return true}}
const handler=createHandler({store,coordinatorKey:key,local:true})
const port=Number(process.env.PORT)||4318
createServer(async(req,res)=>{
 try{
  const {pathname}=new URL(req.url,'http://localhost')
  if(pathname==='/api/tree'){
   let raw=''
   for await(const chunk of req){raw+=chunk;if(raw.length>12000){res.writeHead(413).end();return}}
   if(raw)req.body=JSON.parse(raw)
   return await handler(req,res)
  }
  const file=['/cabin.webp','/cabin-portrait.webp','/star.svg'].includes(pathname)?pathname:'/index.html'
  const data=await readFile(new URL('./dist'+file,import.meta.url))
  res.writeHead(200,{'Content-Type':file.endsWith('.webp')?'image/webp':file.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}).end(data)
 }catch{res.writeHead(400).end('Run the build first and check the request.')}
}).listen(port,'127.0.0.1',()=>{
 const root='http://127.0.0.1:'+port+'/'
 console.log('Local tree',root,'\nTest coordinator',root+'#coordinator='+key)
})
