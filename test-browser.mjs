// GitHub's disposable runner only. Use the real browser bundle and API with
// a loopback memory store. Do not contact ChatGPT or a deployed tree.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'

const origin='http://127.0.0.1:4318'
const draft=origin+'/present/art/Orchid-Tea/I-grow-my-own-morning/206078.F59C33.FFECAC.E86A91.507635~l1,0,0,-40,18,18,-33,27,27,-22,34,34,5,38,38,10,37,37~r2,0,10,0,37,37,2,0,90,0~t2,4,31,5,0,55,10,0,49,-17,0,31,-21,0~p5,2,5,5,20,25,35,35,33,13,21~e4,-13,46,0,18,9,7,-20~b1,0,0,0,6,4,3'
const server=spawn(process.execPath,['dev.mjs','50','4'],{
 env:{...process.env,PORT:'4318'},stdio:['ignore','pipe','inherit']
})
let browser
try{
 const [ready]=await once(server.stdout,'data',{signal:AbortSignal.timeout(12000)})
 const link=ready.toString().trim().split(/\s+/).at(-1)
 assert.ok(link.startsWith(origin+'/#coordinator='),'Missing local invitation')
 if(process.env.GITHUB_ACTIONS)console.log('::add-mask::'+link.split('=')[1])
 browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader']})
 const errors=[]
 async function open(width,height){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  page.setDefaultTimeout(25000)
  page.on('pageerror',error=>errors.push(error.name))
  return page
 }
 const author=await open(1366,768)
 await author.goto(link)
 await author.locator('#present[open]').waitFor()
 assert.equal(author.url(),origin+'/')
 const ai=new URL(await author.locator('#giftAI').getAttribute('href'))
 assert.equal(ai.origin,'https://chatgpt.com')
 assert.ok(ai.searchParams.get('prompt').includes(origin+'/present/art/'))
 assert.ok(!ai.href.includes('coordinator')&&!ai.href.includes(link.split('=')[1]))
 await author.goto(draft)
 await author.locator('#hang:enabled').waitFor()
 await author.locator('#name').fill('Pip')
 await author.locator('#story').fill('A cup for everyone')
 await author.locator('#hang').click()
 await author.locator('#coordinate').click()
 await author.locator('#giftVisit').click()
 await author.locator('#edit').waitFor()
 const publicURL=author.url()
 assert.ok(publicURL.startsWith(origin+'/#keepsake='))
 await author.locator('#edit').click()
 assert.equal(await author.locator('#name').inputValue(),'Pip')
 await author.locator('#story').fill('A second cup for everyone')
 await delay(1550) // The API has a 1.5-second cooldown between edits.
 await author.locator('#hang').click()
 await author.locator('#coordinate').click()
 await author.locator('#giftVisit').click()
 await author.getByText('A second cup for everyone',{exact:true}).waitFor()
 assert.equal(author.url(),publicURL)
 const back=author.getByRole('button',{name:'Back to the tree'})
 await back.click()
 await author.locator('#browse').waitFor()
 assert.equal(author.url(),origin+'/')
 await author.close()
 console.log('Desktop coordinator invitation, preview, posting, editing and back navigation passed')

 const guest=await open(390,844)
 await guest.goto(publicURL)
 await guest.getByText('A second cup for everyone',{exact:true}).waitFor()
 assert.equal(await guest.locator('#edit').isVisible(),false)
 const home=guest.locator('#home')
 const bounds=await home.boundingBox(),tools=await guest.locator('#find').boundingBox()
 assert.ok(bounds.height>=44&&bounds.x>=0&&bounds.x+bounds.width<tools.x)
 await home.click()
 await guest.locator('#browse').waitFor()
 assert.equal(await guest.locator('#coordinate').isVisible(),false)
 await guest.locator('#earlier').waitFor()
 if(await guest.locator('.sender:visible').count()===1)await guest.locator('#earlier').click()
 await guest.locator('.sender:visible').nth(3).waitFor()
 assert.equal(await guest.locator('.sender:visible').count(),4)
 await guest.goto(draft)
 await guest.locator('#useInvite').waitFor()
 await guest.locator('#name').fill('Echo')
 await guest.locator('#story').fill('My draft')
 await guest.locator('#useInvite').click()
 await guest.locator('#inviteURL').fill(publicURL)
 await guest.locator('#unlock').click()
 await guest.locator('#inviteError').waitFor()
 await guest.locator('#inviteURL').fill(link)
 await guest.locator('#unlock').click()
 await guest.locator('#hang:enabled').waitFor()
 assert.equal(await guest.locator('#name').inputValue(),'Echo')
 assert.equal(await guest.locator('#story').inputValue(),'My draft')
 assert.equal(await guest.locator('#inviteURL').inputValue(),'')
 assert.equal(await guest.locator('#remove').isVisible(),false)
 assert.deepEqual(errors,[])
 console.log('Mobile guest, gift paging, public link and private draft recovery passed')
}finally{
 server.kill()
 await browser?.close()
}
