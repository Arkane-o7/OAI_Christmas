// Check the actual production bundle and server imports without making any
// hosted request or seeding a preview tree.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import handler from './api/tree.js'
import {presentRequest,requestFor,workLink} from './gift.mjs'
import {randomBytes} from 'node:crypto'

assert.equal(typeof handler,'function')
const html=await readFile('dist/index.html','utf8')
const config=JSON.parse(await readFile('vercel.json','utf8'))
const ids=Array.from(html.split('<script>')[0].matchAll(/\bid="([^"]+)"/g),m=>m[1])
assert.equal(ids.length,new Set(ids).size)
for(const id of ['home','inviteForm','inviteDialog','useInvite','giftAI','hang','privacy','scene'])
 assert.ok(ids.includes(id),'Missing control '+id)
for(const asset of ['cabin.webp','cabin-portrait.webp','star.svg'])
 assert.ok((await readFile('dist/'+asset)).length)
for(const marker of ['ROOM_CSS','INTERFACE_CSS','TREE_JS','BOX_CSS','SNOW_TILE','TREE_COORDINATOR_KEY','BLOB_READ_WRITE_TOKEN'])
 assert.ok(!html.includes(marker),'Unresolved placeholder or server-only name in the page')
const script=html.match(/<script>([\s\S]+?)<\/script>/)?.[1]
assert.ok(script?.length>10000)
new Script(script)
for(const path of ['art','make','present'])
 assert.ok(config.rewrites.some(r=>r.source.startsWith('/'+path+'/:')&&r.destination==='/index.html'))
const host='https://tree.example'
const invitation=host+'/#coordinator='+randomBytes(32).toString('hex')
for(const make of [requestFor,presentRequest]){
 const request=make(new URL(invitation).origin,[])
 const next=new URL(workLink(request))
 assert.equal(next.origin,'https://chatgpt.com')
 assert.equal(next.searchParams.get('prompt'),request)
 assert.ok(!request.includes('coordinator='))
 assert.ok(request.includes(host+(make===requestFor?'/art/':'/present/art/')))
}
console.log('Production imports, inlined scripts, controls, files, return routes and ChatGPT requests passed')
