// The jumper is charted in stitches. Each square in the chart is one loop
// of yarn, including the letters, deer and eight-pointed Selbu roses.
const W=1080,H=1920,X=W/2,pitch=8,mid=67
const yarn=['#ab1437','#ffebc9','#72c9dd','#361c39','#d32b40','#841638','#ff9d86']
const deer=[
 '               #  #   #',
 '              ##  ##  #',
 '               #  # ## ',
 '                ##  #  ',
 '               #  ##   ',
 '               ####    ',
 '             ## ###    ',
 '               ######  ',
 '              #### ####',
 '              ####  ###',
 ' #           ####      ',
 ' ##        ######      ',
 '  ##############       ',
 '   ############        ',
 '   ###########         ',
 '  ####    #####        ',
 '  ###      ## ##       ',
 ' ## ##     ##  ##      ',
 ' #   ##   ##    ##     ',
 '##   ##   ##    ##     '
]
const type={
 V:'hhhhaa4',I:'e44444e',R:'uhhukih',T:'v444444',
 U:'hhhhhhe',A:'ehhvhhh',L:'ggggggv',C:'fgggggf',
 H:'hhhvhhh',S:'fgge11u',M:'hrllhhh',E:'vgguggv'
}
function chart(c,gift){
 const stitch=(x,y,k)=>{c.fillStyle=yarn[k];c.fillRect(x*pitch,y*pitch,pitch,pitch)}
 const band=(y,rows,k)=>{c.fillStyle=yarn[k];c.fillRect(0,y*pitch,W,rows*pitch)}
 function rose(x,y,r,k,hole){
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
   const a=Math.abs(i),b=Math.abs(j),u=Math.max(a,b),v=Math.min(a,b)
   if(v<=Math.min(u*.48,r-u)||u<=r*.735&&u-v<=Math.min(v*.87,r*.86-u))stitch(x+i,y+j,k)
  }
  if(hole!=null)for(let t=-1;t<=1;t++){
   stitch(x+t,y,hole);stitch(x,y+t,hole)
  }
 }
 function zig(y){
  band(y,7,3)
  for(let i=0;i<135;i++){
   const s=Math.abs((i+7)%10-5)
   stitch(i,y+Math.min(s+1,5),s===5?6:1)
   stitch(i,y+Math.max(5-s,1),s===5?6:1)
   if(s===0||s===5)stitch(i,y+3,2)
  }
 }
 band(0,240,0)
 band(0,4,3);band(3,1,2)
 for(const offset of [-51,-17,17,51]){
  deer.forEach((row,j)=>Array.from(row,(pixel,i)=>{
   if(pixel==='#')stitch(mid+offset+(i-11)*(offset<0?1:-1),j+5,1)
  }))
 }
 for(let i=-1;i<=135;i+=34)rose(i,15,8,2,0)
 band(25,1,2);zig(26)
 const heading='VIRTUAL CHRISTMAS TREE'
 let start=mid-60
 for(const letter of heading){
  if(letter===' '){start+=3;continue}
  const trim=letter==='I'?1:0
  for(let j=0;j<7;j++){
   const bits=parseInt(type[letter][j],32)
   for(let i=0;i<5;i++)if(bits&(16>>i))stitch(start+i-trim,36+j,1)
  }
  start+=6-2*trim
 }
 rose(mid,90,46,5)
 for(const direction of [-1,1]){
  for(const [x,y,r,k] of [[43,51,3,1],[56,58,7,2],[52,80,3,1],[57,105,6,1],[44,126,5,2],[21,47,2,2],[27,134,2,1],[59,133,2,1],[39,64,1,1],[49,90,1,2],[56,119,1,6],[34,116,2,6],[35,104,1,1],[59,71,1,6],[50,115,1,1],[44,72,2,6]]){
   rose(mid+x*direction,y,r,k,r>4?0:null)
  }
 }
 zig(206);band(213,1,2);band(214,26,3)
 for(let i=-1;i<=135;i+=34){
  rose(i,225,10,1,3)
  rose(i+17,225,5,gift?6:2,3)
  rose(i+17,217,2,4);rose(i+17,233,2,4)
 }
 band(236,1,2);band(237,3,4)
}

// The colour of a stitch follows the V of the loop. Light falls from the
// upper left onto two slanted plies, with little shadows at their seams.
function knit(c){
 const src=c.getImageData(0,0,W,H).data, tile=c.createImageData(W,H)
 const rgb=tile.data
 let seed=315
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296-.5
 const shade=new Float32Array(W),sag=new Float32Array(W)
 for(let x=0;x<W;x++){
  const u=Math.abs(x-X)/X
  sag[x]=1.8*Math.sin(x/94)+.45*Math.cos(x/34)+3*u*u
  shade[x]=1.07-.16*u*u+.027*Math.cos(x/27)+.016*Math.cos(x/71)
 }
 const loops=new Float32Array(135*240)
 for(let i=0;i<loops.length;i++)loops[i]=rand()
 const clamp=(x,max)=>Math.max(0,Math.min(max,x))
 for(let y=0;y<H;y++){
  const sway=.92*Math.cos(y/81)+.62*Math.sin(y/26)
  for(let x=0;x<W;x++){
   const u=clamp(x+.5+sway+rand()*.44,W-.01),v=clamp(y+.5+sag[x]+rand()*.4,H-.01)
   const a=(u>>3),dx=(u%8)-4,s=dx>0?1:-1
   const b=clamp((v+Math.abs(dx)*.64-1)>>3,239), variation=loops[b*135+a]
   const h=v-8*b,p=Math.abs(dx)-(2.87-.205*h+variation*.38)
   const r=Math.min(1,Math.abs(p)*.455)
   const light=1.09-.38*r*r-.07*s*p+.045*Math.sin(p*3.75+h*2.3)+variation*.077+rand()*.16
   const j=4*(b*8*W+a*8),i=4*(y*W+x),f=light*shade[x],fuzz=rand()*14
   rgb[i]=src[j]*f+fuzz;rgb[i+1]=src[j+1]*f+fuzz;rgb[i+2]=src[j+2]*f+fuzz;rgb[i+3]=255
  }
 }
 c.putImageData(tile,0,0)
}

// Balance short captions and preserve long handles and non-Latin names.
function lines(c,text,font,maxSize,minSize,width,count){
 let result
 const words=text.trim().replace(/\s+/g,' ').split(' ')
 for(let size=maxSize;size>=minSize;size-=2){
  c.font=font(size)
  const split=limit=>{
   const rows=[]
   let line=''
   for(const word of words){
    const next=line?line+' '+word:word
    if(line&&c.measureText(next).width>limit){rows.push(line);line=word}
    else line=next
   }
   if(line)rows.push(line)
   return rows
  }
  const rows=split(width)
  if(rows.length>count)continue
  const span=rows.map(row=>c.measureText(row).width)
  if(Math.max(...span)>width&&size>minSize)continue
  result={size,rows,font:c.font}
  if(rows.length===1)break
  const limit=Math.max(...words.map(word=>c.measureText(word).width),span.reduce((a,b)=>a+b,0)/rows.length)
  for(let w=limit;w<width;w+=12){
   const balanced=split(w)
   if(balanced.length===rows.length){result.rows=balanced;break}
  }
  break
 }
 if(result&&result.rows.every(row=>c.measureText(row).width<=width))return result
 // No natural breaks. Split on grapheme boundaries when possible.
 const chars=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter().segment(text),s=>s.segment):Array.from(text)
 const step=Math.max(1,Math.ceil(chars.length/count)),rows=[]
 for(let i=0;i<chars.length;i+=step)rows.push(chars.slice(i,i+step).join(''))
 return {size:minSize,font:font(minSize),rows}
}

function caption(c,{name,title,story,gift,number}){
 const heading=lines(c,title,s=>('800 '+s+'px Bricolage, sans-serif'),108,76,950,1)
 const multi=heading.rows.length>0&&heading.size===76&&c.measureText(title).width>950&&title.includes(' ')
 const label=multi?lines(c,title,s=>'800 '+s+'px Bricolage, sans-serif',86,62,950,2):heading
 const words=lines(c,story,s=>'600 '+s+'px Hanken, sans-serif',label.rows.length>1?42:48,34,900,3)
 const signature=(gift?'From ':'By ')+name
 const nameplate=lines(c,signature,s=>'italic 700 '+s+'px Letter, Georgia, serif',70,46,820,1)
 c.textAlign='center';c.textBaseline='middle'
 c.shadowColor='#43092299';c.shadowBlur=3;c.shadowOffsetY=5
 const lineHeight=label.size*.99,leading=words.size*1.18
 let y=1296-(lineHeight*label.rows.length+nameplate.size+leading*words.rows.length+44)/2
 c.fillStyle='#fff2d7';c.font=label.font
 for(const row of label.rows){c.fillText(row,X,y+lineHeight*.5,950);y+=lineHeight}
 c.font=nameplate.font;c.fillStyle='#ffcdc1'
 c.fillText(signature,X,y+nameplate.size*.5+12,820);y+=nameplate.size+44
 c.font=words.font;c.fillStyle='#fff5e0';c.shadowOffsetY=2
 for(const row of words.rows){c.fillText(row,X,y+leading*.5,910);y+=leading}
 c.fillStyle='#ffdbcb'
 c.font='800 31px Hanken, sans-serif'
 const serial=number==null?'':' '+String(number).padStart(3,'0')
 if('letterSpacing' in c)c.letterSpacing='4px'
 c.fillText((gift?'GIFT':'ORNAMENT')+serial+'   /   CHRISTMAS 2026',X,1531,900)
 if('letterSpacing' in c)c.letterSpacing='0px'
 c.font='italic 39px Georgia, serif'
 c.fillText('One tree. A little piece of everyone.',X,1591,930)
 c.shadowColor='transparent'
}

function miniature(c,image,gift){
 const side=722,y=368,x=X-side/2
 c.save()
 if(!gift){
  c.shadowColor='#440f20b0';c.shadowOffsetX=3;c.shadowOffsetY=4;c.shadowBlur=6
  c.lineWidth=9;c.lineCap='round';c.strokeStyle='#ffdfba'
  c.beginPath();c.moveTo(X,361);c.lineTo(X,y+side*.485);c.stroke()
  c.shadowColor='transparent';c.strokeStyle='#ce3c45';c.lineWidth=5
  c.beginPath()
  for(let t=367;t<y+side*.48;t+=11){c.moveTo(X-2,t-2);c.lineTo(X+2,t+2)}
  c.stroke()
 }
 c.imageSmoothingQuality='high'
 c.shadowColor='#27081cd9';c.shadowBlur=33;c.shadowOffsetX=4;c.shadowOffsetY=35
 c.drawImage(image,x,y,side,side)
 c.restore()
}

export async function knitStory({image,name,title,story='',gift=false,number}){
 const canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
 await Promise.allSettled(['800 100px Bricolage','600 44px Hanken','italic 700 70px Letter'].map(f=>document.fonts?.load(f)))
 chart(c,gift)
 knit(c)
 miniature(c,image,gift)
 caption(c,{name,title,story,gift,number})
 return canvas
}
