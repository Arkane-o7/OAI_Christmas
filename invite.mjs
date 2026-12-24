// Host-only command. Never imported by the website. Only public GETs leave
// this machine. The private part of the link is assembled in the terminal.
import {invitationToken} from './gift.mjs'

async function invite(host,key){
 if(!host)throw Error('Run npm run invite -- https://your-tree-host')
 const site=new URL(host)
 if(site.protocol!=='https:'||site.pathname!=='/'||site.search||site.hash||site.username||site.password)
  throw Error('Use the final HTTPS address of your own tree, without a path or a private link.')
 const link=site.origin+'/#coordinator='+(key?.trim()||'')
 if(!invitationToken(link,site.origin))
  throw Error('Set the same TREE_COORDINATOR_KEY as the deployment in your private environment.')
 const get=async path=>{
  const response=await fetch(site.origin+path,{redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw Error('The public tree could not be reached. Check the host, access settings and Blob connection.')
  return response
 }
 const page=await (await get('/')).text()
 if(!page.includes('id="inviteForm"'))throw Error('This host does not serve the updated coordinator flow.')
 const tree=await (await get('/api/tree')).json()
 if(!Array.isArray(tree.records)||!Array.isArray(tree.gifts)||!tree.invitesReady)
  throw Error('Check the private store and coordinator settings on this deployment.')
 if(tree.gifts.length>=48)throw Error('All gift positions are already taken.')
 console.log('Tree and invitations enabled. Open the link yourself to confirm the key works before sending it.')
 console.log('Send privately to coordinators only. Anyone with this link can leave a present.\n')
 console.log('Leave a present under our Christmas tree! Open this in your regular browser, make a gift with ChatGPT or by hand, then sign it and tap “Leave under the tree”. Please keep this link private.\n'+link)
}

try{await invite(process.argv[2],process.env.TREE_COORDINATOR_KEY)}
catch(error){
 console.error(error instanceof TypeError?'Check the HTTPS address, network and redirects. Use the final tree host.':error.message)
 process.exitCode=1
}
