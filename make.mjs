import fs from 'node:fs'
import {build} from 'esbuild'
let page=fs.readFileSync('demo.html','utf8').replace('ROOM_CSS',fs.readFileSync('room.css','utf8'))
// Two layers share a small, deterministic flake texture.
let seed=17
const random=()=>((seed=seed*16807%2147483647)/2147483647)
const flakes=Array.from({length:49},()=>
 `<circle cx="${Math.floor(random()*220)+2}" cy="${Math.floor(random()*220)+2}" r="${(.44+random()*1.32).toFixed(2)}" opacity="${(.39+random()*.58).toFixed(2)}"/>`)
const tile=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224" fill="white">${flakes.join('')}</svg>`
page=page.replace('SNOW_TILE',`url("data:image/svg+xml;base64,${Buffer.from(tile).toString('base64')}")`)
for(const font of ['dm-sans','fraunces']){
let dir=(fs.existsSync('node_modules')?'':'../')+'node_modules/@fontsource-variable/'+font
page=page.replace('$'+font,fs.readFileSync(dir+'/files/'+font+'-latin-wght-normal.woff2','base64'))
page+='\n<!-- '+font+'\n'+fs.readFileSync(dir+'/LICENSE','utf8')+' -->'
}
page+='\n<!-- '+fs.readFileSync((fs.existsSync('node_modules')?'':'../')+'node_modules/three/LICENSE','utf8')+' -->'
fs.mkdirSync('dist',{recursive:true})
for(const preview of [false,true]){
 const result=await build({entryPoints:['tree.js'],bundle:true,write:false,format:'iife',
  minify:true,target:['es2020'],define:{GROWTH_PREVIEW:String(preview)}})
 let html=page.replace('TREE_JS',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
 if(preview){
  html=html.replace('</style>',fs.readFileSync('growth-preview.css','utf8')+'</style>')
   .replace('<title>Virtual Christmas Tree</title>',`<title>Tree growth preview</title><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="connect-src 'none'">`)
 }
 fs.writeFileSync(preview?'dist/growth.html':'dist/index.html',html)
}
fs.copyFileSync('star.svg','dist/star.svg')
for(const file of ['cabin.webp','cabin-portrait.webp'])fs.copyFileSync(file,'dist/'+file)
