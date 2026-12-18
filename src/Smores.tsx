import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { invalidate, useFrame } from '@react-three/fiber'
import { FireIcon } from '@phosphor-icons/react/dist/csr/Fire'
import { ArrowClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowClockwise'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import { makeSmores } from './room/smores'
import { disposeRoom } from './room/workshop'
import { playCue } from './sound'
import './smores.css'

type Stage = 'idle' | 'roast' | 'served'
function fresh(stage: Stage) {
  return { stage, heat: [0, 0, 0, 0], turns: 0, near: false, heating: false, x: 0, y: 0 }
}

export function useRoast() {
  return useState(() => ({ ...fresh('idle'), update: () => {}, lastCue: -Infinity }))[0]
}
export type Roast = ReturnType<typeof useRoast>
type Props = { roast: Roast, motion: boolean }

const peak = (r: Roast) => Math.max(...r.heat)
function doneness(r: Roast) {
  const heat = peak(r)
  return heat >= 6 ? 'Burnt' : heat >= 4.5 ? 'Deeply toasted' : heat >= 2.4 ? 'Golden'
    : heat >= 1 ? 'Lightly toasted' : heat ? 'Warming' : 'Fresh'
}

// The side facing the coals browns fastest. A quarter turn brings that
// crust into view and exposes fresh sugar to the fire.
function warm(r: Roast, seconds: number) {
  const side = (2 - r.turns % 4 + 4) % 4
  for (let i = 0; i < 4; i++) {
    const distance = Math.abs(i - side)
    const rate = distance === 0 ? 1 : distance === 2 ? .12 : .55
    r.heat[i] = Math.min(7, r.heat[i] + seconds * rate)
  }
  if (peak(r) >= 6) {
    r.heating = r.near = false
    // Turn the scorched patch toward the viewer as it comes off the fire.
    r.turns--
  }
}

export function Toasting({ roast: r, motion }: Props) {
  const model = useMemo(makeSmores, [])
  useEffect(() => () => disposeRoom(model.root), [model])
  useFrame((_, delta) => {
    if (r.stage === 'idle') {
      model.root.visible = false
      return
    }
    const dt = Math.min(.12, delta)
    if (document.hidden || (motion && document.querySelector('dialog[open]'))) return
    if (r.heating && motion) {
      const before = doneness(r)
      warm(r, dt)
      if (before !== doneness(r)) r.update()
    }
    model.pose(r.heat, r.turns, r.near, r.x, r.y, r.stage === 'served', dt, motion)
  })
  return <primitive object={model.root} />
}

export function Smores({ roast: r, motion }: Props) {
  const [, redraw] = useReducer(n => n + 1, 0)
  const first = useRef<HTMLButtonElement>(null)
  const previousStage = useRef(r.stage)
  const drag = useRef({ x: 0, y: 0, moved: false })
  const idle = r.stage === 'idle'
  const served = r.stage === 'served'
  const burnt = peak(r) >= 6
  const status = doneness(r)

  useLayoutEffect(() => {
    if (previousStage.current !== r.stage) first.current?.focus({ preventScroll: true })
    previousStage.current = r.stage
  }, [r.stage])

  useLayoutEffect(() => {
    r.update = () => {
      redraw()
      invalidate()
    }
    return () => {
      Object.assign(r, fresh('idle'))
      r.update = () => {}
    }
  }, [r])

  useLayoutEffect(() => {
    if (!motion && r.heating) {
      r.heating = r.near = false
      r.update()
    }
  }, [motion, r])

  function begin(stage: Stage) {
    if (stage === 'served') {
      r.stage = stage
      r.near = r.heating = false
      r.x = r.y = 0
      playCue('toast')
    } else Object.assign(r, fresh(stage))
    r.update()
  }
  function turn(direction = -1) {
    r.turns += direction
    const now = performance.now()
    if (now > r.lastCue + 300) {
      playCue('turn')
      r.lastCue = now
    }
    r.update()
  }
  function toast(near: boolean) {
    r.x = r.y = 0
    r.near = near && peak(r) < 6
    r.heating = r.near && motion
    // While motion is paused, time only advances on deliberate actions.
    if (!motion && r.near) warm(r, 1.2)
    r.update()
  }

  useEffect(() => {
    if (idle) return
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || document.querySelector('dialog[open]') || event.altKey || event.metaKey || event.ctrlKey) return
      if (event.key === 'Escape' && !document.fullscreenElement) {
        event.preventDefault()
        if (!event.repeat) begin('idle')
      } else if (!served && event.key.startsWith('Arrow')) {
        event.preventDefault()
        if (event.repeat) return
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') turn(event.key === 'ArrowLeft' ? 1 : -1)
        else toast(event.key === 'ArrowUp')
      }
    }
    function stop() {
      if (r.heating) toast(false)
    }
    window.addEventListener('keydown', key, true)
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', stop)
    return () => {
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', stop)
    }
  }, [idle, served, motion, r])

  function release() {
    if (drag.current.moved) toast(false)
  }
  return <div className="smores" data-stage={r.stage}>
    {!idle && <div className="skewer" aria-hidden="true"
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0 || served) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: e.clientX, y: e.clientY, moved: false }
      }}
      onPointerMove={e => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        if (!drag.current.moved && Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) < 5) return
        drag.current.moved = true
        const metres = .747 * Math.max(1.895 / innerHeight, 1.56 / innerWidth)
        const x = Math.max(-.44, Math.min(.44, (e.clientX - innerWidth/2) * metres))
        const y = Math.max(-.19, Math.min(.25, .045 - (e.clientY - innerHeight/2) * metres))
        const near = Math.abs(x) < .34 && y < .21 && peak(r) < 6
        const wasNear = r.near
        if (near && !motion && !wasNear) warm(r, 1.2)
        r.near = near && peak(r) < 6
        r.heating = motion && r.near
        r.x = x - (r.near ? 0 : .085)
        r.y = y + (r.near ? 0 : .04)
        if (near !== wasNear) r.update()
        else invalidate()
      }}
      onPointerUp={e => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        if (!drag.current.moved) turn()
        else release()
      }}
      onPointerCancel={release} />}
    <div className="roast-controls">
      {!idle && !served && <span className="sr" id="roast-help">
        Up to toast, down to pull back, left or right to turn. Escape to finish.
      </span>}
      {!idle && <p role="status">{served ? (burnt ? 'A charred s’more' : status + ' s’more')
        : status + (burnt ? ' · Ready to assemble' : r.heating ? ' · Turn for an even toast'
          : !motion ? ' · Tap Toast to add heat' : peak(r) ? ' · Off the heat' : ' · Drag to the fire or tap Toast')}</p>}
      <div className="roast-actions">
        <button ref={first} onClick={() => idle || served ? begin('roast') : toast(!r.heating)}
          aria-describedby={!idle && !served ? 'roast-help' : undefined}
          disabled={!served && burnt}>
          {served ? <ArrowClockwiseIcon /> : <FireIcon weight="fill" />}
          {idle ? 'Make a s’more' : served ? 'Make another' : r.heating ? 'Pull back' : 'Toast'}
        </button>
        {!idle && !served && <>
          <button onClick={() => turn()}>Turn</button>
          <button disabled={peak(r) < 1} onClick={() => begin('served')}>Assemble</button>
        </>}
        {!idle && <button aria-label="Done" onClick={() => begin('idle')}>{served ? 'Done' : <XIcon />}</button>}
      </div>
    </div>
  </div>
}
