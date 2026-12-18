import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { anchors, bauble, cameraShot, mantel, pine, shot, table, type Marker, type MarkerNodes, type Point, type View } from './views'
import { disposeRoom, Workshop } from './room/workshop'
import { cabin } from './room/cabin'
import { fireplace } from './room/fireplace'
import { tree } from './room/tree'
import { teaTable } from './room/table'
import { reflections } from './room/reflections'
import { Lens } from './Lens'
import { bySlot, pageOf, type Member } from './collection'
import { makeKeepsake } from './room/keepsake'
import { branchSpots } from './room/branches'
import { makeDisplay } from './room/display'
import { stockingSpots } from './room/stockings'
import type { Destination } from './useNavigation'
import { cups, type Mug } from './views'
import { GiftAnimation, type GiftState } from './Gifts'
import { Toasting, type Roast } from './Smores'
import type { Outdoor } from './Activities'
import { makeSnowplay } from './room/snowplay'
import { makeArrival } from './room/arrival'

import type { Walk } from './Walk'

interface SceneProps {
  walk: Walk
  roster: Member[]
  lowPower: boolean
  ready: boolean
  roast: Roast
  gifts: GiftState
  outdoor: Outdoor
  showActivity: (scene: Outdoor['activity']) => void
  view: View
  page: Destination
  subjects: React.RefObject<Map<number, HTMLButtonElement>>
  motion: boolean
  visit: (view: View, slot?: number) => void
  hover: (view: View | null) => void
  settled: (page: Destination) => void
  markers: React.RefObject<MarkerNodes>
  angle: React.RefObject<number>
}

const keys = Object.keys(anchors) as Marker[]
const mugs = Object.keys(cups) as Mug[]
function wallFor(page: Destination) {
  const group = pageOf(page.slot)
  return page.view === 'stockings' && group ? stockingSpots[group * 5 + 2] : null
}

function framing(page: Destination, aspect: number) {
  const bay = wallFor(page)
  if (bay) {
    const {center: [x, y, z], yaw, scale} = bay
    const distance = scale * 1.92
    return shot([x + Math.sin(yaw)*distance, y+.046, z + Math.cos(yaw)*distance],
      [x, y+.032, z], scale * Math.max(1.27, 2.09 / aspect), .009, distance-.025)
  }
  if (page.view === 'ornament' && page.slot != null) {
    return shot([1.02,1.54,3.12], [bauble[0],1.477,2.46], Math.max(.61,.41/aspect), .022, .59)
  }
  return cameraShot(page.view, aspect)
}

// Side views can put the window or the fire behind the tree. Test the
// sightline against its taper before drawing an interactive label.
function behindFir(eye: T.Vector3, [x, y, z]: Point) {
  const dx = x-eye.x, dz = z-eye.z
  const along = ((pine[0]-eye.x)*dx+(pine[2]-eye.z)*dz) / (dx*dx+dz*dz+.00001)
  if (along <= 0 || along >= 1) return false
  const radius = 1.15 - .4 * T.MathUtils.lerp(eye.y,y,along)
  return Math.hypot(eye.x+dx*along-pine[0],eye.z+dz*along-pine[2]) < radius
}

function CameraRig({ walk, roster, view, motion, settled, markers, subjects, page }: SceneProps) {
  const { camera, size, gl, invalidate } = useThree()
  const lens = camera as T.PerspectiveCamera
  const shot = useMemo(() => framing(page, size.width / size.height), [page, size.width, size.height])
  const rig = useMemo(() => ({
    eye: new T.Vector3(), focus: new T.Vector3(), startEye: new T.Vector3(), startFocus: new T.Vector3(),
    startFov: 0, startAperture: 0, startFocusDist: 0, elapsed: 0, duration: 0, done: false, previous: null as Destination | null,
    cut: false, walkFocus: new T.Vector3(),
    pointer: new T.Vector2(), offset: new T.Vector2(), hint: new T.Vector3(),
  }), [])
  useEffect(() => {
    const canvas = gl.domElement
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      rig.pointer.set(2 * e.offsetX / canvas.clientWidth - 1, 1 - 2 * e.offsetY / canvas.clientHeight)
    }
    const reset = () => rig.pointer.set(0, 0)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', reset)
    return () => {
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', reset)
    }
  }, [gl, rig])

  useLayoutEffect(() => {
    if (page.view === 'room' && !walk.active) walk.home(shot)
    rig.startEye.copy(rig.eye)
    rig.startFocus.copy(rig.focus)
    rig.startFov = lens.fov
    rig.startFocusDist = lens.focus
    rig.startAperture = lens.userData.aperture ?? 0
    const travel = rig.eye.distanceTo(shot.position)
    const prev = rig.previous && wallFor(rig.previous)
    const next = wallFor(page)
    // Fade between distant walls. A direct camera path could intersect
    // the tree, and changing direction by 180° would invert the view.
    rig.cut = (walk.active && (page.view === 'room' || rig.previous?.view === 'room')) || prev?.yaw !== next?.yaw || (!!next && travel > 1.45)
    rig.duration = motion && rig.previous && rig.previous !== page && travel > .01
      ? (rig.cut ? .49 : next ? .64 : Math.min(1.32, .69 + travel * .15)) : 0
    rig.previous = page
    rig.elapsed = 0
    rig.done = false
    invalidate()
  }, [shot, rig, lens, page, motion, invalidate, walk])

  useLayoutEffect(() => {
    rig.done = false
    invalidate()
  }, [roster, rig, invalidate])

  useFrame((_, dt) => {
    const walking = view === 'room' && walk.active
    if (view === 'room' && walk.reset) {
      walk.reset = false
      walk.home(shot)
      rig.elapsed = 0
      rig.cut = true
      rig.duration = motion ? .39 : 0
      rig.startEye.copy(rig.eye)
      rig.startFocus.copy(rig.focus)
      rig.startFov = lens.fov
      rig.startFocusDist = lens.focus
      rig.startAperture = lens.userData.aperture
    }
    rig.elapsed += dt
    if (walking) walk.update(dt, motion)
    const t = rig.duration ? Math.min(1, rig.elapsed / rig.duration) : 1
    const ease = rig.cut ? Number(t >= .5) : T.MathUtils.smootherstep(t, 0, 1)
    lens.userData.fade = rig.cut ? T.MathUtils.smoothstep(Math.min(t, 1-t), 0, .45) : 0
    lens.userData.arrival = rig.cut ? ease : T.MathUtils.smootherstep(t, 0, .87)
    const target = walking ? rig.walkFocus.copy(walk.position).addScaledVector(walk.direction, 3) : shot.target
    rig.eye.lerpVectors(rig.startEye, walking ? walk.position : shot.position, ease)
    rig.focus.lerpVectors(rig.startFocus, target, ease)
    if (!rig.cut && motion && !walking) rig.eye.y += Math.sin(ease * Math.PI) * .069
    if (motion && !walking) rig.offset.lerp(rig.pointer, 1 - Math.exp(-3.2 * dt))
    else rig.offset.set(0, 0)
    const amplitude = Math.min(0.078, rig.eye.distanceTo(rig.focus) * 0.018)
    lens.position.copy(rig.eye)
    lens.position.x += rig.offset.x * amplitude
    lens.position.y += rig.offset.y * amplitude * 0.58
    lens.lookAt(rig.focus)
    const field = walking ? T.MathUtils.lerp(shot.fov, Math.max(76,shot.fov), walk.wide) : shot.fov
    lens.fov = T.MathUtils.lerp(rig.startFov, field, ease)
    lens.focus = T.MathUtils.lerp(rig.startFocusDist, walking ? 2.4 : shot.focus, ease)
    lens.userData.aperture = T.MathUtils.lerp(rig.startAperture, walking ? .00065 : shot.aperture, ease)
    lens.userData.travelling = t < 1
    lens.updateProjectionMatrix()
    if (t === 1 && (walking || rig.cut || !rig.done || rig.offset.distanceToSquared(rig.pointer) > .0000001)) {
      lens.updateMatrixWorld()
      const distanceScale = size.height / (2 * Math.tan(T.MathUtils.degToRad(lens.fov / 2)))
      if (view === 'table') for (const mug of mugs) {
        const el = markers.current[mug]
        if (!el) continue
        const p = rig.hint.fromArray(cups[mug])
        const diameter = distanceScale * .211 / p.distanceTo(lens.position)
        p.project(lens)
        el.style.setProperty('--size', Math.round(diameter) + 'px')
        el.style.transform = 'translate3d(' + (1+p.x)*size.width/2 + 'px,' + (1-p.y)*size.height/2 + 'px,0)'
      }
      for (const [id, element] of subjects.current) {
        const sock = stockingSpots[id]
        const point = view === 'tree' ? branchSpots[id].center : sock.center
        const p = rig.hint.fromArray(point).project(lens)
        const x = Math.round((1 + p.x) * size.width / 2)
        const y = Math.round((1 - p.y) * size.height / 2)
        if (element.dataset.x !== String(x)) {
          element.dataset.x = String(x)
          element.style.setProperty('--nudge', (T.MathUtils.clamp(x, 78, size.width - 78) - x) + 'px')
        }
        if (element.dataset.y !== String(y)) element.dataset.y = String(y)
        const factor = distanceScale / lens.focus
        const w = view === 'tree' ? branchSpots[id].radius * 2.1 : sock.scale*.32
        const h = view === 'tree' ? w : sock.scale*.4
        element.style.width = Math.round(w * factor) + 'px'
        element.style.height = Math.round(h * factor) + 'px'
        element.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
      }
      for (const name of keys) {
        const element = markers.current[name]
        if (!element) continue
        const anchor = anchors[name]
        // Follow the bough nearest the eye when walking around the fir.
        const p = rig.hint.fromArray(anchor)
        if (walking && name === 'tree') {
          const angle = Math.atan2(lens.position.x-pine[0],lens.position.z-pine[2])
          p.x = pine[0] + .68 * Math.sin(angle)
          p.z = pine[2] + .68 * Math.cos(angle)
        }
        p.project(lens)
        const x = Math.round((1 + p.x) * size.width / 2)
        const y = Math.round((1 - p.y) * size.height / 2)
        const hidden = p.z < -1 || x < 12 || y < 12 || x > size.width - 12 || y > size.height - 12 || p.z > 1
          || (walking && name !== 'tree' && behindFir(lens.position, anchor))
        if (element.hidden !== hidden) element.hidden = hidden
        if (!hidden) {
          element.style.setProperty('--shift', (T.MathUtils.clamp(x, 60, size.width-60)-x)+'px')
          element.dataset.below = String(y < 100)
          element.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
        }
      }
    }
    if (rig.cut && t === 1) rig.cut = false
    if (t === 1 && !rig.done) {
      rig.done = true
      settled(page)
    }
  })
  return null
}

function World({ roster, motion, angle, page, outdoor, showActivity, gifts, walk }: SceneProps) {
  const playing = useRef<Outdoor['activity']>(null)
  const lantern = useRef<T.PointLight>(null)
  const fire = useRef<T.PointLight>(null)
  const invalidate = useThree(state => state.invalidate)
  useLayoutEffect(() => { invalidate() }, [outdoor, invalidate])
  const gl = useThree(state => state.gl)
  const { room, time, keepsake, personal, display, street, arrival } = useMemo(() => {
    const w = new Workshop()
    const time = { value: 0 }
    cabin(w, time)
    const street = makeSnowplay(w)
    fireplace(w, time)
    const arrival = makeArrival()
    const keepsake = tree(w)
    const personal = makeKeepsake(w)
    teaTable(w, time)
    const room = w.finish()
    const probe = gl.extensions.has('EXT_color_buffer_float') ? reflections() : null
    return { room, time, keepsake, personal, display: makeDisplay(room, arrival, probe, time), street, arrival }
  }, [])
  const bay = wallFor(page)
  const light: Point = bay ? [
    bay.center[0] + .75 * Math.sin(bay.yaw), bay.center[1] + .36,
    bay.center[2] + .75 * Math.cos(bay.yaw),
  ] : [-2.73, 1.76, .867]
  useLayoutEffect(() => {
    if (display.refresh()) {
      gl.shadowMap.needsUpdate = true
      invalidate()
    }
  }, [display, roster, gl, invalidate])
  useLayoutEffect(() => {
    arrival.enter(page, branchSpots)
  }, [page, roster, arrival])
  const inspected = page.slot == null ? undefined : bySlot.get(page.slot)
  useLayoutEffect(() => {
    const member = page.view === 'ornament' && page.slot !== null && bySlot.get(page.slot)
    angle.current = keepsake.rotation.y = personal.globe.rotation.y = 0
    if (member) personal.decorate(member)
    personal.group.visible = !!member
  }, [page, personal, keepsake, angle, inspected])
  useEffect(() => () => disposeRoom(room), [room])
  useFrame(({ camera }, dt) => {
    display.cull(camera)
    if (personal.group.visible && page.slot != null) {
      const start = branchSpots[page.slot]
      const t = camera.userData.arrival as number
      const p = personal.group.position.fromArray(start.center)
      p.x = T.MathUtils.lerp(p.x, bauble[0], t)
      p.y = T.MathUtils.lerp(p.y, bauble[1], t)
      p.z = T.MathUtils.lerp(p.z, 2.46, 1 - (1 - t) ** 2)
      personal.group.scale.setScalar(T.MathUtils.lerp(start.radius / .127, 1, t))
    }
    const target = angle.current
    const globe = personal.group.visible ? personal.globe : keepsake
    globe.rotation.y = motion ? T.MathUtils.damp(globe.rotation.y, target, 19, dt) : target
    if (motion) time.value += Math.min(dt, 0.1)
    const t = time.value
    arrival.update(dt, motion)
    const game = street.update(t, outdoor.activity, outdoor.restart, motion)
    if (page.view !== 'window') playing.current = null
    else if (playing.current !== game) {
      playing.current = game
      showActivity(game)
    }
    if (lantern.current) {
      if (page.view === 'room' && walk.active) {
        const lamp = lantern.current
        // Borrow the shelf fill to softly light the side and rear walls.
        const nearRear = T.MathUtils.smoothstep(walk.position.z, 3.5, 5.9)
        lamp.position.set(walk.position.x * .87, 2.25, Math.min(5.9,walk.position.z))
        lamp.intensity = .84 + nearRear * .76
        lamp.distance = 3.75
      } else {
        lantern.current.position.fromArray(light)
        lantern.current.intensity = bay ? 1.54 : .57
        lantern.current.distance = 1.93
      }
    }
    if (fire.current) fire.current.intensity = 3.13 + .26 * Math.sin(5*t + Math.sin(3.2*t)) + .18 * Math.sin(11.4*t) + .11 * Math.sin(17*t)
  })

  return <>
    <color attach="background" args={['#291919']} />
    <hemisphereLight args={['#a6c6f7', '#cd9072', 0.5]} />
    <directionalLight position={[-2.3, 3.4, 4.2]} color="#ffebcc" intensity={0.69}
      castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.00023} shadow-normalBias={0.005}
      shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4}
      shadow-camera-near={0.1} shadow-camera-far={14} shadow-radius={5.5} />
    <pointLight ref={fire} position={[-1.02, 0.48, 0.782]} color="#ff7724" distance={4.4} />
    <pointLight position={[-1.29, 1.8, 1.42]} intensity={3.23} color="#ffc37b" distance={3.35} />
    <pointLight position={[0.71, 1.87, 2.624]} intensity={2.47} color="#ffcf87" distance={3.85} />
    <pointLight position={[2.65, 2.31, 0.66]} intensity={11.25} color="#77acfa" distance={5.7} />
    <pointLight ref={lantern} position={light} intensity={bay ? 1.54 : .57} color={bay ? '#ffe5ba' : '#ff9941'} distance={1.93} />
    <pointLight position={[-1.14, 1.21, 3.53]} intensity={1.12} color="#ffcc8e" distance={2.51} />
    <primitive object={room} />
    <GiftAnimation gifts={gifts} motion={motion} room={room} active={page.view === 'gifts'} />
  </>
}

function Targets({ view, visit, hover, page, roster }: SceneProps) {
  if (wallFor(page)) return null
  function hit(place: View, pos: Point, shape: React.ReactNode, slot?: number) {
    if (view === place) return null
    return <mesh key={slot} visible={false} position={pos}
      onPointerOver={event => {
        event.stopPropagation()
        if (event.pointerType === 'mouse') hover(place)
      }}
      onPointerOut={() => hover(null)}
      onClick={event => {
        event.stopPropagation()
        if (event.delta < 6) visit(place, slot)
      }}>
      {shape}
    </mesh>
  }
  if (view === 'tree') return hit('ornament', bauble, <sphereGeometry args={[0.18, 16, 12]} />)
  if (view === 'hearth') return hit('stockings', [mantel[0], 1.272, 0.795], <boxGeometry args={[2.22, 0.48, 0.33]} />)
  if (view === 'stockings') return hit('hearth', [mantel[0], 0.47, 0.4], <boxGeometry args={[2.28, 1.08, 0.94]} />)
  if (view === 'room') return <>
    {roster.map(({slot}) => {
      const {center, scale, yaw} = stockingSpots[slot]
      if (slot < 5) return null
      return <group key={slot} position={center} rotation-y={yaw}>
        {hit('stockings', [0,0,0], <boxGeometry args={[.34*scale,.46*scale,.1]} />, slot)}
      </group>
    })}
    {hit('gifts', [1.245, .21, 2.34], <boxGeometry args={[2.05, .39, .54]} />)}
    {hit('tree', [pine[0], 1.327, pine[2]], <cylinderGeometry args={[0.112, 1.15, 2.57, 20]} />)}
    {hit('tree', [pine[0], 2.66, pine[2]], <sphereGeometry args={[0.242]} />)}
    {hit('hearth', [mantel[0], 0.586, 0.395], <boxGeometry args={[2.28, 1.17, 0.975]} />)}
    {hit('stockings', [mantel[0], 1.285, 0.795], <boxGeometry args={[2.22, 0.502, 0.33]} />)}
    {hit('window', [2.32, 1.84, 0.052], <boxGeometry args={[2.92, 2.61, 0.128]} />)}
    {hit('table', [table[0], 0.421, table[2]], <cylinderGeometry args={[0.738, 0.778, 0.313, 28]} />)}
  </>
  return null
}

export const Scene = memo(function Scene(props: SceneProps) {
  return <Canvas shadows="percentage" dpr={[1, 1.6]} frameloop={props.motion ? 'always' : 'demand'}
    gl={{ antialias: false, alpha: false }} camera={{ near: 0.075, far: 35 }}
    onCreated={({ gl }) => {
      gl.toneMappingExposure = 1.08
      gl.shadowMap.autoUpdate = false
      gl.shadowMap.needsUpdate = true
    }}>
    <CameraRig {...props} />
    <World {...props} />
    <Targets {...props} />
    {props.ready && props.view === 'hearth' && <Toasting roast={props.roast} motion={props.motion} />}
    <Lens lowPower={props.lowPower} />
  </Canvas>
})
