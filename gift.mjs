// A link carries only the 3D recipe and optional public-facing labels.
// Every numeric value is checked before the renderer sees it.
const shapes={b:'ball',x:'box',s:'star',c:'cone',t:'tube',r:'ring'}
export const accents=['cherry','orange','spruce','ocean','plum','rose']
function part(token){
 const m=/^([bxsctr])([0-9a-f]{6}),(.+)$/i.exec(token.trim())
 if(!m)return null
 const args=m[3].split(',')
 if(args.length<6||args.length>7||!args.every(n=>/^-?\d{1,3}$/.test(n)))return null
 const [x,y,z,w,h,d,r=0]=args.map(Number)
 if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z),w,h,d)>200||Math.min(w,h,d)<1||Math.abs(r)>360)return null
 return [shapes[m[1].toLowerCase()],'#'+m[2],x/100,y/100,z/100,w/100,h/100,d/100,r]
}
const label=(str,length)=>str?.replace(/[-_+]+/g,' ').replace(/[^a-z0-9 ',.!&]/gi,'').trim().slice(0,length)
export function parseGift(hash,kinds,palette){
 if(hash.length>4200||!/^#(gift|pair)=/.test(hash))return null
 let payload
 try{payload=decodeURIComponent(hash.slice(6))}catch{return null}
 const [pair,title,caption,...tokens]=payload.split('~')
 const [a,b,c,...extra]=pair.toLowerCase().split('.')
 const models=kinds.map(k=>k.toLowerCase()),shape=models.indexOf(a),side=models.indexOf(b),tint=palette[accents.indexOf(c)]
 const info={name:'Me',title:label(title,24),story:label(caption,116)||''}
 const parts=tokens.length<=36?tokens.map(part):[]
 if(parts.length&&parts.every(Boolean))return {...info,title:info.title||'My little keepsake',parts}
 if(!extra.length&&shape>=0&&side>=0&&shape!==side&&tint){
 return {...info,title:info.title||(kinds[shape]+' & '+kinds[side]).slice(0,24),shape,side,tint}
 }
 return null
}
import {wardrobe,keys} from './lib/styles.mjs'
const aliases={bot:'robot',bunny:'rabbit',spacesuit:'astronaut',headset:'headphones',goggles:'pilot',controller:'gamepad',console:'gamepad',saturn:'planet',mug:'coffee',plane:'biplane',pine:'spruce',gold:'sunset',purple:'lilac',navy:'midnight',blue:'marine',red:'berry',green:'spruce',pink:'rose',lightning:'bolt',snowflake:'snow',note:'music'}
export function readStudio(path){
 if(!path.startsWith('/make/')||path.length>1200)return null
 let fields
 try{fields=path.slice(6).replace(/\/+$/,'').split('/').map(i=>decodeURIComponent(i).trim())}catch{return null}
 const style={}
 const words=fields.slice(0,5).flatMap(v=>v.toLowerCase().split(/[.,_+~-]/))
 for(let i=0;i<keys.length;i++){
 const key=keys[i],values=wardrobe[key]
 const raw=fields[i]?.toLowerCase()
 style[key]=values.includes(raw)?raw:words.map(w=>aliases[w]||w).find(x=>values.includes(x))
 }
 if(!style.character||!style.keepsake)return null
 const safe=(w,n)=>w?.replace(/[-+_]+/g,' ').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,n)
 // ChatGPT sometimes formats the entire URL as a lowercase slug.
 let title=safe(fields[5],24)||'Winter keepsake'
 let story=safe(fields[6],116)||''
 const acronyms=text=>text.replace(/\b(?:ai|vr|ar|ssh|cpu|gpu|ufo|diy|dj|3d)\b/gi,word=>word.toUpperCase())
 if(title===title.toLowerCase())title=acronyms(title.replace(/\b[a-z]/g,c=>c.toUpperCase()))
 if(story===story.toLowerCase())story=acronyms(story.replace(/^[a-z]|\bi\b/g,c=>c.toUpperCase()))
 return {style:{...style,headwear:style.headwear||'beanie',palette:style.palette||'midnight',emblem:style.emblem||'star'},
 name:'Me',title,story}
}
export function requestFor(origin,kinds,simple=false){
 return 'Sculpt an original 3D Christmas ornament FROM SCRATCH for me. Fuse two non-sensitive things you remember about me into one witty, unmistakable object. '+(simple?'Invent a surprising subject if needed. ':'If you lack context, ask for two interests first. ')+
 'Think like a designer of premium miniature enamel toys. Invent the silhouette, model the sides and back, add inset details, tiny highlights, bright focal colors, dark contrast and gold trim. Make 22-34 touching or overlapping solid strokes, including a custom loft or polygon and curved wires. Check their coordinates and make the front read clearly at thumbnail size. No string or hanger. '+
 'Reply with one clickable Markdown link labeled Preview my ornament, then one sentence explaining it. Link format '+origin+'/art/Title/Caption/HEX.HEX.HEX~stroke~stroke~stroke . Title under 24 letters and first-person caption under 85, hyphens for spaces, ASCII letters and digits only. Use 5-9 dot-separated six-digit hex colors without #. No spaces or line breaks in URL. '+
 '3D coordinates in integers from -80 to 80. X right, Y up, Z toward viewer. Center at 0,0,0. Each stroke starts with its letter and 1-based color index, then comma-separated integers. e2,x,y,z,rx,ry,rz for ellipsoid with radii. b for rounded box with same half-sizes. r for ring in XY with rx,ry and wire radius. Optionally append ,roll,pitch,yaw degrees to e,b,r. l3,x,z,y,rx,rz,y,rx,rz,... loft centered on x,z through increasing Y sections. p4,z,depth,x,y,x,y,x,y,... beveled polygon outline. t5,radius,x,y,z,x,y,z,... smooth tube through 3D points. Separate strokes with ~. Compose the complete geometry yourself. No code blocks, private data or image.'
}
// The Work surface and the preferred model are separate ChatGPT settings.
export function workLink(prompt,parameter='prompt'){
 const url=new URL('https://chatgpt.com/')
 url.searchParams.set('surface','work')
 url.searchParams.set('model','gpt-6.3-astra-wm')
 url.searchParams.set(parameter,prompt)
 return url.href
}

// Accept only the host's complete private link, never a shared gift or a link
// for another tree. The form does not navigate to the pasted address.
export function invitationToken(value,origin){
 try{
  const url=new URL(value.trim())
  if(url.origin!==origin||url.username||url.password||url.pathname!=='/'||url.search)return null
  return /^#coordinator=([a-f0-9]{64})$/.exec(url.hash)?.[1]??null
 }catch{return null}
}

// The return URL marks a draft as a present. It carries no grant or invitation.
export function presentRequest(origin,kinds){
 const instructions=requestFor(origin+'/present',kinds)
 return 'Make a tiny 3D Christmas present for our community tree. Ask me what I want to leave under the tree and what short public note I want with it. I can choose any object or ask for a surprise. Sculpt my chosen object as the gift itself, without wrapping, a string or a hanger. Use my note for the caption. '+
  instructions.slice(instructions.indexOf('Think like a designer')).replace('Preview my ornament','Preview my present')
}
