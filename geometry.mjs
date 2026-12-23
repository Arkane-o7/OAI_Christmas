import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {decodeArt} from './lib/art.mjs'

// Closed elliptical loft. Each horizontal section is chosen by the artist.
function loft(samples){
 const points=[],indices=[],n=32
 const rows=[]
 for(let i=0;i<samples.length;i+=3)rows.push(samples.slice(i,i+3))
 rows.unshift([rows[0][0],0,0]);rows.push([rows.at(-1)[0],0,0])
 rows.forEach(([y,a,b],i)=>{
  for(let k=0;k<n;k++){
   const t=k*2*Math.PI/n
   points.push(Math.cos(t)*a,y,Math.sin(t)*b)
   if(i){
    const j=(i-1)*n+k,h=(i-1)*n+(k+1)%n
    indices.push(j,j+n,h,h,j+n,h+n)
   }
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(points.length/3*2),2))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
export function modelFromArt(art){
 const model=new T.Group(),data=decodeArt(art)
 if(!data)throw Error('Incomplete artwork')
 const paint=new Map()
 for(const {op,color,args} of data.strokes){
  const [x,y,z,w,h,d,roll=0,pitch=0,yaw=0]=args
  let g
  if(op==='l')g=loft(args.slice(2)).translate(x,0,y)
  else if(op==='p'){
   const path=new T.Shape()
   path.moveTo(z,w)
   for(let i=4;i<args.length;i+=2)path.lineTo(args[i],args[i+1])
   path.closePath()
   const edge=Math.min(.95,y*.16)
   g=new T.ExtrudeGeometry(path,{depth:y,bevelSegments:3,bevelSize:edge,bevelThickness:edge}).translate(0,0,x-y*.5)
  }else if(op==='t'){
   const points=[]
   for(let i=1;i<args.length;i+=3)points.push(new T.Vector3(...args.slice(i,i+3)))
   const path=new T.CatmullRomCurve3(points)
   g=new T.TubeGeometry(path,Math.max(10,points.length*6),x,10,false)
  }else{
   if(op==='e')g=new T.SphereGeometry(1,22,14).scale(w,h,d)
   if(op==='b')g=new RoundedBoxGeometry(w*2,h*2,d*2,2,Math.min(w,h,d)*.42)
   if(op==='r')g=new T.TorusGeometry(1,d/Math.min(w,h),10,36).scale(w,h,Math.min(w,h))
   g.rotateZ(roll*Math.PI/180).rotateX(pitch*Math.PI/180).rotateY(yaw*Math.PI/180).translate(x,y,z)
  }
  g.computeBoundingBox()
  if(!g.boundingBox.min.toArray().concat(g.boundingBox.max.toArray()).every(Number.isFinite))throw Error('Outside canvas')
  if(!paint.has(color)){
   const c=new T.Color('#'+color)
   const metal=c.r>.55&&c.g>.22&&c.b<.21
   const m=new T.MeshStandardMaterial({color:c,metalness:metal?.59:.095,roughness:metal?.25:.35,side:T.DoubleSide})
   m.userData.unique=true;paint.set(color,m)
  }
  model.add(new T.Mesh(g,paint.get(color)))
 }
 const bounds=new T.Box3().setFromObject(model,true)
 const scale=1.14/Math.max(...bounds.getSize(new T.Vector3()).toArray())
 model.scale.setScalar(scale);model.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale)
 return model
}
