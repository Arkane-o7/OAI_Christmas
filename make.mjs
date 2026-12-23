import fs from 'node:fs'
import {build} from 'esbuild'
let code=(await build({entryPoints:['tree.js'],bundle:true,write:false,format:'iife',minify:true,target:['es2020']})).outputFiles[0].text
let page=fs.readFileSync('demo.html','utf8').replace('CABIN_WEBP',fs.readFileSync('cabin.webp','base64')).replace('TREE_JS',()=>code.replaceAll('</script','<\\/script'))
for(const font of ['dm-sans','fraunces']){
let dir=(fs.existsSync('node_modules')?'':'../')+'node_modules/@fontsource-variable/'+font
page=page.replace('$'+font,fs.readFileSync(dir+'/files/'+font+'-latin-wght-normal.woff2','base64'))
page+='\n<!-- '+font+'\n'+fs.readFileSync(dir+'/LICENSE','utf8')+' -->'
}
page+='\n<!-- '+fs.readFileSync((fs.existsSync('node_modules')?'':'../')+'node_modules/three/LICENSE','utf8')+' -->'
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/index.html',page)
fs.copyFileSync('star.svg','dist/star.svg')
