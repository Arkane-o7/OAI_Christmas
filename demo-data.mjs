// Fictional examples for the loopback server only. IDs stay stable across restarts.
import {capacity,giftCapacity} from './lib/community.mjs'

function playerOneSolo(){
 // A cherry-red electric guitar with a playable-looking controller for its body.
 // The same outline gives the lacquered face a thin binding and a deep red back.
 const body=[-72,-42,-63,-5,-56,6,-46,11,-30,10,-15,3,15,3,30,10,46,11,56,6,63,-5,72,-42,
  70,-50,63,-55,55,-55,32,-34,-32,-34,-55,-55,-63,-55,-70,-50]
 const inset=scale=>body.map((v,i)=>Math.round(v*scale-(i%2?19*(1-scale):0))).join(',')
 return [
  '961836.fff2d2.f52d4a.172142.ffbb37.2be2b2.499dff.ff704c.b76833',
  'p1,-1,18,'+body.join(','),'p2,9,3,'+inset(.965),'p3,11,3,'+inset(.91),
  // Maple neck, headstock, tuning keys and dark fretboard.
  'b9,0,22,3,11,28,5','p3,5,11,-11,42,-15,62,-9,68,9,68,15,62,11,42',
  ...[48,59].flatMap(y=>['b5,0,'+y+',5,17,1,1',...[-18,18].map(x=>'e2,'+x+','+y+',5,3,4,3')]),
  'b4,0,21,11,10,24,3',
  ...[3,10,19,30,43].map(y=>'b5,0,'+y+',15,10,1,1'),
  // Pickups, bridge and strings.
  'b4,0,-14,14,14,14,2','b2,0,-7,16,12,2,1','b2,0,-15,16,12,2,1','b5,0,-24,16,12,3,2',
  ...[-5,0,5].map(x=>'t2,1,'+x+',55,11,'+x+',43,17,'+x+',3,17,'+x+',-24,19'),
  // Thumb pads, directional cross, four candy buttons and a tremolo arm.
  ...[-41,41].flatMap(x=>['e4,'+x+',-13,13,20,20,4','r5,'+x+',-13,15,19,19,1']),
  'p2,18,4,-45,0,-37,0,-37,-9,-28,-9,-28,-17,-37,-17,-37,-26,-45,-26,-45,-17,-54,-17,-54,-9,-45,-9',
  'e5,41,-3,18,5,5,4','e6,41,-23,18,5,5,4','e7,31,-13,18,5,5,4','e8,51,-13,18,5,5,4',
  't5,1,10,-24,18,18,-22,21,23,-12,23','e2,23,-11,23,2,6,2,-22'
 ].join('~')
}
const figure=(name,title,story,character,keepsake,headwear,palette,emblem)=>
 ({name,title,story,style:{character,keepsake,headwear,palette,emblem}})
const toy=(name,title,story,shape,tint)=>({name,title,story,shape,tint})

const ornaments=[
 {name:'Kit',title:'Player One Solo',story:'My brother took the last controller. I plugged in my guitar and played the boss music.',art:playerOneSolo()},
 figure('Pip','Side B of Christmas','I made a mixtape for the night bus. The driver asked for a copy.','fox','vinyl','headphones','berry','music'),
 figure('Bolt','One More Take','My camera timer caught all twelve of us blinking. Best photo of the year.','robot','camera','beanie','frost','bolt'),
 toy('Dot','Do Not Disturb','I can still hear Dad opening the biscuit tin from two rooms away.',18,'#e03f54'),
 figure('Mochi','Lunar Crumbs','The moon is a biscuit. I have a space suit and a very good reason to go up there.','rabbit','moon','space','lilac','star'),
 toy('Rio','Last Train Home','Saved you a window seat. The fogged-up glass is all yours to draw on.',7,'#3278cf'),
 figure('Mallow','Cocoa for Two','The second mug is for whoever finds me on this branch.','bear','coffee','santa','spruce','heart'),
 toy('Fern','Leave a Light On','Follow the smell of cinnamon. Our doorbell broke so just yell your favourite carol.',3,'#dd4d40'),
 figure('Juno','Flight 25','I taught a penguin to fly. All it took was one tiny plane.','penguin','biplane','pilot','sunset','comet'),
 toy('Sol','The Spare Ring','I asked for a hula hoop. Someone got the scale a little wrong.',12,'#ca87dc'),
 figure('Fig','A Very Fine Hat','I came to paint a portrait and left with blue paw prints on the ceiling.','cat','brush','beret','rose','spark'),
 toy('Rue','Five More Pages','The bookmark is a receipt for three hot chocolates and a missing afternoon.',6,'#109887'),
 figure('Ollie','Midnight Checkmate','Grandma beat me in six moves. Again. I am bringing a chess clock next year.','owl','chess','wizard','midnight','snow'),
 toy('Nori','The Big Slice','Left one slice for Santa. The carrots are between him and the reindeer.',19,'#ea5044'),
 figure('Bram','Royal Beekeeper','Each bee gets a tiny scarf. We are going to need quite a lot of yarn.','panda','bee','crown','marine','leaf'),
 toy('Sky','Room for One More','I packed our entire holiday into one balloon. Please hold the string.',9,'#e16fa0'),
 figure('Lux','Orbit Delivery','A cake floats beautifully in zero gravity. The frosting is another story.','astronaut','cake','space','berry','star'),
 toy('Dew','Mushroom Inn','Free rooms for any snail caught in the snow. Knock twice on the stem.',13,'#e33635'),
 toy('Lark','Kitchen Encore','Two wooden spoons and a saucepan were all we needed for a full house.',35,'#448ccc'),
 toy('Twig','The Early Riser','Moved the alarm to sunrise. Nobody told me that was three months away.',24,'#fa9943')
]
const gifts=[
 figure('Pepper','The Last Slice','For the crew who stayed to stack chairs. I hid the good pizza behind the salad.','fox','pizza','santa','spruce','heart'),
 toy('Indie','A Roll of Firsts','For every first-timer who showed up alone and left in the group photo.',4,'#d33551'),
 figure('Clover','Tiny Night Shift','For everyone who kept the lights on past midnight. Your next coffee is on me.','robot','coffee','headphones','lilac','music')
]

export function demoRows(n,g){
 const start=Date.now()-10000
 function batch(count,limit,offset,kind,examples){
  return Array.from({length:Math.min(count,limit)},(_,i)=>{
   const slot=offset+i,id='demo-'+kind+'-'+(i+1),created=start+slot
   const sample=examples[i%examples.length],round=Math.floor(i/examples.length)
   const design={...sample,name:round?sample.name+' '+(round+1):sample.name}
   return {slot,kind,id,revision:id,owner:'demo:'+slot,created,updated:created,design}
  })
 }
 return batch(n,capacity,0,'ornament',ornaments).concat(batch(g,giftCapacity,capacity,'gift',gifts))
}
