import {knitStory} from './knit.mjs'

export function postcards({current,paint,notify}){
 const $=id=>document.getElementById(id)
 const dialog=$('postcard')
 const publicUrl=item=>location.origin+'/#keepsake='+encodeURIComponent(item.uid)
 let url,file,record,run=0
 function reset(){
  ++run
  if(url)URL.revokeObjectURL(url)
  url=file=record=null
  $('saveCard').hidden=$('sendCard').hidden=$('publicLink').hidden=true
  $('proof').replaceChildren()
 }
 dialog.addEventListener('close',reset)
 async function copy(item){
  const link=publicUrl(item)
  try{
   await navigator.clipboard.writeText(link)
   if(dialog.open)$('cardMsg').textContent='Public link copied.'
   else notify('Public link copied')
  }catch{
   if(!dialog.open)open(item,false)
   $('publicLink').hidden=false;$('publicLink').value=link;$('publicLink').select()
   $('cardMsg').textContent='Copy this link to share the published keepsake.'
  }
 }
 $('share').onclick=async()=>{
  const item=current()
  if(!item?.uid)return
  if(navigator.share){
   try{await navigator.share({title:item.title,text:item.title+' · '+item.owner,url:publicUrl(item)});return}
   catch(err){if(err.name==='AbortError')return}
  }
  await copy(item)
 }
 $('copyLink').onclick=()=>record&&copy(record)
 $('sendCard').onclick=async()=>{
  if(!file)return
  try{await navigator.share({files:[file]})}
  catch(e){if(e.name!=='AbortError')$('cardMsg').textContent='Save the PNG to share it from your photos.'}
 }
 $('keepsake').onclick=()=>open(current(),true)
 async function open(item,render){
  if(!item?.uid)return
  reset()
  const id=run
  record=item
  $('cardTitle').textContent=render?'Christmas in stitches':'Share this keepsake'
  $('cardMsg').textContent=render?'Knitting your story…':''
  dialog.showModal()
  if(!render)return
  try{
   await document.fonts.ready
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   if(id!==run)return
   const image=document.createElement('canvas')
   image.width=image.height=1040
   paint(image,item.design)
   const card=await knitStory({image,name:item.owner,title:item.title,story:item.story,gift:item.gift,number:item.number})
   if(id!==run)return
   $('proof').replaceChildren(card)
   card.setAttribute('aria-label',item.title+' by '+item.owner)
   const blob=await new Promise(resolve=>card.toBlob(resolve,'image/png'))
   if(id!==run)return
   if(!blob)throw Error('Image export failed')
   url=URL.createObjectURL(blob)
   const save=$('saveCard')
   save.href=url;save.download='Christmas-'+String(item.number).padStart(3,'0')+'.png';save.hidden=false
   $('cardMsg').textContent='Instagram Story · 1080 × 1920'
   if(typeof File!=='undefined'&&navigator.canShare){
    file=new File([blob],save.download,{type:'image/png'})
    $('sendCard').hidden=!navigator.canShare({files:[file]})
   }
  }catch(e){
   if(run===id)$('cardMsg').textContent='Couldn’t finish the image. Close and retry or copy the link.'
  }
 }
}
