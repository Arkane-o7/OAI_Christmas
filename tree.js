import {makeParcel} from './wrapping.mjs'
import {setupBox} from './box.mjs'
import {postcards} from './postcards.mjs'
import {presentRequest,invitationToken} from './gift.mjs'
import {growth,modelSize,branches,route,radius,stretch} from './lib/branches.mjs'
import {miniatures,edgeScale} from './miniatures.mjs'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {modelFromArt} from './geometry.mjs'
import {decodeArt,readArt} from './lib/art.mjs'
import {capacity,expand} from './lib/tree-state.mjs'
import {createSculptor} from './sculpt.mjs'
import {validStyle,wardrobe,keys} from './lib/styles.mjs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=s=>document.getElementById(s),PI=Math.PI,tau=2*PI,{sin,cos,min,max,abs,pow}=Math
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),lerp=(a,b,f)=>a+(b-a)*f,vec=(x,y,z)=>new T.Vector3(x,y,z),color=c=>new T.Color(c)
let seed=44;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
// Strip an incoming grant before initializing WebGL, even if rendering fails.
function takeInvite(){
 if(!/^#coordinator(?:=|$)/.test(location.hash))return null
 const value=location.origin+'/'+location.hash
 history.replaceState(null,'',location.pathname)
 return invitationToken(value,location.origin)||''
}
let firstInvite=takeInvite()
const canvas=$('scene'),scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.035,65)
let renderer
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){$('loading').textContent='This 3D scene needs WebGL 2. Try a browser with graphics acceleration enabled.';throw e}
const add=(p,m,x=0,y=0,z=0)=>{m.position.set(x,y,z);p.add(m);return m}, group=(p,...args)=>add(p,new T.Group(),...args)
const tree=group(scene),foliage=group(tree),lights=group(tree),ornaments=group(tree)
const sun=(c,intensity,x,y,z)=>add(scene,new T.DirectionalLight(c,intensity),x,y,z)
add(scene,new T.HemisphereLight(0xffebde,0xb16151,1.08))
sun(0xffd6a1,2.28,4,5,3.2);sun(0x6aa5ff,3.04,-4,2,-2);sun(0xff8c37,3.12,3,1,-2.3);sun(0xffefe4,.52,-3,1,4)
const bg=$('cabin'), backdrop=$('backdrop')
// Reflections only need the broad pools of light in the cabin.
const probe=document.createElement('canvas')
probe.width=512;probe.height=256
const env=new T.CanvasTexture(probe)
env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace
function reflect(){
 if(!bg.naturalWidth)return
 probe.getContext('2d').drawImage(bg,0,0,probe.width,probe.height)
 env.needsUpdate=true;env.needsPMREMUpdate=true
 scene.environmentRotation.y=2.32;scene.environment=env;scene.environmentIntensity=.65
 invalidate()
}
const materials=new Map(),base=(c,metal=.02,rough=.54)=>{
 if(c?.isMaterial)return c
 let k=[c,metal,rough].join(',')
 if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal}))
 return materials.get(k)
}
const cream=0xffeaca,white=0xfff6e7,red=0xce1621,berry=0x970e1c,teal=0x0a8983,blue=0x194278,navy=0x142039,ink=0x1d1020,orange=0xf06717,wood=0x5f2714
const gold=base(0xffb438,.73,.24),copper=base(0xb96629,.6,.31),dark=base(0x302124,.54,.29)
const bright=c=>new T.MeshBasicMaterial({color:c}),shine=bright(0xffee9c)
const mesh=(p,geo,c,...xyz)=>add(p,new T.Mesh(geo,base(c)),...xyz)
const sphere=new T.SphereGeometry(1,24,16),tinySphere=new T.SphereGeometry(1,12,8)
function ball(p,c,x,y,z,a,b=a,d=a){let o=mesh(p,Math.max(a,b,d)<.065?tinySphere:sphere,c,x,y,z);o.scale.set(a,b,d);return o}
function box(p,c,x,y,z,w,h,d,r=.065){return mesh(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)}
function cyl(p,c,x,y,z,r,h,rb=r,segments=24){return mesh(p,new T.CylinderGeometry(r,rb,h,segments),c,x,y,z)}
function ring(p,c,x,y,z,r,d){return mesh(p,new T.TorusGeometry(r,d,8,28),c,x,y,z)}
function cord(p,c,points,r=.018,steps=22){let curve=new T.CatmullRomCurve3(points.map(x=>vec(...x)));return mesh(p,new T.TubeGeometry(curve,steps,r,8,false),c)}
function rod(p,c,from,to,r,rb=r){let a=vec(...from),b=vec(...to),m=a.clone().lerp(b,.5),o=cyl(p,c,...m.toArray(),r,a.distanceTo(b),rb);o.quaternion.setFromUnitVectors(vec(0,1,0),b.sub(a).normalize());return o}
function disc(p,c,x,y,z,r,h){let o=cyl(p,c,x,y,z,r,h);o.rotation.x=PI/2;return o}
function lathe(p,c,coords,x=0,y=0,z=0){return mesh(p,new T.LatheGeometry(coords.map(([a,b])=>new T.Vector2(a,b)),40),c,x,y,z)}
function decal(p,c,points,d,r=.02){let s=new T.Shape(points.map(x=>new T.Vector2(...x)));s.closePath();return mesh(p,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:4}),c,0,0,-d/2)}
function star(p,c,x,y,z,r){let o=decal(p,c,Array.from({length:10},(_,i)=>[sin(i*PI/5)*r*(i%2?.43:1),cos(i*PI/5)*r*(i%2?.43:1)]),r*.22,r*.054);o.position.set(x,y,z-r*.11);return o}
function texture(fn,n=128){let el=document.createElement('canvas');el.width=el.height=n;let g=el.getContext('2d');fn(g,n);const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;return t}
const soft=texture((g,n)=>{let grad=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);for(let [k,a] of [[0,1],[.12,.65],[.35,.18],[.72,.028],[1,0]])grad.addColorStop(k,'rgba(255,255,255,'+a+')');g.fillStyle=grad;g.fillRect(0,0,n,n)})
const shadowTex=texture((g,n)=>{let grad=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);grad.addColorStop(0,'#110402');grad.addColorStop(.5,'#110402ab');grad.addColorStop(1,'#11040200');g.fillStyle=grad;g.fillRect(0,0,n,n)})
function glow(p,x,y,z,s,c=0xff991b,opacity=.68){
 let spr=add(p,new T.Sprite(new T.SpriteMaterial({map:soft,color:c,opacity,blending:T.AdditiveBlending,depthWrite:false,transparent:true})),x,y,z);spr.scale.setScalar(s);return spr
}
function shade(p,x,y,z,w,h,alpha=.88){let o=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:alpha}),x,y,z);o.rotation.x=-PI/2;return o}
shade(scene,0,.012,0,7,5.35);shade(scene,0,.009,0,4.6,3.1)
function compact(p){
 p.updateWorldMatrix(true,true);let inv=p.matrixWorld.clone().invert(),sets=new Map()
 p.traverse(o=>{if(!o.isMesh)return;let a=sets.get(o.material)||[];let geo=o.geometry.clone();geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));a.push(geo);sets.set(o.material,a)})
 p.clear()
 for(let [mat,gs] of sets){
 let combined=gs.length===1?gs[0]:mergeGeometries(gs.every(g=>g.index)?gs:gs.map(g=>g.index?g.toNonIndexed():g))
 mesh(p,combined,mat)
 }
}
foliage.scale.y=stretch;lights.scale.y=stretch
// Curved sprays of tapered, overlapping evergreen leaves.
const verts=[],normals=[],colors=[],indices=[]
function leaf(path,width,thickness,col,az,steps=8,sides=8){
 const offset=verts.length/3,axis=vec(cos(az),0,-sin(az))
 for(let j=0;j<=steps;j++){
 const t=j/steps,center=path(t),forward=path(t+.001).sub(path(t-.001)).normalize(),up=forward.clone().cross(axis).normalize(),right=up.clone().cross(forward).normalize()
 const f=.018+pow(max(0,sin(PI*pow(t,.83))),.59)*(1.2-.29*t)
 for(let k=0;k<sides;k++){
 const u=k*tau/sides,vertex=center.clone().addScaledVector(right,width*cos(u)*f).addScaledVector(up,thickness*sin(u)*f)
 verts.push(...vertex.toArray())
 let n=up.clone().multiplyScalar(sin(u)).addScaledVector(right,cos(u)*thickness/width).addScaledVector(forward,(t-.5)*.64).normalize()
 normals.push(...n.toArray())
 let lum=(.22+.92*t)*(.74+.26*sin(u));colors.push(col.r*lum,col.g*lum,col.b*lum)
 let a=offset+j*sides+k,b=offset+j*sides+(k+1)%sides
 if(j<steps)indices.push(a,b,a+sides,b,b+sides,a+sides)
 }
 }
}
function sway(y){return .052*sin(y*1.8)*clamp((6.95-y)/.95)}

cord(foliage,wood,Array.from({length:18},(_,i)=>[sway(i*.4),i*.4,0]),.12)
for(let j=0;j<12;j++){
 let y=.68+j*.483,R=radius(y),count=Math.round(5+R*4.8)
 for(let k=0;k<count;k++){
 let a=k*tau/count+j*2.4+rand()*.18,h=y+rand()*.485,L=R*(.875+rand()*.184),lift=.05+rand()*.223,fat=min(1,R*.83+.21)
 if(j>=11){h-=.19;L*=.88}
 let col=color([0x0f574d,0x136354,0x096052,0x186855,0x0d5c48,0x1a6e53][Math.floor(rand()*6)])
 const curve=t=>{let r=L*t, yy=h+fat*(1.32*pow(max(0,1-t),1.18)+lift*t**5-.06*sin(PI*t))
 return vec(sway(yy)+sin(a)*r,yy,cos(a)*r)}
 leaf(curve,.395*fat,.178*fat,col,a,12,10)
 for(let v=0;v<4;v++)for(let sign of [-1,1]){
 let start=.1+v*.174+rand()*.037,span=.494-v*.027,reach=(.36-.043*v)*fat,turn=sign*(.4+.18*rand()),off=.18*rand()+.14
 leaf(t=>{let pt=curve(start+span*t);pt.y+=fat*(off-.13*sin(PI*t)-.207*t);return pt.addScaledVector(vec(cos(a),0,-sin(a)),sign*reach*t)},.145*fat,.099*fat,col.clone().multiplyScalar(.94+rand()*.43),a+turn,7,7)
 }
 }
}
for(let i=0;i<19;i++){
 let a=i*2.4,y=6.14+i*.034,l=(7.23-y)*.51
 leaf(t=>vec(sway(y+.39*(1-t))+sin(a)*l*t,y+.39*(1-t),l*t*cos(a)),.115,.09,color(0x288465),a)
}
const pine=new T.BufferGeometry()
for(let [nm,arr] of [['position',verts],['normal',normals],['color',colors]])pine.setAttribute(nm,new T.Float32BufferAttribute(arr,3))
pine.setIndex(indices);mesh(foliage,pine,new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide}))
// End the spruce at the collar. The socket sits below the lower star notch.
const tip=group(tree,0,7.365*stretch,0)
cyl(tip,gold,0,-.257,0,.039,.204,.082)
ring(tip,gold,0,-.302,0,.07,.012).rotation.x=PI/2
function topper(){
 const pos=[],tints=[]
 function vertex(i,r,z,tint){
  const a=i*PI/5,d=r*(i%2?.45:1)
  pos.push(sin(a)*d,cos(a)*d,z)
  tints.push(...color(tint).toArray())
 }
 for(let i=0;i<10;i++){
  // Ten ridges of folded gold with a narrow amber bevel.
  const edge=i%2?0xffb32c:0xffdd57
  vertex(i,.396,0,0xff8b13);vertex(i,.327,.04,edge);vertex(i+1,.396,0,0xffb522)
  vertex(i+1,.396,0,0xffb522);vertex(i,.327,.04,edge);vertex(i+1,.327,.04,edge)
  vertex(i,.327,.04,i%2?0xffcf39:0xfff688)
  vertex(0,0,.15,0xffffed)
  vertex(i+1,.327,.04,i%2?0xffe568:0xffffab)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 mesh(tip,g,new T.MeshBasicMaterial({vertexColors:true}))
}
topper()
glow(tip,0,0,-.08,2.48,0xff9226,.83)
glow(tip,0,0,.17,1.14,0xffd36a,.29)
const strand=group(tree),wire=[],lampCount=131
const holiday=[0xff4363,0x60cfff,0xffc856,0x58f2ce,0xff80b5].map(c=>color(c))
const bulbs=holiday.map(()=>bright(0xfffcc9))
for(let i=0;i<=lampCount;i++){
 let t=i/lampCount,a=t*tau*4.75+.5,y=.96+5.9*t+.093*sin(3*a+1),r=radius(y)+.139
 const pt=[sway(y)+sin(a)*r,y,r*cos(a)];wire.push(pt)
 ball(strand,bulbs[i%bulbs.length],...pt,.044,.054,.044)
}
cord(strand,gold,wire,.009,500);compact(strand);strand.scale.y=stretch
// A single point batch for all fairy-light halos, sized like world-space sprites.
const halos=new T.PointsMaterial({map:soft,color:0xff981b,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
const lightPoints=new T.BufferGeometry().setFromPoints(wire.map(pt=>vec(...pt)).reverse())
add(lights,new T.Points(lightPoints,halos))
const warm=color(0xfffcc9),honey=color(0xff991b)
const lampTints=new T.BufferAttribute(new Float32Array(wire.length*3),3)
lightPoints.setAttribute('color',lampTints)
halos.vertexColors=true;halos.color.set(0xffffff)
const switcher=$('topper')
let night=false,lightChange=-Infinity,fromNight=0,nightMix=0,latestMix=-1
switcher.onclick=()=>{
 night=!night;lightChange=performance.now();fromNight=nightMix
 document.body.classList.toggle('midnight',night)
 switcher.setAttribute('aria-pressed',String(night))
 switcher.title=night?'Restore warm lights':'Try the coloured lights'
 $('lightHint').textContent=night?'Warm lights':'Tap the star'
 $('directions').hidden=true
 invalidate()
}
function illuminate(opacity){
 const u=reduced?1:clamp((now-lightChange)/1070)
 nightMix=lerp(fromNight,night?1:0,ease(u))
 if(u<1)animating=true
 const pulse=sin(PI*u)
 tip.scale.setScalar(1+pulse*.28)
 tip.rotation.z=.16*sin(PI*u*2)*pulse
 if(latestMix!==nightMix){
  const tint=color(0)
  for(let i=0;i<wire.length;i++){
   tint.copy(honey).lerp(holiday[(wire.length-1-i)%bulbs.length],nightMix)
   lampTints.setXYZ(i,tint.r,tint.g,tint.b)
  }
  lampTints.needsUpdate=true
  latestMix=nightMix
 }
 for(const [i,bulb] of bulbs.entries()){
  bulb.color.copy(warm).lerp(holiday[i],nightMix*.95)
  bulb.opacity=opacity;bulb.transparent=true
 }
 halos.size=(.56+nightMix*.39+pulse*.3)*scale*2/extent
 if(selected<0&&!editing){
  const pt=tip.position.clone().multiplyScalar(scale).project(camera)
  switcher.style.top=Math.round((1-pt.y)*height*.5)+'px'
 }
}
// Miniatures use local coordinates, facing +Z. The hook is above each model.
function face(p,x,y,z,d=.14){
 for(let s of [-1,1]){ball(p,ink,x+s*d,y,z,.043,.056,.034);ball(p,white,x+s*d+.009,y+.016,z+.03,.011)}
 cord(p,ink,[[x-.052,y-.057,z],[x,y-.087,z+.01],[x+.052,y-.057,z]],.011)
}
function scarf(p,y,r){
 let knot=ring(p,red,0,y,0,r,.068);knot.rotation.x=PI/2
 for(let j=0;j<2;j++){let q=group(p,r-.07,y,-.02);q.rotation.z=-.13-j*.26;
 const tail=cord(q,j?berry:red,[[0,0,0],[.17,.006,0],[.38,-.034,.04],[.58,.036,.09]],.065);tail.scale.z=.51
 for(let i=-2;i<=2;i++)rod(q,red,[.57,.022+i*.023,.045],[.64,.06+i*.025,.063],.009)}
}
function astro(p){
 const b=group(p);b.rotation.z=-.28;b.rotation.y=-.12
 box(b,cream,0,-.055,-.17,.41,.49,.25,.08)
 ball(b,cream,0,-.126,0,.249,.287,.191)
 for(let s of [-1,1]){
 const leg=group(b,.129*s,-.292,0);leg.rotation.z=s*.17
 cyl(leg,cream,0,-.098,0,.108,.198);cyl(leg,red,0,-.14,0,.113,.057)
 ball(leg,cream,0,-.229,.034,.114,.102,.154);ball(leg,copper,0,-.292,.034,.107,.041,.145)
 const arm=group(b,.181*s,-.012,0);arm.rotation.z=s===1? .98:-2.07
 ball(arm,cream,0,-.145,0,.1,.206,.102);cyl(arm,red,0,-.239,0,.092,.052);ball(arm,cream,0,-.329,.005,.092,.103,.093);ball(arm,cream,-s*.075,-.293,.05,.039,.053,.045)
 }
 box(b,copper,0,-.115,.178,.25,.151,.045,.03);box(b,cream,0,-.11,.205,.223,.131,.035,.024)
 disc(b,gold,-.048,-.11,.229,.032,.022);box(b,red,.052,-.11,.23,.052,.068,.026,.01)
 scarf(b,.083,.227)
 let head=group(b,0,.353,0);head.rotation.z=.16;head.rotation.y=-.12
 ball(head,cream,0,0,0,.355,.335,.323)
 for(let s of [-1,1]){ball(head,gold,s*.337,0,0,.063,.143,.136);ball(head,cream,s*.369,0,0,.047,.114,.11)}
 ball(head,gold,0,-.015,.153,.326,.263,.219)
 let visor=base(0xad6341,.9,.115);visor.envMapIntensity=1.48
 ball(head,visor,0,-.016,.171,.288,.224,.238)
 ball(head,0xffe6bb,-.153,.115,.314,.048,.017,.012).rotation.z=.45
 star(head,gold,0,.259,.197,.043)
}
function plane(p){
 p.rotation.z=.16;p.rotation.y=.68
 ball(p,red,0,0,0,.593,.162,.156)
 for(let i of [-1,1]){
 box(p,red,-.08,i*.203,0,.295,.062,1.24,.031)
 for(let s of [-1,1])rod(p,gold,[-.15,i*.2,s*.445],[.021,-i*.2,s*.445],.016)
 ball(p,dark,-.22,-.29,i*.174,.094,.091,.041);disc(p,gold,-.22,-.29,i*.207,.045,.017)
 }
 ball(p,berry,.46,.09,0,.149,.2,.047).rotation.z=.32;box(p,red,.455,0,0,.19,.05,.441,.025)
 ball(p,teal,.045,.135,0,.119,.084,.116);ball(p,gold,-.538,0,0,.095,.118,.119)
 ball(p,wood,-.635,0,0,.035,.345,.053).rotation.x=.67;ball(p,gold,-.671,0,0,.056)
 star(p,cream,.274,.017,.144,.069)
}
function cottage(p){
 box(p,cream,0,-.13,0,.8,.664,.633,.055)
 for(let z of [-.24,.24])decal(group(p,0,.16,z),wood,[[-.38,0],[0,.365],[.38,0]],.1)
 for(let i of [-1,1]){
 let roof=group(p,i*.249,.305,0);roof.rotation.z=-i*.681;box(roof,berry,0,0,0,.67,.123,.816,.045);box(roof,white,0,.066,0,.685,.104,.83,.046)
 box(p,wood,i*.24,-.073,.321,.207,.235,.051,.017);box(p,shine,i*.24,-.073,.353,.164,.196,.014,.008)
 box(p,wood,i*.24,-.075,.365,.018,.214,.013);box(p,wood,i*.24,-.075,.365,.176,.019,.013)
 }
 box(p,red,0,-.279,.329,.204,.351,.06,.03);ball(p,gold,.058,-.291,.369,.022)
 box(p,white,0,-.477,0,.909,.097,.797,.047);box(p,wood,.276,.402,-.096,.145,.333,.183,.022);box(p,white,.276,.585,-.096,.182,.074,.203)
 disc(p,shine,0,.248,.304,.078,.04);ring(p,gold,0,.248,.326,.08,.018)
}
function photo(p){
 p.rotation.z=.095;box(p,teal,0,-.02,0,1.12,.747,.493,.104)
 box(p,cream,0,.23,0,1.145,.253,.521,.061);box(p,gold,0,-.329,0,1.112,.085,.483,.041)
 box(p,cream,.038,.367,0,.413,.151,.361,.058);box(p,dark,.041,.365,.18,.235,.098,.039,.018)
 cyl(p,red,-.358,.381,0,.093,.086);cyl(p,gold,.393,.38,0,.083,.083)
 for(let [c,z,r] of [[gold,.25,.311],[dark,.321,.273],[copper,.383,.226],[navy,.43,.194]])disc(p,c,.066,-.043,z,r,.091)
 ball(p,base(0x152247,.5,.12),.066,-.043,.474,.181,.181,.057)
 ball(p,white,.006,.027,.525,.042,.029,.012);star(p,gold,-.378,-.049,.251,.067)
}
function critter(p,kind){
 let fox=kind===0,peng=kind===1,coat=fox?orange:peng?navy:0xf0aa62
 ball(p,coat,0,-.192,0,.343,.381,.302);ball(p,cream,0,-.202,.136,.26,.306,.194)
 if(!peng){
 for(let s of [-1,1]){let ear=group(p,s*.247,.453,.023);ear.rotation.z=-s*.36;cyl(ear,coat,0,0,0,.026,.308,.157);cyl(ear,0xffb299,0,.003,.052,.01,.211,.114)}
 const tail=group(p,.26,-.3,-.08);tail.rotation.z=-.76;ball(tail,coat,0,.145,0,.135,.303,.142);ball(tail,cream,0,.375,0,.105,.161,.111)
 }
 ball(p,coat,0,.178,0,.385,.33,.342)
 for(let s of [-1,1]){
 ball(p,cream,s*.121,peng?.161:.077,.247,.197,peng?.209:.119,.096)
 ball(p,coat,s*.158,-.487,.126,.142,.097,.171)
 ball(p,coat,s*.279,-.218,.148,.09,.19,.104).rotation.z=s*.3
 }
 face(p,0,.181,.335,.146);ball(p,peng?orange:ink,0,.101,.371,.059,.041,.044)
 if(kind===2){
 for(let side of [-1,1])for(let j=0;j<2;j++)cord(p,wood,[[side*.16,.073+j*.03,.345],[side*.288,.07+j*.04,.362],[side*.405,.027+j*.093,.361]],.009)
 for(let j=-1;j<=1;j++)ball(p,wood,j*.085,.384,.244,.029,.076,.022)
 ring(p,teal,0,-.078,0,.258,.036).rotation.x=PI/2;ball(p,gold,0,-.12,.336,.064)
 }
 if(peng){scarf(p,-.061,.298);ball(p,red,0,.411,0,.341,.199,.322);cyl(p,cream,0,.408,0,.353,.09);ball(p,white,0,.623,0,.097)}
}
function moon(p){
 const path=[];for(let i=0;i<=48;i++){let a=.8+i*(tau-1.6)/48;path.push([.53*cos(a),.53*sin(a)])}
 for(let i=1;i<47;i++){let a=1.36+i*(tau-2.72)/47;path.push([.28+.399*cos(-a),.399*sin(-a)])}
 decal(p,0xffb21a,path,.207,.028)
 for(let y of [.035])cord(p,wood,[[-.416,y,.143],[-.36,y-.036,.145],[-.304,y,.143]],.012)
 ball(p,0xee7450,-.367,-.05,.141,.046,.034,.014);star(p,gold,.253,.023,0,.157);rod(p,gold,[.253,.146,0],[.253,.402,0],.01)
}
function mug(p){
 lathe(p,cream,[[0,-.43],[.295,-.43],[.377,-.389],[.397,-.28],[.417,.304],[.414,.345],[.377,.35],[.37,.192],[0,.192]])
 ring(p,cream,.416,-.036,0,.212,.062);ring(p,gold,0,.338,0,.396,.023).rotation.x=PI/2
 cyl(p,wood,0,.301,0,.379,.043)
 for(let i=0;i<5;i++)box(p,white,.21*cos(i*2.5),.362,.21*sin(i*2.5),.161,.147,.173,.046).rotation.y=i
 let candy=group(p,.169,.461,-.088);candy.rotation.z=-.37
 cyl(candy,white,0,0,0,.058,.483);for(let i=-2;i<=2;i++)cyl(candy,red,0,i*.093,0,.06,.043)
 for(let i=0;i<3;i++)cyl(p,teal,0,.091-i*.101,.414,.014,.146,.086+i*.044,12).scale.set(.98,1,.18)
}
function book(p){
 p.rotation.x=-.36;p.rotation.z=.14
 for(let s of [-1,1]){
 const leaf=group(p);leaf.rotation.y=-s*.43
 box(leaf,berry,s*.288,0,-.049,.59,.759,.09,.03)
 box(leaf,cream,s*.27,0,.016,.537,.702,.113,.035)
 for(let i=0;i<7;i++)box(leaf,0xa87146,s*.27,.181-i*.059,.075,i===6?.247:.382,.012,.012,.005)
 star(leaf,gold,s*.269,.262,.08,.049)}
 box(p,red,.022,-.267,.075,.058,.461,.036,.007)
}
function balloon(p){
 for(let i=0;i<10;i++){let a=i*tau/10;ball(p,i%2?cream:red,.228*sin(a),.183,.228*cos(a),.201,.416,.191)}
 cyl(p,gold,0,-.201,0,.187,.074,.13);cyl(p,wood,0,-.486,0,.164,.188,.129);cyl(p,gold,0,-.406,0,.177,.044)
 for(let s of [-1,1])for(let d of [-1,1])rod(p,gold,[s*.093,-.185,d*.093],[s*.108,-.412,d*.108],.012)
}
function train(p){
 p.rotation.y=.52;box(p,red,0,-.187,0,1.137,.125,.429,.033)
 cyl(p,teal,-.195,.018,0,.176,.663).rotation.z=PI/2
 cyl(p,gold,-.495,.019,0,.196,.068).rotation.z=PI/2
 box(p,berry,.315,.119,0,.399,.537,.423,.043);box(p,gold,.316,.165,.219,.244,.217,.036);box(p,navy,.315,.169,.24,.196,.179,.026)
 box(p,teal,.318,.402,0,.501,.087,.511);cyl(p,red,-.303,.242,0,.091,.155);cyl(p,gold,-.303,.334,0,.12,.061)
 for(let i=-1;i<=1;i++)for(let d of [-1,1]){
 disc(p,red,i*.376,-.251,d*.208,.156,.108);ring(p,gold,i*.376,-.251,d*.265,.124,.026);disc(p,gold,i*.376,-.251,d*.271,.046,.039)}
}
function rocket(p){
 p.rotation.z=-.236;ball(p,cream,0,.066,0,.278,.559,.273)
 for(let s of [-1,1])ball(p,red,s*.239,-.229,0,.104,.251,.082).rotation.z=s*.43
 lathe(p,red,[[0,.659],[.099,.624],[.17,.532],[.235,.394],[0,.394]])
 disc(p,gold,0,.135,.252,.146,.066);disc(p,blue,0,.135,.289,.114,.045);ball(p,white,-.042,.171,.312,.029)
 cyl(p,gold,0,-.419,0,.143,.112,.211);ball(p,orange,0,-.559,0,.115,.231,.117);ball(p,shine,0,-.541,.06,.07,.162,.075)
}
function mushroom(p){
 lathe(p,cream,[[0,-.51],[.23,-.51],[.31,-.46],[.3,-.357],[.21,.138],[0,.16]])
 ball(p,red,0,.245,0,.539,.302,.521);ball(p,cream,0,.093,0,.53,.115,.51)
 for(let i=0;i<9;i++){let a=i*tau/9;ball(p,white,.447*sin(a),.379,.447*cos(a),.074)}
 box(p,wood,0,-.321,.285,.196,.33,.089);ball(p,gold,.048,-.34,.336,.022)
 for(let s of [-1,1])disc(p,shine,s*.17,-.199,.245,.059,.037)
}
function saturn(p){
 p.rotation.z=.38;ball(p,0xef755e,0,0,0,.381);ring(p,gold,0,0,0,.541,.042).rotation.x=PI*.427;ring(p,cream,0,0,0,.459,.023).rotation.x=PI*.427
 ring(p,0xffbe66,0,.139,0,.341,.023).rotation.x=PI*.5;star(p,gold,.444,.316,0,.102);rod(p,gold,[.26,.226,0],[.434,.317,0],.009)
}
function snowman(p){
 ball(p,white,0,-.23,0,.355);ball(p,white,0,.184,0,.277);face(p,0,.183,.258,.106);ball(p,orange,0,.126,.316,.054,.052,.106)
 scarf(p,-.026,.258);cyl(p,navy,0,.48,0,.189,.25);cyl(p,navy,0,.381,0,.307,.048);cyl(p,red,0,.444,0,.196,.047)
 for(let i=0;i<2;i++)ball(p,dark,0,-.199-.144*i,.343,.037)
}
function gift(p,c=red,b=gold){
 box(p,c,0,-.063,0,.794,.618,.792,.056);box(p,c,0,.209,0,.847,.165,.843,.046)
 for(let i=0;i<2;i++)box(p,b,0,-.035,0,.126,.696,.851,.018).rotation.y=i*PI/2
 for(let d of [-1,1])cord(p,b,[[0,.322,0],[d*.125,.479,.032],[d*.258,.457,-.01],[d*.234,.352,-.023],[0,.319,0]],.034)
 ball(p,b,0,.341,0,.081)
}
function bell(p){
 lathe(p,gold,[[0,.459],[.114,.454],[.223,.383],[.289,.241],[.335,-.122],[.412,-.236],[.463,-.278],[.461,-.333],[.396,-.336],[.351,-.263],[.255,.143],[0,.351]])
 ball(p,red,0,-.343,0,.126)
 ring(p,berry,0,-.18,0,.368,.022).rotation.x=PI/2
 for(let s of [-1,1])ball(p,red,s*.145,.452,.081,.176,.089,.074).rotation.z=s*.3
}
// Additional designs for the manual editor.
function extra(p,kind){
 switch(kind){
 case 'headphones':
 cord(p,navy,[[-.405,-.09,0],[-.39,.193,0],[-.25,.38,0],[0,.468,0],[.25,.38,0],[.39,.193,0],[.405,-.09,0]],.068)
 for(let s of [-1,1]){
 box(p,teal,s*.387,-.168,0,.224,.462,.362,.1);box(p,navy,s*.265,-.164,0,.118,.38,.363,.05)
 star(p,gold,s*.381,-.159,.182,.079)}
 break
 case 'pizza':
 decal(p,0xffba42,[[-.49,.357],[.49,.357],[0,-.579]],.128,.035)
 cord(p,0xc36016,[[-.479,.355,0],[0,.445,0],[.479,.355,0]],.105)
 for(let [x,y] of [[-.24,.225],[.139,.211],[-.078,.011],[.12,-.048],[-.015,-.29]])disc(p,berry,x,y,.11,.086,.033)
 break
 case 'pencil':
 p.rotation.z=-.29;cyl(p,0xffad1c,0,0,0,.177,.853,.177,6)
 cyl(p,gold,0,-.374,0,.18,.1);cyl(p,0xec7286,0,-.483,0,.176,.137)
 cyl(p,cream,0,.523,0,.033,.22,.178,6);cyl(p,navy,0,.652,0,0,.109,.067)
 face(p,0,.06,.167,.077);break
 case 'berry':
 ball(p,red,0,-.049,0,.39,.47,.393)
 for(let i=0;i<7;i++){let a=tau*i/7;ball(p,0x19805d,.188*sin(a),.327,.188*cos(a),.099,.068,.206).rotation.y=a}
 for(let i=0;i<36;i++){let y=(i%5)*.155-.392,r=.39*Math.sqrt(1-((y+.049)/.47)**2);ball(p,cream,r*sin(2.4*i),y,r*cos(2.4*i),.021,.042,.021)}
 break
 case 'suitcase':
 ring(p,wood,0,.354,0,.154,.042)
 box(p,0xb24b25,0,-.029,0,.986,.704,.377)
 for(let s of [-1,1])box(p,wood,.322*s,-.029,0,.091,.724,.398)
 box(p,gold,0,.084,.199,.193,.108,.048);star(p,cream,-.14,-.132,.203,.1);break
 case 'heart':
 for(let s of [-1,1])ball(p,red,.175*s,.016,0,.28,.502,.215).rotation.z=-s*.64
 star(p,cream,-.204,.161,.217,.088);break
 case 'sun':
 for(let i=0;i<12;i++){const a=tau*i/12;ball(p,orange,.422*sin(a),.422*cos(a),0,.058,.132,.073).rotation.z=-a}
 ball(p,0xffc22c,0,0,0,.35,.35,.193);face(p,0,0,.182);break
 case 'whale':
 ball(p,teal,-.083,0,0,.424,.319,.304);ball(p,cream,-.109,-.133,.012,.367,.218,.287)
 for(let s of [-1,1])ball(p,teal,.396*s*.24+.387,.148,0,.091,.211,.083).rotation.z=-.04-s*.85
 face(p,-.101,.02,.288);ball(p,teal,.196,-.093,.23,.16,.068,.081).rotation.z=-.44;break
 case 'cake':
 cyl(p,0xde785d,0,-.172,0,.342,.38,.265,12)
 for(let i=0;i<3;i++)ball(p,cream,0,.064+i*.13,0,.38-i*.074,.145,.38-i*.074)
 ball(p,red,0,.463,0,.114);break
 case 'console':
 p.rotation.z=-.125;box(p,0xebc6d1,0,0,0,.729,1,.241,.093)
 box(p,navy,0,.141,.12,.595,.516,.076);box(p,0x8ac4ba,0,.147,.166,.492,.416,.022)
 for(let i=0;i<2;i++){box(p,navy,-.173,-.256,.157,.237,.076,.058,.015).rotation.z=i*PI/2;disc(p,berry,.104+i*.132,-.29+i*.078,.162,.058,.064)}
 star(p,cream,0,.14,.184,.137);break
 case 'telescope':
 for(let s of [-1,1])rod(p,wood,[0,.023,0],[s*.278,-.462,0],.033)
 {let b=group(p,0,.134,0);b.rotation.z=1.1;b.rotation.y=.51;cyl(b,blue,0,0,0,.18,.814,.091)
 for(let i of [-1,1])cyl(b,gold,0,i*.38,0,i===1?.209:.12,.095)
 cyl(b,navy,0,.43,0,.175,.04);disc(p,gold,0,.021,.092,.074,.051)}break
 case 'flower':
 for(let i=0;i<8;i++){let a=i*PI/4;ball(p,cream,.305*sin(a),.305*cos(a),0,.123,.213,.083).rotation.z=-a}
 ball(p,0xf5a818,0,0,.068,.213,.213,.123);face(p,0,0,.18,.086);break
 case 'vinyl':
 disc(p,navy,0,0,0,.461,.11);for(let i=0;i<5;i++)ring(p,0x383453,0,0,.056,.25+.045*i,.007)
 disc(p,red,0,0,.075,.201,.042);disc(p,gold,0,0,.097,.039,.051);star(p,cream,0,.107,.099,.05);break
 case 'brush':
 p.rotation.z=-.39;cyl(p,teal,0,-.22,0,.111,.67,.042);cyl(p,gold,0,.129,0,.136,.184,.119)
 ball(p,wood,0,.319,0,.157,.223,.151);ball(p,red,0,.446,0,.136,.137,.133);break
 case 'bee':
 ball(p,0xffba23,0,-.082,0,.309,.396,.27)
 for(let i=0;i<2;i++)cyl(p,navy,0,-.274+i*.144,0,.306-i*.003,.081,.234+i*.064).scale.z=.915
 for(let s of [-1,1]){ball(p,cream,s*.32,.109,-.092,.145,.278,.079).rotation.z=-s*.735
 rod(p,ink,[s*.073,.236,0],[s*.181,.416,0],.019);ball(p,ink,s*.181,.416,0,.045)}
 face(p,0,.069,.249,.123);break
 case 'coffee':
 cyl(p,cream,0,-.028,0,.322,.791,.233);cyl(p,0xae5c28,0,-.018,0,.308,.364,.268);cyl(p,navy,0,.375,0,.348,.108);cyl(p,navy,0,.449,0,.303,.067)
 star(p,gold,0,0,.304,.131);break
 case 'medal':
 for(let s of [-1,1])box(p,s===1?red:blue,.129*s,.243,0,.171,.586,.068,.031).rotation.z=-s*.45
 disc(p,gold,0,-.17,.063,.322,.145);ring(p,copper,0,-.17,.144,.265,.024);star(p,cream,0,-.17,.158,.191);break
 case 'drum':
 cyl(p,red,0,-.064,0,.414,.495)
 for(let s of [-1,1]){cyl(p,cream,0,-.064+.243*s,0,.44,.082);rod(p,wood,[.39*s,.164,.059],[-.316*s,.456,.059],.024);ball(p,gold,-.343*s,.468,.059,.048)}
 for(let i=0;i<12;i++){let a=i*PI/6,b=a+PI/6;rod(p,gold,[.432*sin(a),i%2?.153:-.271,.432*cos(a)],[.432*sin(b),i%2?-.271:.153,.432*cos(b)],.017)}
 break
 case 'chess':
 lathe(p,cream,[[0,-.471],[.34,-.471],[.34,-.38],[.262,-.315],[.222,-.301],[.118,.08],[.217,.122],[.219,.176],[0,.177]])
 ball(p,cream,0,.312,0,.207);ring(p,gold,0,-.356,0,.312,.03).rotation.x=PI/2;break
 case 'guitar':
 p.rotation.z=-.41
 ball(p,0xd97c25,0,-.29,0,.262,.251,.092);ball(p,0xd97c25,0,-.055,0,.197,.176,.091)
 box(p,wood,0,.234,0,.117,.564,.065);box(p,0xae521d,0,.507,0,.145,.207,.081);disc(p,wood,0,-.147,.079,.098,.03)
 for(let i=-1;i<=1;i++)rod(p,cream,[i*.028,-.359,.093],[i*.028,.51,.06],.005)
 break
 case 'robot':
 box(p,teal,0,.184,0,.7,.477,.399,.085);box(p,navy,0,.199,.194,.58,.301,.062)
 for(let s of [-1,1]){disc(p,shine,s*.13,.196,.227,.056,.021);box(p,teal,s*.14,-.379,0,.193,.207,.201);ball(p,gold,s*.31,-.14,0,.087,.172,.089)}
 box(p,cream,0,-.161,0,.474,.312,.339);star(p,red,0,-.156,.18,.091)
 cyl(p,gold,0,.481,0,.024,.181);ball(p,red,0,.57,0,.064);break
 }
}
const bonus=['headphones', 'pizza', 'pencil', 'berry', 'suitcase', 'heart', 'sun', 'whale', 'cake', 'console', 'telescope', 'flower', 'vinyl', 'brush', 'bee', 'coffee', 'medal', 'drum', 'chess', 'guitar', 'robot']
const entries=[astro,moon,plane,cottage,photo,mug,book,train,p=>critter(p,0),balloon,rocket,snowman,saturn,mushroom,p=>critter(p,1),p=>gift(p,teal),bell,p=>critter(p,2)].map(fn=>[fn])
const kinds=['Astronaut','Moon','Biplane','Cottage','Camera','Mug','Book','Train','Fox','Balloon','Rocket','Snowman','Saturn','Mushroom','Penguin','Gift','Bell','Cat',...bonus.map(kind=>kind[0].toUpperCase()+kind.slice(1))]
for(const kind of bonus)entries.push([p=>extra(p,kind)])
const palette=['#c32b36','#ea8626','#187c70','#456bb5','#8545ae','#d77494']
const storageKey='littleTree.myDesign.v1'
let mine=null,legacy=null
function valid(d){
 if(!d||typeof d!=='object'||typeof d.name!=='string'||!d.name.trim()||d.name.length>22||typeof d.title!=='string'||!d.title.trim()||d.title.length>24||typeof d.story!=='string'||(d.story!==''&&!d.story.trim())||d.story.length>116)return false
 if(d.art!==undefined)return !!decodeArt(d.art)
 if(d.style)return validStyle(d.style)
 if(d.parts)return Array.isArray(d.parts)&&d.parts.length>=1&&d.parts.length<=36&&d.parts.every(a=>Array.isArray(a)&&a.length===9&&['ball','box','star','cone','tube','ring'].includes(a[0])&&/^#[0-9a-f]{6}$/i.test(a[1])&&a.slice(2).every(n=>Number.isFinite(n)&&abs(n)<=360)&&a.slice(2,5).every(n=>abs(n)<=2)&&a.slice(5,8).every(n=>n>=.008&&n<=2))
 return (d.side===undefined||(Number.isInteger(d.side)&&entries[d.side]))&&Number.isInteger(d.shape)&&entries[d.shape]&&/^#[0-9a-f]{6}$/i.test(d.tint)
}
try{let d=JSON.parse(localStorage.getItem(storageKey));if(valid(d))legacy=d}catch{}
const sculpt=createSculptor({T,group,base,ball,box,rod,cord,ring,disc,star,gold,bright,entries,kinds})
function personalized(p,d){
 if(d.art){p.add(modelFromArt(d.art));return}
 if(d.style){sculpt(p,d.style);return}
 if(!d.parts){
 if(d.side!==undefined){
 const main=group(p,-.065,0,0)
 main.scale.setScalar(.86)
 personalized(main,{shape:d.shape,tint:d.tint})
 const accent=group(p,.245,-.165,.244)
 accent.scale.setScalar(.43);accent.rotation.z=-.16
 entries[d.side][0](accent)
 return
 }
 entries[d.shape][0](p)
 let changed=false;const tint=base(d.tint)
 p.traverse(o=>{if(!o.isMesh||!o.material.color)return;const c=o.material.color.getHex()
 if([red,teal,berry,orange,blue,0xf0aa62,0xffb21a,0xef755e,0xffad1c,0xffc22c,0xffba23,0xb24b25,0xde785d,0xebc6d1,0xd97c25].includes(c)){o.material=tint;changed=true}})
 if(!changed){p.traverse(o=>{if(o.isMesh&&[cream,navy,wood,0xade56a,0xb24b25,0xf5a818,0x8ac4ba,0xffba42].includes(o.material.color.getHex()))o.material=tint})}
 return
 }
 const model=group(p)
 for(let [type,c,x,y,z,w,h,depth,angle] of d.parts){
 let o
 switch(type){
 case 'ball':o=ball(model,c,x,y,z,w/2,h/2,depth/2);break
 case 'box':o=box(model,c,x,y,z,w,h,depth,min(w,h,depth)*.2);break
 case 'star':o=star(model,c,x,y,z,w*.5);o.scale.y=h/w;break
 case 'ring':o=ring(model,c,x,y,z,w*.416,w*.084);o.scale.y=h/w;break
 default:o=cyl(model,c,x,y,z,type==='cone'?0:w/2,h,w/2);o.scale.z=depth/w
 }
 o.rotation.z=angle*PI/180
 }
 let bounds=new T.Box3()
 for(let o of model.children){o.updateMatrix();o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrix))}
 let s=bounds.getSize(vec()),scale=1.03/max(s.x,s.y,s.z)
 model.scale.setScalar(scale);model.position.copy(bounds.getCenter(vec())).multiplyScalar(-scale)
}
// Slot numbers are stable on the server. Only the camera's tour order is dense.
const seats=branches(),items=[]
// The presents sit on the rug, independent of the rotating boughs.
// Keep every parcel on the current page facing the viewer, even mid-drag.
const rug=group(scene)
let giftPage=0,giftPageAt=-Infinity,unboxing=null
const presentSeat=()=>({a:0,r:3.12,h:.5,x:0,z:3.12,row:30})
const ease=t=>{const u=clamp(t);return u*u*(3-2*u)}
function wrapGift(it){
 const pack=group(it.root)
 const parts=makeParcel(it.slot-capacity,{T,mesh,box,ball,star,base,compact,gold})
 pack.add(parts.base,parts.lid)
 it.lid=parts.lid
 it.shade=shade(it.root,0,0,0,1.95,1.61,.92)
 it.shade.material.userData.unique=true
 return pack
}
// Draw the exact painted model into a transparent square without changing
// the camera or the size of the visible WebGL canvas.
function paintMiniature(output,design){
 const stage=new T.Scene(), model=group(stage), obj=group(model)
 personalized(obj,design)
 const bounds=new T.Box3().setFromObject(model,true)
 const size=bounds.getSize(vec()),center=bounds.getCenter(vec())
 obj.position.sub(center)
 const half=max(size.x,size.y,size.z*.24)*.56
 const lens=new T.OrthographicCamera(-half,half,half,-half,.01,16)
 lens.position.z=6
 for(const light of scene.children)if(light.isLight)stage.add(light.clone())
 stage.environment=scene.environment;stage.environmentRotation.copy(scene.environmentRotation)
 stage.environmentIntensity=scene.environmentIntensity
 const side=output.width, old=renderer.getRenderTarget()
 const image=new T.WebGLRenderTarget(side,side,{samples:side>300?2:0})
 image.texture.colorSpace=T.SRGBColorSpace
 try{
  renderer.setRenderTarget(image)
  renderer.render(stage,lens)
  const pixels=new Uint8Array(side*side*4)
  renderer.readRenderTargetPixels(image,0,0,side,side,pixels)
  const ctx=output.getContext('2d'),frame=ctx.createImageData(side,side)
  for(let j=0;j<side;j++)frame.data.set(pixels.subarray(j*side*4,(j+1)*side*4),(side-1-j)*side*4)
  ctx.putImageData(frame,0,0)
 }finally{
  renderer.setRenderTarget(old);image.dispose()
  model.traverse(o=>{if(o.isMesh&&o.geometry!==sphere&&o.geometry!==tinySphere)o.geometry.dispose()
   if(o.material?.userData.unique)o.material.dispose()})
 }
}
const gallery=miniatures(renderer,scene,ornaments)
let scale=growth(0),startScale=scale,startSize=modelSize(0),unit=startSize,growAt=-Infinity
let pendingBake=false,animating=false,litAt=Infinity
function dispose(root){
 root.removeFromParent()
 root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material.userData.unique)o.material.dispose()}})
}
function releaseModel(it){
 if(it.root){dispose(it.root);it.root=null;it.body=it.parcel=it.lid=it.shade=null}
}
function buildBody(it){
 const body=new T.Group(),obj=group(body)
 personalized(obj,it.design)
 if(it.gift||it.bare){compact(body);return body}
 const top=new T.Box3().setFromObject(obj,true).max.y
 cyl(body,gold,0,top-.012,0,.068,.112,.096)
 ring(body,gold,0,top+.083,0,.069,.016)
 compact(body)
 return body
}
function mount(it){
 if(it.root)return
 it.root=group(it.gift?rug:ornaments,it.x,it.h,it.z)
 it.root.rotation.y=it.a
 if(it.gift)it.parcel=wrapGift(it)
 else{it.body=buildBody(it);it.root.add(it.body)}
}
function makeItem(slot,design,revision,record={}){
 const gift=slot>=capacity
 const {a,r,h,x,z,row}=gift?presentSeat(slot):seats[slot]
 return {slot,design,revision,a,r,h,x,z,row,point:vec(),root:null,tile:null,
  uid:record.id||revision,number:slot+1-(gift?capacity:0),gift,created:record.created||0,
  size:unit,heat:0,paintedAt:-Infinity,owner:design.name,title:design.title,story:design.story,arrival:-Infinity}
}
function updateGrowth(t){
 const k=reduced?1:clamp((t-growAt)/1200),s=k*k*(3-2*k)
 scale=lerp(startScale,growth(shared.length),s)
 unit=lerp(startSize,modelSize(shared.length),s)
 tree.scale.setScalar(scale);rug.scale.setScalar(scale)
 for(const it of items)it.size=it.gift?.86:it.revision==='preview'?.53:unit
 return k<1
}
function arrange(rows,animate=false){
 const previous=new Map(items.map(it=>[it.slot,it]))
 const next=[],arrivals=[]
 for(const row of [...rows,...gifts]){
  const old=previous.get(row.slot)
  previous.delete(row.slot)
  if(old&&old.revision===row.revision){
   next.push(old);continue
  }
  if(old)releaseModel(old)
  const it=makeItem(row.slot,row.design,row.revision,row)
  if(animate&&!old)arrivals.push(it)
  if(it.gift&&!old&&!animate&&!reduced)it.waitForLight=true
  next.push(it)
 }
 previous.forEach(releaseModel)
 items.splice(0,items.length,...route(next.filter(x=>!x.gift)),...next.filter(x=>x.gift).sort((a,b)=>a.slot-b.slot))
 items.forEach((it,i)=>it.id=i)
 parcels.visible=!gifts.length
 if(rows.length!==previousCount){
  startScale=scale;startSize=unit;growAt=animate&&!reduced?performance.now():-Infinity
  previousCount=rows.length
 }
 updateGrowth(performance.now())
 fitTree()
 hover(-1)
 pendingBake=true;invalidate()
 return arrivals
}
let previousCount=0

// Satin garland follows the cone. Gold piping catches the light at each edge.
const decor=group(tree),ribbon=group(tree)
const ribbonPath=(t,edge=0)=>{
 const a=2*Math.PI*(t*4.75)+.5
 const y=1.53+5.45*t+.093*sin(3*a+1)+.055*sin(2*a)+edge
 const r=(radius(y)+.128)*clamp((7.02-y)/.38)*clamp(t/.024)
 return vec(sway(y)+sin(a)*r,y*stretch,cos(a)*r)
}
const band=[],faces=[]
for(let i=0;i<=480;i++){
 for(const side of [-1,1])band.push(...ribbonPath(i/480,side*.043).toArray())
 const j=i*2
 if(i)faces.push(j-2,j-1,j,j,j-1,j+1)
}
const satin=new T.BufferGeometry()
satin.setAttribute('position',new T.Float32BufferAttribute(band,3));satin.setIndex(faces);satin.computeVertexNormals()
mesh(ribbon,satin,new T.MeshStandardMaterial({color:0xb8152c,metalness:.22,roughness:.42,side:T.DoubleSide}))
for(const e of [-.043,.043])cord(ribbon,gold,Array.from({length:241},(_,i)=>ribbonPath(i/240,e).toArray()),.009,480)
// Reuse the same small parts across all the decorative baubles.
const baubles=[],batches=[]
const template=new T.Group()
const glass=base(0xb80e20,.4,.22),pearl=base(0xf4e0bc,.4,.22)
const cap=cyl(template,gold,0,0,0,.052,.066)
const emblem=star(template,cream,0,0,0,.048)
function stamp(part,material=part.material){
 const batch=new T.InstancedMesh(part.geometry,material,33)
 const poses=[]
 decor.add(batch)
 batches.push({batch,poses})
 return (bauble,y,z,scale=1)=>{
  part.position.set(0,y,z)
  part.scale.setScalar(scale)
  part.updateMatrix()
  poses.push({bauble,matrix:bauble.matrix.clone().multiply(part.matrix)})
 }
}
const redBall=stamp(mesh(template,sphere,glass))
const goldBall=stamp(mesh(template,sphere,gold))
const pearlBall=stamp(mesh(template,sphere,pearl))
const capAt=stamp(cap),starAt=stamp(emblem),goldStarAt=stamp(emblem,gold)
for(let i=0;i<33;i++){
 const a=i*2.4+.03,y=1.16+((i*4)%11)*.487+.11*sin(i*5),r=radius(y)+.191
 const sub=new T.Object3D()
 sub.position.set(sin(a)*r,y*stretch,cos(a)*r)
 sub.rotation.y=a
 sub.updateMatrix()
 const rad=.105+rand()*.053
 const glassAt=i%4===1?goldBall:i%3?redBall:pearlBall
 glassAt(sub,0,0,rad)
 capAt(sub,rad,0)
 const mark=i%3?starAt:goldStarAt
 mark(sub,0,rad-.005)
 baubles.push(sub)
}
// Fabric loops and two folded tails where the ribbon turns around the tree.
for(let j=0;j<9;j++){
 const t=.043+j*.095,pt=ribbonPath(t)
 const bow=group(decor,pt.x,pt.y,pt.z)
 bow.rotation.y=Math.atan2(pt.x,pt.z)
 bow.rotation.z=.12*sin(j*4)
 const silk=base(0xce1929,.16,.32)
 for(const side of [-1,1]){
  const loop=ball(bow,silk,.124*side,.018,0,.145,.105,.06)
  loop.rotation.z=.3*side
  cord(bow,gold,[[.03*side,0,.03],[.19*side,.142,.022],[.25*side,.062,.022],[.195*side,-.056,.037],[.03*side,0,.045]],.009,14)
  decal(bow,silk,[[0,-.01],[.04*side,.02],[.18*side,-.21],[.106*side,-.19],[.084*side,-.263]],.042,.006)
 }
 ball(bow,gold,0,0,.04,.071)
 compact(bow);baubles.push(bow)
}
function spaceBaubles(){
 // Leave room above the cap, including when a bauble sits just behind it.
 const size=modelSize(previousCount)
 for(const b of baubles)b.visible=!items.some(it=>!it.gift&&
  Math.hypot(it.x-b.position.x,it.z-b.position.z,it.h+size*.1-b.position.y)<size*.8+.25)
 for(const {batch,poses} of batches){
  batch.count=0
  for(const {bauble,matrix} of poses)if(bauble.visible)batch.setMatrixAt(batch.count++,matrix)
  batch.instanceMatrix.needsUpdate=true
  batch.boundingSphere=null
 }
}
spaceBaubles()
const sparkle=group(tree),sparks=[]
for(let i=0;i<16;i++){
 const dot=glow(sparkle,0,0,0,.1,0xffc759)
 sparks.push(dot)
}
let newest=null
function scatter(t){
 const it=newest,k=it?(t-it.arrival)/1200:2
 sparkle.visible=k>=0&&k<1&&!reduced
 if(it?.gift)sparkle.visible=false
 if(!sparkle.visible)return
 sparkle.position.set(it.x,it.h,it.z)
 for(const [i,dot] of sparks.entries()){
  const a=i*2.4,d=it.size*(.5+1.2*k)*(1+.24*sin(i))
  dot.position.set(sin(a)*d,cos(a)*d+.46-k*.48,.18+.13*cos(i))
  dot.scale.setScalar((.11+.13*abs(sin(i)))*sin(PI*k))
  dot.material.opacity=sin(PI*k)
 }
}
function warmPortrait(it){
 const body=buildBody(it)
 try{gallery.bake(it,body)}finally{dispose(body)}
 if(!it.root)it.paintedAt=now
}
function emphasis(it){
 const to=it===highlighted?1:0
 if(it.heat===to){it.targetHeat=to;return to}
 if(it.targetHeat!==to){
  it.heatFrom=it.heat;it.targetHeat=to;it.heatStart=now
 }
 const f=reduced?1:ease((now-it.heatStart)/(to?190:265))
 if(f<1)animating=true
 it.heat=lerp(it.heatFrom,to,f)
 return it.heat
}
function drawOrnaments(){
 const large=shared.length>36&&!editing
 const budget=performance.now()+6
 let baked=0
 const behind=[]
 pendingBake=false
 const active=selected<0?null:currentItem()
 for(const it of items){
  if(it.gift)continue
  const yaw=wrap(rot+it.a),front=cos(yaw)
  const edge=edgeScale(front)
  const elapsed=now-it.arrival
  const entering=elapsed<1250&&!reduced
  if(entering)animating=true
  const hot=emphasis(it)
  const lean=swing+.026*sin(it.slot*41)
  const size=it.size*edge*(1+hot*.13)
  // Keep the detailed model through the return trip. Switching to a portrait
  // only after alignment prevents a one-frame vanish when the user hits Back.
  const close=zoom>.015&&(it===active||it===returning||
   selected>=0&&(abs(it.id-selected)<=1||abs(it.id-selected)===items.length-1))
  if(large&&!close&&!entering){
   if(!it.tile){
    if(front<-.2)behind.push(it)
    else if(!baked||performance.now()<budget&&baked<3){
     warmPortrait(it);baked++
    }else pendingBake=true
   }
   if(it.tile||!it.root){
    if(it.root)releaseModel(it)
    if(it.tile&&edge>0){
     const grow=reduced?1:ease((now-it.paintedAt)/265)
     if(grow<1)animating=true
     gallery.add(it,rot,size*grow,lean)
    }
    continue
   }
  }
  if(!edge&&!close&&!it.root)continue
  mount(it)
  it.root.visible=edge>0
  const phase=entering?clamp(elapsed/1040):1,remain=1-phase
  const offset=remain*remain
  const pop=1+remain*remain*(-1+3.7*phase)
  it.root.position.set(it.x+sin(yaw)*offset*1.45,it.h+offset*2.3,it.z+cos(rot)*offset*.85)
  it.body.scale.setScalar(size*pop)
  it.body.rotation.y=-.91*sin(yaw)+(editing?.art&&it.id===draftSlot?Number($('spin').value)*PI/180:!editing&&selected===it.id?turnAngle:0)
  const drift=!reduced&&selected<0?clamp(1-(now-litAt)/2800):0
  it.body.rotation.z=lean+remain*.59*sin(phase*PI*3.2)+drift*.071*sin(now*.005+it.slot*37)
 }
 for(const it of behind){
  if(baked&&(performance.now()>budget||baked>=3)){pendingBake=true;break}
  warmPortrait(it);baked++
 }
 gallery.finish()
 drawPresents()
 scatter(now)
}
const parcels=group(scene)
for(let [x,z,s,c,b,a] of [[-1.35,1.25,.88,berry,gold,.18],[-.54,1.88,.55,cream,red,-.27],[.39,1.68,.73,teal,gold,.13],[1.35,1.21,.94,red,gold,-.12],[1.96,.76,.47,cream,berry,-.3]]){
 let pack=group(parcels,x,s*.32,z*.79);pack.rotation.y=a;pack.scale.set(s,s*.866,s);gift(pack,c,b)
 shade(parcels,x,.018,z*.79,s*1.77,s*1.58,.9)
}
compact(parcels)
let width,height,homeDist,homeY,portrait,selected=-1,rot=0,zoom=0,focusY=4.35,dist=1.89,reach=1.65,ang=0,pose=null,velocity=0,grab=null,swing=0
let highlighted=null,returning=null,holdTimer=0
let rugFocus=0,turnAngle=0,cursor=0,goal=0,speed=0,editing=null,now=0,lastFrame=0,frame=null
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let reduced=motion.matches
motion.addEventListener('change',()=>{reduced=motion.matches;invalidate()})
const wrap=a=>Math.atan2(sin(a),cos(a)),extent=2*Math.tan(camera.fov*PI/360)
const index=i=>(i%items.length+items.length)%items.length
const pageWidth=()=>portrait?width:$('reader').offsetWidth
function fitTree(){
 const tight=height<650
 let center=gifts.length?(portrait?.235:tight?.218:.247):.273
 if(portrait&&height<705)center-=(705-height)*.00029
 if(!portrait&&height<500)center-=.055
 // Keep the room framing fixed as the tree grows. Back away only for
 // clearance at the sides or below the header.
 const span=portrait?max(13.17,6.55*height/width):12.36
 const clearance=portrait?min(.25,(width<380?89:107)/height):.051
 const h=max(span,scale*9.02/(.5+center-clearance))
 homeDist=h/extent
 homeY=h*center
}
function resize(){
 width=canvas.clientWidth;height=canvas.clientHeight;portrait=width/height<=.94
 fitTree()
 const pixelScale=min(window.devicePixelRatio||1,1.65,Math.sqrt(2200000/width/height))
 renderer.setPixelRatio(pixelScale);renderer.setSize(width,height,false)
 camera.aspect=width/height;camera.updateProjectionMatrix()
 if(selected>=0&&!pose)frameAt(cursor)
 invalidate()
}
function nearDistance(it){
 if((editing?.style||editing?.art)&&portrait)return it.size*max(3.38,1.68/camera.aspect,1.48*height/max(height-$('maker').offsetHeight,1))/extent
 let frac=portrait?(editing?max(4.7,height/max(height-$('maker').offsetHeight,1)*1.45):4.15):2.47
 return it.size*max(frac,(portrait?2.24:1.74)/camera.aspect)/extent
}
const cards=Array.from({length:3},()=>{
 const node=document.createElement('article')
 node.innerHTML='<small></small><h1></h1><p></p><div class="edition"></div><svg class="postage" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-snowflake"/></svg>'
 $('pages').append(node)
 return node
})
function stories(c){
 if(editing||selected<0||!items.length)return
 const i=Math.round(c),active=index(i)
 for(let j=i-1;j<=i+1;j++){
 const el=cards[(j%3+3)%3],it=items[index(j)]
 if(el.item!==it){
 el.item=it;el.classList.toggle('envelope',it.gift)
 el.children[0].textContent=(it.gift?'From ':'Made by ')+it.owner
 el.children[3].textContent=(it.gift?'Coordinator gift':'Ornament')+' № '+String(it.number).padStart(3,'0')+'  ·  Christmas 2026'
 el.children[1].textContent=it.title;el.children[2].textContent=it.story
 }
 el.setAttribute('aria-hidden',String(j!==i))
 el.style.transform='translate3d('+((j-c)*100)+'%,0,0)'
 el.style.opacity=String(clamp(1-abs(j-c)*1.28))
 }
 $('number').textContent=String(active+1).padStart(2,'0')
 $('total').textContent=items.length
 $('meter').style.width=(active+1)*100/items.length+'%'
 $('edit').hidden=items[active].slot!==(items[active].gift?myGift:mySlot)
 $('join').hidden=mySlot!==null
 $('rotate').setAttribute('aria-label','Turn '+items[active].title)
 $('replay').hidden=!items[active].gift||reduced
 if(active===index(goal)&&!grab)replaceLink(items[active])
}
function frameAt(c){
 const i=Math.floor(c),u=c-i,a=items[index(i)],b=items[index(i+1)]
 rot=-a.a-wrap(b.a-a.a)*u
 rugFocus=lerp(+a.gift,+b.gift,u)
 focusY=lerp(a.h,b.h,u);reach=lerp(a.r,b.r,u)
 dist=lerp(nearDistance(a),nearDistance(b),u)+sin(PI*u)*min(2.1,.28+abs(b.h-a.h)*.34)
 zoom=1;ang=0;stories(c);invalidate()
}
function navigate(id){
 turnAngle=0;turning=null
 if(id<0&&!editing)replaceLink(null)
 if(!items[id])id=-1
 if(items[id]===newest)$('arrival').hidden=true
 grab=null;velocity=0;hover(-1);speed=0
 const from=selected
 returning=id<0?items[from]:null
 selected=id;document.body.classList.toggle('focused',id>=0)
 const it=items[id]
 goal=cursor=id
 stories(id)
 unwrap(it,it&&from<0?425:230)
 const turn=it&&!it.gift?wrap(-it.a-rot):0
 pose={time:performance.now(),duration:reduced?0:it&&from>=0?460:540,startRot:rot,turn,fromZoom:zoom,startY:focusY,startD:dist,startR:reach,startAng:ang,startRug:rugFocus,lift:it&&from>=0?min(2.8,.4+abs(turn)*.7+abs(it.h-focusY)*.25):0}
 invalidate()
}
function settle(to,v=0){
 turnAngle=0
 pose=null;goal=to;selected=index(to);speed=v
 unwrap(items[selected],100)
 if(reduced){cursor=goal;speed=0}
 frameAt(cursor)
}
function step(d){
 if(editing||!items.length||selected>=0&&items.length===1)return
 if(selected<0){
 const first=abs(wrap(rot))<.14?(d>0?0:items.length-1):items.reduce((a,b)=>abs(wrap(rot+a.a))<abs(wrap(rot+b.a))?a:b).id
 navigate(first);return
 }
 grab=null;settle(goal+d,speed)
}
function home(){if(document.body.classList.contains('quiet'))quiet(false);else if(editing)endEdit();else if(selected>=0)navigate(-1)}
// At rest the canvas retains its last image. Only inputs, arrivals and
// unfinished transitions or thumbnail work request another WebGL frame.
// Phones can drop the GPU context while ChatGPT is in the foreground.
// The atlas lives on the GPU and has to be filled again after that happens.
let contextLost=false
canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault()
 contextLost=true;cancelAnimationFrame(frame);frame=null
 clearTimeout(holdTimer);grab=null;hover(-1)
 notify('Restoring the tree…')
})
canvas.addEventListener('webglcontextrestored',()=>{
 contextLost=false
 for(const it of [...items,...(paused||[])]){
  it.tile=null;it.paintedAt=-Infinity
 }
 env.needsUpdate=true
 resize()
})
function invalidate(){
 if(frame===null&&!document.hidden&&!contextLost)frame=requestAnimationFrame(advance)
}
function advance(t){
 frame=null
 if(document.hidden)return
 const dt=clamp((t-lastFrame)/1000,0,.05)
 lastFrame=now=t
 const growing=updateGrowth(t)
 if(growing)fitTree()
 animating=growing
 if(turning){
  const f=clamp((t-turning.start)/840)
  rot=turning.from+turning.turn*f*f*(3-2*f)
  if(f===1)turning=null
 }
 if(growing&&selected>=0&&!pose)frameAt(cursor)
 if(pose){
 const p=pose,it=items[selected],u=p.duration?clamp((t-p.time)/p.duration):1
 const k=u*u*(3-2*u),arc=sin(PI*k)
 rugFocus=lerp(p.startRug,it?.gift?1:0,k)
 rot=p.startRot+p.turn*k;zoom=lerp(p.fromZoom,it?1:0,k)
 focusY=lerp(p.startY,it?it.h:p.startY,k)+arc*.095
 dist=lerp(p.startD,it?nearDistance(it):p.startD,k)+p.lift*arc
 reach=lerp(p.startR,it?it.r:p.startR,k);ang=p.startAng*(1-k)+arc*Math.sign(p.turn)*.13
 if(u===1){pose=null;rot=wrap(rot);returning=null}
 }else if(!grab&&selected>=0&&cursor!==goal){
 // Exact solution for a critically damped spring, in pages per second.
 const x=cursor-goal,k=24,decay=Math.exp(-k*dt),b=speed+k*x
 cursor=goal+(x+b*dt)*decay;speed=(speed-k*b*dt)*decay
 if(abs(cursor-goal)<.0008&&abs(speed)<.02){cursor=goal;speed=0}
 frameAt(cursor)
 }else if(!grab&&selected<0){
 velocity*=Math.exp(-dt*6);rot+=velocity*dt
 }
 swing=lerp(swing,clamp(-velocity*.034,-.12,.12),1-Math.exp(-dt*7))
 draw()
 if(pendingBake||animating||turning||pose||(!grab&&selected>=0&&cursor!==goal)||abs(velocity)>.005||abs(swing)>.001)invalidate()
}
function draw(){
 const f=zoom, closeZ=(reach+dist)*scale
 tree.rotation.y=rot
 // Move the boughs clear as the camera dips to the parcel on the floor.
 tree.position.y=rugFocus*(portrait?2.8:2.48)*scale
 tree.visible=rugFocus<.995
 const push=1-(1-f)**1.7
 const heightOffset=portrait?(editing?$("maker").offsetHeight/height*.5:.21-.02*rugFocus):0
 const targetY=lerp(homeY,focusY*scale,push),z=lerp(homeDist,closeZ,f)
 camera.position.set(ang*dist*f*scale,targetY+lerp(.42,.039*dist*scale,f),z)
 camera.lookAt(0,targetY,reach*f*scale)
 camera.setViewOffset(width,height,width*(portrait?0:.174)*f,height*f*heightOffset,width,height)

 camera.updateMatrixWorld()
 drawOrnaments()
 tip.rotation.y=-rot
 const lit=reduced||f>0||!Number.isFinite(litAt)?1:clamp((now-litAt)/1300)
 lightPoints.setDrawRange(0,Math.ceil(lit*wire.length))
 illuminate((1-.74*f)*(.13+.87*lit))
 if(!reduced&&!document.hidden&&Number.isFinite(litAt)&&now-litAt<2800)animating=true
 halos.opacity=.94*(1-.47*f)
 backdrop.style.transform='translate('+(-ang*5)+'%,'+(focusY-3.5)*f*2+'%) scale('+(1+f*.28)+')'

 $('dof').style.opacity=String(f*.98)
 renderer.render(scene,camera)
 positionName()
}

const ray=new T.Raycaster(),pointer=new T.Vector2()
function pick(x,y){
 if(selected!==-1||zoom>.12)return -1
 const r=canvas.getBoundingClientRect()
 pointer.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height)
 ray.setFromCamera(pointer,camera)
 let winner=-1,best=Infinity
 for(let it of items){
 if(it.gift)continue
 it.point.set(it.x,it.h,it.z).applyMatrix4(tree.matrixWorld)
 if(it.point.z<-.04*it.r*scale||(!reduced&&now-it.paintedAt<65)||(!it.tile&&!it.root))continue
 const side=edgeScale(it.point.z/(it.r*scale))
 const reach=max(it.size*.61*scale*side,homeDist*extent*(portrait?16:12)/height)
 let d=ray.ray.distanceToPoint(it.point)
 // Keep the cursor on the current ornament across tiny hand movements.
 if(it===highlighted)d*=.78
 if(d<reach&&d<best){winner=it.id;best=d}
 }
 return winner
}
function hover(id){
 const it=items[id]||null
 canvas.style.cursor=it?'pointer':grab?'grabbing':'grab'
 if(highlighted===it)return
 highlighted=it
 if(it&&!it.gift){
  $('makerName').textContent=it.owner
  $('miniTitle').textContent=it.title
 }
 $('label').classList.toggle('show',!!it&&!it.gift)
 invalidate()
}
function positionName(){
 const it=highlighted
 if(!it||it.gift)return
 const p=it.point.set(it.x,it.h,it.z).applyMatrix4(tree.matrixWorld).project(camera)
 const x=(p.x+1)*width/2,y=(1-p.y)*height/2
 const label=$('label')
 const clearance=clamp(height*scale*it.size/(extent*homeDist)*.83,29,67)
 const left=x<width/2
 const outline=height*scale*(max(.48,radius(it.h/stretch))+.51)/(extent*homeDist)
 const offset=max(abs(x-width/2)+clearance+16,outline+52)
 const fits=offset+188<width/2
 const mid=fits?width/2+(left?-offset:offset):clamp(x,94,width-94)
 label.style.left=Math.round(mid)+'px'
 label.style.top=Math.round(fits?y:y<145?y+clearance+37:y-clearance-37)+'px'
 label.style.setProperty('--thread',Math.round(abs(x-mid)-clearance+6)+'px')
 label.classList.toggle('left',fits&&left)
 label.classList.toggle('above',!fits)
}
let lastInteraction=-Infinity
window.addEventListener('pointerdown',()=>{turning=null;lastInteraction=performance.now()},{passive:true})
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||editing)return
 if(document.body.classList.contains('quiet')){quiet(false);return}
 $('directions').hidden=true
 const turningModel=selected>=0&&Math.abs(e.clientX-width*(portrait?.5:.326))<min(width*.29,height*.24)&&Math.abs(e.clientY-height*(portrait?.29:.5))<height*.2
 canvas.setPointerCapture(e.pointerId);velocity=0
 if(e.pointerType==='touch'&&selected<0){
  clearTimeout(holdTimer)
  const id=pick(e.clientX,e.clientY)
  if(id>=0)holdTimer=setTimeout(()=>{
   if(grab?.id===e.pointerId&&!grab.drag){grab.peek=true;hover(id)}
  },320)
 }
 grab={turningModel,angle:turnAngle,id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,stamp:e.timeStamp,start:e.timeStamp,drag:false,v:0,origin:cursor,turn:rot,span:pageWidth()}
}
canvas.onpointermove=e=>{
 if(!grab){
  if(e.pointerType==='mouse'&&abs(velocity)<.02&&!turning&&!pose&&!document.body.classList.contains('quiet'))hover(pick(e.clientX,e.clientY))
  return
 }
 const g=grab
 if(g.id!==e.pointerId)return
 const x=e.clientX-g.x,y=e.clientY-g.y
 if(!g.drag&&Math.hypot(x,y)<(e.pointerType==='touch'?8:3))return
 if(!g.drag){clearTimeout(holdTimer);g.drag=true;g.vertical=abs(y)>abs(x)*1.3;hover(-1)}
 if(g.turningModel){turnAngle=g.angle+x*7/min(width,height);invalidate();return}
 if(g.vertical||selected>=0&&items.length<2)return
 const elapsed=max(6,e.timeStamp-g.stamp)
 g.v=lerp(g.v,(e.clientX-g.last)/elapsed,1-Math.exp(-elapsed/19))
 g.last=e.clientX;g.stamp=e.timeStamp
 pose=null
 if(selected<0){
 rot=g.turn+x*3.35/min(width,height);zoom=0;rugFocus=0;returning=null;ang=0
 }else{
 cursor=g.origin-x/g.span;speed=0;frameAt(cursor)
 }
 invalidate()
}
function release(e,cancel=false){
 const g=grab
 if(!g||e.pointerId!==g.id)return
 clearTimeout(holdTimer)
 grab=null
 if(g.peek){hover(-1);return}
 const x=e.clientX-g.x,y=e.clientY-g.y,v=e.timeStamp-g.stamp>90?0:g.v
 if(!g.drag){
 if(!cancel&&selected<0){const id=pick(e.clientX,e.clientY);if(id>=0)navigate(id)}
 return
 }
 if(g.turningModel)return
 if(g.vertical){
 if(!cancel&&selected>=0&&y>65)home()
 return
 }
 if(selected>=0){
 if(items.length<2)return
 const start=Math.round(g.origin),dx=-x/g.span,flick=abs(v)>.38&&abs(x)>9
 let dest=Math.round(cursor)
 if(!cancel&&abs(cursor-start)<.64)dest=start+(flick?-Math.sign(v):abs(dx)>.21?Math.sign(dx):0)
 settle(dest,cancel?0:clamp(-v*1000/g.span,-5,5))
 }else if(!cancel){
 velocity=reduced?0:clamp(v*3350/min(width,height),-4,4)
 }
 invalidate()
}
canvas.onpointerup=e=>release(e)
canvas.onpointercancel=canvas.onlostpointercapture=e=>release(e,true)
canvas.onpointerleave=()=>hover(-1)
let wheelLast=0,travel=0,wheelDir=0,wheelPeak=0
canvas.addEventListener('wheel',e=>{
 if(editing||e.ctrlKey||document.body.classList.contains('quiet'))return
 e.preventDefault()
 const d=(abs(e.deltaX)>abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?32:1),t=performance.now()
 if(t-wheelLast>115||wheelDir!==Math.sign(d)||abs(d)>wheelPeak*2.5){travel=0;wheelPeak=0}
 wheelDir=Math.sign(d);wheelPeak=max(abs(d),wheelPeak*.85);wheelLast=t
 if(travel<18&&(travel+=abs(d))>=18)step(wheelDir)
},{passive:false})
window.addEventListener('resize',()=>{hover(-1);resize()})
document.onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return
 if(e.key==='Escape'){home();return}
 if(editing||e.repeat||document.body.classList.contains('quiet'))return
 if(e.key==='ArrowLeft')step(-1)
 if(e.key==='ArrowRight')step(1)
}
let storyTouch=null
$('reader').addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.pointerType==='mouse'||e.target.closest('button,a,input'))return
 storyTouch={id:e.pointerId,x:e.clientX,y:e.clientY}
})
$('reader').addEventListener('pointerup',e=>{
 if(e.pointerId!==storyTouch?.id)return
 const dx=e.clientX-storyTouch.x,dy=e.clientY-storyTouch.y
 storyTouch=null
 if(abs(dx)>max(38,abs(dy)*1.45))step(-Math.sign(dx))
})
$('reader').addEventListener('pointercancel',()=>{storyTouch=null})
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('home').onclick=home
$('rotate').onclick=()=>{turnAngle+=PI/3;invalidate()}
const tray=setupBox({
 getItems:()=>items.map(({slot,uid,revision,design,gift,owner,title,created})=>
  ({slot,id:uid,revision,design,gift,owner,title,created})),
 getPresets:()=>kinds.map((title,shape)=>({title,design:{shape,tint:editing?.tint||palette[0]}})),
 choose:shape=>{$('shape').value=String(shape);$('shape').onchange()},
 paint:paintMiniature,visit:slot=>visit(slot)
})
$('browse').onclick=()=>{hover(-1);tray.open()}
$('find').onclick=()=>{hover(-1);tray.open('search')}
$('pickShape').onclick=()=>tray.pick(editing.shape)
function quiet(hide){
 hover(-1)
 document.body.classList.toggle('quiet',hide)
 $('directions').hidden=true
 if(hide)$('reveal').focus({preventScroll:true})
 else $('quiet').focus({preventScroll:true})
}
$('quiet').onclick=()=>quiet(true)
$('reveal').onclick=()=>quiet(false)
// Per-present folded paper labels live in screen space so they stay legible
// on narrow displays. The button also covers the bow and box.
// A woven willow skirt anchors the trunk. The rim and weft share materials.
const skirt=group(tree)
cyl(skirt,0x683622,0,.27,0,.52,.78,.68,36)
for(let i=0;i<8;i++){
 const r=.667-i*.02
 ring(skirt,i%2?0x945134:0xaa6239,0,-.074+i*.097,0,r,.052).rotation.x=PI/2
}
for(let i=0;i<22;i++){
 const a=i*tau/22
 rod(skirt,0xcf9359,[sin(a)*.7,-.1,cos(a)*.7],[sin(a)*.56,.62,cos(a)*.56],.022)
}
ring(skirt,0x693321,0,.635,0,.557,.078).rotation.x=PI/2
ring(skirt,0xc8864b,0,.679,0,.56,.051).rotation.x=PI/2
compact(skirt)
shade(rug,0,-.123,0,2.77,2.23,.91)

// A shallow arc, with the outer parcels a step back from the rug's edge.
// Coordinates are measured in parcel widths, with separate print and bow heights.
const layouts=[
 [],
 [[0,.1,1,1,-.2]],
 [[-.76,.16,.99,1.06,.25],[.76,0,1.08,.89,-.18]],
 [[-1.22,.12,1.04,.94,.21],[0,.82,.88,.76,-.17],[1.18,.04,1,1.13,-.26]],
 [[-1.72,.04,.96,.96,.3],[-.68,.69,.98,.86,-.13],[.61,.65,1.06,.77,.15],[1.62,.04,.9,1.14,-.35]],
 [[-2.13,.02,.94,.9,.3],[-1.11,.5,1,1.03,-.14],[0,.88,.84,.75,.13],[1.02,.56,1.1,.78,.18],[2.09,.04,.89,1.12,-.27]]
]
const giftLabels=Array.from({length:5},()=>{
 const tag=document.createElement('button')
 tag.className='sender';tag.hidden=true
 tag.innerHTML='<bdi></bdi>'
 tag.onpointerenter=e=>{if(e.pointerType==='mouse')hover(items.findIndex(it=>it.slot===tag.giftSlot))}
 tag.onpointerleave=()=>hover(-1)
 tag.onfocus=()=>hover(items.findIndex(it=>it.slot===tag.giftSlot))
 tag.onblur=()=>hover(-1)
 tag.onclick=()=>visit(tag.giftSlot)
 $('senders').append(tag)
 return tag
})
const giftLimit=()=>portrait||width<920?4:5
function turnPage(delta){
 const pages=Math.ceil(gifts.length/giftLimit())
 if(!pages)return
 hover(-1)
 giftPage=(giftPage+delta+pages)%pages
 giftPageAt=performance.now()
 invalidate()
}
$('earlier').onclick=()=>turnPage(-1)
$('later').onclick=()=>turnPage(1)
const currentItem=()=>items[index(Math.round(cursor))]
function unwrap(it,delay=0){
 if(!it?.gift||reduced){unboxing=null;return}
 unboxing={it,start:performance.now()+delay}
 invalidate()
}
$('replay').onclick=()=>unwrap(currentItem())

// Paper stars, tiny diamonds and curls fall behind the revealed miniature.
const confetti=group(rug)
const flecks=Array.from({length:19},(_,i)=>{
 const c=[0xffdf8f,0xff5970,0x98d7ff,0xffefcf][i%4]
 return i%3===0?star(confetti,bright(c),0,0,0,.054):box(confetti,bright(c),0,0,0,.031,.063,.009,.003)
})
function burst(t,it){
 const u=clamp((t-.12)/.82)
 confetti.visible=!reduced&&u>0&&u<1
 if(!confetti.visible)return
 confetti.position.set(0,it.h,it.z-.04)
 for(const [i,m] of flecks.entries()){
  const a=i*2.4,r=.2+(i%7)*.041
  m.position.set((i%2?-1:1)*(.18+r*1.48)*(1-(1-u)**3),.04+(1.8+.64*cos(a))*u-2.46*u*u,.12*sin(a))
  m.rotation.set(i%3?4*u:0,a+9*u,a+3.5*u)
  m.scale.setScalar(Math.sin(PI*Math.sqrt(u)))
 }
}
function pageOfGift(slot){
 return Math.floor(gifts.findIndex(gift=>gift.slot===slot)/giftLimit())
}
function drawPresents(){
 const limit=giftLimit(),pages=Math.ceil(gifts.length/limit)
 const active=selected>=0?currentItem():null
 const front=selected===-1&&zoom<.035&&!editing
 const focus=active?.gift?active:null
 const entering=focus&&!reduced&&unboxing?.it===focus
 const time=entering?clamp((now-unboxing.start)/910):1
 if(entering&&time<1)animating=true
 $('reader').classList.toggle('opening',!!entering&&time<.24)
 confetti.visible=false
 if(focus)giftPage=pageOfGift(focus.slot)
 giftPage=clamp(giftPage,0,max(0,pages-1))
 const start=giftPage*limit,count=min(limit,gifts.length-start)
 // Pixel spacing has a floor for a name and a ceiling for the size of the rug.
 const pixels=height*scale/(extent*(homeDist-3.12*scale))
 const gutter=pages>1?91:18
 const span=layouts[count],columns=count?span.at(-1)[0]-span[0][0]+1.21:0
 const pitch=min((width-gutter)/max(1,columns),pixels*(portrait?1.33:1.51))
 const unitSize=pitch/pixels
 const pageSize=pitch*columns
 for(const [j,btn] of [$('earlier'),$('later')].entries()){
  btn.hidden=!front||pages<=1
  if(!btn.hidden)btn.style.left=(width*.5+(j?1:-1)*(pageSize*.5+20))+'px'
 }
 for(let i=count;i<giftLabels.length;i++)giftLabels[i].hidden=true
 let rank=-1
 for(const it of items){
  if(!it.gift)continue
  const i=++rank-start,shown=i>=0&&i<count,on=focus===it
  const leaving=!on&&it.body&&selected<0&&zoom>0
  if(!shown&&!on||!on&&zoom>=.72&&!leaving){
   if(!shown)releaseModel(it)
   else if(it.root){it.root.visible=false;if(it.body){dispose(it.body);it.body=null}}
   if(shown)giftLabels[i].hidden=true
   continue
  }
  mount(it)
  const lift=on||leaving?ease(zoom/.84):0
  const show=on||leaving?1:1-ease((zoom-.1)/.6)
  const [col,depth,wide,tall,angle]=span[i]
  const heat=emphasis(it)
  const focusLift=(1-lift)*heat*.078
  if(it.waitForLight&&started){it.waitForLight=false;it.arrival=now+145+120*i}
  const age=max(it.arrival,giftPageAt+90*i)
  const t=reduced||on||leaving?1:clamp((now-age)/880)
  if(t<1)animating=true
  const land=ease(t/.66),bob=sin(PI*clamp((t-.66)/.34))
  const arrive=land+.071*bob
  const x=col*unitSize*(.72+.28*land)*(1-lift)
  const floor=-(portrait?(height>=705?.42:.22):height<650?.19:.23)
  const y=it.h*lift+.013+(1-lift)*(floor+.11*bob+.55*(1-land))+focusLift
  const z=it.z+(1-lift)*(depth-.56-.42*(1-land))
  const size=lerp(unitSize,.82,lift)*show*arrive
  it.root.visible=size>.001
  it.root.position.set(x,y,z)
  it.root.rotation.y=0
  const p=it.parcel
  const open=on?time:leaving?ease((zoom-.38)/.56):0
  const lid=ease((open-.055)/.55),drop=ease((open-.29)/.56)
  const bounce=sin(PI*clamp(open/.21))
  const squash=1-.095*sin(PI*clamp((t-.58)/.2))-.082*bounce
  const tilt=sin((it.slot-capacity)*2.4+.7)
  p.visible=open<.88
  const w=size*lerp(wide*.89,1,lift),h=size*lerp(tall*.825,1,lift)*squash
  p.position.set(0,.4*h*(1-lift)-.9*drop,0)
  p.rotation.set(.04*bounce,angle*(1-lift)*(1-heat*.52)+.13*(1-drop)*lift+.67*(1-land),.04*bounce-.24*(1-land)*tilt)
  p.scale.set(w*(1-.65*drop),h*(1-.6*drop),size*(.83+.17*lift)*(1-.65*drop))
  it.lid.position.set(-.67*lid,1.06*lid+.027*heat*(1-lift),.055*lid)
  it.lid.rotation.set(.25*lid,0,.96*lid)
  it.lid.scale.setScalar(1-ease((open-.35)/.26))
  it.shade.position.y=floor-y+.008
  it.shade.scale.set(w*1.24,size*1.86,1)
  it.shade.material.opacity=(.94-.18*heat)*land*(1-lift)
  if(on||leaving){
   if(!it.body){it.body=buildBody(it);it.root.add(it.body)}
   const rise=clamp((open-.16)/.61),reveal=1-(1-rise)**3
   const spring=Math.sin(PI*rise)
   it.body.position.y=-.28*(1-reveal)+.14*spring
   it.body.scale.setScalar(it.size*(reveal+.07*spring))
   it.body.rotation.set(.22*(1-reveal),turnAngle-.75*(1-reveal),-.09*spring)
   if(on)burst(open,it)
  }else if(it.body){dispose(it.body);it.body=null}
  if(!shown)continue
  const tag=giftLabels[i]
  tag.hidden=!front||t<.4
  if(tag.hidden)continue
  const v=it.point.set(x*scale,floor*scale,z*scale).project(camera)
  const px=(v.x+1)*width*.5,py=(1-v.y)*height*.5
  const tagWidth=min(max(pitch*.94,45),138)
  if(tag.giftSlot!==it.slot||tag.owner!==it.owner){
   tag.giftSlot=it.slot;tag.owner=it.owner
   tag.setAttribute('aria-label','Open present from '+it.owner)
   tag.children[0].textContent=it.owner
  }
  tag.style.width=Math.round(tagWidth)+'px'
  tag.style.height=Math.round(max(h*pixels+28,56))+'px'
  tag.style.left=Math.round(px)+'px'
  tag.style.top=Math.round(py+4+4*(1-ease((t-.52)/.48)))+'px'
  tag.style.opacity=String(ease((t-.4)/.48))
  const fitted=clamp((tagWidth-4)*1.76/max(1,it.owner.length),11,portrait?13:15)
  tag.style.setProperty('--letter',fitted+'px')
  tag.classList.toggle('long',it.owner.length*fitted*.59>tagWidth-4)
  if(i===Math.floor(count/2))for(const id of ['earlier','later'])$(id).style.top=Math.round(py-size*pixels*.48)+'px'
 }
}
let busy=false,loading=null,seq=0,shared=[],gifts=[],myGift=null,mySlot=null,draftSlot=0,received=false
let previous=null,offline=false,gettingOwner=false,coordinator=false,giftMode=false,exchanging=false
const recordAt=i=>i===null?null:(i>=capacity?gifts:shared).find(r=>r.slot===i)
const ownSlot=()=>giftMode?myGift:mySlot
const ownDesign=()=>giftMode?recordAt(myGift)?.design:mine
let version=0,pulse=null,paused=null
const visit=slot=>navigate(items.findIndex(it=>it.slot===slot))
const publicNotice=$('privacy').textContent
let linkWanted=null,showPass=false,started=false
function replaceLink(it){
 if(editing||linkWanted||!received||location.pathname!=='/'||exchanging)return
 const hash=it?.uid?'#keepsake='+encodeURIComponent(it.uid):''
 if(hash!==location.hash)history.replaceState(null,'','/'+hash)
}
postcards({current:currentItem,paint:paintMiniature,notify})
function refresh(){
 const n=shared.length,amount=n+gifts.length
 const full=giftMode?myGift===null&&gifts.length>=48:mySlot===null&&n>=capacity
 const blocked=giftMode&&!coordinator
 const current=ownSlot()
 $('createLabel').textContent=mySlot!==null?'Find mine':n>=capacity?'Create a preview':'Create my ornament'
 $('create').classList.toggle('owned',mySlot!==null)
 $('create').setAttribute('aria-description',mySlot!==null?'Go to your ornament':'Opens ChatGPT Work with your ornament request')
 $('add').querySelector('span').textContent=mine?'Edit mine':'Design by hand'
 $('privacy').textContent=blocked&&received?'Your draft is here. Use your private link to unlock posting in this browser.':full?'All spots are taken. You can still preview your design.':giftMode?'Your name, present and note will be public. Keep this browser and your coordinator link to edit them.':publicNotice
 $('hint').textContent=offline?'Reconnecting to the tree…':!received?'Lighting the tree…':n?'':'Be the first to hang an ornament'
 $('hint').hidden=!!(received&&n&&!offline)
 $('count').textContent=n+(n===1?' ornament':' ornaments')+(gifts.length?' · '+gifts.length+(gifts.length===1?' gift':' gifts'):'')
 $('mobileCount').textContent=received?$('count').textContent:''
 $('browse').hidden=$('find').hidden=!received
 $('coordinatorBar').hidden=!coordinator
 $('coordinate').querySelector('span').textContent=myGift!==null?'My present':'Leave a present'
 $('counter').hidden=$('prev').hidden=$('next').hidden=amount<2
 $('remove').hidden=current===null
 $('removeTitle').textContent=giftMode?'Remove your present?':'Remove your ornament?'
 const needLink=blocked&&received&&!offline
 $('useInvite').hidden=!needLink
 $('hang').hidden=needLink
 $('hang').disabled=busy||!received||offline||full||blocked||exchanging
 $('hang').textContent=busy?'Saving…':offline?'Reconnecting…':!received?'Checking tree…':blocked?'Coordinator link required':full?'No spots left':giftMode?(current!==null?'Update public present':'Leave under the tree'):current!==null?'Update public ornament':'Hang on public tree'
}
let arrivalTimer,turning=null
function announce(arrivals){
 const front=arrivals.reduce((a,b)=>cos(a.a+rot)>cos(b.a+rot)?a:b)
 newest=front
 const t=performance.now()
 const turn=wrap(-front.a-rot)
 if(front.gift)giftPage=pageOfGift(front.slot)
 const canTurn=!front.gift&&!reduced&&selected<0&&!grab&&!pose&&!document.querySelector('dialog[open]')&&abs(velocity)<.02&&t-lastInteraction>2600&&abs(turn)>1.06
 if(canTurn)turning={start:t,from:rot,turn}
 // A large catch-up after a suspended tab should not mount hundreds of full meshes.
 const featured=[front,...arrivals.filter(it=>it!==front).slice(-6)]
 featured.forEach((it,i)=>it.arrival=reduced?-Infinity:t+(canTurn?660:0)+i*85)
 const hello=$('arrival')
 $('arrivalText').textContent=arrivals.length===1?front.owner+(front.gift?' left a present':' hung an ornament'):arrivals.length+' new keepsakes'
 hello.hidden=false
 hello.onclick=()=>{hello.hidden=true;visit(front.slot)}
 clearTimeout(arrivalTimer)
 arrivalTimer=setTimeout(()=>hello.hidden=true,6000)
}
function showCommunity(data){
 const rows=expand(shared,data)
 if(!Array.isArray(rows)||rows.some(r=>!valid(r.design)||!Number.isInteger(r.slot)||r.slot<0||r.slot>=capacity))throw Error('Invalid tree')
 const presents=data.gifts||[]
 if(!Array.isArray(presents)||presents.some(r=>!valid(r.design)||!Number.isInteger(r.slot)||r.slot<capacity||r.slot>=capacity+48))throw Error('Invalid presents')
 // Match the slot order in arrange(), including after a gift slot is reused.
 presents.sort((a,b)=>a.slot-b.slot)
 const wasReady=received,active=items[selected]?.uid
 const unlocked=editing&&giftMode&&!coordinator&&data.coordinator===true
 const changed=presents.length!==gifts.length||presents.some((r,i)=>r.revision!==gifts[i]?.revision)||rows.length!==shared.length||rows.some((r,i)=>r.revision!==shared[i]?.revision)
 shared=rows;gifts=presents;coordinator=data.coordinator===true;myGift=data.myGift??null
 mySlot=data.mine
 const owned=recordAt(mySlot)
 mine=owned?.design??legacy
 version=data.version||0;pulse=data.pulse||null
 if(unlocked){showPass=false;$('inviteDialog').close();notify('Gift pass unlocked. Your draft is ready.')}
 if(gettingOwner||unlocked){
  // undefined means we haven't seen an authorized snapshot. null means a new
  // contribution. A renewed pass must never rebase an existing draft.
  if(previous===undefined&&(!giftMode||coordinator))previous=recordAt(ownSlot())?.revision??null
  gettingOwner=false
  if(editing&&!$('name').value)$('name').value=ownDesign()?.name||''
  rememberDraft()
 }
 received=true;offline=false
 refresh()
 if(editing){stopLoading();return}
 if(changed||!wasReady||busy){
  const arrivals=arrange(rows,wasReady)
  spaceBaubles()
  if(!busy&&selected>=0){
   const next=items.findIndex(it=>it.uid===active)
   if(next===-1)navigate(-1)
   else{
    const offset=next-goal
    selected=goal=next;cursor+=offset
    if(grab)grab.origin+=offset
    if(!pose)frameAt(cursor)
    stories(cursor)
   }
  }
  if(newest&&!items.includes(newest)){$('arrival').hidden=true;newest=null}
  if(!busy&&arrivals.length)announce(arrivals)
 }
 if(changed||!wasReady)tray.refresh()
 if(linkWanted){
  const link=linkWanted;linkWanted=null
  const found=items.find(it=>it.uid===link)
  if(found)visit(found.slot)
  else{navigate(-1);notify('This keepsake is no longer on the tree.')}
 }else if(showPass){
  showPass=false
  if(coordinator){if(!editing)openPresent()}
  else askForInvite('Allow site cookies, then try your private link again.')
 }else if(!wasReady&&items.length&&!reduced&&!sessionStorageSafe('seen')){
  $('directions').hidden=false
  sessionStorageSafe('seen','1')
  setTimeout(()=>$('directions').hidden=true,5200)
 }
 stopLoading()
}
const pauseSync=()=>editing&&!gettingOwner&&!(giftMode&&!coordinator)
async function sync(poll=false){
 if(loading)return loading
 if(exchanging||busy||pauseSync()||document.hidden)return
 const request=++seq
 loading=(async()=>{
 try{
  if(poll&&received&&pulse&&!offline&&!coordinator&&!editing){
   const check=await fetch('/api/tree?pulse=1',{signal:AbortSignal.timeout(10000)})
   if(check.ok&&(await check.json()).version===pulse)return
  }
  const r=await fetch('/api/tree'+(version?'?after='+version:''),{cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error()
  const data=await r.json()
  if(request!==seq||pauseSync()||busy)return
  const newOwn=giftMode?data.myGift!=null&&data.myGift!==myGift:data.mine!==null&&data.mine!==mySlot
  showCommunity(data)
  if(newOwn&&dialog.open){dialog.close();visit(ownSlot())}
 }catch{if(request===seq){offline=true;version=0;refresh();stopLoading()}}
 finally{loading=null}
 })()
 return loading
}
async function startEditor(data){
 if(busy)return
 // A linked design is local. Never wait for the community API to paint it.
 if(data&&!editing){
  draftSlot=0
  gettingOwner=!received||offline
  previous=gettingOwner||(giftMode&&!coordinator)?undefined:recordAt(ownSlot())?.revision??null
  compose(data)
  if(gettingOwner)sync()
  return
 }
 if(!received||offline)await sync()
 if(!received||offline){notify('Couldn’t load the shared tree. Please retry.');return}
 if(editing){compose(data??ownDesign());return}

 draftSlot=0
 previous=giftMode&&!coordinator?undefined:recordAt(ownSlot())?.revision??null
 compose(data??ownDesign())
}
function closePreview(){
 try{sessionStorage.removeItem(draftKey)}catch{}
 editing=null;document.body.classList.remove('making')
 if(paused){
  items.forEach(releaseModel)
  items.splice(0,items.length,...paused);paused=null
  arrange(shared);spaceBaubles()
 }
}
function endEdit(){
 if(busy)return
 clearPreviewUrl();gettingOwner=false
 closePreview();mode(false)
 refresh();navigate(-1);sync()
}
async function save(action){
 if(busy||!editing)return
 busy=true;seq++;refresh()
 $('maker').inert=true
 try{
  const r=await fetch('/api/tree'+(version?'?after='+version:''),{method:action,headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:giftMode?'gift':'ornament',public:true,previous,design:action==='POST'?editing:undefined}),signal:AbortSignal.timeout(35000)})
  const result=await r.json()
  if(!r.ok){if(giftMode&&result.code==='COORDINATOR_REQUIRED'){
     coordinator=false;askForInvite('Your pass expired. Use your private link again to keep this draft.');return
    }
    notify(result.error||'Couldn’t save. Try again.');return}
  clearPreviewUrl()
  closePreview()
  if(!giftMode){legacy=null;try{localStorage.removeItem(storageKey)}catch{}}
  showCommunity(result)
  if(giftMode&&action==='POST'){
   const it=items.find(o=>o.slot===myGift)
   giftPage=pageOfGift(myGift)
   navigate(-1)
   if(it&&!reduced)it.arrival=performance.now()+420
  }else visit(ownSlot())
  notify(action==='POST'?(giftMode?'Your present is under the tree':'Visible to everyone on the tree'):'Removed from the shared tree')
  mode(false)
  try{localStorage.setItem('tree.changed',String(Date.now()))}catch{}
 }catch{notify('Save unconfirmed. Check your connection and try again.')}
 finally{busy=false;$('maker').inert=false;refresh()}
}
$('remove').onclick=()=>$('confirmRemove').showModal()
$('acceptRemove').onclick=()=>{$('confirmRemove').close();save('DELETE')}
window.addEventListener('storage',e=>{if(e.key==='tree.changed')sync()})
function visibility(){
 document.body.classList.toggle('still',document.hidden||!!navigator.connection?.saveData)
 if(document.hidden){clearTimeout(holdTimer);hover(-1);grab=null;cancelAnimationFrame(frame);frame=null}
 else{invalidate();sync()}
}
document.addEventListener('visibilitychange',visibility)
window.addEventListener('online',()=>sync())
window.addEventListener('focus',()=>sync())
setInterval(()=>sync(true),5500+Math.random()*1200)
kinds.forEach((name,i)=>$('shape').add(new Option(name,i)))
palette.forEach((c,i)=>{
 const button=document.createElement('button');button.type='button'
 button.setAttribute('aria-label',['Cherry','Tangerine','Spruce','Ocean','Plum','Rose'][i])
 button.style.setProperty('--tint',c);button.append(document.createElement('span'))
 button.onclick=()=>{editing.tint=c;preview()}
 $('colors').append(button)
})
function preview(){
 rememberDraft()
 for(let [i,button] of [...$('colors').children].entries())button.setAttribute('aria-pressed',String(palette[i]===editing.tint))
 if(!paused){
  paused=items.splice(0)
  for(const it of paused)releaseModel(it)
  $('arrival').hidden=true;newest=null
 }else items.forEach(releaseModel)
 const draft=makeItem(0,editing,'preview')
 if(giftMode)draft.bare=true
 draft.id=0;draft.size=.53;items[0]=draft
 spaceBaubles()
 if(!pose&&selected===draftSlot)frameAt(draftSlot)
 invalidate()
}
function compose(data=ownDesign()){
 $('name').setCustomValidity('')
 $('fields').scrollTop=0
 editing=data?{...data}:{shape:0,tint:palette[0],story:'',name:'',title:kinds[0]}
 document.body.classList.add('making')
 $('makerTitle').textContent=editing.art||editing.style||editing.parts||editing.side!==undefined?'Your ornament':mine?'My ornament':'Design by hand'
 $('presets').hidden=$('colors').hidden=!!(editing.art||editing.parts||editing.style)
 $('styleChoices').hidden=!editing.style
 $('styleChoices').open=false
 if(editing.style)for(const id of keys)$('style-'+id).value=editing.style[id]
 $('studio').hidden=!!(editing.style||editing.art)
 $('makerTitle').textContent=editing.art?'Your sculpture':$('makerTitle').textContent
 $('artDetails').hidden=!editing.art
 $('artDetails').textContent=editing.art?(editing.skipped?'Some shapes were incomplete. Check the preview before sharing.':decodeArt(editing.art).strokes.length+' shapes sculpted by ChatGPT'):''
 $('spin').hidden=!editing.art
 $('spin').value='0'
 $('designTitle').placeholder=giftMode?'Present title':'Ornament title'
 $('designTitle').setAttribute('aria-label',$('designTitle').placeholder)
 $('story').setAttribute('aria-label',giftMode?'Gift note':'Your story')
 $('designTitle').hidden=!giftMode&&!editing.art&&!editing.parts&&!editing.style&&editing.side===undefined
 $('custom').hidden=!!editing.art||(!editing.parts&&!editing.style)
 $('download').hidden=!editing.art
 $('shape').value=editing.shape??0
 $('pickShape').querySelector('span').textContent=kinds[editing.shape??0]
 if(giftMode)$('makerTitle').textContent='Your present'
 $('styleDone').textContent=giftMode?'Review my present':'Review my ornament'
 if(editing.name==='Me'&&(editing.art||editing.style||editing.parts))editing.name=ownDesign()?.name||''
 $('name').placeholder=giftMode?'Your public name':'Public nickname'
 $('name').setAttribute('aria-label',$('name').placeholder)
 $('story').placeholder=giftMode?'A note for everyone (optional)':'What makes it yours? (optional)'
 $('name').value=editing.name;$('story').value=editing.story;$('designTitle').value=editing.title
 refresh()
 preview();navigate(draftSlot)
}
for(const key of keys){
 const sel=document.createElement('select')
 sel.id='style-'+key;sel.setAttribute('aria-label',key)
 for(const x of wardrobe[key])sel.add(new Option(x[0].toUpperCase()+x.slice(1),x))
 sel.onchange=()=>{editing.style={...editing.style,[key]:sel.value};preview()}
 const label=document.createElement('label')
 label.textContent=key[0].toUpperCase()+key.slice(1);label.append(sel)
 $('styleGrid').append(label)
}
$('styleDone').onclick=()=>{
 $('styleChoices').open=false
 $('styleChoices').querySelector('summary').focus({preventScroll:true})
 $('fields').scrollTop=0
}
$('styleChoices').ontoggle=()=>{if(editing&&!pose)frameAt(draftSlot)}
$('download').onclick=async()=>{
 if(!editing?.art)return
 const btn=$('download')
 btn.disabled=true
 const title=$('designTitle').value.trim()||'Ornament'
 try{
  const sculpture=modelFromArt(editing.art)
  sculpture.name=title
  const binary=await new GLTFExporter().parseAsync(sculpture,{binary:true})
  const a=document.createElement('a')
  a.download=(title.replace(/[^a-z0-9]+/ig,'-')||'Ornament')+'.glb'
  a.href=URL.createObjectURL(new Blob([binary],{type:'model/gltf-binary'}))
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{notify('Download failed. Try again in your browser.')}
 finally{btn.disabled=false}
}
$('spin').oninput=()=>invalidate()
$('studio').onclick=()=>compose({name:$('name').value,story:$('story').value,title:'Night Pilot',style:{character:'robot',keepsake:'planet',palette:'midnight',headwear:'space',emblem:'comet'}})
$('shape').onchange=()=>{
 const autoTitle=!giftMode||!$('designTitle').value.trim()||$('designTitle').value===kinds[editing.shape]
 editing.shape=Number($('shape').value);$('pickShape').querySelector('span').textContent=kinds[editing.shape];editing.title=kinds[editing.shape]+(editing.side!==undefined?' & '+kinds[editing.side]:'');if(autoTitle)$('designTitle').value=editing.title;preview()
}
$('shuffle').onclick=()=>{
 $('shape').selectedIndex=(editing.shape+1+Math.floor(Math.random()*(kinds.length-1)))%kinds.length
 editing.tint=palette[Math.floor(Math.random()*palette.length)]
 $('shape').onchange()
}
$('custom').onclick=()=>compose({name:$('name').value,title:kinds[0],shape:0,tint:palette[0],story:$('story').value})
$('add').onclick=()=>{mode(false);startEditor()}
$('edit').onclick=()=>{mode(currentItem().gift);startEditor()}
$('cancel').onclick=()=>endEdit()
$('name').oninput=()=>$('name').setCustomValidity('')
$('maker').onsubmit=e=>{
 e.preventDefault()
 editing.name=$('name').value.trim()
 if(!editing.name){$('name').setCustomValidity('Add your name');$('name').reportValidity();return}
 editing.story=$('story').value.replace(/\s+/g,' ').trim()
 if(!$('designTitle').hidden)editing.title=$('designTitle').value.trim()||editing.title
 if(valid(editing))save('POST')
 else notify('Check the design and try again.')
}
let noticeTimer
function notify(t){clearTimeout(noticeTimer);$('notice').textContent=t;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,3100)}
import {parseGift,requestFor,workLink,readStudio} from './gift.mjs'
const dialog=$('connect')
const normalBrief=requestFor(location.origin,kinds)
const giftBrief=presentRequest(location.origin,kinds)
let promptText=normalBrief
function mode(asGift){
 giftMode=asGift
 promptText=giftMode?giftBrief:normalBrief
 for(const id of ['ai','retry','repair'])$(id).href=workLink(promptText)
 $('fallback').href=workLink(giftMode?giftBrief:requestFor(location.origin,kinds,true))
 $('waitingTitle').textContent=giftMode?'Make a present':'Make it yours'
 dialog.querySelector('strong').textContent=giftMode?'Preview my present':'Preview my ornament'
 $('copyBrief').textContent='Copy request';$('brief').hidden=true
 $('latest').hidden=!latest()
}
function openPresent(){
 $('giftVisit').hidden=myGift===null
 $('giftManual').lastChild.textContent=myGift===null?'Design by hand':'Edit my present'
 $('presentHeading').textContent=myGift===null?'Leave a present':'Your present'
 $('presentIntro').textContent=myGift===null?'Tell ChatGPT what to make. Open the preview, add your name and leave it under the tree for everyone to unwrap.':'Your present is under the tree. Edit the note here or ask ChatGPT to make a replacement.'
 $('present').showModal()
}
$('coordinate').onclick=openPresent
$('giftAI').href=workLink(giftBrief)
$('create').href=workLink(normalBrief)
$('giftAI').onclick=()=>{$('present').close();mode(true);dialog.showModal()}
$('giftManual').onclick=()=>{$('present').close();mode(true);startEditor()}
$('giftVisit').onclick=()=>{$('present').close();visit(myGift)}
$('create').onclick=e=>{
 if(mySlot!==null){e.preventDefault();visit(mySlot);return}
 mode(false);dialog.showModal()
}
$('join').onclick=()=>$('create').click()
$('ai').onclick=()=>dialog.showModal()
$('copyBrief').onclick=async()=>{
 try{
  await navigator.clipboard.writeText(promptText)
  $('copyBrief').textContent='Request copied'
 }catch{
  $('brief').hidden=false;$('brief').value=promptText;$('brief').select()
  $('copyBrief').textContent='Select and copy the request below'
 }
}
$('manual').onclick=()=>{dialog.close();if(!editing)startEditor()}
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close())
const previewKey=()=>giftMode?'virtualChristmasTree.present':'virtualChristmasTree.preview'
function sessionStorageSafe(key,value){
 try{if(value!==undefined)sessionStorage.setItem(key,value);return sessionStorage.getItem(key)}catch{return null}
}
function decodePreview(token){
 if(token.startsWith('/art/'))return readArt(token)
 return token.startsWith('/make/')?readStudio(token):parseGift(token,kinds,palette)
}
function latest(){return decodePreview(sessionStorageSafe(previewKey())||'')}
// Keep one unsent draft in this tab. Never store the pass, invite field or
// coordinator URL. A fresh visit or a different keepsake opens normally.
const draftKey='virtualChristmasTree.unsent.v1'
function rememberDraft(){
 if(!editing)return
 const design={...editing,name:$('name').value,story:$('story').value}
 if(!$('designTitle').hidden)design.title=$('designTitle').value
 sessionStorageSafe(draftKey,JSON.stringify({giftMode,previous,design}))
 if(!history.state?.editingTree)history.replaceState({editingTree:true},'')
}
$('fields').addEventListener('input',rememberDraft)
function restoreDraft(){
 if(!history.state?.editingTree||firstInvite!==null)return false
 let draft
 try{draft=JSON.parse(sessionStorageSafe(draftKey))}catch{return false}
 const d=draft?.design
 if(!d||typeof draft.giftMode!=='boolean'||typeof d.name!=='string'||typeof d.title!=='string'||typeof d.story!=='string'||
  d.name.length>22||d.title.length>24||d.story.length>116||!valid({...d,name:'Draft',title:'Draft',story:''}))return false
 mode(draft.giftMode)
 previous=draft.previous
 gettingOwner=true
 draftSlot=0
 compose(d)
 stopLoading()
 return true
}
function clearPreviewUrl(){
 if(history.state?.editingTree||/^\/(present|art|make)\//.test(location.pathname)||/^#(gift|pair|keepsake)=/.test(location.hash))history.replaceState(null,'','/')
}
$('latest').onclick=()=>{const d=latest();if(d)startEditor(d)}
function askForInvite(message=''){
 $('inviteURL').value=''
 $('inviteError').hidden=!message
 $('inviteError').textContent=message
 if(!$('inviteDialog').open)$('inviteDialog').showModal()
}
$('useInvite').onclick=()=>askForInvite()
$('inviteDialog').onclose=()=>{$('inviteURL').value=''}
$('inviteForm').onsubmit=e=>{
 e.preventDefault()
 const token=invitationToken($('inviteURL').value,location.origin)
 $('inviteURL').value=''
 redeem(token)
}
async function redeem(token){
 if(exchanging||busy)return
 if(!token){askForInvite('Paste the full coordinator link for this tree. A public gift link won’t work.');return}
 exchanging=true
 $('unlock').disabled=true
 $('unlock').textContent='Checking your link…'
 $('inviteError').hidden=true
 let issue=''
 try{
  const resp=await fetch('/api/tree',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({invite:token}),redirect:'error',signal:AbortSignal.timeout(10000)})
  const result=await resp.json()
  if(!resp.ok||result.coordinator!==true)issue=result.code==='INVITES_DISABLED'
   ?'Invitations are off. Ask the host to enable gifts on this tree.'
   :result.code==='INVALID_INVITE'?'This link is no longer valid. Ask the host for the latest one.':'Couldn’t check the link. Please try again.'
 }catch{issue='Couldn’t reach the tree. Check your connection and paste the link again.'}
 finally{
  exchanging=false
  $('unlock').disabled=false
  $('unlock').textContent='Unlock my present'
 }
 if(issue){askForInvite(issue);return}
 // An older request may still be carrying cookies from before redemption.
 if(loading)await loading
 $('inviteDialog').close()
 showPass=true
 await sync()
 if(offline)notify('The tree is reconnecting. Leave this tab open.')
}
async function openGift(){
 const tokenFromLink=firstInvite??takeInvite()
 firstInvite=null
 if(tokenFromLink!==null){await redeem(tokenFromLink);return}
 const hash=location.hash
 if(hash.startsWith('#keepsake=')){
  linkWanted=hash.slice(10)
  if(received)await sync()
  return
 }
 const asGift=location.pathname.startsWith('/present/')
 const token=/^#(pair|gift)=/.test(hash)?hash:asGift?location.pathname.slice(8):location.pathname
 if(!token.startsWith('/art/')&&!token.startsWith('/make/')&&!token.startsWith('#'))return
 mode(asGift)
 const design=decodePreview(token)
 dialog.close()
 if(!design){$('broken').showModal();stopLoading();return}
 sessionStorageSafe(previewKey(),token)
 $('latest').hidden=!latest()
 tray.close()
 startEditor(design)
 stopLoading()
}
$('broken').onclose=()=>clearPreviewUrl()
window.addEventListener('hashchange',openGift)
function stopLoading(){
 if(started)return
 started=true;litAt=performance.now()+130;invalidate()
 const loader=$('loading')
 if(reduced){loader.hidden=true;return}
 loader.classList.add('lit')
 setTimeout(()=>loader.hidden=true,575)
 if(!sessionStorageSafe('starSeen')){
  switcher.classList.add('hint')
  setTimeout(()=>switcher.classList.remove('hint'),6700)
  sessionStorageSafe('starSeen','1')
 }
}
bg.addEventListener('load',reflect)
if(bg.complete)reflect()
mode(false)
refresh();resize()
setTimeout(stopLoading,2100)
if(restoreDraft())visibility()
else openGift().finally(visibility)
