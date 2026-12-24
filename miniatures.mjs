import * as T from 'three'
import {capacity} from './lib/tree-state.mjs'

// A hard front/back cut makes models blink at the widest point of the tree.
// Use the same smooth roll-off for solid meshes, the atlas and hit testing.
export const edgeScale=front=>T.MathUtils.smoothstep(front,-.53,.46)

// Distant ornaments are portraits of the same meshes, baked a few at a time.
// One texture and one draw call keep the whole community visible on phones.
export function miniatures(renderer,scene,parent){
 const side=Math.ceil(Math.sqrt(capacity)),cell=80,dim=cell*side
 const buffer=new T.WebGLRenderTarget(dim,dim,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const stage=new T.Scene(),camera=new T.OrthographicCamera(-.78,.78,1.05,-.51,.01,8)
 camera.position.z=4
 for(const light of scene.children)if(light.isLight)stage.add(light.clone())
 const quad=new T.BufferGeometry()
 const positions=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(capacity*8),2).setUsage(T.DynamicDrawUsage)
 quad.setAttribute('position',positions);quad.setAttribute('uv',uv)
 const index=[]
 for(let i=0;i<capacity*4;i+=4)index.push(i,i+1,i+2,i,i+2,i+3)
 quad.setIndex(index)
 const sheet=new T.Mesh(quad,new T.MeshBasicMaterial({map:buffer.texture,alphaTest:.32,side:T.DoubleSide}))
 sheet.frustumCulled=false;parent.add(sheet)
 let count=0
 function bake(it,body){
  stage.environment=scene.environment
  stage.environmentRotation.copy(scene.environmentRotation)
  stage.environmentIntensity=scene.environmentIntensity
  const x=(it.slot%side)*cell,y=Math.floor(it.slot/side)*cell
  buffer.viewport.set(x,y,cell,cell);buffer.scissor.copy(buffer.viewport);buffer.scissorTest=true
  stage.add(body)
  const old=renderer.getRenderTarget()
  renderer.setRenderTarget(buffer)
  renderer.render(stage,camera)
  renderer.setRenderTarget(old)
  body.removeFromParent()
  it.tile=[(x+.5)/dim,(y+.5)/dim,(x+cell-.5)/dim,(y+cell-.5)/dim]
 }
 function add(it,rotation,size=it.size,lean=0){
  const [u,v,U,V]=it.tile,i=count*4
  const ax=Math.cos(rotation)*size,az=Math.sin(rotation)*size
  const c=Math.cos(lean),s=Math.sin(lean)
  function vertex(j,x,y){
   const d=x*c-y*s
   positions.setXYZ(i+j,it.x+ax*d,it.h+(y*c+x*s)*size,it.z+az*d)
  }
  vertex(0,-.78,-.51);vertex(1,.78,-.51);vertex(2,.78,1.05);vertex(3,-.78,1.05)
  uv.setXY(i,u,v);uv.setXY(i+1,U,v);uv.setXY(i+2,U,V);uv.setXY(i+3,u,V)
  count++
 }
 function finish(){
  sheet.visible=count>0
  if(count){quad.setDrawRange(0,count*6);positions.needsUpdate=true;uv.needsUpdate=true}
  count=0
 }
 return {bake,add,finish}
}
