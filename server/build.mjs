// The private Sites checkout has a Worker manifest. Keep the local Vite
// build available to preview. Never include the local test identity adapter.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { build } from 'esbuild'

if (existsSync('.openai/hosting.json')) {
  const manifest = JSON.parse(readFileSync('.openai/hosting.json','utf8'))
  if (manifest.static || manifest.d1!=='DB'||manifest.r2!=='BUCKET') throw Error('Expected the Sites Worker manifest.')
  const assets={}
  for (const file of ['index.html',...readdirSync('.client-build/assets').map(f=>'assets/'+f)]) {
    const mime={'.woff2':'font/woff2','.woff':'font/woff','.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8'}[extname(file)]
    if (!mime) throw Error('Unexpected asset '+file)
    assets['/'+file]=[mime,readFileSync('.client-build/'+file,'base64')]
  }
  mkdirSync('dist/.openai',{recursive:true})
  writeFileSync('dist/.openai/hosting.json',JSON.stringify(manifest))
  await build({entryPoints:['server/site.mjs'],outfile:'dist/server/index.js',bundle:true,
    format:'esm',platform:'browser',target:'es2022',define:{__ASSETS__:JSON.stringify(assets)}})
}
