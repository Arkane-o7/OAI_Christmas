import {decodeArt} from './art.mjs'
import {cleanStyle} from './styles.mjs'
import {randomUUID} from 'node:crypto'
import {capacity} from './tree-state.mjs'
export {capacity}
export const giftCapacity=48
const colors=/^#[0-9a-f]{6}$/i
const validShape=n=>Number.isInteger(n)&&n>=0&&n<39
const text=(v,len)=>typeof v==='string'&&v.length<=len&&v.trim()&&!/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(v)
export function clean(d){
 if(!d||!text(d.name,22)||!text(d.title,24)||(d.story!==''&&!text(d.story,116)))return null
 const out={name:d.name.trim(),title:d.title.trim(),story:d.story.trim()}
 if(d.art!==undefined){
  if(!decodeArt(d.art))return null
  out.art=d.art
  return out
 }
 if(d.style!==undefined){
  out.style=cleanStyle(d.style)
  return out.style?out:null
 }
 if(d.parts!==undefined){
  if(!Array.isArray(d.parts)||!d.parts.length||d.parts.length>36)return null
  for(const a of d.parts){
   if(!Array.isArray(a)||a.length!==9||!['ball','box','star','cone','tube','ring'].includes(a[0])||
      typeof a[1]!=='string'||!colors.test(a[1])||!a.slice(2).every(Number.isFinite)||
      a.slice(2,5).some(n=>Math.abs(n)>2)||a.slice(5,8).some(n=>n<.008||n>2)||Math.abs(a[8])>360)return null
  }
  // Bound serialized precision and storage for the shared tree.
  out.parts=d.parts.map(a=>a.map(v=>typeof v==='number'?Number(v.toFixed(4)):v))
 }else{
  if(!validShape(d.shape)||typeof d.tint!=='string'||!colors.test(d.tint))return null
  out.shape=d.shape;out.tint=d.tint
  if(d.side!==undefined){if(!validShape(d.side))return null;out.side=d.side}
 }
 return out
}
// Older ornaments predate permalinks. On their first edit we preserve their
// original revision as the permanent ID. Reusing a slot never reuses a link.
const visible=({slot,revision,design,id=revision,created,updated,kind='ornament'})=>
 ({slot,id,revision,design,created:created??updated,kind})
export function publicTree(rows,owner,since=0,coordinator=false){
 const version=rows.reduce((v,r)=>Math.max(v,r.updated),0)
 const ornaments=rows.filter(r=>r.kind!=='gift'),presents=rows.filter(r=>r.kind==='gift')
 // Gifts are a small, independent collection. Always send the complete shelf,
 // even on a delta, so removing a present is visible on the very next refresh.
 return {version,records:ornaments.filter(r=>r.updated>since).map(visible),
  ...(since?{index:ornaments.map(r=>[r.slot,r.revision])}:{}),
  mine:ornaments.find(r=>r.owner===owner)?.slot??null,
  gifts:presents.map(visible),coordinator,
  myGift:coordinator?(presents.find(r=>r.owner===owner)?.slot??null):null}
}
const writers=new WeakMap()
export function change(store,owner,action,body,since=0,coordinator=false){
 const kind=body?.kind??'ornament'
 if(!['gift','ornament'].includes(kind)||!['POST','DELETE'].includes(action))return Promise.resolve([400,{error:'Unknown contribution type.'}])
 if(kind==='gift'&&!coordinator)return Promise.resolve([403,{code:'COORDINATOR_REQUIRED',error:'Open your coordinator link in this browser first.'}])
 const design=action==='POST'?clean(body?.design):null
 if(!body||body.public!==true||(action==='POST'&&!design))return Promise.resolve([400,{error:'Check the design and its caption.'}])
 return new Promise((resolve,reject)=>{
  let writer=writers.get(store)
  if(!writer){writer={jobs:[],active:false};writers.set(store,writer)}
  writer.jobs.push({owner,action,design,kind,coordinator,previous:body.previous,resolve,reject,since})
  if(!writer.active)drain(store,writer)
 })
}
const wait=ms=>new Promise(done=>setTimeout(done,ms))
async function drain(store,writer){
 writer.active=true
 while(writer.jobs.length){
  // All requests on a warm worker share a conditional write.
  await wait(store.batchDelay??0)
  const jobs=writer.jobs.splice(0,capacity)
  try{await commit(store,jobs)}catch(e){for(const j of jobs)j.reject(e)}
 }
 writer.active=false
}
async function commit(store,jobs){
 for(let attempt=0;attempt<12;attempt++){
  const {rows,etag}=await store.read()
  const byOwner=new Map(rows.map(row=>[(row.kind??'ornament')+':'+row.owner,row]))
  const occupied=new Set(rows.map(row=>row.slot))
  let clock=Math.max(Date.now(),...rows.map(r=>r.updated))
  const free={ornament:0,gift:capacity}
  const results=jobs.map(({action,owner,previous,design,kind})=>{
   const key=kind+':'+owner,current=byOwner.get(key)
   if((current?.revision??null)!==previous)return [409,{error:'Your '+kind+' changed. Reopen the editor before saving.'}]
   if(action==='DELETE'){
    if(!current)return [404,{error:'No published '+kind+' in this browser.'}]
    byOwner.delete(key);occupied.delete(current.slot);free[kind]=Math.min(free[kind],current.slot)
   }else{
    if(current&&Date.now()-current.updated<1500)return [429,{error:'Wait a moment before editing again.'}]
    while(occupied.has(free[kind]))free[kind]++
    const slot=current?.slot??free[kind]
    if(slot>=(kind==='gift'?capacity+giftCapacity:capacity))return [409,{error:kind==='gift'?'There is no room for more gifts.':'The community tree is full.'}]
    occupied.add(slot)
    const revision=randomUUID(),updated=++clock
    byOwner.set(key,{slot,owner,design,kind,revision,updated,
     id:current?.id??current?.revision??revision,created:current?.created??current?.updated??updated})
   }
   return null
  })
  const next=Array.from(byOwner.values())
  if(results.every(Boolean)||await store.write(next,etag)){
   jobs.forEach((j,i)=>j.resolve(results[i]??[200,publicTree(next,j.owner,j.since,j.coordinator)]))
   return
  }
  await wait(50+Math.random()*Math.min(1600,100*2**attempt))
 }
 for(const j of jobs)j.resolve([503,{error:'The tree is busy. Please try again.'}])
}

// Blob GET can serve a compressed representation with a weak HTTP ETag.
// Blob PUT compares the quoted object version, without the transport prefix.
export const objectVersion=etag=>etag.replace(/^W\//,'')

// A new production tree starts empty. The old tree is always opt-in.
export function treePath(env){
 if(env.VERCEL_ENV!=='production')return 'winter/sammyworks-preview-v1.json'
 return env.TREE_USE_LIVE==='1'?'winter/growing-tree-v2.json':'winter/sammyworks-production-v1.json'
}
export const livePath=treePath(process.env)
