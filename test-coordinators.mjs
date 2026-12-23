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

// Exercise the HTTP handler with a separate browser cookie jar per person.
async function stressTree(){
 const serve=createHandler({store:memory(),coordinatorKey:invite,signingSecret})
 const request=(person,body,method,query='')=>call(person.jar,body,method,'/api/tree'+query,serve)
 const read=async(person={jar:{}},query='')=>{
  const response=await request(person,undefined,'GET',query)
  assert.equal(response.status,200)
  return response.body
 }
 const people=Array.from({length:54},(_,i)=>{
  const present=i>=50
  const contribution={kind:present?'gift':'ornament',previous:null,public:true,
   design:{...(present?gift.design:design),name:'Author '+i,story:'Note '+i}}
  return {jar:{},present,contribution}
 })
 await Promise.all(people.map(async person=>{
  if(person.present)assert.equal((await request(person,{invite})).status,200)
  assert.equal((await read(person)).coordinator,person.present)
 }))
 await Promise.all(people.map(async person=>{
  const {status,body}=await request(person,person.contribution)
  assert.equal(status,200)
  const slot=person.present?body.myGift:body.mine
  person.original=(person.present?body.gifts:body.records).find(row=>row.slot===slot)
  assert.deepEqual(person.original?.design,person.contribution.design)
 }))
 const before=await read()
 assert.equal(before.records.length,50)
 assert.equal(before.gifts.length,4)
 assert.equal(new Set(people.map(p=>p.original.slot)).size,54)
 assert.equal(new Set(people.map(p=>p.original.id)).size,54)

 // Respect the real 1.5 s edit cooldown, including the batch's logical timestamps.
 await new Promise(resolve=>setTimeout(resolve,Math.max(0,before.version+1510-Date.now())))
 const edits=people.filter((person,i)=>person.present||i%2===0)
 const removed=people[49]
 const edit=person=>({...person.contribution,previous:person.original.revision,
  design:{...person.original.design,story:'Updated by '+person.original.design.name}})
 const results=await Promise.all([
  ...edits.map(person=>request(person,edit(person))),
  request(removed,edit(removed),'DELETE'),
  request(people[1],edit(people[50])), // No coordinator pass.
  request(people[1],edit(people[3]),'DELETE'), // Another author's revision.
  request(people[0],edit(people[0])) // Stale second tab for the same author.
 ])
 assert.deepEqual(results.map(r=>r.status),[...edits.map(()=>200),200,403,409,409])
 const changes=await read(undefined,'?after='+before.version)
 const after=await read()
 assert.notEqual(after.pulse,before.pulse)
 assert.equal(changes.records.length,25)
 assert.deepEqual(expand(before.records,changes),after.records)
 assert.deepEqual(changes.gifts,after.gifts)
 assert.equal(after.records.length,49)
 assert.equal(after.gifts.length,4)
 const rows=[...after.records,...after.gifts]
 await Promise.all(people.map(async person=>{
  const {original,present}=person
  const view=await read(person)
  assert.equal(view.mine,present||person===removed?null:original.slot)
  assert.equal(view.myGift,present?original.slot:null)
  const current=rows.find(row=>row.id===original.id)
  if(person===removed)return assert.equal(current,undefined)
  if(!edits.includes(person))return assert.deepEqual(current,original)
  assert.equal(current.slot,original.slot)
  assert.equal(current.created,original.created)
  assert.notEqual(current.revision,original.revision)
  assert.deepEqual(current.design,edit(person).design)
 }))
}
await stressTree()
console.log('50 ornament authors and 4 coordinators passed simultaneous publishing, edits, removal, permissions and delta sync')
