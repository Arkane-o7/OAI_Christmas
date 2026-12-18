import { useEffect, useState } from 'react'
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import { parcels } from './room/presents'
import { invite, guestList, revoke, writeLetter, type Grant, type useShared } from './shared'

type Props = { shared:ReturnType<typeof useShared>; back:()=>void; close:()=>void }
export function Host({shared,back,close}:Props) {
  const [gifts,showGifts]=useState(false)
  const [guests,setGuests]=useState<Grant[]>([])
  const [role,setRole]=useState<Grant['role']>('co-lead')
  const [link,setLink]=useState('')
  const [copied,setCopied]=useState(false)
  const [confirm,setConfirm]=useState<string>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [box,setBox]=useState(0)
  const letter=shared.letters.find(item=>item.box===box)?.message
  const [message,setMessage]=useState(letter??'')
  const [saved,setSaved]=useState(false)
  const owner=shared.role==='owner'

  async function run(job:()=>Promise<void>){
    setBusy(true)
    setError('')
    try { await job() }
    catch(err){ setError(err instanceof Error?err.message:'Please try again.') }
    finally { setBusy(false) }
  }
  const readGuests=async()=>setGuests(await guestList())
  useEffect(()=>{void run(readGuests)},[])
  function tab(isGift:boolean) {
    showGifts(isGift)
    setError('')
    setConfirm(undefined)
    if (!isGift) void run(readGuests)
  }
  async function copy(){
    try { await navigator.clipboard.writeText(link); setCopied(true) }
    catch {setError('Select the link and copy it manually.')}
  }
  async function make(){
    setCopied(false)
    setLink(await invite(role))
    await readGuests()
  }
  async function save(text:string|null) {
    await writeLetter(box,text)
    setSaved(true)
    setMessage(text??'')
  }

  return <div className="guide hosts">
    <button className="close" onClick={close} aria-label="Close guide"><XIcon /></button>
    <button className="previous" onClick={back} aria-label="Return to guide"><ArrowLeftIcon /></button>
    <h2>For the <em>Collective</em></h2>
    <div className="lookup-type">
      <button aria-pressed={!gifts} onClick={()=>tab(false)}>Invitations</button>
      <button aria-pressed={gifts} onClick={()=>tab(true)}>Gift notes</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {gifts ? <fieldset disabled={busy}>
      <p>Pick a present. Anyone who unwraps it can read your note.</p>
      <label>Present
        <select value={box} onChange={e=>{
          const next=Number(e.target.value)
          setBox(next)
          setMessage(shared.letters.find(item=>item.box===next)?.message??'')
          setSaved(false)
        }}>
          {parcels.map((parcel,i)=><option key={i} value={i}>{parcel.toy} · {parcel.color}</option>)}
        </select>
      </label>
      <label>Note inside
        <textarea value={message} rows={4} maxLength={140} placeholder="A wish for everyone…"
          onChange={e=>{setMessage(e.target.value.replace(/[\r\n]+/g,' '));setSaved(false)}}/>
      </label>
      <button className="primary" onClick={()=>run(()=>save(message.trim()))} disabled={!message.trim()}>Save note</button>
      {letter && <button className="secondary" onClick={()=>run(()=>save(null))}>Clear note</button>}
      {saved && <p role="status">{message?'Your note is inside the present.':'Note removed.'}</p>}
    </fieldset> : <fieldset disabled={busy}>
      <p>Anyone can visit the cabin. Each link lets one person join the shared tree with their ChatGPT account and expires after seven days.</p>
      {owner && <label>Invite as
        <select value={role} onChange={e=>{setRole(e.target.value as Grant['role']);setLink('')}}>
          <option value="co-lead">Co-lead</option><option value="coordinator">Coordinator</option>
        </select>
      </label>}
      <p>{role==='co-lead'?'Co-leads can hang and edit their own ornaments.':'Coordinators can also invite and remove co-leads and write gift notes.'}</p>
      <button className="primary" onClick={()=>run(make)}>Create invitation</button>
      {link && <div className="copy-invite">
        <input readOnly aria-label="Invitation link" value={link} onFocus={e=>e.target.select()}/>
        <button onClick={copy}>{copied?'Copied':'Copy link'}</button>
      </div>}
      {!!link && ['127.0.0.1','localhost'].includes(location.hostname) && <p>Local preview only. Test this link in a separate browser profile on this computer.</p>}
      {guests.map(g=><div key={g.id} className="guest-row">
        <span>{g.name || (g.joined?'Joined':'Unused')} · {g.role}<small>{g.joined?'Joined with':'Expires '+new Date(g.expires).toLocaleDateString()+' ·'} {g.id.slice(0,6)}</small></span>
        {confirm!==g.id ? <button onClick={()=>setConfirm(g.id)}>{g.joined?'Remove':'Revoke'}</button> : <>
          <span>{g.joined?'Remove access, ornament and gift notes?':'Revoke this link?'}</span>
          <button onClick={()=>setConfirm(undefined)}>Cancel</button>
          <button onClick={()=>run(async()=>{await revoke(g.id);setLink('');await readGuests()})}>Confirm</button>
        </>}
      </div>)}
    </fieldset>}
  </div>
}
