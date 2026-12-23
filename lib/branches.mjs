import {capacity} from './tree-state.mjs'
const turn=Math.PI*2
export const radius=y=>2.88-.382*y
export const stretch=1.164
// Leave room for substantial growth during an event. Reserve the last
// few percent of the safe screen width for trees larger than 150.
const stages=[[0,.46],[10,.53],[16,.56],[50,.70],[100,.845],[150,.975],[capacity,1.015]]
export function growth(n){
 for(let i=1;i<stages.length;i++){
  const [end,hi]=stages[i], [start,lo]=stages[i-1]
  if(n<=end)return lo+(hi-lo)*(n-start)/(end-start)
 }
 return stages.at(-1)[1]
}
export const modelSize=n=>Math.min(.58,4.05/Math.sqrt(Math.max(1,n)))

// A stable seat for every slot. Spread early contributions across the silhouette,
// then fill the largest gaps on the surface of the tree. No reshuffle on arrival.
export function branches(){
 const pool=[]
 for(let j=0;j<21;j++){
  const y=6.09-.25*j,r=radius(y)+.42,n=Math.round(11+j*1.8)
  for(let k=0;k<n;k++){
   const a=(k+(j%2)*.48)*turn/n
   pool.push({a,r,h:y*stretch,x:r*Math.sin(a),z:r*Math.cos(a),row:j,d:Infinity})
  }
 }
 const result=[]
 for(let i=0;i<capacity;i++){
  let best=-Infinity,winner
  for(const p of pool){
   if(p.used)continue
   const front=p.z/p.r
   const score=i===0?front*4-Math.abs(p.h-4.5):p.d*(1+.08*front)*(i<7&&front<.5?.001:1)
   if(score>best){best=score;winner=p}
  }
  winner.used=true
  result.push(winner)
  for(const p of pool){
   if(!p.used)p.d=Math.min(p.d,(p.x-winner.x)**2+(p.z-winner.z)**2+(p.h-winner.h)**2)
  }
 }
 return result
}
// Follow the branches around the trunk, merging sparse tiers for smaller groups.
export function route(items){
 const rows=Math.min(7,Math.max(1,Math.round(24/Math.sqrt(items.length||1))))
 const key=it=>Math.floor(it.row/rows)*turn+it.a
 return items.sort((a,b)=>key(a)-key(b)||a.slot-b.slot)
}
