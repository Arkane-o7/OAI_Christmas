// No scripts, shaders, URLs, texture data or HTML. The same parser runs on the
// server and client. Work is bounded before generating any vertex buffers.
const positive=(...nums)=>nums.every(n=>n>0&&n<=180)
function stroke(token,palette){
 const match=/^([elbptr])([0-9]),(-?\d{1,3}(?:,-?\d{1,3}){2,49})$/i.exec(token)
 if(!match)return null
 const op=match[1].toLowerCase(),color=palette[+match[2]-1],args=match[3].split(',').map(Number)
 if(!color||args.some(v=>Math.abs(v)>200))return null
 const [x,y,z,...tail]=args
 switch(op){
 case 'e':case 'b':case 'r':
  if(tail.length<3||tail.length>6||!positive(...tail.slice(0,3)))return null
  break
 case 'l':{ // Samples of a hand-drawn surface. Vary both radii at each height.
  if(args.length<8||tail.length%3!==2)return null
  let prev=-201
  for(let i=2;i<args.length;i+=3){
   if(args[i]<=prev||args[i+1]<0||args[i+2]<0)return null
   prev=args[i]
  }
  if(!args.some((n,i)=>i>=3&&i%3===0&&n>0)||!args.some((n,i)=>i>=4&&i%3===1&&n>0))return null
  break
 }
 case 'p':{
  if(!positive(y)||tail.length<5||tail.length%2!==1)return null
  let area=0
  for(let i=2;i<args.length;i+=2){
   let j=i+2===args.length?2:i+2
   area+=args[i]*args[j+1]-args[j]*args[i+1]
  }
  if(!area)return null
  break
 }
 case 't':
  if(!positive(x)||args.length<7||args.length%3!==1)return null
  for(let i=4;i<args.length;i+=3)if(args[i]===args[i-3]&&args[i+1]===args[i-2]&&args[i+2]===args[i-1])return null
 }
 return {op,color,args}
}
export function decodeArt(art,repair=false){
 if(typeof art!=='string'||art.length>3400||!/^[0-9a-z.,~-]+$/i.test(art))return null
 const [paint,...segments]=art.split('~'),palette=paint.split('.')
 if(palette.length>9||palette.some(c=>!/^[0-9a-f]{6}$/i.test(c))||segments.length>56)return null
 const lines=[],strokes=[]
 for(const token of segments){
  const parsed=stroke(token,palette)
  if(!parsed){if(!repair)return null;continue}
  lines.push(token);strokes.push(parsed)
 }
 if(lines.length<3||lines.length<segments.length*.8)return null
 return {art:[paint,...lines].join('~'),strokes,skipped:segments.length-lines.length}
}
export function readArt(path){
 if(path.length>8000||!path.startsWith('/art/'))return null
 try{
  let [title,story,...pieces]=path.slice(5).split('/').map(decodeURIComponent)
  const data=decodeArt(pieces.join('~').replace(/[.~,]+$/,''),true)
  if(!data)return null
  const label=(s,n)=>s.replace(/[-_+]+/g,' ').replace(/[^a-z0-9 ',.!&]/gi,'').trim().slice(0,n)
  title=label(title,24);story=label(story,116)
  if(title===title.toLowerCase())title=title.replace(/\b[a-z]/g,c=>c.toUpperCase())
  story=story.replace(/^[a-z]|\bi\b/g,c=>c.toUpperCase())
  return {name:'Me',title:title||'Winter sculpture',story:story||'A little piece of my Christmas.',art:data.art,...(data.skipped?{skipped:data.skipped}:{})}
 }catch{return null}
}
