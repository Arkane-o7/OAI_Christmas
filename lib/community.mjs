import {decodeArt} from './art.mjs'
import {cleanStyle} from './styles.mjs'
import {randomUUID} from 'node:crypto'
import {capacity} from './tree-state.mjs'
export {capacity}
const colors=/^#[0-9a-f]{6}$/i
const validShape=n=>Number.isInteger(n)&&n>=0&&n<39
const text=(v,len)=>typeof v==='string'&&v.length<=len&&v.trim()&&!/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(v)
export function clean(d){
 if(!d||!text(d.name,22)||!text(d.title,24)||!text(d.story,116))return null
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
export function publicTree(rows,owner,since=0){
 const version=rows.reduce((v,r)=>Math.max(v,r.updated),0)
 // Include the complete revision index for detecting removals and stale slices.
 return {version,records:rows.filter(r=>r.updated>since).map(({slot,revision,design})=>({slot,revision,design})),
 ...(since?{index:rows.map(r=>[r.slot,r.revision])}:{}),mine:rows.find(r=>r.owner===owner)?.slot??null}
}
const writers=new WeakMap()
export function change(store,owner,action,body,since=0){
 const design=action==='POST'?clean(body?.design):null
 if(!body||body.public!==true||(action==='POST'&&!design))return Promise.resolve([400,{error:'Check the ornament and its caption.'}])
 return new Promise((resolve,reject)=>{
  let writer=writers.get(store)
  if(!writer){writer={jobs:[],active:false};writers.set(store,writer)}
  writer.jobs.push({owner,action,design,previous:body.previous,resolve,reject,since})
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
  const byOwner=new Map(rows.map(row=>[row.owner,row]))
  const occupied=new Set(rows.map(row=>row.slot))
  let clock=Math.max(Date.now(),...rows.map(r=>r.updated)),free=0
  const results=jobs.map(({action,owner,previous,design})=>{
   const current=byOwner.get(owner)
   if((current?.revision??null)!==previous)return [409,{error:'Your ornament changed. Reopen the editor before saving.'}]
   if(action==='DELETE'){
    if(!current)return [404,{error:'No published ornament in this browser.'}]
    byOwner.delete(owner);occupied.delete(current.slot);free=Math.min(free,current.slot)
   }else{
    if(!current&&byOwner.size>=capacity)return [409,{error:'The community tree is full.'}]
    if(current&&Date.now()-current.updated<1500)return [429,{error:'Wait a moment before editing again.'}]
    while(occupied.has(free))free++
    const slot=current?.slot??free
    occupied.add(slot)
    byOwner.set(owner,{slot,owner,design,revision:randomUUID(),updated:++clock})
   }
   return null
  })
  const next=Array.from(byOwner.values())
  if(results.every(Boolean)||await store.write(next,etag)){
   jobs.forEach((j,i)=>j.resolve(results[i]??[200,publicTree(next,j.owner,j.since)]))
   return
  }
  await wait(50+Math.random()*Math.min(1600,100*2**attempt))
 }
 for(const j of jobs)j.resolve([503,{error:'The tree is busy. Please try again.'}])
}

// Blob GET can serve a compressed representation with a weak HTTP ETag.
// Blob PUT compares the quoted object version, without the transport prefix.
export const objectVersion=etag=>etag.replace(/^W\//,'')

// The pre-launch tree remains private and untouched in winter/community-v1.json.
export const livePath='winter/growing-tree-v2.json'
