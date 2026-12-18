import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { invalidate } from '@react-three/fiber'
import { SnowflakeIcon } from '@phosphor-icons/react/dist/csr/Snowflake'
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { SparkleIcon } from '@phosphor-icons/react/dist/csr/Sparkle'
import '@fontsource/lora/latin-600.css'
import '@fontsource/source-sans-3/latin-400.css'
import '@fontsource/source-sans-3/latin-600.css'
import './room.css'
import { Walk, Walking } from './Walk'
import { Scene } from './Scene'
import { bySlot, members, pageOf } from './collection'
import { useNavigation, type Destination } from './useNavigation'
import { Guide } from './Guide'
import { accept, refresh, signedIn, useShared } from './shared'
import { Gifts, useGifts } from './Gifts'
import { Smores, useRoast } from './Smores'
import { Street, TableNotes, type Outdoor } from './Activities'
import { playCue } from './sound'
import { places, type Marker, type MarkerNodes, type View } from './views'

const preference = matchMedia('(prefers-reduced-motion: reduce)')
const stops: Partial<Record<View, Marker[]>> = {
  room: ['tree', 'hearth', 'stockings', 'window', 'table', 'gifts'],
  tree: ['ornament'],
  stockings: ['hearth'],
  hearth: ['stockings'],
}

function Loading() {
  return <div className="notice opening" role="status">
    <div className="ornament-rule"><SnowflakeIcon /></div>
    <h1>The Collective <em>Christmas</em></h1>
    <span>Opening the room</span>
  </div>
}

function Unavailable() {
  return <div className="notice" role="alert">
    <SnowflakeIcon />
    <h1>The room couldn’t open</h1>
    <p>Check that WebGL 2 and hardware acceleration are available in your browser.</p>
    <button onClick={() => location.reload()}>Try again</button>
  </div>
}

class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <Unavailable /> : this.props.children }
}

function TurnOrnament({ angle }: { angle: React.RefObject<number> }) {
  const drag = useRef({ x: 0, start: 0, moved: false })
  const turn = (radians: number) => {
    angle.current = radians
    invalidate()
  }
  const flip = () => {
    turn((Math.round(angle.current / Math.PI) + 1) * Math.PI)
    playCue('glass')
  }
  return <button className="turn" aria-label="Turn ornament over" onPointerDown={event => {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, start: angle.current, moved: false }
  }} onPointerMove={event => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const dx = event.clientX - drag.current.x
    if (Math.abs(dx) > 4) drag.current.moved = true
    if (drag.current.moved) turn(drag.current.start + dx * Math.PI / (event.currentTarget.clientWidth * .48))
  }} onPointerUp={event => {
    // A touch release after a swipe may not produce a synthetic click.
    if (event.currentTarget.hasPointerCapture(event.pointerId) && !drag.current.moved) flip()
  }} onClick={event => {
    if (event.detail === 0) flip()
  }} onKeyDown={event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      turn(angle.current + (event.key === 'ArrowRight' ? 1 : -1) * Math.PI / 6)
    }
  }} />
}

function Room() {
  const shared = useShared()
  // Drop member-only dialogs and artwork immediately on revocation.
  return <Christmas key={shared.role} shared={shared} />
}

function Christmas({shared}:{shared:ReturnType<typeof useShared>}) {
  const [lowPower, setLowPower] = useState(() => {
    try { return localStorage.getItem('power-saving') === 'on' } catch { return false }
  })
  function togglePower() {
    try { localStorage.setItem('power-saving',lowPower?'off':'on') } catch { /* Temporary choice */ }
    setLowPower(!lowPower)
  }
  const [walk] = useState(() => new Walk())
  const markers = useRef<MarkerNodes>({})
  const angle = useRef(0)
  const gifts = useGifts()
  const roast = useRoast()
  const [outdoor, setOutdoor] = useState<Outdoor>({activity: null, restart: 0})
  const [playing, setPlaying] = useState<Outdoor['activity']>(null)
  const subjects = useRef(new Map<number, HTMLButtonElement>())
  const { page, visit, goBack } = useNavigation()
  const { view, slot, back } = page
  useEffect(() => {
    if (view === 'ornament' && slot != null && !bySlot.has(slot)) goBack()
  }, [view, slot, shared.members, goBack])
  const [arrived, setArrived] = useState<Destination | null>(null)
  const [over, setOver] = useState<View | null>(null)
  const [motion, setMotion] = useState(!preference.matches)
  const settled = useCallback((next: Destination) => {
    setOver(null)
    setArrived(next)
  }, [])
  useEffect(() => {
    const followSystem = () => setMotion(!preference.matches)
    preference.addEventListener('change', followSystem)
    return () => preference.removeEventListener('change', followSystem)
  }, [])

  const ready = arrived !== null
  const atWall = view === 'stockings' && pageOf(slot) > 0
  const active = view === 'tree' ? members : view === 'stockings'
    ? members.filter(person => pageOf(person.slot) === pageOf(slot)) : []
  const name = slot == null ? null : bySlot.get(slot)?.name
  const selected = view === 'stockings' && !page.groupOnly ? slot : null
  const title = view === 'ornament' && name ? name + '’s ornament' :
    selected != null ? name + '’s stocking' : places[view]
  // A finger can cover several small baubles. Use the same closest-center
  // rule for a hover label and a tap, keeping the minimum target at 44px.
  function nearest(event: React.MouseEvent, picked: number) {
    if (view !== 'tree') return picked
    let closest = Infinity
    for (const [id, element] of subjects.current) {
      const d = (Number(element.dataset.x) - event.clientX) ** 2 + (Number(element.dataset.y) - event.clientY) ** 2
      if (d < closest) { closest = d; picked = id }
    }
    return picked
  }
  const preview = useRef<HTMLButtonElement | null>(null)
  function highlight(element: HTMLButtonElement | null) {
    if (preview.current === element) return
    preview.current?.removeAttribute('data-preview')
    element?.setAttribute('data-preview','')
    preview.current = element
  }

  return <div className="experience" data-access={shared.role} data-loaded={ready} data-view={view} data-ready={page === arrived} data-slot={slot} data-motion={motion}>
    <div className="scene" style={{ cursor: over ? 'pointer' : 'auto' }} aria-hidden="true">
      <Scene walk={walk} roster={shared.members} lowPower={lowPower} markers={markers} angle={angle} subjects={subjects} page={page} view={view} motion={motion}
        gifts={gifts} roast={roast} outdoor={outdoor} showActivity={setPlaying} ready={page === arrived}
        visit={visit} hover={setOver} settled={settled} />
    </div>
    <div className="glints" inert={page !== arrived}>
      {active.map(member => <button className="subject" data-slot={member.slot} key={member.slot}
        ref={node => { if (node) subjects.current.set(member.slot,node)
          else subjects.current.delete(member.slot) }}
        aria-label={'Inspect ' + member.name + '’s ornament'} aria-current={member.slot === selected || undefined}
        onPointerMove={e => {
          if (e.pointerType === 'mouse') highlight(subjects.current.get(nearest(e, member.slot)) ?? null)
        }} onPointerLeave={() => highlight(null)}
        onClick={e => visit('ornament', e.detail ? nearest(e, member.slot) : member.slot)}
        tabIndex={view === 'tree' ? -1 : 0}>
        {member.slot === selected && <SparkleIcon weight="fill" />}
        <span>{member.name}</span>
      </button>)}
      {!atWall && stops[view]?.map(key => {
        const label = key === 'ornament' ? 'Inspect ornament' : places[key]
        return <button className="glint" key={key} data-place={key} aria-label={label}
          ref={node => { if (node) markers.current[key] = node
            else delete markers.current[key] }}
          data-hover={over === key} onClick={() => visit(key)}>
          <i aria-hidden="true" />
          <span>{key === 'ornament' ? 'First snow' : label}</span>
        </button>
      })}
    </div>
    {!ready ? <Loading /> : <>
      <h1 className="sr" aria-live="polite">{title}</h1>
      {view === 'table' && <TableNotes markers={markers} settled={page === arrived} />}
      {page === arrived && view === 'hearth' && <Smores roast={roast} motion={motion} />}
      {page === arrived && view === 'gifts' && <Gifts letters={shared.letters} gifts={gifts} motion={motion} />}
      {page === arrived && view === 'window' && <Street playing={playing} choose={activity =>
        setOutdoor(previous => ({activity, restart: previous.restart + 1}))} />}
      {view === 'room' && arrived === page && <Walking walk={walk} />}
      {view !== 'room' && <button className="back" onClick={goBack} aria-label={'Back to ' + back}>
        <ArrowLeftIcon /><span>{back === 'room' ? 'Room' : places[back]}</span>
      </button>}
      <Guide shared={shared} lowPower={lowPower} togglePower={togglePower} page={page} settled={arrived === page} visit={visit} motion={motion} toggleMotion={() => setMotion(m => !m)} />
      {view === 'ornament' && arrived === page && <>
        <TurnOrnament angle={angle} />
        {!name && <div className="inscription">
          <h2>First snow</h2>
          <div className="ornament-rule">Drag to turn</div>
        </div>}
      </>}
    </>}
  </div>
}

const root = createRoot(document.getElementById('room')!)
// An invitation is a one-use credential. Keep it in this tab during
// sign-in so the token never enters the request URL or the return path.
const invitationKey = 'collective-pending-invite'
function invitation() {
  if (new URLSearchParams(location.search).has('resume-invite')) {
    let pending: string | null = null
    try {
      pending = sessionStorage.getItem(invitationKey)
      sessionStorage.removeItem(invitationKey)
    } catch { /* Storage may be unavailable in a private tab. */ }
    history.replaceState(null, '', pending ? '/#invite=' + pending : '/')
    if (!pending) return null
  }
  return new URLSearchParams(location.hash.slice(1)).get('invite') ?? ''
}

function start() {
  const context = document.createElement('canvas').getContext('webgl2')
  if (!context) {
    root.render(<Unavailable />)
    return
  }
  context.getExtension('WEBGL_lose_context')?.loseContext()
  root.render(<Loading />)
  // The textile is drawn once on a canvas so wait for both faces first.
  const token = invitation()
  const fonts = Promise.all(['Lora','Source Sans 3'].map(face =>
    document.fonts.load('600 48px "' + face + '"'))).catch(() => undefined)
  async function enter() {
    root.render(<Loading />)
    try {
      if (token && location.hash) await accept(token)
      await Promise.all([refresh(),fonts])
      root.render(<ErrorBoundary><Room /></ErrorBoundary>)
    } catch (err) {
      root.render(<div className="notice" role="alert">
        <SnowflakeIcon /><h1>The Collective <em>Christmas</em></h1>
        <p>{err instanceof Error ? err.message : 'The tree couldn’t load.'}</p>
        <button onClick={enter}>Try again</button>
        {token && <a href="/">Return to the room</a>}
      </div>)
    }
  }
  async function welcome() {
    if (token === '') return enter()
    if (!token || !/^[a-f0-9]{48}$/.test(token)) {
      root.render(<div className="notice" role="alert">
        <h1>Reopen your invitation</h1>
        <p>Use the original link in this tab to join the shared tree.</p>
        <a href="/">Explore the cabin</a>
      </div>)
      return
    }
    try {
      const authenticated = await signedIn()
      root.render(<div className="notice opening">
        <SnowflakeIcon /><h1>A place on <em>our tree</em></h1>
        {authenticated ? <>
          <p>Accept this invitation with the account you’re signed in to. You’ll choose your own display name.</p>
          <button onClick={enter}>Accept invitation</button>
        </> : <>
          <p>Sign in to accept your invitation and add an ornament.</p>
          <a href="/signin-with-chatgpt?return_to=%2F%3Fresume-invite%3D1" target="_top" onClick={()=>{
            try { sessionStorage.setItem(invitationKey,token) } catch { /* Reopen the original link after sign-in. */ }
          }}>Sign in with ChatGPT</a>
        </>}
        <a href="/">Explore the cabin</a>
      </div>)
    } catch {
      root.render(<div className="notice" role="alert"><h1>We couldn’t load your invitation</h1>
        <button onClick={welcome}>Try again</button><a href="/">Explore the cabin</a>
      </div>)
    }
  }
  void welcome()
}
start()
