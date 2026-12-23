import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {modelFromArt} from './geometry.mjs'
import {decodeArt,readArt} from './lib/art.mjs'
import {size,capacity,expand} from './lib/pages.mjs'
import {createSculptor} from './sculpt.mjs'
import {validStyle,wardrobe,keys} from './lib/styles.mjs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=s=>document.getElementById(s),PI=Math.PI,tau=2*PI,{sin,cos,min,max,abs,pow}=Math
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),lerp=(a,b,f)=>a+(b-a)*f,vec=(x,y,z)=>new T.Vector3(x,y,z),color=c=>new T.Color(c)
let seed=44;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const canvas=$('scene'),scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.035,65)
let renderer
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){$('loading').textContent='This 3D scene needs WebGL 2. Try a browser with graphics acceleration enabled.';throw e}
const add=(p,m,x=0,y=0,z=0)=>{m.position.set(x,y,z);p.add(m);return m}, group=(p,...args)=>add(p,new T.Group(),...args)
const tree=group(scene),foliage=group(tree),lights=group(tree),ornaments=group(tree)
const sun=(c,intensity,x,y,z)=>add(scene,new T.DirectionalLight(c,intensity),x,y,z)
add(scene,new T.HemisphereLight(0xffebde,0xb16151,1.08))
sun(0xffd6a1,2.28,4,5,3.2);sun(0x6aa5ff,3.04,-4,2,-2);sun(0xff8c37,3.12,3,1,-2.3);sun(0xffefe4,.52,-3,1,4)
const bg=$('cabin'), backdrop=$('backdrop')
const env=new T.Texture(bg);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
function reflect(){env.needsUpdate=true;scene.environmentRotation.y=2.32;scene.environment=env;scene.environmentIntensity=.65}
if(bg.complete)reflect();else bg.onload=reflect
const materials=new Map(),base=(c,metal=.02,rough=.54)=>{
 if(c?.isMaterial)return c
 let k=[c,metal,rough].join(',')
 if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal}))
 return materials.get(k)
}
const cream=0xffeaca,white=0xfff6e7,red=0xce1621,berry=0x970e1c,teal=0x0a8983,blue=0x194278,navy=0x142039,ink=0x1d1020,orange=0xf06717,wood=0x5f2714
const gold=base(0xffb438,.73,.24),copper=base(0xb96629,.6,.31),dark=base(0x302124,.54,.29)
const bright=c=>new T.MeshBasicMaterial({color:c}),shine=bright(0xffee9c),hot=bright(0xfffcc9)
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
const stretch=1.164;foliage.scale.y=stretch;lights.scale.y=stretch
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
function sway(y){return .052*sin(y*1.8)+.47*pow(clamp((y-6)/1.4),2.45)}
const radius=y=>2.88-.382*y
cord(foliage,wood,Array.from({length:19},(_,i)=>[sway(i*.4),i*.4,0]),.12)
for(let j=0;j<12;j++){
 let y=.68+j*.483,R=radius(y),count=Math.round(5+R*4.8)
 for(let k=0;k<count;k++){
 let a=k*tau/count+j*2.4+rand()*.18,h=y+rand()*.43,L=R*(.91+rand()*.135),lift=.052+rand()*.166,fat=min(1,R*.83+.21)
 if(j>=11){h-=.19;L*=.88}
 let col=color([0x0f574d,0x136354,0x096052,0x186855,0x0d5c48,0x1a6e53][Math.floor(rand()*6)])
 const curve=t=>{let r=L*t, yy=h+fat*(1.32*pow(max(0,1-t),1.18)+lift*t**5-.06*sin(PI*t))
 return vec(sway(yy)+sin(a)*r,yy,cos(a)*r)}
 leaf(curve,.41*fat,.212*fat,col,a,12,10)
 for(let v=0;v<4;v++)for(let sign of [-1,1]){
 let start=.1+v*.174+rand()*.037,span=.489-v*.035,reach=(.36-.043*v)*fat,turn=sign*(.4+.18*rand()),off=.18*rand()+.14
 leaf(t=>{let pt=curve(start+span*t);pt.y+=fat*(off-.13*sin(PI*t)-.207*t);return pt.addScaledVector(vec(cos(a),0,-sin(a)),sign*reach*t)},.155*fat,.112*fat,col.clone().multiplyScalar(.94+rand()*.43),a+turn,7,7)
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
cord(foliage,0x126047,[[sway(6.89),6.89,0],[sway(7.07),7.07,0],[sway(7.36),7.36,0]],.064)
const tip=group(tree,sway(7.33),7.34*stretch,0),starMat=base(0xffbc32,.47,.27)
starMat.emissive.setHex(0xf7770a);starMat.emissiveIntensity=.84
star(tip,starMat,0,0,0,.35);star(tip,shine,0,0,.065,.234);star(tip,shine,0,0,-.059,.234)
glow(tip,0,0,.11,2.1);glow(tip,0,0,-.11,2.1)
const bulbs=[],strand=group(tree),wire=[],lampCount=131
for(let i=0;i<=lampCount;i++){
 let t=i/lampCount,a=t*tau*4.75+.5,y=.96+5.9*t+.093*sin(3*a+1),r=radius(y)+.139
 const pt=[sway(y)+sin(a)*r,y,r*cos(a)];wire.push(pt)
 ball(strand,hot,...pt,.04,.05,.04);bulbs.push(glow(lights,...pt,.44+rand()*.23,0xff981b))
}
cord(strand,gold,wire,.009,500);compact(strand);strand.scale.y=stretch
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
// The next twenty-one keepsakes fill the tree to its event size.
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
const bonus=[
 ['headphones','On Repeat','Asha','I made a playlist for every exam. I still know my physics formulas by the chorus.'],
 ['pizza','Last Slice','Omar','I order a pizza for our study group and save a slice for whoever closes the lab.'],
 ['pencil','Margin Notes','Isa','I draw tiny cartoons in the margins of every lecture. My friends ask for them after class.'],
 ['berry','Berry Season','Lina','I planted strawberries on my balcony. This summer I grew exactly three and gave two away.'],
 ['suitcase','A Long Weekend','Ira','I keep a bag packed for the next cheap bus ticket. My favorite trips start on a Thursday.'],
 ['heart','Small Kindness','Jo','When I moved here, a stranger helped me carry my suitcase up five flights. I look out for new arrivals now.'],
 ['sun','First Light','Dani','My favorite seat on campus catches the sunrise. There’s room for two.'],
 ['whale','Whale Song','Jun','I used a recording of a humpback whale in my first piece of music. It sings the bass part.'],
 ['cake','Birthday Club','Nia','I started baking in the shared kitchen so nobody on our floor would miss a birthday cake.'],
 ['console','Player Two','Ravi','I build tiny games with my younger brother. He always gives himself the best power-ups.'],
 ['telescope','Clear Skies','Mae','Every time I see Jupiter through a telescope I call somebody over to look.'],
 ['flower','Pressed Petals','Ella','I press one flower in my journal every time I move somewhere new.'],
 ['vinyl','Side B','Luis','I rescue scratched records from the market. My favorite song skips in exactly the right spot.'],
 ['brush','Paint Water','Mina','My first mural still lives on the wall of our student café. I hid a cat in the clouds.'],
 ['bee','Pollinator','Bea','I planted herbs outside the lab. A very small bee visits at lunch every day.'],
 ['coffee','Long Black','Ahmed','I learned my first words of Italian from the barista next to my library.'],
 ['medal','The Final Lap','Liv','I came last in my first race. Three friends ran the final stretch with me.'],
 ['drum','Sound Check','Ben','I made a drum kit out of boxes before I got my first real one. My neighbors remember both.'],
 ['chess','Your Move','Mei','My grandfather and I have played the same chess game by post since September.'],
 ['guitar','Three Chords','Sid','I know three chords and somehow that’s enough for most nights around the fire.'],
 ['robot','Little Helper','Alex','I built a robot to water my plants. It has a name, a raincoat and a terrible sense of timing.']
]

const entries=[
 [astro,-16,4.35,.65,'The Space Cadet','Noor','I brought my telescope to the hostel roof one night. Now we have a little astronomy club.'],
 [moon,39,4.8,.63,'After Midnight','Anika','My best ideas arrive at 2 a.m. I’m still trying to work out what I meant by “a calendar for plants.”'],
 [plane,20,5.69,.66,'Paper Pilot','Arjun','My notebooks are full of wings. Last spring one of my gliders made it all the way across the quad.'],
 [cottage,-45,5.46,.58,'The Tiny Studio','Sam','My desk has room for a laptop and a jar of paintbrushes. Every world I build starts there.'],
 [photo,-47,3.63,.65,'The Candid Camera','Zoya','I take a photo at the end of every hackathon. My favorites are the ones where we’re asleep.'],
 [mug,-26,1.78,.617,'Cocoa for Two','Leo','I make two mugs before a late study session. Someone always wanders in looking for company.'],
 [book,-4,2.71,.64,'One More Page','Mira','I run the campus book club. I’ve fallen asleep on every book we’ve picked so far.'],
 [train,21,1.65,.69,'The Last Train','Ari','I learned to code on the train to school. I still like the sound of the tracks when I’m stuck.'],
 [p=>critter(p,0),48,3.66,.635,'Fox in the Stacks','Priya','I came for a quiet library corner. I stayed for the little fox that naps outside the window.'],
 [balloon,61,2.1,.59,'A Wider View','Kai','I moved three time zones away for school. Sunday dinner with my family is now a video call over breakfast.'],
 [rocket,101,4.62,.59,'First Launch','Dev','My first app had exactly one user. Thanks, Mum, for filing all fourteen bug reports.'],
 [snowman,132,3.25,.65,'First Snow','Tara','I set an alarm for the first snowfall of the year. All my flatmates came outside in their slippers.'],
 [saturn,160,5.17,.66,'The Ring Maker','Lin','My first simulation had two planets. One immediately flew away. Now I have a whole solar system.'],
 [mushroom,181,2.38,.66,'Under the Pines','Ren','I photograph every mushroom I see on my way to class. It’s a long walk in autumn.'],
 [p=>critter(p,1),211,4.02,.64,'Polar Plunge','Isha','I joined the swimming club for the hot chocolate afterwards. I’ve grown quite fond of the water, too.'],
 [p=>gift(p,teal),246,2.17,.68,'The Secret Santa','Ada','I wrap tiny presents in the Sunday crossword and leave them on my friends’ desks.'],
 [bell,258,5.12,.62,'A Little Chime','Jules','I collect sounds on my phone. The bell above the campus café door made it into my first song.'],
 [p=>critter(p,2),281,2.8,.64,'Study Buddy','Max','My cat walks across my keyboard every morning. Sometimes he even fixes a typo.']
]
const kinds=['Astronaut','Moon','Biplane','Cottage','Camera','Mug','Book','Train','Fox','Balloon','Rocket','Snowman','Saturn','Mushroom','Penguin','Gift','Bell','Cat',...bonus.map(([kind])=>kind[0].toUpperCase()+kind.slice(1))]
for(let [kind,title,owner,story] of bonus)entries.push([p=>extra(p,kind),0,0,.61,title,owner,story])
const palette=['#c32b36','#ea8626','#187c70','#456bb5','#8545ae','#d77494']
const storageKey='littleTree.myDesign.v1'
let mine=null,legacy=null
function valid(d){
 if(!d||typeof d!=='object'||typeof d.name!=='string'||!d.name.trim()||d.name.length>22||typeof d.title!=='string'||!d.title.trim()||d.title.length>24||typeof d.story!=='string'||!d.story.trim()||d.story.length>116)return false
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
// Six staggered rows. The row nearest the floor has ten spots.
const spots=[]
for(const [count,offset,h] of [[4,-14,5.92],[5,19,5.05],[6,-10,4.15],[7,16,3.27],[8,-7,2.32],[10,11,1.32]]){
 for(let i=0;i<count;i++)spots.push([offset+360*i/count,h+.09*sin(i*2.32+count)])
}
const order=[0,18,12,3,1,10,16,11,2,4,8,32,9,14,28,6,22,13,24,26,27,5,7,20,36,38,34,37,23,17,25,35,30,31,33,19,29,21,15]
const items=[]
function place(index,personal,revision){
 if(index===39&&!personal)personal={name:'Robin',title:'Late Night DJ',story:'My best playlists always start after the last train home.',shape:18,side:30,tint:palette[3]}
 const sample=entries[order[index]], [deg,h]=spots[index]
 let [fn,,,size,title,owner,story]=personal?[p=>personalized(p,personal),0,0,.63,personal.title,personal.name,personal.story]:sample
 const type=personal?personal.shape:order[index]
 size*=personal?.style ? .83 : .78
 const a=deg*PI/180,r=radius(h)+.343,x=sway(h)+r*sin(a),z=r*cos(a)
 let root=group(ornaments,x,h*stretch,z);root.rotation.y=a
 let body=group(root);body.scale.setScalar(size)
 let obj=group(body);fn(obj)
 obj.updateWorldMatrix(true,true)
 let bounds=new T.Box3().setFromObject(obj,true),top=(bounds.max.y-h*stretch)/size
 if(!personal?.art&&!personal?.parts&&!personal?.style&&personal?.side===undefined){
 top=({2:.247,5:.384,6:.394,7:.397,8:.544,10:.53,12:.405,15:.425,17:.544,19:.422,20:.467,23:.357,24:.488,25:.265,28:.25,32:.287,31:.462,34:.229,35:.3,37:.237})[type]??top
 if(type===34)rod(body,gold,[0,.235,0],[0,.118,0],.025)
 if(type===31||type===20||type===37)rod(body,gold,[0,top-.042,0],[.145,top-.096,0],.021)
 if(type===7)rod(body,gold,[0,.36,0],[-.061,.148,0],.022)
 }else{
 let b=group(body);rod(b,gold,[0,.02,-.05],[0,top,-.05],.016)
 }
 cyl(body,gold,0,top-.02,0,.067,.134,.102)
 ring(body,gold,0,top+.095,0,.072,.017)
 cord(body,gold,[[0,top+.171,0],[0,top+.33,-.02],[0,top+.553,-.47],[0,top+.64,-1.74]],.012)
 compact(body)
 // A short sprig finishes each hanging point.
 let sprig=group(root,0,size*(top+.457),-.13)
 cord(sprig,0x174335,[[0,.012,.08],[.02,.07,-.23],[0,.11,-.56],[0,.26,-1.04]],.028,10)
 for(let j=0;j<8;j++){
 let side=j%2?1:-1, yy=.016+j*.015
 let needle=ball(sprig,j%3===0?0x1d6847:0x105240,side*.061,yy,-.086*j,.045,.041,.176)
 needle.rotation.y=side*.46;needle.rotation.x=.42
 }
 compact(sprig)
 const item={revision,root,body,a,r,h:h*stretch,size,title,owner,story,point:vec(),id:index}
 items[index]=item
}
order.forEach((_,i)=>place(i))
place(39)
function replaceSlot(id,design,revision){
 const old=items[id]
 old.root.removeFromParent()
 old.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material.userData.unique)o.material.dispose()}})
 place(id,design,revision)
}
const decor=group(tree)
for(let i=0;i<15;i++){
 const a=i*2.4+.43,y=1.11+(i%6)*.925+(rand()-.5)*.29,r=radius(y)+.147
 let x=sin(a)*r,z=cos(a)*r
 if(items.some(t=>t.root.position.distanceTo(vec(x,y*stretch,z))<.75))continue
 const sub=group(decor,x,y*stretch,z);sub.rotation.y=a
 let rad=.112+rand()*.075
 ball(sub,i%3===1?gold:base(i%3?0xb80e20:0xeb2415,.38,.22),0,0,0,rad)
 cyl(sub,gold,0,rad,0,.052,.066)
 rod(sub,gold,[0,rad,0],[0,rad+.278,-.61],.008)
 star(sub,cream,0,0,rad,.052)
}
compact(decor)
const parcels=group(scene)
for(let [x,z,s,c,b,a] of [[-1.35,1.25,.88,berry,gold,.18],[-.54,1.88,.55,cream,red,-.27],[.39,1.68,.73,teal,gold,.13],[1.35,1.21,.94,red,gold,-.12],[1.96,.76,.47,cream,berry,-.3]]){
 let pack=group(parcels,x,s*.32,z*.79);pack.rotation.y=a;pack.scale.set(s,s*.866,s);gift(pack,c,b)
 shade(scene,x,.018,z*.79,s*1.77,s*1.58,.9)
}
compact(parcels)
let width,height,homeDist,homeY,portrait,selected=-1,rot=0,zoom=0,focusY=4.35,dist=1.89,reach=1.65,ang=0,pose=null,velocity=0,grab=null,swing=0
let cursor=0,goal=0,speed=0,editing=null,now=0,lastFrame=0,dirty=true
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const wrap=a=>Math.atan2(sin(a),cos(a)),extent=2*Math.tan(camera.fov*PI/360)
const index=i=>(i%items.length+items.length)%items.length
const pageWidth=()=>portrait?width:$('reader').offsetWidth
function resize(){
 width=canvas.clientWidth;height=canvas.clientHeight;portrait=width/height<=.94
 let h=portrait?max(13.17,5.96*height/width):11.75
 homeDist=h/extent;homeY=(portrait?.283:.291)*h
 const pixelScale=min(window.devicePixelRatio||1,1.65,Math.sqrt(2200000/width/height))
 renderer.setPixelRatio(pixelScale);renderer.setSize(width,height,false)
 camera.aspect=width/height;camera.updateProjectionMatrix()
 if(selected>=0&&!pose)frameAt(cursor)
 dirty=true
}
function nearDistance(it){
 if((editing?.style||editing?.art)&&portrait)return it.size*max(3.38,1.68/camera.aspect,1.48*height/max(height-$('maker').offsetHeight,1))/extent
 let frac=portrait?(editing?max(4.7,height/max(height-$('maker').offsetHeight,1)*1.45):4.35):2.47
 return it.size*max(frac,(portrait?2.24:1.74)/camera.aspect)/extent
}
const cards=Array.from({length:3},()=>{
 const node=document.createElement('article')
 node.innerHTML='<small></small><h1></h1><p></p>'
 $('pages').append(node)
 return node
})
function stories(c){
 if(editing||selected<0)return
 const i=Math.round(c),active=index(i)
 for(let j=i-1;j<=i+1;j++){
 const el=cards[(j%3+3)%3],it=items[index(j)]
 if(el.item!==it){
 el.item=it;el.children[0].textContent=it.owner+(it.revision?'':' · Example')
 el.children[1].textContent=it.title;el.children[2].textContent=it.story
 }
 el.setAttribute('aria-hidden',String(j!==i))
 el.style.transform='translate3d('+((j-c)*100)+'%,0,0)'
 el.style.opacity=String(clamp(1-abs(j-c)*1.28))
 }
 $('number').textContent=String(active+1).padStart(2,'0')
 $('total').textContent=items.length
 $('meter').style.width=(active+1)*100/items.length+'%'
 $('edit').hidden=page*size+active!==mySlot
}
function frameAt(c){
 const i=Math.floor(c),u=c-i,a=items[index(i)],b=items[index(i+1)]
 rot=-a.a-wrap(b.a-a.a)*u
 focusY=lerp(a.h,b.h,u);reach=lerp(a.r,b.r,u)
 dist=lerp(nearDistance(a),nearDistance(b),u)+sin(PI*u)*min(2.1,.28+abs(b.h-a.h)*.34)
 zoom=1;ang=0;stories(c);dirty=true
}
function navigate(id){
 grab=null;velocity=0;hover(-1);speed=0
 const from=selected
 selected=id;document.body.classList.toggle('focused',id>=0)
 const it=items[id]
 goal=cursor=id
 stories(id)
 const turn=it?wrap(-it.a-rot):0
 pose={time:performance.now(),duration:reduced?0:it&&from>=0?460:540,startRot:rot,turn,fromZoom:zoom,startY:focusY,startD:dist,startR:reach,startAng:ang,lift:it&&from>=0?min(2.8,.4+abs(turn)*.7+abs(it.h-focusY)*.25):0}
 dirty=true
}
function settle(to,v=0){
 pose=null;goal=to;selected=index(to);speed=v
 if(reduced){cursor=goal;speed=0}
 frameAt(cursor)
}
function step(d){
 if(editing)return
 if(selected<0){
 const first=abs(wrap(rot))<.14?(d>0?0:items.length-1):items.reduce((a,b)=>abs(wrap(rot+a.a))<abs(wrap(rot+b.a))?a:b).id
 navigate(first);return
 }
 grab=null;settle(goal+d,speed)
}
function home(){if(editing)endEdit();else if(selected>=0)navigate(-1)}
function advance(t){
 requestAnimationFrame(advance)
 if(!dirty&&!pose&&cursor===goal&&abs(velocity)<.005&&abs(swing)<.001&&(reduced||t-lastFrame<66))return
 const dt=clamp((t-lastFrame)/1000,0,.05)
 lastFrame=now=t
 if(pose){
 const p=pose,it=items[selected],u=p.duration?clamp((t-p.time)/p.duration):1
 const k=u*u*(3-2*u),arc=sin(PI*k)
 rot=p.startRot+p.turn*k;zoom=lerp(p.fromZoom,it?1:0,k)
 focusY=lerp(p.startY,it?it.h:p.startY,k)+arc*.095
 dist=lerp(p.startD,it?nearDistance(it):p.startD,k)+p.lift*arc
 reach=lerp(p.startR,it?it.r:p.startR,k);ang=p.startAng*(1-k)+arc*Math.sign(p.turn)*.13
 if(u===1){pose=null;rot=wrap(rot)}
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
 draw();dirty=false
}
function draw(){
 const f=zoom, closeZ=reach+dist
 tree.rotation.y=rot
 const push=1-(1-f)**1.7
 const heightOffset=portrait?(editing?$("maker").offsetHeight/height*.5:.16):0
 const targetY=lerp(homeY,focusY,push),z=lerp(homeDist,closeZ,f)
 camera.position.set(ang*dist*f,targetY+lerp(.42,.072,f),z)
 camera.lookAt(0,targetY,reach*f)
 const shift=(editing?.style||editing?.art)?height*sway(focusY/stretch)*cos(rot)/(dist*extent):0
 camera.setViewOffset(width,height,(width*(portrait?0:.174)+shift)*f,height*f*heightOffset,width,height)
 hot.opacity=1-.74*f;hot.transparent=true

 camera.updateMatrixWorld()
 for(let it of items){
 let yaw=wrap(rot+it.a)
 it.root.visible=cos(yaw)>-.19||it.id===selected
 it.body.rotation.y=-.91*sin(yaw)+(editing?.art&&it.id===draftSlot?Number($('spin').value)*PI/180:0)
 it.body.rotation.z=swing+.026*sin(it.id*41)
 }
 tip.rotation.y=-rot+.22;tip.rotation.z=-.15
 for(let [i,l] of bulbs.entries())l.material.opacity=(.94+(reduced?0:.19*sin(now*.0026+i*5)))*(1-.47*f)
 backdrop.style.transform='translate('+(-ang*5)+'%,'+(focusY-3.5)*f*2+'%) scale('+(1+f*.28)+')'
 bg.style.filter='blur('+(1.2+f*11)+'px)'
 $('dof').style.opacity=String(f*.98)
 renderer.render(scene,camera)
}

const ray=new T.Raycaster(),pointer=new T.Vector2()
function pick(x,y){
 if(selected!==-1||zoom>.12)return -1
 const r=canvas.getBoundingClientRect()
 pointer.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height)
 ray.setFromCamera(pointer,camera)
 let winner=-1,best=Infinity
 for(let it of items){
 it.root.getWorldPosition(it.point)
 if(!it.root.visible||it.point.z<-.37)continue
 let d=ray.ray.distanceToPoint(it.point),limit=max(it.size*.602,homeDist*extent*22/height)
 if(d<limit&&d<best){winner=it.id;best=d}
 }
 return winner
}
function hover(id){
 $('label').hidden=id<0
 canvas.style.cursor=id>=0?'pointer':grab?'grabbing':'grab'
 if(id<0)return
 let it=items[id],point=it.point.clone().project(camera)
 $('label').textContent=it.title;$('label').style.left=clamp((point.x+1)*width/2,89,width-89)+'px'
 $('label').style.top=((1-point.y)*height*.5-height/23-9)+'px'
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||editing)return
 canvas.setPointerCapture(e.pointerId);velocity=0
 grab={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,stamp:e.timeStamp,start:e.timeStamp,drag:false,v:0,origin:cursor,turn:rot,span:pageWidth()}
}
canvas.onpointermove=e=>{
 if(!grab){if(e.pointerType==='mouse')hover(pick(e.clientX,e.clientY));return}
 const g=grab
 if(g.id!==e.pointerId)return
 const x=e.clientX-g.x,y=e.clientY-g.y
 if(!g.drag&&Math.hypot(x,y)<3)return
 if(!g.drag){g.drag=true;g.vertical=abs(y)>abs(x)*1.3;hover(-1)}
 if(g.vertical)return
 const elapsed=max(6,e.timeStamp-g.stamp)
 g.v=lerp(g.v,(e.clientX-g.last)/elapsed,1-Math.exp(-elapsed/19))
 g.last=e.clientX;g.stamp=e.timeStamp
 pose=null
 if(selected<0){
 rot=g.turn+x*3.35/min(width,height);zoom=0
 }else{
 cursor=g.origin-x/g.span;speed=0;frameAt(cursor)
 }
 dirty=true
}
function release(e,cancel=false){
 const g=grab
 if(!g||e.pointerId!==g.id)return
 grab=null
 const x=e.clientX-g.x,y=e.clientY-g.y,v=e.timeStamp-g.stamp>90?0:g.v
 if(!g.drag){
 if(!cancel&&selected<0){const id=pick(e.clientX,e.clientY);if(id>=0)navigate(id)}
 return
 }
 if(g.vertical){
 if(!cancel&&selected>=0&&y>65)home()
 return
 }
 if(selected>=0){
 const start=Math.round(g.origin),dx=-x/g.span,flick=abs(v)>.38&&abs(x)>9
 let dest=Math.round(cursor)
 if(!cancel&&abs(cursor-start)<.64)dest=start+(flick?-Math.sign(v):abs(dx)>.21?Math.sign(dx):0)
 settle(dest,cancel?0:clamp(-v*1000/g.span,-5,5))
 }else if(!cancel){
 if(e.pointerType!=='mouse'&&e.timeStamp-g.start<390&&abs(x)>32&&abs(x)>abs(y)){
 // Carry the gesture forward to the ornament rotating into view.
 const predict=rot+Math.sign(x)*.135
 navigate(items.reduce((a,b)=>abs(wrap(predict+a.a))<abs(wrap(predict+b.a))?a:b).id)
 }else velocity=reduced?0:clamp(v*3350/min(width,height),-4,4)
 }
 dirty=true
}
canvas.onpointerup=e=>release(e)
canvas.onpointercancel=canvas.onlostpointercapture=e=>release(e,true)
canvas.onpointerleave=()=>hover(-1)
let wheelLast=0,travel=0,wheelDir=0,wheelPeak=0
canvas.addEventListener('wheel',e=>{
 if(editing||e.ctrlKey)return
 e.preventDefault()
 const d=(abs(e.deltaX)>abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?32:1),t=performance.now()
 if(t-wheelLast>115||wheelDir!==Math.sign(d)||abs(d)>wheelPeak*2.5){travel=0;wheelPeak=0}
 wheelDir=Math.sign(d);wheelPeak=max(abs(d),wheelPeak*.85);wheelLast=t
 if(travel<18&&(travel+=abs(d))>=18)step(wheelDir)
},{passive:false})
window.addEventListener('resize',resize)
document.onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return
 if(e.key==='Escape'){home();return}
 if(editing||e.repeat)return
 if(e.key==='ArrowLeft')step(-1)
 if(e.key==='ArrowRight')step(1)
}
$('prev').onclick=()=>step(-1);$('next').onclick=$('browse').onclick=()=>step(1)
$('home').onclick=home
function library(){
 $('search').value='';listPeople();$('library').showModal()
}
function listPeople(){
 const q=$('search').value.toLowerCase().trim()
 const choices=shared.map(row=>({id:row.slot,owner:row.design.name,title:row.design.title,revision:row.revision}))
 .concat(items.filter(it=>!it.revision).map(it=>({...it,id:it.id+page*size}))).filter(t=>(t.owner+' '+t.title).toLowerCase().includes(q)).sort((a,b)=>Number(!!b.revision)-Number(!!a.revision)||a.owner.localeCompare(b.owner))
 $('people').replaceChildren()
 for(const item of choices){
  const btn=document.createElement('button'),a=document.createElement('b'),b=document.createElement('span')
  a.textContent=item.owner;b.textContent=item.title+(item.revision?'':' · Example');btn.append(a,b)
  btn.onclick=()=>{$('library').close();visit(item.id)};$('people').append(btn)
 }
 if(!choices.length)$('people').textContent='No match. Try another name.'
}
$('search').oninput=listPeople;$('find').onclick=library
let busy=false,loading=null,seq=0,shared=[],mySlot=null,draftSlot=0,received=false
let previous=null,offline=false,gettingOwner=false
const recordAt=i=>shared.find(r=>r.slot===i)
let page=0,version=0,pulse=null
const pageCount=()=>max(1,...shared.map(r=>1+Math.floor(r.slot/size)))
const openPlace=()=>mySlot!==null?mySlot%size:max(0,items.findIndex(it=>!recordAt(page*size+it.id)))
function paintPage(){
 for(let i=0;i<items.length;i++){
  if(editing&&i===draftSlot)continue
  const row=recordAt(page*size+i)
  if(items[i].revision!==row?.revision)replaceSlot(i,row?.design,row?.revision)
 }
 dirty=true
}
function setPage(n){
 page=(n+pageCount())%pageCount()
 paintPage();refresh()
}
function visit(slot){
 if(slot==null){navigate(-1);return}
 setPage(Math.floor(slot/size));navigate(slot%size)
}
$('older').onclick=()=>setPage(page-1)
$('newer').onclick=()=>setPage(page+1)
function refresh(){
 $('count').textContent=offline?'Offline · examples available':received?shared.length+' shared':'Connecting…'
 $('pageNav').hidden=pageCount()===1
 $('swipeHint').hidden=pageCount()>1
 $('currentPage').textContent='Page '+(page+1)+' of '+pageCount()
 $('add').ariaLabel=$('add').title=mine?'My ornament':'Design by hand'
 $('remove').hidden=mySlot===null
 $('hang').disabled=busy||!received||offline||(mySlot===null&&shared.length>=capacity)
 $('hang').textContent=busy?'Saving…':offline?'Connecting to tree…':!received?'Checking tree…':mySlot!==null?'Update public ornament':shared.length>=capacity?'Tree full':'Hang on public tree'
}
function showCommunity(data){
 data.records=expand(shared,data)
 if(!Array.isArray(data.records)||data.records.some(r=>!valid(r.design)||!Number.isInteger(r.slot)||r.slot<0||r.slot>=capacity))throw Error('Invalid tree')
 shared=data.records
 mySlot=data.mine
 const owned=recordAt(mySlot)
 mine=owned?.design??legacy
 version=data.version||0;pulse=data.pulse||null
 if(!received&&!editing)page=owned?Math.floor(mySlot/size):pageCount()-1
 if(!editing&&page>=pageCount())page=pageCount()-1
 paintPage()
 if(gettingOwner){previous=owned?.revision??null;gettingOwner=false}
 received=true;offline=false
 refresh()
 if(selected>=0)stories(cursor)
 if($('library').open)listPeople()
 dirty=true
}
async function sync(poll=false){
 if(loading)return loading
 if(busy||(editing&&!gettingOwner)||document.hidden)return
 const request=++seq
 loading=(async()=>{
 try{
  if(poll&&received&&pulse&&!offline){
   const check=await fetch('/api/tree?pulse=1',{signal:AbortSignal.timeout(10000)})
   if(check.ok&&(await check.json()).version===pulse)return
  }
  const r=await fetch('/api/tree'+(version?'?after='+version:''),{cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error()
  const data=await r.json()
  if(request!==seq||(editing&&!gettingOwner)||busy)return
  const fresh=data.records.find(r=>!shared.some(s=>s.revision===r.revision))
  const wasReady=received
  const newOwn=data.mine!==null&&data.mine!==mySlot
  showCommunity(data)
  if(wasReady&&fresh&&!editing){
   if(newOwn&&dialog.open){dialog.close();visit(mySlot)}
   else if(selected<0)notify(fresh.design.name+' shared an ornament')
  }
 }catch{if(request===seq){offline=true;version=0;refresh()}}
 finally{loading=null}
 })()
 return loading
}
async function startEditor(data){
 if(busy)return
 // A linked design is local. Never wait for the community API to paint it.
 if(data&&!editing){
  draftSlot=Math.max(0,openPlace())
  previous=recordAt(mySlot)?.revision??null
  gettingOwner=!received||offline
  compose(data)
  if(gettingOwner)sync()
  return
 }
 if(!received||offline)await sync()
 if(!received||offline){notify('Couldn’t load the shared tree. Please retry.');return}
 if(editing){compose(data??mine);return}
 const spot=openPlace()
 if(mySlot===null&&shared.length>=capacity){notify('All 40 places are taken.');return}
 draftSlot=spot
 previous=recordAt(mySlot)?.revision??null
 compose(data??mine)
}
function endEdit(){
 if(busy)return
 clearPreviewUrl();gettingOwner=false
 editing=null;document.body.classList.remove('making')
 const row=recordAt(page*size+draftSlot)
 replaceSlot(draftSlot,row?.design,row?.revision)
 refresh();navigate(-1);sync()
}
async function save(action){
 if(busy||!editing)return
 busy=true;seq++;refresh()
 $('maker').inert=true
 try{
  const r=await fetch('/api/tree'+(version?'?after='+version:''),{method:action,headers:{'Content-Type':'application/json'},body:JSON.stringify({public:true,previous,design:action==='POST'?editing:undefined}),signal:AbortSignal.timeout(35000)})
  const result=await r.json()
  if(!r.ok){notify(result.error||'Couldn’t save. Try again.');return}
  clearPreviewUrl()
  editing=null
  document.body.classList.remove('making')
  legacy=null
  try{localStorage.removeItem(storageKey)}catch{}
  showCommunity(result)
  visit(mySlot)
  notify(action==='POST'?'Visible to everyone on the tree':'Removed from the shared tree')
  try{localStorage.setItem('tree.changed',String(Date.now()))}catch{}
 }catch{notify('Save unconfirmed. Check your connection and try again.')}
 finally{busy=false;$('maker').inert=false;refresh()}
}
$('remove').onclick=()=>$('confirmRemove').showModal()
$('acceptRemove').onclick=()=>{$('confirmRemove').close();save('DELETE')}
window.addEventListener('storage',e=>{if(e.key==='tree.changed')sync()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
window.addEventListener('online',()=>sync())
window.addEventListener('focus',()=>sync())
setInterval(()=>sync(true),12000+Math.random()*1800)
kinds.forEach((name,i)=>$('shape').add(new Option(name,i)))
palette.forEach((c,i)=>{
 const button=document.createElement('button');button.type='button'
 button.setAttribute('aria-label',['Cherry','Tangerine','Spruce','Ocean','Plum','Rose'][i])
 button.style.setProperty('--tint',c);button.append(document.createElement('span'))
 button.onclick=()=>{editing.tint=c;preview()}
 $('colors').append(button)
})
function preview(){
 for(let [i,button] of [...$('colors').children].entries())button.setAttribute('aria-pressed',String(palette[i]===editing.tint))
 replaceSlot(draftSlot,editing,"preview")
 if(!pose&&selected===draftSlot)frameAt(draftSlot)
 dirty=true
}
function compose(data=mine){
 $('name').setCustomValidity('')
 editing=data?{...data}:{shape:0,tint:palette[0],story:'',name:'',title:kinds[0]}
 document.body.classList.add('making')
 $('makerTitle').textContent=editing.art||editing.style||editing.parts||editing.side!==undefined?'Made for you':mine?'My ornament':'Make yours'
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
 $('designTitle').hidden=!editing.art&&!editing.parts&&!editing.style&&editing.side===undefined
 $('custom').hidden=!!editing.art||(!editing.parts&&!editing.style)
 $('download').hidden=!editing.art
 $('shape').value=editing.shape??0
 $('name').value=editing.name;$('story').value=editing.story;$('designTitle').value=editing.title
 refresh()
 preview();navigate(draftSlot)
}
for(const key of keys){
 const sel=document.createElement('select')
 sel.id='style-'+key;sel.setAttribute('aria-label',key)
 for(const x of wardrobe[key])sel.add(new Option(x[0].toUpperCase()+x.slice(1),x))
 sel.onchange=()=>{editing.style={...editing.style,[key]:sel.value};preview()}
 $('styleGrid').append(sel)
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
$('spin').oninput=()=>dirty=true
$('studio').onclick=()=>compose({name:$('name').value,story:$('story').value,title:'Night Pilot',style:{character:'robot',keepsake:'planet',palette:'midnight',headwear:'space',emblem:'comet'}})
$('shape').onchange=()=>{
 editing.shape=Number($('shape').value);editing.title=kinds[editing.shape]+(editing.side!==undefined?' & '+kinds[editing.side]:'');$('designTitle').value=editing.title;preview()
}
$('shuffle').onclick=()=>{
 $('shape').selectedIndex=(editing.shape+1+Math.floor(Math.random()*(kinds.length-1)))%kinds.length
 editing.tint=palette[Math.floor(Math.random()*palette.length)]
 $('shape').onchange()
}
$('custom').onclick=()=>compose({name:$('name').value,title:kinds[0],shape:0,tint:palette[0],story:$('story').value})
$('add').onclick=$('edit').onclick=()=>startEditor()
$('cancel').onclick=()=>endEdit()
$('name').oninput=()=>$('name').setCustomValidity('')
$('maker').onsubmit=e=>{
 e.preventDefault()
 editing.name=$('name').value.trim()
 if(!editing.name){$('name').setCustomValidity('Add your name');$('name').reportValidity();return}
 editing.story=$('story').value.trim()||'A little piece of my Christmas, here on the tree.'
 if(!$('designTitle').hidden)editing.title=$('designTitle').value.trim()||editing.title
 if(valid(editing))save('POST')
 else notify('Check the design and try again.')
}
let noticeTimer
function notify(t){clearTimeout(noticeTimer);$('notice').textContent=t;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,3100)}
import {parseGift,requestFor,workLink,readStudio} from './gift.mjs'
const dialog=$('connect')
const promptText=requestFor(location.origin,kinds)
for(const id of ['create','ai']){
 $(id).href=workLink(promptText)
 $(id).onclick=()=>dialog.showModal()
}
$('retry').href=workLink(promptText)
$('copyBrief').onclick=async()=>{
 try{
  await navigator.clipboard.writeText(promptText)
  $('copyBrief').textContent='Request copied'
 }catch{
  $('brief').hidden=false;$('brief').value=promptText;$('brief').select()
  $('copyBrief').textContent='Select and copy the request below'
 }
}
$('fallback').href=workLink(requestFor(location.origin,kinds,true))
$('manual').onclick=()=>{dialog.close();if(!editing)startEditor()}
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close())
const previewKey='virtualChristmasTree.preview'
function decodePreview(token){
 if(token.startsWith('/art/'))return readArt(token)
 return token.startsWith('/make/')?readStudio(token):parseGift(token,kinds,palette)
}
function latest(){
 try{return decodePreview(sessionStorage.getItem(previewKey)||'')}catch{return null}
}
function clearPreviewUrl(){
 if(location.pathname.startsWith('/art/')||location.pathname.startsWith('/make/')||/^#(gift|pair)=/.test(location.hash))history.replaceState(null,'','/')
}
$('latest').onclick=()=>{const d=latest();if(d)startEditor(d)}
function openGift(){
 const token=/^#(pair|gift)=/.test(location.hash)?location.hash:location.pathname
 if(!token.startsWith('/art/')&&!token.startsWith('/make/')&&!token.startsWith('#'))return
 const design=decodePreview(token)
 dialog.close()
 if(!design){$('broken').showModal();return}
 try{sessionStorage.setItem(previewKey,token)}catch{}
 $('latest').hidden=!latest()
 $('library').close()
 startEditor(design)
}
$('repair').href=workLink(promptText)
$('broken').onclose=()=>clearPreviewUrl()
window.addEventListener('hashchange',openGift)
$('latest').hidden=!latest()
refresh();resize();$('loading').hidden=true;requestAnimationFrame(advance)
openGift();sync()
let audio;
function cabin(){
 const a=new AudioContext(),buf=a.createBuffer(1,a.sampleRate*9,a.sampleRate),samples=buf.getChannelData(0);
 let p=0,amp=0;
 for(let i=0;i<samples.length;i++){
 if(Math.random()<.00031)amp=Math.random()*.24;
 amp*=.996;let n=Math.random()*2-1;p=.978*p+n*.012;samples[i]=p+n*amp
 }
 const s=a.createBufferSource();s.buffer=buf;s.loop=true;s.connect(a.destination);s.start();return a;
}
$('sound').onclick=async()=>{
 if(!audio)audio=cabin();
 if($('sound').getAttribute('aria-pressed')==='true'){await audio.suspend()}else{await audio.resume()}
 $('sound').setAttribute('aria-pressed',String(audio.state==='running'))
};
