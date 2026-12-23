// Loopback only. Keep both member data and invites separate from hosted data.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomUUID,randomBytes} from 'node:crypto'
import {createHandler} from './lib/tree-handler.mjs'
import {capacity} from './lib/tree-state.mjs'
const count=(n,cap)=>Math.min(cap,Math.max(0,parseInt(n,10)||0))
const n=count(process.argv[2],capacity),g=count(process.argv[3],48)
const key=randomBytes(32).toString('hex')
const example=['Robin','Pip','Hazel','Fox','Ginger','Nutmeg','Rose','Sky','Winter','Blue','Maple','Holly']
const toys=['Astronaut','Moon','Biplane','Cottage','Camera','Mug','Book','Train','Fox','Balloon','Rocket','Snowman','Saturn','Mushroom','Penguin']
let rows=Array.from({length:n+g},(_,i)=>{
 const kind=i<n?'ornament':'gift',slot=i<n?i:capacity+i-n
 return {slot,kind,owner:randomUUID(),revision:randomUUID(),updated:Date.now()-10000+i,
 design:{name:example[i%12]+(i>11?' '+Math.ceil(i/12):''),shape:i%15,tint:['#b82944','#44829d','#e08038'][i%3],
 title:toys[i%15],story:i<n?'A tiny piece of home, all the way up here.':'For everyone who stayed up to help make this happen.'}}
})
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
