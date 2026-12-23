import {parseGift,requestFor} from './gift.mjs'
import assert from 'node:assert/strict'
const k=['Cat','Mug'],p=['#af2020']
const test=str=>parseGift(str,k,p)
const pair='#gift=cat.mug.cherry~Early-Riser~My-morning-cup'
const part='bF2AE54,0,15,5,42,35,24,0'
let result=test(pair+'~'+part+'~r001122,0,13,1,10,14,5')
assert.equal(result.title,'Early Riser')
assert.deepEqual(result.parts[0],['ball','#F2AE54',0,.15,.05,.42,.35,.24,0])
assert.equal(result.parts[1][0],'ring')
assert.equal(test(pair+'~oops').side,1)
assert.equal(test('#pair=cat.mug.cherry').tint,p[0])
assert.equal(test('#pair=unknown.mug.cherry'),null)
assert.equal(test('#gift=%EG'),null)
assert.equal(test(pair+'~x000000,0,0,0,0,0,0,0').shape,0)
assert.equal(test(pair+('~'+part).repeat(37)).shape,0)
assert.equal(test(pair+'~'+part.replace('15','987')).shape,0)
assert.ok(requestFor('https://example.org',k).includes('https://example.org/art/'))
console.log('Preview links, shape bounds, fallback and invalid input checks passed')
import {change,publicTree,clean} from './lib/community.mjs'
const art={name:'Sky',title:'Moon',story:'A night walk',shape:1,tint:'#00aa44'}
let db=[],tag=0
const storage={read:async()=>({rows:db,etag:tag}),write:async(next,old)=>{if(old!==tag)return false;db=next;tag++;return true}}
const post=(key,design=art,previous=null)=>change(storage,key,'POST',{public:true,design,previous})
assert.equal(clean({...art,parts:[['ball','#AABBCC',0,0,0,0,1,1,0]]}),null)
assert.equal(clean({...art,shape:39}),null)
assert.equal(clean({...art,name:' '.repeat(4)}),null)
assert.equal((await change(storage,'user1','POST',{design:art}))[0],400)
assert.deepEqual((await Promise.all(['user1','user2','user3'].map(key=>post(key)))).map(r=>r[0]),[200,200,200])
assert.equal(db.length,3)
assert.equal((await post('user1'))[0],409)
assert.ok(!JSON.stringify(publicTree(db,'user2')).includes('user1'))
for(let i=3;i<40;i++)assert.equal((await post('new'+i))[0],200)

const revision=db[0].revision
assert.equal((await change(storage,'user2','DELETE',{public:true,previous:revision}))[0],409)
assert.equal((await change(storage,'user1','DELETE',{public:true,previous:revision}))[0],200)
assert.equal((await post('another'))[1].mine,0)
assert.equal(new Set(db.map(d=>d.slot)).size,40)
console.log('Simultaneous publishes, validation, ownership, removal and first 40 places passed')
import {workLink} from './gift.mjs'
for(const key of ['prompt','q']){
 for(const simple of [false,true]){
  const request=requestFor('https://virtual-christmas-tree.vercel.app',k,simple)
  const link=new URL(workLink(request,key))
  assert.equal(link.origin,'https://chatgpt.com')
  assert.equal(link.searchParams.get('surface'),'work')
  assert.equal(link.searchParams.get('model'),'gpt-6.3-astra-wm')
  assert.equal(link.searchParams.get(key),request)
  assert.equal(link.hash,'')
 }
}
console.log('Work, Astra, retry and preset links passed')
import {readStudio} from './gift.mjs'
import {keys,wardrobe} from './lib/styles.mjs'
const example='/make/robot/planet/space/midnight/comet/Night-Pilot/I-collect-stars'
const figurine=readStudio(example)
assert.equal(figurine.title,'Night Pilot')
assert.equal(figurine.style.keepsake,'planet')
assert.deepEqual(clean(figurine),figurine)
assert.equal(readStudio('/make/%ZZ'),null)
assert.equal(clean({...figurine,style:{...figurine.style,character:'invalid'}}),null)
for(const key of keys)for(const value of wardrobe[key]){
 const style={...figurine.style,[key]:value}
 const path='/make/'+keys.map(k=>style[k]).join('/')+'/Design/A-tiny-keepsake'
 assert.deepEqual(clean(readStudio(path)).style,style)
}
console.log('Character link and server validation passed')

const lowercase=readStudio('/make/robot/star/wizard/midnight/bolt/orbit-pilot/i-build-3d-planets')
assert.equal(lowercase.title,'Orbit Pilot')
assert.equal(lowercase.story,'I build 3D planets')
assert.equal(readStudio(example.replace('Night-Pilot','Tiny-iBot')).title,'Tiny iBot')
import {decodeArt,readArt} from './lib/art.mjs'
import {modelFromArt} from './geometry.mjs'
import {expand,capacity} from './lib/tree-state.mjs'
const sample=readArt('/art/Orchid-Tea/I-grow-my-own-morning/206078.F59C33.FFECAC.E86A91.507635~l1,0,0,-40,18,18,-33,27,27,-22,34,34,5,38,38,10,37,37~r2,0,10,0,37,37,2,0,90,0~t2,4,31,5,0,55,10,0,49,-17,0,31,-21,0~p5,2,5,5,20,25,35,35,33,13,21~e4,-13,46,0,18,9,7,-20~b1,0,0,0,6,4,3')
assert.equal(modelFromArt(sample.art).children.length,6)
assert.deepEqual(clean(sample),sample)
for(const token of ['e6,0,0,0,9,9,9','b1,300,0,0,9,9,9','p1,1,1,1,2,1,2,1,2','t1,1,0,0,0,0,0,0','<html>','l1,1,1,1,2,3,0,0,1']){
 assert.equal(decodeArt(sample.art+'~'+token),null)
 assert.equal(clean({...sample,art:sample.art+'~'+token}),null)
}
assert.equal(decodeArt(sample.art.repeat(14)),null)
const before=publicTree(db,'test')
const crowd=await Promise.all(Array.from({length:capacity-40},(_,i)=>change(storage,'user-'+i,'POST',{public:true,design:sample,previous:null},before.version)))
assert.ok(crowd.every(([status])=>status===200))
assert.equal(new Set(crowd.map(([,s])=>s.mine)).size,capacity-40)
assert.deepEqual(expand(before.records,crowd[0][1]),publicTree(db,'test').records)
assert.equal((await post('one-too-many'))[0],409)
console.log('Geometry, malformed links, incremental sync, simultaneous batch and 600-slot cap passed')
import {objectVersion} from './lib/community.mjs'
assert.equal(objectVersion('W/"abcd"'),'"abcd"')
assert.equal(objectVersion('"xyz"'),'"xyz"')

import {branches,route,growth,modelSize} from './lib/branches.mjs'
import {livePath} from './lib/community.mjs'
assert.notEqual(livePath,'winter/community-v1.json')
const seats=branches().map((p,slot)=>({...p,slot}))
assert.equal(seats.length,capacity)
assert.equal(new Set(seats.map(({x,h,z})=>[x,h,z].join(','))).size,capacity)
assert.deepEqual(route([]),[])
for(let i=1;i<=capacity;i++){
 assert.ok(growth(i)>growth(i-1))
 assert.ok(modelSize(i)>0&&modelSize(i)<=modelSize(i-1))
}
for(const n of [1,2,39,40,41,80,127,300,600]){
 const tour=route(seats.slice(0,n))
 assert.equal(new Set(tour.map(it=>it.slot)).size,n)
 assert.ok(tour.every(p=>p===seats[p.slot]))
}
const sparse=route([seats[599],seats[401],seats[9]])
assert.deepEqual(sparse.map(s=>s.slot).sort((a,b)=>a-b),[9,401,599])
console.log('One continuous camera route, stable branch positions and growth through 600 contributions passed')

import {presentRequest,invitationToken} from './gift.mjs'
import {randomBytes} from 'node:crypto'
const passKey=randomBytes(32).toString('hex')
const siteOrigin='https://tree.example'
const privateURL=siteOrigin+'/#coordinator='+passKey
assert.equal(invitationToken(' '+privateURL+' ',siteOrigin),passKey)
for(const wrong of [passKey,privateURL.slice(0,-1),privateURL+'abc',privateURL.replace('#','?'),
 privateURL.replace('tree.example','other.example'),privateURL.replace('https:','http:'),
 privateURL.replace('tree.example','user@tree.example'),privateURL.replace('/#','/present/#'),
 privateURL.replace('coordinator','keepsake')])assert.equal(invitationToken(wrong,siteOrigin),null)
const presentPrompt=presentRequest('https://example.org',k)
assert.ok(presentPrompt.includes('https://example.org/present/art/'))
assert.ok(presentPrompt.includes('Preview my present'))
assert.ok(!presentPrompt.includes('#coordinator='))
assert.ok(!requestFor('https://example.org',k).includes('/present/'))
console.log('Separate public and coordinator ChatGPT return URLs passed')

import {edgeScale} from './miniatures.mjs'
import {demoRows} from './demo-data.mjs'

// Sweep a full revolution at one-degree intervals. The old visibility cutoff
// could drop an entire ornament at the edge between two adjacent samples.
const sampleTree=demoRows(50,4)
assert.equal(sampleTree.filter(r=>r.kind==='ornament').length,50)
assert.equal(sampleTree.filter(r=>r.kind==='gift').length,4)
assert.equal(new Set(sampleTree.map(r=>r.id)).size,54)
assert.equal(new Set(sampleTree.map(r=>r.design.name)).size,54)
for(const row of sampleTree)assert.ok(clean(row.design))
for(const {a} of seats.slice(0,50)){
 const sizes=Array.from({length:361},(_,i)=>edgeScale(Math.cos(a+i*Math.PI/180)))
 assert.equal(Math.max(...sizes),1)
 assert.equal(Math.min(...sizes),0)
 assert.ok(Math.abs(sizes[0]-sizes[360])<1e-10)
 for(let i=1;i<sizes.length;i++)assert.ok(Math.abs(sizes[i]-sizes[i-1])<.028)
}
assert.ok(edgeScale(0)>.5)
console.log('50 valid ornaments and four named gifts, full rotation and smooth edge transitions passed')
