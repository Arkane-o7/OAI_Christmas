// The community gallery and the workshop share a single, keyboard-friendly tray.
export function setupBox({getItems,getPresets,visit,choose,paint}){
 const box=document.createElement('dialog')
 box.id='ornamentBox'
 box.setAttribute('aria-labelledby','boxTitle')
 box.innerHTML=`
 <div class="ob-lid">
  <div class="ob-line">
   <h2 id="boxTitle" tabindex="-1" autofocus></h2>
   <button type="button" class="ob-close" aria-label="Close"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-x"/></svg></button>
  </div>
  <div class="ob-actions">
   <label><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-search"/></svg>
    <input type="search" autocomplete="off" maxlength="80" enterkeyhint="search" aria-controls="ob-results" spellcheck="false">
   </label>
   <button type="button" class="ob-lucky" aria-label="Surprise me">
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/></svg><span>Surprise me</span>
   </button>
  </div>
  <div class="ob-index">
   <div role="group" aria-label="Show contributions">
    <button type="button" data-filter="all">All</button>
    <button type="button" data-filter="recent">Recent</button>
    <button type="button" data-filter="gifts">Presents</button>
   </div>
   <span role="status" aria-atomic="true"><span></span><span class="ob-unit"></span></span>
  </div>
 </div>
 <div class="ob-drawer" id="ob-results">
  <div class="ob-tray"></div>
  <div class="ob-empty"><p></p><button type="button">Show all</button></div>
 </div>`
 document.body.append(box)
 const find=selector=>box.querySelector(selector)
 const title=find('h2'),search=find('input'),lucky=find('.ob-lucky'),count=find('[role=status]')
 const filters=find('[role=group]'),tray=find('.ob-tray'),empty=find('.ob-empty')
 const fold=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 const alphabet=new Intl.Collator(undefined,{sensitivity:'base',numeric:true})
 let preset=false,directory=false,filter='all',current=-1,results=[],frame=0
 const pending=new Set(),cards=new Map()

 // Reuse portraits across filtering, scrolling and reopening the box. A revision
 // change gets a fresh thumbnail. Keep at most 8.5 MiB of RGBA pixels cached.
 const portraits=new Map()
 function paintNext(){
  frame=0
  if(!box.open)return
  const start=performance.now()
  for(const card of pending){
   pending.delete(card)
   if(!card.isConnected||card.thumb.childElementCount)continue
   const entry=card.entry
   const key=preset?'shape:'+entry.shape+':'+entry.design.tint:entry.id+':'+entry.revision
   try{
    let canvas=portraits.get(key)
    if(canvas)portraits.delete(key)
    else{
     canvas=document.createElement('canvas')
     canvas.width=canvas.height=192
     paint(canvas,entry.design)
    }
    portraits.set(key,canvas)
    if(portraits.size>60)portraits.delete(portraits.keys().next().value)
    card.thumb.append(canvas)
   }catch{
    const fallback=document.createElement('span')
    fallback.textContent=card.entry.title.slice(0,1)
    card.thumb.append(fallback)
   }
   if(performance.now()-start>=5)break
  }
  if(pending.size)frame=requestAnimationFrame(paintNext)
 }
 const observer=new IntersectionObserver(entries=>{
  for(const {target:card,isIntersecting} of entries){
   if(isIntersecting&&box.open&&card.isConnected)pending.add(card)
   else{
    pending.delete(card)
    if(cards.size>40)card.thumb.replaceChildren()
   }
  }
  if(pending.size&&!frame)frame=requestAnimationFrame(paintNext)
 },{root:tray,rootMargin:'85px 0px'})
 function reset(){
  observer.disconnect()
  cancelAnimationFrame(frame)
  frame=0
  pending.clear()
  cards.clear()
  tray.replaceChildren()
  results=[]
 }
 function close(){
  box.close()
  reset()
 }
 function select(entry){
  close()
  if(preset)choose(entry.shape)
  else visit(entry.slot)
 }
 function makeCard(entry){
  const card=document.createElement('button')
  card.type='button'
  card.className='ob-well'
  card.entry=entry
  card.innerHTML='<span class="ob-thumb" aria-hidden="true"></span><span class="ob-label"><bdi></bdi></span>'
  card.thumb=card.firstElementChild
  const label=card.lastElementChild
  label.firstElementChild.textContent=preset?entry.title:entry.owner
  if(preset){
   card.setAttribute('aria-pressed',String(entry.shape===current))
   card.setAttribute('aria-label',entry.title)
  }else{
   const caption=document.createElement('bdi')
   caption.textContent=entry.title
   label.append(caption)
   if(entry.gift){
    const tag=document.createElement('span')
    tag.className='ob-ribbon'
    tag.setAttribute('aria-hidden','true')
    tag.innerHTML='<svg viewBox="0 0 24 24"><use href="#i-gift"/></svg>'
    card.append(tag)
   }
   card.setAttribute('aria-label',(entry.gift?'Coordinator gift from ':'')+entry.owner+' · '+entry.title)
  }
  card.onclick=()=>select(card.entry)
  return card
 }
 function render(keepPosition=false){
  const input=fold(search.value.trim())
  const query=input.split(/\s+/)
  const rank=entry=>{
   if(!input)return 0
   const name=fold(entry.owner)
   return name===input?0:name.startsWith(input)?1:name.includes(input)?2:3
  }
  let rows=preset?getPresets().map((entry,shape)=>({...entry,shape})):getItems()
  rows=rows.filter(entry=>{
   if(filter==='gifts'&&!entry.gift)return false
   const words=fold((entry.owner||'')+' '+entry.title)
   return query.every(word=>words.includes(word))
  })
  if(!preset){
   if(filter==='recent'){
    rows.sort((a,b)=>b.created-a.created||b.slot-a.slot)
    rows=rows.slice(0,12)
   }else rows.sort((a,b)=>rank(a)-rank(b)||alphabet.compare(a.owner,b.owner)||a.slot-b.slot)
  }
  results=rows
  const total=rows.length
  const unit=filter==='gifts'?'present':directory?'result':'piece'
  const suffix=' '+unit+(total===1?'':'s')
  if(count.textContent!==total+suffix){
   count.firstElementChild.textContent=total
   count.lastElementChild.textContent=suffix
  }
  for(const btn of filters.children)btn.setAttribute('aria-pressed',String(filter===btn.dataset.filter))
  lucky.disabled=!total
  empty.hidden=!!total
  tray.hidden=!total
  if(!total){
   const searching=search.value.trim().length>0
   empty.firstElementChild.textContent=searching?'No matches. Try another '+(preset?'design.':'name or title.'):
    filter==='gifts'?'No presents under the tree yet.':'The box is waiting for its first ornament.'
   empty.lastElementChild.hidden=!searching&&filter==='all'
   empty.lastElementChild.textContent=searching?'Reset search':'Show all'
  }
  // Reconcile by slot to retain keyboard focus and painted thumbnails on live updates.
  const keys=rows.map(entry=>preset?entry.shape:entry.slot)
  const shown=new Set(keys)
  for(const [key,card] of cards){
   if(shown.has(key))continue
   if(card===document.activeElement)search.focus({preventScroll:true})
   pending.delete(card)
   observer.unobserve(card)
   cards.delete(key)
   card.remove()
  }
  for(let i=0;i<total;i++){
   const entry=rows[i],key=keys[i]
   let card=cards.get(key)
   if(!card||card.entry.id!==entry.id||card.entry.revision!==entry.revision||
    card.entry.owner!==entry.owner||card.entry.title!==entry.title||
    (card.entry.design!==entry.design&&JSON.stringify(card.entry.design)!==JSON.stringify(entry.design))){
    const replacement=makeCard(entry)
    if(card){
     pending.delete(card)
     observer.unobserve(card)
     const focused=card===document.activeElement
     card.replaceWith(replacement)
     if(focused)replacement.focus({preventScroll:true})
    }
    card=replacement
    cards.set(key,card)
    observer.observe(card)
   }
   if(tray.children[i]!==card)tray.insertBefore(card,tray.children[i]||null)
  }
  if(!keepPosition)tray.scrollTop=0
 }
 // The on-screen keyboard can cover much of the layout viewport on phones.
 function fitKeyboard(){
  const viewport=window.visualViewport
  if(!box.open||!viewport||viewport.scale!==1)return
  box.style.setProperty('--ob-height',viewport.height+'px')
  box.style.setProperty('--ob-top',viewport.offsetTop+'px')
 }
 window.visualViewport?.addEventListener('resize',fitKeyboard)
 window.visualViewport?.addEventListener('scroll',fitKeyboard)
 function show(mode,shape=-1){
  reset()
  preset=mode==='preset'
  directory=mode==='search'
  current=shape
  filter=mode==='gifts'?'gifts':'all'
  title.textContent=preset?'Pick a miniature':directory?'Find someone':'The Ornament Box'
  search.value=''
  search.placeholder=preset?'Find a miniature':'Name or title'
  search.setAttribute('aria-label',search.placeholder)
  filters.hidden=preset
  lucky.hidden=directory
  box.classList.toggle('ob-directory',directory)
  box.classList.toggle('ob-picker',preset)
  render()
  if(!box.open)box.showModal()
  fitKeyboard()
  if(directory)search.focus({preventScroll:true})
  else if(preset&&cards.has(current)){
   const selected=cards.get(current)
   selected.focus({preventScroll:true})
   selected.scrollIntoView({block:'center'})
  }else title.focus({preventScroll:true})
 }
 find('.ob-close').onclick=close
 box.oncancel=()=>reset()
 box.onclick=event=>{
  if(event.target!==box)return
  const r=box.getBoundingClientRect()
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close()
 }
 search.oninput=()=>render()
 search.onkeydown=event=>{
  if(event.isComposing||!results.length)return
  if(event.key==='Enter'){event.preventDefault();select(results[0])}
  if(event.key==='ArrowDown'){event.preventDefault();tray.firstElementChild.focus()}
 }
 filters.onclick=event=>{
  if(!event.target.dataset.filter)return
  filter=event.target.dataset.filter
  render()
 }
 lucky.onclick=()=>{
  const pool=preset&&results.length>1?results.filter(entry=>entry.shape!==current):results
  if(pool.length)select(pool[Math.floor(Math.random()*pool.length)])
 }
 empty.lastElementChild.onclick=()=>{
  search.value=''
  filter='all'
  render()
  search.focus({preventScroll:true})
 }
 tray.onkeydown=event=>{
  const key=event.key
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(key))return
  const index=Array.prototype.indexOf.call(tray.children,event.target)
  if(index<0)return
  event.preventDefault()
  const columns=getComputedStyle(tray).gridTemplateColumns.split(' ').length
  const target={ArrowLeft:index-1,ArrowRight:index+1,ArrowUp:index-columns,ArrowDown:index+columns,Home:0,End:results.length-1}[key]
  if(key==='ArrowUp'&&target<0)search.focus()
  else tray.children[Math.max(0,Math.min(target,results.length-1))].focus()
 }
 return {
  open:(mode='all')=>show(mode),
  pick:shape=>show('preset',shape),
  refresh:()=>{if(box.open&&!preset)render(true)},
  close
 }
}
