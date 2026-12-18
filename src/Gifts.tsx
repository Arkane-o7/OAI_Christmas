import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { invalidate, useFrame } from '@react-three/fiber'
import * as T from 'three'
import { parcels, prepareToy } from './room/presents'
import { sequence, tau } from './room/workshop'
import { playCue } from './sound'
import './gifts.css'

export interface GiftState {
  selected: number | null
  hover: number | null
  buttons: (HTMLButtonElement | null)[]
}

export function useGifts(): GiftState {
  return useMemo(() => ({ selected: null, hover: null, buttons: [] }), [])
}

interface Props { gifts: GiftState; motion: boolean }

export function Gifts({ gifts, motion, letters }: Props & {letters:{box:number;message:string}[]}) {
  const [open, setOpen] = useState(gifts.selected)
  const letter = letters.find(item => item.box === open)
  const [seen, setSeen] = useState<Set<number>>(() => new Set())
  const [hover, setHover] = useState<number | null>(null)
  function point(index: number | null) {
    gifts.hover = index
    setHover(index)
    invalidate()
  }
  function choose(i: number) {
    const selection = open === i ? null : i
    gifts.selected = selection
    setOpen(selection)
    if (selection !== null) {
      playCue('gift')
      setSeen(previous => new Set(previous).add(i))
    }
    invalidate()
  }
  useLayoutEffect(() => {
    invalidate()
    return () => {
      gifts.selected = gifts.hover = null
      invalidate()
    }
  }, [gifts])
  return <section aria-label="Gifts under the tree" className="gift-stop" data-motion={motion}>
    {parcels.map(({ color, toy }, i) => <button key={color} type="button"
      ref={node => { gifts.buttons[i] = node }}
      className="gift-pick" data-seen={seen.has(i)}
      aria-label={open === i ? 'Close ' + toy : 'Unwrap ' + color + ' gift'} aria-expanded={open === i}
      onFocus={() => point(i)} onBlur={() => point(null)}
      onPointerEnter={e => { if (e.pointerType === 'mouse') point(i) }}
      onPointerLeave={() => point(null)}
      onClick={() => choose(i)} onKeyDown={event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        const next = (i + parcels.length + (event.key === 'ArrowRight' ? 1 : -1)) % parcels.length
        gifts.buttons[next]?.focus()
      }}>
      <span aria-hidden="true" />
    </button>)}
    <div className="gift-caption" aria-live="polite" data-letter={!!letter}>
      {letter && <p>{letter.message}</p>}
      {open === null
        ? <h2>{hover === null ? 'Choose a present' : 'Unwrap the ' + parcels[hover].color + ' gift'}</h2>
        : <button type="button" onClick={() => choose(open)} aria-label="Put keepsake back">
          <span>{parcels[open].toy}</span>
          <small>Put back</small>
        </button>}
    </div>
  </section>
}

function glitter() {
  const shape = new T.Shape()
  for (let j = 0; j < 8; j++) {
    const r = j % 2 ? .19 : 1
    const x = r * Math.sin(j * tau / 8)
    const y = r * Math.cos(j * tau / 8)
    if (j === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  const random = sequence(302)
  const paths = Array.from({ length: 32 }, () => ({
    angle: random() * tau, delay: random(), speed: .45 + random() * .42, size: .014 + random() * .027,
  }))
  return { geometry: new T.ShapeGeometry(shape), paths }
}

export function GiftAnimation({ gifts, motion, room, active }: Props & { room: T.Group; active: boolean }) {
  const sparks = useRef<T.InstancedMesh>(null)
  const { geometry, paths } = useMemo(glitter, [])
  const scratch = useMemo(() => new T.Object3D(), [])
  const objects = useMemo(() => parcels.map((data, i) => {
    const box = room.getObjectByName('parcel-' + i)!
    return {
      ...data, box, t: 0, age: 0, hover: 0,
      lid: box.getObjectByName('lid')!, bow: box.getObjectByName('bow')!, toy: box.getObjectByName('toy')!,
    }
  }), [room])
  useLayoutEffect(() => { invalidate() }, [motion, active])
  useFrame(({ size, camera, gl }, dt) => {
    const stars = sparks.current!
    stars.visible = false
    const compact = T.MathUtils.smoothstep(1.07 - size.width / size.height, 0, .52)
    const pixels = size.height * camera.projectionMatrix.elements[5] / 2
    const p = scratch.position
    let forward = 0
    for (const [i, item] of objects.entries()) {
      const { h, w, box, lid, toy, bow } = item
      const chosen = active && i === gifts.selected
      if (!active && !item.t && !item.hover) continue
      const before = item.t
      const seconds = Math.min(dt, .07)
      item.t = motion ? T.MathUtils.clamp(before + seconds * (chosen ? 1.03 : -1.77), 0, 1) : Number(chosen)
      item.age = motion && item.t ? item.age + seconds : 0
      item.hover = motion && active ? T.MathUtils.damp(item.hover, Number(i === gifts.hover), 12, seconds) : 0
      if (before !== item.t && (item.t === 0 || item.t === 1)) gl.shadowMap.needsUpdate = true
      const opening = T.MathUtils.smootherstep(item.t, .045, .655)
      const lift = T.MathUtils.smootherstep(item.t, .32, .968)
      const pop = Math.sin(Math.PI * T.MathUtils.smoothstep(item.t, .535, .99))
      const tug = Math.sin(Math.PI * T.MathUtils.smoothstep(item.t, 0, .36))
      lid.rotation.x = -1.717 * opening - .096 * pop
      bow.rotation.z = .22 * tug + .084 * item.hover
      bow.scale.set(1 - .13 * tug, 1 + .28 * tug + .12 * item.hover, 1)
      toy.visible = lift > .001
      if (toy.visible) {
        prepareToy(toy, i)
        const out = compact * lift
        forward = Math.max(forward, out)
        const idle = Math.sin(item.age * 1.6)
        // Bring a little music-box figure up for a closer look on narrow phones.
        const scale = w * .753 * (.5 + .5 * lift + .068 * pop + .94 * out)
        toy.scale.setScalar(scale)
        toy.position.set(-item.x * out, .069 + (h - .035) * lift + .061 * pop + .324 * out,
          .026 * lift + (.36 + 1.205 - item.z) * out)
        toy.position.applyAxisAngle(T.Object3D.DEFAULT_UP, -item.yaw)
        toy.rotation.y = -.97 * (1 - lift) + .31 * idle - item.yaw * out
        if (chosen && lift > .32) {
          stars.visible = true
          stars.position.copy(box.position).add(p.copy(toy.position).applyQuaternion(box.quaternion))
          stars.scale.setScalar(scale)
          for (let j = 0; j < paths.length; j++) {
            const { angle, delay, speed, size: radius } = paths[j]
            const u = motion ? (Math.max(0, item.age - .55) * speed + delay) % 1 : delay
            const extent = .36 + .36 * u
            p.set(Math.cos(angle) * extent, .03 + u * 1.24, Math.sin(angle) * extent)
            scratch.rotation.z = angle + 2 * u
            scratch.scale.setScalar(radius * Math.sin(Math.PI * u) * (.48 + 1.1 * pop))
            scratch.updateMatrix()
            stars.setMatrixAt(j, scratch.matrix)
          }
          stars.instanceMatrix.needsUpdate = true
        }
      }
      const button = gifts.buttons[i]
      if (!active || !button) continue
      p.copy(box.position)
      p.y = h * .54 + .033
      const scale = pixels / -p.applyMatrix4(camera.matrixWorldInverse).z
      p.applyMatrix4(camera.projectionMatrix)
      const left = Math.round((p.x + 1) * size.width / 2)
      const top = Math.round((1 - p.y) * size.height / 2)
      button.style.left = left + 'px'
      button.style.top = top + 'px'
      button.style.width = Math.max(44, Math.round(scale * w * .89)) + 'px'
      button.style.height = Math.max(48, Math.round(scale * (h + .195))) + 'px'
    }
    // The camera rig sets focus on the row of boxes each frame. Follow the
    // miniature toward the lens when the phone presentation brings it closer.
    if (active && forward && camera instanceof T.PerspectiveCamera) {
      camera.focus = T.MathUtils.lerp(camera.focus, 1.18, forward)
    }
  })
  return <instancedMesh ref={sparks} args={[geometry, undefined, paths.length]} frustumCulled={false}>
    <meshBasicMaterial color={[3.6, 1.97, .62]} side={T.DoubleSide} />
  </instancedMesh>
}
