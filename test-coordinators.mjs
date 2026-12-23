import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {createHandler} from './lib/tree-handler.mjs'
import {change,capacity,giftCapacity,publicTree} from './lib/community.mjs'
import {expand} from './lib/tree-state.mjs'

const random=()=>randomBytes(32).toString('hex')
const invite=random(),signingSecret=random(),host='tree.example'
const design={name:'Ruby',title:'Sunset',story:'A trip home',shape:1,tint:'#ba3109'}
const gift={kind:'gift',public:true,previous:null,
 design:{name:'Frost',title:'Snow globe',story:'My first winter',art:'af3434.f9fcff~e1,0,0,0,30,30,30~b2,0,-30,0,24,6,24~r2,0,0,0,30,30,1'}}
function memory(rows=[]){
 let etag='1'
 return {read:async()=>({rows,etag}),write:async(next,expected)=>{
  if(etag!==expected)return false
  rows=next;etag=String(+etag+1);return true
 }}
}
const store=memory()
const server=coordinatorKey=>createHandler({store,coordinatorKey,signingSecret})
const handler=server(invite)
async function call(jar={},body,method=body?'POST':'GET',url='/api/tree',serve=handler,headers={}){
 const out={headers:{}}
 await serve({method,body,url,headers:{host,origin:'https://'+host,'content-type':'application/json',
  cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; '),...headers}},
 {setHeader(k,v){out.headers[k]=v},end(value){out.status=this.statusCode;out.body=value&&JSON.parse(value)}})
 if(out.headers['Set-Cookie']){
  const [k,v]=out.headers['Set-Cookie'].split(';')[0].split('=')
  jar[k]=v
 }
 return out
}
const coordinator={},guest={}
assert.equal((await call(guest,{invite:random()})).body.code,'INVALID_INVITE')
assert.equal((await call(guest,{invite},'POST','/',server('disabled'))).body.code,'INVITES_DISABLED')
assert.equal((await call(guest,{invite},'POST','/',handler,{origin:'https://elsewhere.example'})).status,403)
assert.deepEqual(guest,{})
const grant=await call(coordinator,{invite})
assert.deepEqual(grant.body,{coordinator:true})
assert.match(grant.headers['Set-Cookie'],/^__Host-tree-coordinator=.*; Secure; HttpOnly; SameSite=Lax; Path=\/; Max-Age=604800$/)
assert.ok(!JSON.stringify(grant).includes(invite))
assert.equal((await call(coordinator)).body.coordinator,true)
assert.equal((await call(coordinator,undefined,'GET','/',server(invite))).body.coordinator,true)
assert.equal((await call(coordinator,undefined,'GET','/',server(random()))).body.coordinator,false)
assert.equal((await call(coordinator,undefined,'GET','/',handler,{host:'other.example'})).body.coordinator,false)
assert.equal((await call(guest)).body.coordinator,false)
const fake={...guest,'__Host-tree-coordinator':'9999999999.'+random()}
assert.equal((await call(fake,{...gift,coordinator:true})).body.code,'COORDINATOR_REQUIRED')
assert.equal((await call(guest,{...gift,kind:'owner'})).status,400)
assert.equal((await call(coordinator,{...gift,public:false})).status,400)
assert.equal((await call(coordinator,{...gift,design:{...gift.design,name:''}})).status,400)
assert.equal((await call(coordinator,{...gift,design:{...gift.design,art:'bad'}})).status,400)
assert.equal((await call(coordinator,{...gift,design:{...gift.design,story:'a'.repeat(12000)}})).status,413)
for(const story of [undefined,null,false,0,'   ','two\nlines','a\u202eb','x'.repeat(117)]){
 assert.equal((await call(coordinator,{...gift,design:{...gift.design,story}})).status,400)
}
const noNotes=memory()
for(const contribution of [{design,public:true,previous:null},gift]){
 const [status]=await change(noNotes,'author','POST',{...contribution,design:{...contribution.design,story:''}},0,true)
 assert.equal(status,200)
}
const published=publicTree((await noNotes.read()).rows,'visitor')
assert.equal(published.records[0].design.story,'')
assert.equal(published.gifts[0].design.story,'')
console.log('Optional notes round-trip for ornaments and gifts. Invalid notes rejected.')
const [post,wrap]=await Promise.all([call(coordinator,{design,public:true,previous:null}),call(coordinator,gift)])
assert.equal(post.status,200)
assert.equal(wrap.status,200)
assert.equal(post.body.mine,0)
assert.equal(wrap.body.myGift,capacity)
assert.equal(wrap.body.gifts[0].kind,'gift')
assert.deepEqual(wrap.body.gifts[0].design,gift.design)
const snapshot=(await call(guest)).body
assert.equal(snapshot.mine,null)
assert.equal(snapshot.myGift,null)
assert.equal(snapshot.coordinator,false)
assert.equal(snapshot.records.length,1)
assert.equal(snapshot.gifts.length,1)
assert.ok(!JSON.stringify(snapshot).includes('owner'))
const pulse=async()=>await call(coordinator,undefined,'GET','/api/tree?pulse=1')
assert.deepEqual((await pulse()).body,{version:snapshot.pulse})
const previous=snapshot.gifts[0].revision
assert.equal((await call(guest,{...gift,previous},'DELETE')).status,403)
assert.equal((await call(coordinator,gift)).status,409)
assert.equal((await call(coordinator,{...gift,previous},'DELETE')).status,200)
assert.notEqual((await pulse()).body.version,snapshot.pulse)
const delta=(await call(guest,undefined,'GET','/api/tree?after='+snapshot.version)).body
assert.deepEqual(expand(snapshot.records,delta),snapshot.records)
assert.deepEqual(delta.gifts,[])
assert.equal((await call(guest,{invite})).status,200)
assert.equal((await call(guest,{...gift,previous},'DELETE')).status,409)
const replacement=(await call(guest,gift)).body.gifts[0]
assert.equal(replacement.slot,snapshot.gifts[0].slot)
assert.notEqual(replacement.id,snapshot.gifts[0].id)
assert.equal((await call(coordinator)).body.myGift,null)
console.log('Coordinator grant, separate ownership, custom 3D gifts, deltas, deletion and non-reusable links passed')

const legacy={slot:2,owner:'a',revision:randomUUID(),updated:1000,design}
const first=publicTree([legacy],'a').records[0]
const [,updated]=await change(memory([legacy]),'a','POST',{design,public:true,previous:legacy.revision})
assert.notEqual(updated.records[0].revision,legacy.revision)
assert.equal(updated.records[0].id,first.id)
assert.equal(updated.records[0].created,first.created)
const full=memory(Array.from({length:capacity},(_,slot)=>({...legacy,slot,revision:randomUUID(),owner:'user-'+slot})))
const arrivals=await Promise.all(Array.from({length:giftCapacity+1},(_,i)=>change(full,'user-'+i,'POST',gift,0,true)))
assert.equal(arrivals.at(-1)[0],409)
assert.ok(arrivals.slice(0,-1).every(([status,data],i)=>status===200&&data.myGift===capacity+i&&data.mine===i))
assert.equal((await full.read()).rows.length,capacity+giftCapacity)
console.log('Legacy links, all 600 branch positions and 48 independent presents passed')
