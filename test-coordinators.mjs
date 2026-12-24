import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {mock} from 'node:test'
import {createHandler} from './lib/tree-handler.mjs'
import {change,capacity,giftCapacity,publicTree,treePath} from './lib/community.mjs'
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

// Follow one author from the public tree to an invitation, then through
// expiry, reopening the link and a host rotating or disabling invitations.
async function revisitGift(){
 const storage=memory(),jar={}
 const instance=coordinatorKey=>createHandler({store:storage,coordinatorKey,signingSecret})
 const request=(serve,body,method,visitor=jar)=>call(visitor,body,method,'/api/tree',serve)
 const first=instance(invite)
 const initial=await request(first)
 assert.match(initial.headers['Set-Cookie'],/^__Host-tree-owner=[a-f0-9]{64}; Secure; HttpOnly; SameSite=Lax; Path=\/; Max-Age=31536000$/)
 const owner=jar['__Host-tree-owner']
 const ornament=(await request(first,{design,public:true,previous:null})).body.records[0]
 const opened=await request(first,{invite})
 assert.equal(opened.status,200)
 assert.equal(opened.headers['Cache-Control'],'private, no-store')
 assert.equal(jar['__Host-tree-owner'],owner)
 const pass=jar['__Host-tree-coordinator']
 const expiry=Number(pass.split('.')[0])*1000
 const returning=instance(invite)
 const welcome=(await request(returning)).body
 assert.equal(welcome.mine,ornament.slot)
 assert.equal(welcome.coordinator,true)
 assert.equal(welcome.invitesReady,true)
 const original=(await request(returning,gift)).body.gifts[0]
 const edit={...gift,previous:original.revision,design:{...gift.design,story:'A second snowfall'}}
 const locked=async serve=>{
  const tree=(await request(serve)).body
  assert.equal(tree.coordinator,false)
  assert.equal(tree.myGift,null)
  assert.equal(tree.mine,ornament.slot)
  assert.equal(tree.gifts[0].id,original.id)
  for(const method of ['POST','DELETE']){
   const refused=await request(serve,edit,method)
   assert.equal(refused.status,403)
   assert.equal(refused.body.code,'COORDINATOR_REQUIRED')
  }
 }
 // Even if a browser sends an expired cookie, the server must enforce the deadline.
 let now=expiry-1
 const clock=mock.method(Date,'now',()=>now)
 try{
  assert.equal((await request(returning)).body.myGift,original.slot)
  now=expiry
  await locked(returning)
  assert.equal((await request(returning,{invite})).status,200)
  assert.notEqual(jar['__Host-tree-coordinator'],pass)
  const updated=await request(returning,edit)
  assert.equal(updated.status,200)
  const revised=updated.body.gifts[0]
  assert.equal(revised.id,original.id)
  assert.equal(revised.slot,original.slot)
  assert.equal(revised.design.story,edit.design.story)
  assert.notEqual(revised.revision,original.revision)
  assert.deepEqual(updated.body.records,[ornament])

  const replacementKey=random(),rotated=instance(replacementKey),disabled=instance()
  await locked(rotated)
  assert.equal((await request(rotated,{invite})).body.code,'INVALID_INVITE')
  assert.equal((await request(rotated,{invite:replacementKey})).status,200)
  assert.equal((await request(rotated)).body.myGift,original.slot)
  await locked(disabled)
  assert.equal((await request(disabled,{invite:replacementKey})).body.code,'INVITES_DISABLED')
  assert.equal(jar['__Host-tree-owner'],owner)
  const saved=await request(disabled,{design:{...design,title:'Home'},public:true,previous:ornament.revision})
  assert.equal(saved.status,200)
  assert.deepEqual(saved.body.gifts,[revised])

  // A second browser with the same invite can publish, but cannot claim this author's gift.
  const other={}
  const fresh=instance(replacementKey)
  assert.equal((await request(fresh,{invite:replacementKey},'POST',other)).status,200)
  const view=(await request(fresh,undefined,'GET',other)).body
  assert.equal(view.coordinator,true)
  assert.equal(view.mine,null)
  assert.equal(view.myGift,null)
  assert.equal((await request(fresh,{...gift,previous:revised.revision},'DELETE',other)).status,409)
  const second=await request(fresh,gift,'POST',other)
  assert.equal(second.status,200)
  assert.notEqual(second.body.myGift,revised.slot)
  assert.deepEqual(second.body.gifts[0],revised)
 }finally{clock.mock.restore()}
}
await revisitGift()
console.log('Seven-day expiry, renewal, key rotation, disabled invites and independent browser ownership passed')

const preview='winter/sammyworks-preview-v1.json'
const production='winter/sammyworks-production-v1.json'
assert.equal(treePath({}),preview)
assert.equal(treePath({VERCEL_ENV:'preview',TREE_USE_LIVE:'1'}),preview)
assert.equal(treePath({VERCEL_ENV:'production'}),production)
assert.equal(treePath({VERCEL_ENV:'production',TREE_USE_LIVE:'0'}),production)
assert.equal(treePath({VERCEL_ENV:'production',TREE_USE_LIVE:'1'}),'winter/growing-tree-v2.json')
for(const missing of [undefined,'','  ']){
 const hosted=createHandler({store:memory(),coordinatorKey:invite,signingSecret:missing})
 const jar={}
 const attempt=await call(jar,{invite},'POST','/api/tree',hosted)
 assert.equal(attempt.status,503)
 assert.equal(attempt.body.code,'INVITES_DISABLED')
 assert.deepEqual(jar,{})
 const unconfigured=(await call(jar,undefined,'GET','/api/tree',hosted)).body
 assert.equal(unconfigured.coordinator,false)
 assert.equal(unconfigured.invitesReady,false)
}
const local=createHandler({store:memory(),coordinatorKey:invite,local:true})
const loopback={host:'127.0.0.1:4318',origin:'http://127.0.0.1:4318'}
const browser={}
assert.equal((await call(browser,{invite},'POST','/api/tree',local,loopback)).status,200)
assert.equal((await call(browser,undefined,'GET','/api/tree',local,loopback)).body.coordinator,true)
assert.equal((await call(browser,gift,'POST','/api/tree',local,loopback)).status,200)
console.log('Preview and production isolation, hosted signing configuration and local invitations passed')

// A shared link may land on a different worker with an older cached tree.
const shared=memory()
const worker=()=>createHandler({store:shared,coordinatorKey:invite,signingSecret})
const a=worker(),b=worker(),author={}
assert.deepEqual((await call({},undefined,'GET','/api/tree',a)).body.gifts,[])
assert.equal((await call(author,{invite},'POST','/api/tree',b)).status,200)
assert.equal((await call(author,gift,'POST','/api/tree',b)).status,403) // No owner cookie yet.
assert.equal((await call(author,undefined,'GET','/api/tree',b)).body.coordinator,true)
const placed=await call(author,gift,'POST','/api/tree',b)
assert.equal(placed.status,200)
const sharedView=await call({},undefined,'GET','/api/tree',a)
assert.deepEqual(sharedView.body.gifts,placed.body.gifts)
assert.equal(sharedView.body.myGift,null)
assert.equal(sharedView.body.coordinator,false)
assert.equal(sharedView.headers['Cache-Control'],'private, no-store')
console.log('Freshly shared presents are immediately visible across two workers')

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
