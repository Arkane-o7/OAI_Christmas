// Joint positions are in ornament space, with the viewer on +Z.
const paints={
 midnight:[0x203466,0x101b3d,0xff6040,0x7bfffa],
 spruce:[0x087666,0x133332,0xdb3234,0xffdb7d],
 berry:[0xb3173c,0x530e23,0xe2ae60,0xffeff0],
 frost:[0x73c3dc,0x274271,0xf15453,0xddffff],
 lilac:[0x8866ce,0x352455,0xff9cad,0xf2e388],
 sunset:[0xe5752f,0x762937,0x008283,0xffdc7e],
 rose:[0xf38f99,0x852856,0x862b45,0xffdf9b],
 marine:[0x1965b5,0x132d56,0xff992f,0x65eeea]
}
export function createSculptor({T,group,base,ball,box,rod,cord,ring,disc,star,gold,bright,entries,kinds}){
 const {PI,sin,cos}=Math
 const pearl=base(0xfff4dc,.13,.32),glass=base(0x071730,.57,.17),black=base(0x201322,.14,.24)
 const soft=base(0xffe6bd,.02,.7),white=bright(0xfff9de),candy=base(0xe02a33,.18,.28)
 const luminous=Object.fromEntries(Object.entries(paints).map(([k,v])=>[k,bright(v[3])]))
 const bulb=(p,x,y,z,r)=>ball(p,white,x,y,z,r,r,.45*r)
 const sides=[-1,1]
 function pin(parent,type,x,y,z,size,mat=gold){
  const g=group(parent,x,y,z);g.scale.setScalar(size)
  if(type==='heart'){
   for(const s of sides)ball(g,mat,s*.32,.015,0,.5,.838,.24).rotation.z=-s*.64
  }else if(type==='snow'){
   for(let i=0;i<3;i++)box(g,mat,0,0,0,.19,1.7,.15,.06).rotation.z=i*PI/3
   ball(g,pearl,0,0,.04,.19)
  }else if(type==='music'){
   ball(g,mat,-.18,-.4,0,.44,.317,.17);box(g,mat,.147,.1,0,.2,1.2,.15)
   ball(g,mat,.42,.49,0,.46,.178,.18).rotation.z=-.42
  }else if(type==='bolt'){
   for(const s of sides)box(g,mat,s*.16,s*.32,0,.38,1.16,.19,.09).rotation.z=-.56
   box(g,mat,0,0,0,.92,.32,.16)
  }else if(type==='leaf'){
   for(const s of sides)ball(g,mat,s*.36,s*.2,0,.29,.67,.18).rotation.z=-s*.59
  }else if(type==='spark'){
   for(let i=0;i<2;i++)ball(g,mat,0,0,0,.18,1,.12).rotation.z=i*PI/2
  }else{
   star(g,mat,0,0,0,.89)
   if(type==='comet')for(let i=0;i<2;i++)rod(g,mat,[-.44,-.22-i*.29,0],[-1.6+i*.34,-.91-i*.24,0],.07)
  }
 }
 return function sculpt(p,style){
  const {character:who,keepsake:prop,emblem,headwear:hat,palette}=style
  const [main,shade,trim]=paints[palette],enamel=base(main,.18,.29),leather=base(shade,.14,.42),knit=base(trim,.02,.67),lit=luminous[palette]
  const android=who==='robot'||who==='astronaut'
  const fur=base(({fox:0xd96923,cat:0xeea253,bear:0x925039,rabbit:0xfee1cf,penguin:0x172841,owl:0x966242,panda:0xfff0d6})[who]||0xfff5d7,.02,.72)
  const g=group(p);g.rotation.z=-.072;g.rotation.y=.115
  const head=group(g,0,.144,.015);head.rotation.z=.117;head.rotation.y=-.15
  // Padded flight jacket, tucked legs, gilded boot soles and scarf.
  ball(g,enamel,0,-.163,0,.216,.237,.159)
  box(g,leather,0,-.15,-.133,.32,.3,.148,.062)
  for(const s of sides){
   const boot=group(g,s*.118,-.339,.028);boot.rotation.z=s*.18;boot.rotation.y=s*.16
   ball(boot,leather,0,.038,0,.095,.124,.103)
   ball(boot,android?pearl:knit,0,-.02,.023,.097,.079,.122)
   ball(boot,gold,0,-.06,.03,.094,.029,.112)
   ball(boot,leather,0,-.073,.03,.091,.022,.104)
   box(boot,enamel,0,-.024,.133,.079,.021,.017,.008)
   const arm=group(g,s*.196,-.157,.084)
   arm.rotation.x=-.67;arm.rotation.z=s*.21
   ball(arm,enamel,0,.016,0,.084,.146,.091)
   ball(arm,gold,0,-.065,0,.081,.032,.09)
   ball(arm,leather,0,-.089,0,.079,.046,.086)
  }
  const tail=group(g,-.13,-.047,.01)
  const ribbon=(points,r,material)=>cord(tail,material,points,r,16).scale.z=.62
  for(let j=0;j<3;j++){
   const y=j*.023
   ribbon([[0,y,0],[-.128,y-.092,-.04],[-.245,y-.069,-.025],[-.334,y-.148,.018]],.02,knit)
  }
  for(let i=0;i<5;i++)rod(tail,i===2?gold:knit,[-.323,-.146+i*.011,.01],[-.35-i*.005,-.18+i*.011,.01],.006)
  ball(g,leather,0,-.06,0,.226,.064,.181)
  for(let i=0;i<2;i++)ball(g,knit,0,-.055+.034*i,.01,.23,.055,.193).rotation.z=i?.064:-.044
  for(let i=-7;i<=7;i++)ball(g,knit,.215*sin(i*.18),-.053,.012+.181*cos(i*.18),.017,.031,.016).rotation.z=.24
  disc(g,gold,-.174,-.056,.15,.042,.017);disc(g,leather,-.174,-.056,.162,.035,.012)
  pin(g,emblem,-.174,-.056,.17,.029)
  if(android){
   // Convex smoked lens with a double metal bezel and inset lights.
   const robot=who==='robot'
   if(robot)box(head,pearl,0,0,0,.525,.398,.365,.147)
   else ball(head,pearl,0,.006,0,.285,.258,.245)
   const face=group(head,0,-.009,robot?.122:.159)
   for(const [z,w,h,d,m] of [[0,.24,.166,.117,leather],[.012,.235,.161,.123,gold],[.026,.222,.15,.122,glass]]){
    ball(face,m,0,0,z,w,h,d)
   }
   for(const s of sides){
    ball(face,lit,s*.086,.005,.14,.021,.046,.012)
    bulb(face,s*.086-.005,.028,.152,.008)
    for(let i=0;i<3;i++)ball(face,knit,s*(.12+i*.014),-.044,.121-i*.006,.004,.008,.005).rotation.z=-.29
    disc(head,leather,s*.251,-.012,0,.085,.058).rotation.y=PI/2
    disc(head,gold,s*.28,-.012,0,.071,.018).rotation.y=PI/2
    disc(head,enamel,s*.296,-.012,0,.058,.022).rotation.y=PI/2
   }
   cord(face,lit,[[-.031,-.035,.145],[0,-.052,.144],[.031,-.035,.145]],.0055,10)
   cord(face,base(0x94bdce,.56,.19),[[-.154,.058,.095],[-.127,.087,.095],[-.08,.104,.103]],.006,10)
   bulb(face,-.166,.035,.1,.008)
   if(robot)for(let i=-1;i<=1;i++)box(head,gold,i*.024,.16,.166,.013,.019,.008,.004)
  }else{
   const bird=['owl','penguin'].includes(who)
   ball(head,fur,0,0,0,.263,.221,.209)
   for(const s of sides){
    if(['fox','cat'].includes(who)){
     const ear=group(head,s*.18,.133,-.017);ear.rotation.z=-s*.43
     ball(ear,fur,0,.053,0,.078,.135,.062);ball(ear,0xe6877c,0,.065,.035,.046,.087,.031)
    }else if(who==='rabbit'){
     const ear=group(head,s*.137,.189,-.042);ear.rotation.z=-s*.48
     ball(ear,fur,0,.069,0,.067,.154,.052);ball(ear,0xef9697,0,.08,.029,.033,.126,.03)
    }else if(!bird){
     ball(head,who==='panda'?black:fur,s*.184,.132,-.002,.096,.098,.067)
     ball(head,who==='panda'?leather:0xe18d78,s*.184,.134,.044,.057,.056,.025)
    }
    if(bird||who==='panda')ball(head,bird?soft:black,s*.099,-.023,.153,.115,.129,.059).rotation.z=s*.32
    if(who==='fox')ball(head,soft,s*.105,-.082,.142,.134,.074,.066).rotation.z=s*.21
    const eye=group(head,s*.094,-.009,.198)
    if(who==='owl')disc(eye,gold,0,0,.002,.066,.016)
    const r=who==='owl'?.055:.027
    ball(eye,black,0,0,.012,r,r*1.2,r*.62)
    bulb(eye,-r*.29,r*.44,r*.65+.009,r*.28)
    ball(head,0xf18c81,s*.155,-.065,(bird?.193:.156),.033,.014,.012)
    if(who==='cat'||who==='fox')for(let j=0;j<2;j++)rod(head,woodColor,[s*.126,-.079-j*.018,.199],[s*.203,-.071-j*.037,.156],.0034)
   }
   if(bird)ball(head,0xf9a232,0,-.056,.22,.035,.025,.04)
   else{
    ball(head,soft,0,-.068,.191,.081,.055,.044)
    ball(head,black,0,-.045,.235,.025,.017,.014)
    for(const s of sides)cord(head,woodColor,[[0,-.058,.235],[s*.014,-.076,.235],[s*.034,-.071,.233]],.004,8)
   }
  }
  const band=(p,c,y,rad,r)=>{const o=ring(p,c,0,y,0,rad,r);o.rotation.x=PI/2;o.scale.y=.86;return o}
  const cap=group(head,0,android&&who==='astronaut'?.043:0,0)
  if(hat==='space'||hat==='headphones'){
   cord(cap,leather,[[-.27,0,0],[-.23,.151,0],[0,.226,0],[.23,.151,0],[.27,0,0]],.032)
   cord(cap,gold,[[-.27,0,.02],[-.23,.15,.02],[0,.23,.02],[.23,.15,.02],[.27,0,.02]],.012)
   for(const s of sides){
    ball(cap,leather,s*.264,-.026,0,.058,.114,.127)
    ball(cap,enamel,s*.306,-.026,0,.031,.091,.108)
    disc(cap,gold,s*.329,-.025,0,.052,.019).rotation.y=PI/2
    disc(cap,lit,s*.341,-.025,0,.038,.012).rotation.y=PI/2
    if(hat==='space')for(let j=0;j<3;j++)box(cap,j===1?lit:gold,s*.289,-.053+j*.027,.103,.033,.009,.016,.004)
   }
   if(hat==='space'){
    rod(head,gold,[.225,.06,0],[.307,.29,0],.01)
    ball(head,gold,.308,.29,0,.041);ball(head,lit,.306,.295,.016,.032)
    pin(head,emblem,0,.163,.187,.044)
   }
  }else if(hat==='pilot'){
   ball(cap,leather,0,.119,-.012,.233,.118,.196)
   for(const s of sides){
    const lens=group(cap,s*.09,.151,.146);lens.rotation.y=.22*s
    disc(lens,knit,0,0,0,.088,.046);ring(lens,gold,0,0,.031,.07,.011)
    ball(lens,glass,0,0,.026,.06,.06,.028);bulb(lens,-.022,.019,.05,.011)
   }
   rod(cap,gold,[-.035,.148,.162],[.035,.148,.162],.012)
  }else if(hat==='crown'){
   cap.rotation.z=.125
   band(cap,gold,.183,.139,.023)
   for(let i=0;i<8;i++){
    const a=i*PI/4,x=.136*sin(a),z=.115*cos(a)
    rod(cap,gold,[x,.184,z],[x*1.17,.273+(i%2?.0:.032),z*1.17],.051,.012)
    ball(cap,i%2?gold:knit,x*1.17,.273+(i%2?0:.032),z*1.17,.023)
   }
  }else if(hat==='beret'){
   cap.rotation.z=.21;ball(cap,enamel,.021,.183,-.012,.247,.088,.202)
   band(cap,leather,.144,.196,.02);ball(cap,gold,.012,.275,0,.024)
   pin(cap,emblem,.07,.19,.181,.043)
  }else{
   const hatColor=hat==='santa'?candy:enamel
   ball(cap,hatColor,0,.164,0,.214,.125,.181)
   if(hat==='wizard'||hat==='santa'){
    const sign=hat==='wizard'?-1:1
    // Swept taper makes a floppy tip, with a rounded pompom.
    const path=new T.CatmullRomCurve3([vec3(0,.159,0),vec3(.024*sign,.27,0),vec3(.145*sign,.328,0),vec3(.266*sign,.245,.024)])
    for(let i=0;i<17;i++){
     const t=i/16,o=path.getPoint(t),r=.17*(1-t)+.018
     ball(cap,hatColor,o.x,o.y,o.z,r,r*.78,r*.92)
    }
    ball(cap,soft,.267*sign,.225,.023,.065)
    if(hat==='wizard')for(let i=0;i<4;i++)star(cap,gold,-.114+i*.057,.29-.017*i,.119,.019-i*.002)
   }else{
    for(let i=0;i<24;i++){
     let a=i*PI/12
     ball(cap,enamel,.152*cos(a),.216,.126*sin(a),.043,.067,.04)
    }
    ball(cap,soft,0,.32,0,.064)
   }
   const rim=hat==='santa'?soft:knit
   band(cap,rim,.151,.204,.041)
   for(let i=0;i<34;i++){const a=i*PI/17;ball(cap,rim,.207*cos(a),.153,.178*sin(a),.041,.047,.04)}
   pin(cap,emblem,-.087,.163,.21,.04,hat==='santa'?candy:gold)
  }
  // A fitted keepsake, nested between the two mittens.
  const hand=group(g,0,-.207,.217)
  hand.rotation.z=.07
  if(prop==='planet'){
   hand.rotation.z=-.33
   ball(hand,enamel,0,0,0,.144)
   for(let i=-1;i<=1;i++)band(hand,i===0?knit:gold,i*.032,Math.sqrt(.144**2-(i*.032)**2),.007).scale.y=1
   const orbit=ring(hand,gold,0,0,0,.217,.015);orbit.rotation.x=1.33
   const halo=ring(hand,pearl,0,0,0,.194,.008);halo.rotation.x=1.33
   star(hand,gold,.166,.096,.022,.046);pin(hand,emblem,-.041,.064,.129,.035,white)
  }else if(prop==='gamepad'){
   box(hand,leather,0,0,.005,.407,.209,.126,.062)
   box(hand,pearl,0,.015,.027,.397,.191,.126,.062)
   for(const s of sides){
    ball(hand,pearl,s*.15,-.032,.023,.065,.106,.063).rotation.z=.27*s
    disc(hand,leather,s*.054,-.035,.094,.034,.026);disc(hand,gold,s*.054,-.035,.111,.021,.012)
   }
   for(let i=0;i<2;i++)box(hand,leather,-.113,.036,.094,i?.031:.096,i?.096:.031,.029,.007)
   for(let i=0;i<4;i++)disc(hand,[knit,candy,enamel,gold][i],.112+.035*cos(i*PI/2),.036+.035*sin(i*PI/2),.094,.016,.022)
   pin(hand,emblem,0,.043,.098,.022)
  }else if(prop==='laptop'){
   box(hand,leather,0,-.009,0,.4,.255,.04,.018)
   box(hand,enamel,0,-.01,.017,.384,.235,.029,.014)
   box(hand,gold,0,-.131,.017,.431,.021,.093,.009)
   pin(hand,emblem,0,0,.038,.069)
   for(const s of sides)rod(hand,pearl,[s*.107,-.045,.038],[s*.138,.032,.038],.007)
  }else if(prop==='star'||prop==='heart'){
   pin(hand,prop,0,0,0,.206,gold);pin(hand,prop,0,0,.043,.164,knit);pin(hand,emblem,0,.01,.11,.063)
  }else{
   const mini=group(hand),body=group(mini)
   const id=kinds.findIndex(k=>k.toLowerCase()===prop)
   entries[id][0](body)
   const bounds=new T.Box3().setFromObject(body,true)
   const dims=bounds.getSize(vec3())
   body.position.copy(bounds.getCenter(vec3())).multiplyScalar(-1)
   mini.scale.setScalar(Math.min(.436/dims.x,.315/dims.y,.253/dims.z))
   if(['rocket','guitar','brush','pencil','telescope'].includes(prop))mini.rotation.z=-.66
   if(dims.x*mini.scale.x<.23)hand.position.z+=.045
  }
  for(const s of sides){
   const paw=group(g,s*.182,-.227,.238)
   ball(paw,android?pearl:knit,0,0,0,.064,.061,.063)
   ball(paw,android?pearl:knit,-s*.037,.024,.021,.036,.035,.034)
   for(let i=0;i<2;i++)ball(paw,android?leather:gold,s*.022,-.015+i*.02,.058,.012,.004,.004)
  }
  function vec3(...xyz){return new T.Vector3(...xyz)}
 }
}
const woodColor=0x532038
