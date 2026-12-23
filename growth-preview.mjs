// Used only in growth.html. These fixtures never enter the shared tree.
import {wardrobe} from './lib/styles.mjs'

export function previewGrowth(showCommunity,kinds,palette,motion){
 const names='Robin Mina Jasper Amari Lumi Noel Theo Ally Jo Rain Sami Luca Avery Kim Tess Kiran Ari Aya Nina Lou'.split(' ')
 const records=Array.from({length:150},(_,slot)=>{
  const shape=(slot*11+Math.floor(slot/39)*7)%kinds.length
  const design={
   name:names[slot%names.length]+' '+(1+Math.floor(slot/names.length)),
   title:kinds[shape],shape,tint:palette[(slot*5)%palette.length],
   story:'A sample ornament for the growth preview.'
  }
  if(slot%5===2||slot%7===1){
   design.style=Object.fromEntries(Object.entries(wardrobe).map(([key,list],i)=>[key,list[(slot*(2*i+1)+i)%list.length]]))
   const name=design.style.character
   design.title=name[0].toUpperCase()+name.slice(1)
  }
  return {slot,revision:'demo-'+slot,design}
 })
 const steps=[0,10,50,100,150]
 const $=id=>document.getElementById(id)
 const nav=document.createElement('div'),play=document.createElement('button')
 nav.id='stages'
 nav.setAttribute('role','group')
 nav.setAttribute('aria-label','Sample ornament count')
 play.className='soft'
 $('create').remove()
 $('add').replaceWith(nav)
 document.querySelector('footer .row').prepend(play)
 $('browse').before(nav)
 document.querySelector('.brand span').textContent='Growth preview'
 let timer=null,index=0
 function select(i){
  index=i
  for(const [j,btn] of Array.from(nav.children).entries())btn.setAttribute('aria-pressed',String(i===j))
  showCommunity({records:records.slice(0,steps[i]),mine:null})
  $('browse').hidden=false
  $('browse').disabled=i===0
 }
 function stop(){
  clearTimeout(timer);timer=null
  play.textContent='▶'
  play.setAttribute('aria-label',index===0||index===steps.length-1?'Play growth from the beginning':'Continue growth')
 }
 function run(i){
  select(i)
  if(i===steps.length-1){stop();return}
  play.textContent='Ⅱ'
  play.setAttribute('aria-label','Pause growth')
  timer=setTimeout(()=>run(i+1),i===0?1900:2750)
 }
 for(const [i,count] of steps.entries()){
  const btn=document.createElement('button')
  btn.textContent=count
  btn.onclick=()=>{stop();select(i)}
  nav.append(btn)
 }
 play.onclick=()=>{if(timer!==null)stop();else run(index===steps.length-1?0:index)}
 document.addEventListener('pointerdown',e=>{if(e.target!==play)stop()},{passive:true})
 document.addEventListener('keydown',e=>{if(e.target!==play)stop()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 motion.addEventListener('change',stop)
 if(motion.matches){stop();select(0)}else run(0)
}
