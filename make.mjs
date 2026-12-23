import fs from 'node:fs'
import {build} from 'esbuild'
let code=(await build({entryPoints:['tree.js'],bundle:true,write:false,format:'iife',minify:true,target:['es2020']})).outputFiles[0].text
let page=fs.readFileSync('demo.html','utf8').replace('ROOM_CSS',fs.readFileSync('room.css','utf8')).replace('TREE_JS',()=>code.replaceAll('</script','<\\/script'))
// Two layers share a small, deterministic flake texture.
let seed=17
const random=()=>((seed=seed*16807%2147483647)/2147483647)
const flakes=Array.from({length:49},()=>
 `<circle cx="${Math.floor(random()*220)+2}" cy="${Math.floor(random()*220)+2}" r="${(.44+random()*1.32).toFixed(2)}" opacity="${(.39+random()*.58).toFixed(2)}"/>`)
const tile=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224" fill="white">${flakes.join('')}</svg>`
page=page.replace('SNOW_TILE',`url("data:image/svg+xml;base64,${Buffer.from(tile).toString('base64')}")`)
page=page.replace('INTERFACE_CSS',fs.readFileSync('interface.css','utf8'))
page=page.replace('BOX_CSS',fs.readFileSync('box.css','utf8'))
page=page.replace('$letter',fs.readFileSync('fonts/letter.woff','base64'))
page+='\n<!-- '+fs.readFileSync('fonts/OFL.txt','utf8')+' -->'
page+='\n<!-- '+fs.readFileSync('lucide-LICENSE.txt','utf8')+' -->'
for(const icon of ['star','baubles']){
 page=page.replace('$'+icon,'data:image/svg+xml;base64,'+fs.readFileSync(icon+'.svg','base64'))
}
for(const font of ['hanken-grotesk','bricolage-grotesque']){
let dir=(fs.existsSync('node_modules')?'':'../')+'node_modules/@fontsource-variable/'+font
page=page.replace('$'+font,fs.readFileSync(dir+'/files/'+font+'-latin-wght-normal.woff2','base64'))
page+='\n<!-- '+font+'\n'+fs.readFileSync(dir+'/LICENSE','utf8')+' -->'
}
page+='\n<!-- '+fs.readFileSync((fs.existsSync('node_modules')?'':'../')+'node_modules/three/LICENSE','utf8')+' -->'
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/index.html',page)
fs.copyFileSync('star.svg','dist/star.svg')
for(const file of ['cabin.webp','cabin-portrait.webp'])fs.copyFileSync(file,'dist/'+file)
