import { useEffect, useSyncExternalStore } from 'react'
import { fixture, members, updateMembers, type Member } from './collection'

export type Access = 'owner' | 'coordinator' | 'co-lead' | 'guest' | 'visitor' | 'sample'
interface Shared {
  role: Access
  members: Member[]
  mine: number | null
  letters: {box:number; message:string}[]
}
type Draft = Pick<Member,'name'|'color'|'motif'> & {art:string|null;thumb?:string}
export type Grant = {id:string;role:'co-lead'|'coordinator';name:string|null;expires:number;joined:number}
let current:Shared & {offline:boolean} = { role:fixture?'sample':'guest',members,mine:null,letters:[],offline:false }
const listeners = new Set<()=>void>()
const subscribe=(cb:()=>void)=>{ listeners.add(cb); return ()=>{listeners.delete(cb)} }
function set(next:typeof current){
  updateMembers(next.members)
  current={...next,members}
  listeners.forEach(cb=>cb())
}
let nextRead=Promise.resolve()
let etag=''
async function response(path:string, data?:unknown) {
  try {
    return await fetch('/api/'+path,{
      method:data===undefined?'GET':'POST',
      headers:{'X-Collective':'1',...(data===undefined?
        (path==='room'&&etag?{'If-None-Match':etag}:{}) : {'Content-Type':'application/json'})},
      body:JSON.stringify(data), cache:'no-store',signal:AbortSignal.timeout(14000)
    })
  } catch { throw Error('The room is offline. Check your connection and try again.') }
}
async function read<T>(res:Response):Promise<T> {
  if (!res.headers.get('content-type')?.includes('application/json')) throw Error('The room is unavailable. Try reloading.')
  const data=await res.json()
  if (!res.ok) throw Error(data.error || 'Please try again.')
  return data
}

export function refresh() {
  const run=nextRead.then(fetchRoom)
  nextRead=run.catch(()=>{})
  return run
}
async function fetchRoom() {
  if (fixture) return
  const res=await response('room')
  if (res.status===304) {
    if (current.offline) set({...current,offline:false})
    return
  }
  const next=await read<Shared>(res)
  etag=res.headers.get('ETag')??''
  set({...next,offline:false})
}

export async function signedIn() {
  return (await read<Shared>(await response('room'))).role !== 'visitor'
}

export async function accept(token:string){
  await read(await response('join',{token}))
  history.replaceState(null,'',location.pathname)
}
export function useShared() {
  const room=useSyncExternalStore(subscribe,()=>current)
  useEffect(()=>{
    if (fixture || room.role==='visitor' || room.role==='guest') return
    let busy=false
    const sync=async ()=>{
      if (busy||document.hidden) return
      busy=true
      try { await refresh() } catch { if (!current.offline) set({...current,offline:true}) }
      finally { busy=false }
    }
    const timer=setInterval(sync,8000)
    document.addEventListener('visibilitychange',sync)
    window.addEventListener('online',sync)
    return ()=>{
      clearInterval(timer)
      document.removeEventListener('visibilitychange',sync)
      window.removeEventListener('online',sync)
    }
  },[room.role])
  return room
}

export const guestList=async()=>read<Grant[]>(await response('guests'))
export async function invite(role:Grant['role']) {
  const {token}=await read<{token:string}>(await response('invite',{role}))
  return location.origin+location.pathname+'#invite='+token
}
export const revoke=async(id:string)=>{
  await read(await response('revoke',{id}))
  await refresh()
}
export async function writeLetter(box:number,message:string|null){
  await read(await response('letter',{box,message}))
  await refresh()
}
export async function takeDown(member:Member){
  await read(await response('ornament',{remove:true,previous:member.revision}))
  await refresh()
}

// Retries within an edit keep the same key only for the exact same design.
// A new edit always starts from the revision that the visitor saw.
export function newEdit(member?:Member) {
  let last='', requestId=''
  return {
    member,
    async save(draft:Draft) {
      const serialized=JSON.stringify(draft)
      if (last!==serialized) { last=serialized; requestId=crypto.randomUUID() }
      const result=await read<{slot:number}>(await response('ornament',{
        ...draft,previous:member?.revision??null,requestId,
      }))
      await refresh()
      return result.slot
    },
  }
}
