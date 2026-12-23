// The URL, editor and server share the same finite set of safe geometry parameters.
export const wardrobe={
 character:['robot','astronaut','fox','cat','bear','rabbit','owl','penguin','panda'],
 keepsake:['planet','star','rocket','gamepad','camera','book','coffee','laptop','guitar','flower','cake','heart','telescope','brush','chess','vinyl','train','whale','drum','medal','balloon','mushroom','biplane','cottage','pizza','bee','pencil','moon'],
 headwear:['pilot','beanie','crown','headphones','santa','space','beret','wizard'],
 palette:['midnight','spruce','berry','frost','lilac','sunset','rose','marine'],
 emblem:['comet','heart','bolt','star','snow','leaf','music','spark']
}
export const keys=Object.keys(wardrobe)
export function validStyle(s){
 return !!s&&keys.every(k=>wardrobe[k].includes(s[k]))
}
export function cleanStyle(s){
 return validStyle(s)?Object.fromEntries(keys.map(k=>[k,s[k]])):null
}
