// Paper, satin, printed ink, ribbon edging and inside lining.
const papers=[
 [0xbc153c,0xffefcd,0xffd79b,0xe4a354,0x640f2e],
 [0x91c5eb,0xd11c38,0xfff9ed,0xffafa0,0x37557d],
 [0xffedcb,0xc11533,0xe76059,0xffba93,0xa95d44],
 [0x753362,0xffafac,0xffc97e,0xffede3,0x461533],
 [0x167e88,0xffded2,0xc5f7ea,0xe5a270,0x074657],
 [0xf57b62,0x822342,0xfff0dd,0xffb7a0,0x7f2934]
]

export function makeParcel(index,{T,mesh,box,ball,star,base,compact,gold}){
 const [paper,satin,ink,thread,lining]=papers[index%papers.length]
 const bottom=new T.Group(),lid=new T.Group()
 const silk=base(satin,.17,.28),trim=base(thread,.32,.28)
 const point=(...xyz)=>new T.Vector3(...xyz)
 // Match the standard geometry attributes so each material compacts to one mesh.
 function surface(parent,paint,positions,indices){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2))
  g.setIndex(indices)
  g.computeVertexNormals()
  mesh(parent,g,paint)
 }

 // A continuous hollow box with rounded corners. The lining stays visible as
 // the lid rises. Each pair of profiles sweeps one section around all four sides.
 function wrap(parent,paint,w,d,profiles){
  const vertices=[],indices=[],count=20
  profiles.forEach(([y,inset],row)=>{
   for(let i=0;i<count;i++){
    const corner=Math.floor(i/5),a=(corner+i%5/4)*Math.PI/2
    const x=corner===0||corner===3?1:-1,z=corner<2?1:-1,r=.027
    vertices.push(x*(w-r-inset)+r*Math.cos(a),y,z*(d-r-inset)+r*Math.sin(a))
    if(row){
     const j=(row-1)*count+i,k=(row-1)*count+(i+1)%count
     indices.push(j,j+count,k,k,j+count,k+count)
    }
   }
  })
  surface(parent,paint,vertices,indices)
 }
 wrap(bottom,paper,.486,.397,[[-.4,.014],[-.396,.005],[-.385,0],[.105,0],[.119,.005]])
 wrap(bottom,lining,.486,.397,[[.119,.005],[.13,.008],[.13,.037],[-.376,.037]])
 mesh(bottom,new T.BoxGeometry(.947,.032,.765),lining,0,-.383,0)
 box(lid,paper,0,.22,0,1.022,.176,.844,.028)
 wrap(lid,ink,.513,.424,[[.161,0],[.173,0]])

 // A flat print, laid down as one mesh. Alternate foil stars, snow dots and
 // paired candy stripes. Leave a quiet margin around each fold in the paper.
 const print=[],faces=[]
 for(let side=0;side<4;side++){
  const s=side<2?1:-1,edge=side%2?.349:.434
  function put(x,y){
   if(side%2)print.push(s*.488,y,-s*x)
   else print.push(s*x,y,s*.399)
  }
  function rosette(x,y,r,n,inner){
   const start=print.length/3
   put(x,y)
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,b=i%2?r*inner:r
    put(x+b*Math.cos(a),y+b*Math.sin(a))
    faces.push(start,start+i+1,start+(i+1)%n+1)
   }
  }
  if(index%3===2){
   // Intersect diagonal bands with the printable rectangle.
   for(let i=-5;i<5;i++)for(const [delta,width] of [[0,.034],[.046,.011]]){
    const l=i*.15+delta,h=l+width
    const start=print.length/3
    for(const u of [l,h]){
     const y=Math.max(-.35,(-edge-u)/.65),top=Math.min(.072,(edge-u)/.65)
     if(y>=top)break
     put(u+.65*y,y);put(u+.65*top,top)
    }
    if(print.length/3===start+4)faces.push(start,start+2,start+1,start+1,start+2,start+3)
   }
  }else{
   for(let row=-1;row<=1;row++)for(let i=-3;i<=3;i++){
    if(!i)continue
    const x=i*(edge-.038)/3,y=-.14+row*.164,small=(row+i)%2
    if(index%3===0)rosette(x,y,small?.012:.039,small?8:10,small?1:.45)
    else rosette(x,y,small?.02:.042,small?10:12,small?1:.33)
   }
  }
 }
 surface(bottom,ink,print,faces)

 // The two crossed satin bands stop at the seam so each half can move freely.
 for(let i=0;i<2;i++){
  const front=i===0,span=front?.794:.972,cap=front?.844:1.022
  function band(parent,paint,x,y,z,w,h,d){
   const m=mesh(parent,new T.BoxGeometry(w,h,d),paint,front?x:z,y,front?z:x)
   if(!front)m.rotation.y=Math.PI/2
  }
  for(const s of [-1,1]){
   band(bottom,silk,0,-.136,s*span/2,.162,.521,.021)
   band(lid,silk,0,.224,s*cap/2,.162,.173,.02)
   for(const x of [-.065,.065]){
    band(bottom,trim,x,-.136,s*(span/2+.011),.008,.519,.004)
    band(lid,trim,x,.224,s*(cap/2+.011),.008,.17,.004)
   }
   band(lid,trim,s*.065,.317+i*.006,0,.008,.005,cap+.01)
  }
  band(lid,silk,0,.307+i*.006,0,.162,.018,cap+.02)
 }

 // Sweep a softly bowed strip of fabric around each loop. Width, roll and
 // tension vary along the strip. The two tails flare into a small V cut.
 function ribbon(path,tail,sign){
  const curve=new T.CatmullRomCurve3(path.map(p=>point(...p)))
  const across=tail?point(1,0,0):point(0,0,1)
  const profile=[[-1,0],[-.92,.65],[-.81,.78],[0,1],[.81,.78],[.92,.65],[1,0],[.85,-.62],[0,-1],[-.85,-.62]]
  const p=[],f=[],steps=tail?16:24,n=profile.length
  for(let i=0;i<=steps;i++){
   const t=i/steps,center=curve.getPoint(t),tangent=curve.getTangent(t)
   const axis=across.clone().addScaledVector(tangent,-tangent.dot(across)).normalize()
   const spread=Math.sin(Math.PI*t)
   axis.applyAxisAngle(tangent,sign*(tail?.12*Math.sin(2*Math.PI*t):.22+.3*spread))
   const normal=tangent.clone().cross(axis),width=tail?.042+.024*t:.046+.045*spread
   profile.forEach(([u,v],j)=>{
    const tip=tail&&i===steps?-.052*(1-Math.abs(u)):0
    const pt=center.clone().addScaledVector(axis,u*width).addScaledVector(normal,.013*v).addScaledVector(tangent,tip)
    p.push(pt.x,pt.y,pt.z)
    if(i){
     const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n
     f.push(a,a+n,b,b,a+n,b+n)
    }
   })
  }
  if(tail)for(let j=0;j<5;j++){
   const a=steps*n+j,b=steps*n+(n-j)%n,c=steps*n+n-j-1
   if(j>0)f.push(a,b,a+1)
   if(j<4)f.push(b,c,a+1)
  }
  surface(lid,silk,p,f)
 }
 for(const s of [-1,1]){
  ribbon([[0,.396,0],[s*.13,.477,-.025],[s*.27,.54,-.03],[s*.351,.497,0],
   [s*.326,.397,.032],[s*.185,.351,.044],[s*.042,.384,.022]],false,s)
  ribbon([[0,.379,.03],[s*.112,.356,.145],[s*.202,.345,.306],
   [s*.236,.331,.399],[s*.259,.293,.443],[s*.275,s===1?.205:.178,.448]],true,s)
 }
 ball(lid,silk,0,.403,.031,.094,.082,.106)
 star(lid,gold,0,.405,.135,.045)
 compact(bottom)
 compact(lid)
 return {base:bottom,lid}
}
