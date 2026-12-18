import { useEffect, useRef, useState } from 'react'
import { FireIcon } from '@phosphor-icons/react/dist/csr/Fire'
import { SockIcon } from '@phosphor-icons/react/dist/csr/Sock'
import { TreeEvergreenIcon } from '@phosphor-icons/react/dist/csr/TreeEvergreen'
import { MoonStarsIcon } from '@phosphor-icons/react/dist/csr/MoonStars'
import { CoffeeIcon } from '@phosphor-icons/react/dist/csr/Coffee'
import { PauseIcon } from '@phosphor-icons/react/dist/csr/Pause'
import { PlayIcon } from '@phosphor-icons/react/dist/csr/Play'
import { ArrowsOutIcon } from '@phosphor-icons/react/dist/csr/ArrowsOut'
import { ArrowsInIcon } from '@phosphor-icons/react/dist/csr/ArrowsIn'
import { SnowflakeIcon } from '@phosphor-icons/react/dist/csr/Snowflake'
import { EnvelopeIcon } from '@phosphor-icons/react/dist/csr/Envelope'
import { Woodcut } from './Woodcut'
import { LeafIcon } from '@phosphor-icons/react/dist/csr/Leaf'
import { Host } from './Host'
import { Atelier } from './Atelier'
import { newEdit, takeDown, type useShared } from './shared'
import './collective.css'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import { ListIcon } from '@phosphor-icons/react/dist/csr/List'
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { GiftIcon } from '@phosphor-icons/react/dist/csr/Gift'
import { SpeakerHighIcon } from '@phosphor-icons/react/dist/csr/SpeakerHigh'
import { SpeakerSlashIcon } from '@phosphor-icons/react/dist/csr/SpeakerSlash'
import { MusicNotesIcon } from '@phosphor-icons/react/dist/csr/MusicNotes'
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { useSound } from './sound'
import { CollectionControls, Directory } from './Directory'
import type { Destination, Visit } from './useNavigation'
import { members } from './collection'
import { places, type View } from './views'

const destinations = [
  ['tree', TreeEvergreenIcon], ['hearth', FireIcon], ['stockings', SockIcon],
  ['window', MoonStarsIcon], ['table', CoffeeIcon], ['gifts', GiftIcon],
] as const

interface Props {
  shared: ReturnType<typeof useShared>
  lowPower: boolean
  togglePower: () => void
  page: Destination
  visit: Visit
  settled: boolean
  motion: boolean
  toggleMotion: () => void
}

export function Guide({page, visit, motion, toggleMotion, settled, shared, lowPower, togglePower}: Props) {
  const { view } = page
  const [finding, setFinding] = useState(false)
  const [editing, edit] = useState<ReturnType<typeof newEdit>>()
  const [hosting, host] = useState(false)
  const [removing, remove] = useState(false)
  const [failure, setFailure] = useState('')
  const mine = shared.members.find(m=>m.slot===shared.mine)
  const staff = shared.role==='owner' || shared.role==='coordinator'
  const sample = shared.role==='sample'
  const contributor = staff || shared.role==='co-lead'
  const [listening, setListening] = useState(false)
  const {mix,change,failed} = useSound(view)
  const audible = !mix.muted && mix.volume > 0 && (mix.room || mix.music)
  const dialog = useRef<HTMLDialogElement>(null)
  const [full, setFull] = useState(!!document.fullscreenElement)
  const [canExpand, setCanExpand] = useState(document.fullscreenEnabled)
  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  async function expand() {
    try {
      if (full) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setCanExpand(false)
    }
  }
  const close = () => dialog.current?.close()
  function reset() {
    edit(undefined)
    host(false)
    remove(false)
    setFinding(false)
    setListening(false)
    setFailure('')
  }
  function studio() {
    edit(newEdit(mine))
    if (!dialog.current?.open) dialog.current?.showModal()
  }
  function find() {
    setFinding(true)
    if (!dialog.current?.open) dialog.current?.showModal()
  }
  function go(next: View, slot?: number | null) {
    close()
    visit(next, slot)
  }
  return <>
    <button className="bookmark" aria-label="Explore the room" aria-haspopup="dialog"
      title="Explore the room" onClick={() => dialog.current?.showModal()}>
      <ListIcon /><span>Menu</span>
    </button>
    {(settled || view === 'stockings') && <CollectionControls page={page} visit={visit} find={find} mine={!!mine} edit={contributor ? studio : undefined} />}
    <dialog className={!editing && !hosting && !removing && !finding && !listening ? 'index' : ''} ref={dialog} aria-label={editing ? 'Your ornament' : hosting ? 'Invitations and gifts' : finding ? 'Find a name' : listening ? 'Sound settings' : 'Room guide'} onClose={reset} onClick={event => {
      if (event.target === event.currentTarget) close()
    }}>
      {editing ? <Atelier member={editing.member} back={reset} close={close} save={async draft=>{
        const slot=await editing.save(draft)
        if (dialog.current?.open) go('ornament',slot)
      }}/> : hosting ? <Host shared={shared} back={reset} close={close}/> : <div className="guide">
        <button className="close" aria-label="Close guide" onClick={close}><XIcon /></button>
        {removing && mine ? <div className="remove">
          <h2>Take it <em>down?</em></h2>
          <p>This removes your ornament, artwork and matching stocking. You can hang another one later.</p>
          {failure && <p role="alert">{failure}</p>}
          <button className="primary" onClick={async()=>{
            try { await takeDown(mine); close() }
            catch(err) { setFailure(err instanceof Error?err.message:'Please try again.') }
          }}>Remove my ornament</button>
          <button className="secondary" onClick={reset}>Keep it</button>
        </div> : finding ? <><button className="previous" onClick={reset} aria-label="Return to guide"><ArrowLeftIcon /></button><Directory initial={view} go={go} /></> : listening ? <div className="sound">
          <button className="return" onClick={() => setListening(false)} aria-label="Return to guide"><ArrowLeftIcon /></button>
          <div className="ornament-rule"><MusicNotesIcon /></div>
          <h2>Room <em>sounds</em></h2>
          {failed ? <div role="status">Audio is unavailable in this browser.</div> : <>
            <button autoFocus aria-pressed={mix.room} onClick={() => change({room: !mix.room})}>
              <FireIcon />Fire &amp; ambience<span aria-hidden="true">{mix.room ? 'On' : 'Off'}</span>
            </button>
            <button aria-pressed={mix.music} onClick={() => change({music: !mix.music})}>
              <MusicNotesIcon />Music<span aria-hidden="true">{mix.music ? 'On' : 'Off'}</span>
            </button>
            <label>Volume<input type="range" min="0" max="100" value={Math.round(mix.volume*100)}
              onChange={e => change({volume: Number(e.target.value)/100, muted:false})} /></label>
            <button className="mute" disabled={!mix.room && !mix.music}
              onClick={() => change({muted:audible, volume:mix.volume || .45})}>
              {audible ? <SpeakerSlashIcon /> : <SpeakerHighIcon />}{!mix.muted && mix.volume ? 'Mute all' : 'Unmute'}
            </button>
          </>}
        </div> : <>
        <header className="woodcut">
          <Woodcut />
          <h2>The Collective<br />Christmas</h2>
          <p>OpenAI Student Collective</p>
        </header>
        <nav className="places" aria-label="Places">
          {contributor && <button className="make" onClick={studio}><SnowflakeIcon />{mine?'Edit my ornament':'Make an ornament'}</button>}
          {destinations.map(([key, Icon]) => <button key={key} onClick={() => go(key)}
              aria-current={view === key ? 'location' : undefined}>
            <Icon />{places[key]}
          </button>)}
          {view === 'tree' && <button className="wide" onClick={() => go('ornament')}><SnowflakeIcon />Inspect ornament</button>}
          {mine && <button onClick={()=>go('ornament',mine.slot)}><SnowflakeIcon />See mine</button>}
          {members.length > 0 && <button className={mine?'':'wide'} onClick={find}><MagnifyingGlassIcon />Find a name</button>}
          {staff && <button className="wide" onClick={()=>host(true)}><EnvelopeIcon />Invites &amp; gifts</button>}
        </nav>
        {shared.offline && <div className="offline" role="status">Offline · Reconnecting to the tree…</div>}
        {sample && <a className="demo" href="/">Leave sample room</a>}
        {shared.role==='visitor' && <a className="member-login" href="/signin-with-chatgpt?return_to=%2F" target="_top">Member sign-in</a>}
        {shared.role==='guest' && <p className="join-info">Open your invitation link to join the shared tree.</p>}
        <div className="tools">
          <button onClick={toggleMotion}>
            {motion ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
            {motion ? 'Pause motion' : 'Play motion'}
          </button>
          <button onClick={() => setListening(true)}>
            {audible ? <SpeakerHighIcon /> : <SpeakerSlashIcon />}Sound
          </button>
          <button aria-pressed={lowPower} aria-label="Power saver" onClick={togglePower}>
            <LeafIcon weight={lowPower?'fill':'regular'}/>{lowPower?'Saver on':'Power saver'}
          </button>
          {canExpand && <button onClick={expand}>
            {full ? <ArrowsInIcon /> : <ArrowsOutIcon />}
            {full ? 'Exit full screen' : 'Full screen'}
          </button>}
        </div>
        {view === 'room' && <p className="directions"><span>Drag to look around. Walk with WASD or the arrow keys.</span><span>Drag to look around. Use the pad to walk.</span></p>}
        {mine && <button className="take-down" onClick={()=>remove(true)}>Take down my ornament</button>}
        </>}
      </div>}
    </dialog>
  </>
}
