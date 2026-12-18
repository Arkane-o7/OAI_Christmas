import { useEffect, useState } from 'react'
import { invalidate } from '@react-three/fiber'
import { Vector3, Vector2, MathUtils } from 'three'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { ArrowsOutCardinalIcon } from '@phosphor-icons/react/dist/csr/ArrowsOutCardinal'
import type { shot } from './views'

const bindings = ['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
const furniture = [
  [-.7,3.928,.94],[-1.74,3.7,.57],[.156,4.707,.51],[-1.153,5,.52],
  [1.24,1.26,1.32],
]

export class Walk {
  readonly keys = new Set<string>()
  readonly stick = new Vector2()
  readonly position = new Vector3()
  readonly direction = new Vector3()
  readonly destination = new Vector3()
  active = false
  reset = false
  wide = 0
  yaw = 0
  pitch = 0
  targetYaw = 0
  targetPitch = 0
  private roll = 0

  home(frame: ReturnType<typeof shot>) {
    this.wide = 0
    this.position.copy(frame.position)
    this.destination.copy(frame.position)
    this.direction.subVectors(frame.target, frame.position).normalize()
    this.targetYaw = this.yaw = Math.atan2(this.direction.x, -this.direction.z)
    this.targetPitch = this.pitch = Math.asin(this.direction.y)
  }

  stop() {
    this.keys.clear()
    this.stick.set(0,0)
    this.roll = 0
  }

  scroll(metres: number) {
    this.roll = MathUtils.clamp(this.roll + metres, -1, 1)
  }

  private move(side: number, forward: number) {
    const x = Math.cos(this.yaw), z = Math.sin(this.yaw)
    const p = this.destination
    const fromX = p.x
    p.x = MathUtils.clamp(p.x + side*x + forward*z, -4.05, 4.05)
    p.z = MathUtils.clamp(p.z + side*z - forward*x, .82, 6.2)
    // Slide around the hearth, gift pile and chairs, including when walking backwards.
    if (p.x <= -.08) p.z = Math.max(p.z, p.x < -2.58 ? 1.03 : 1.52)
    if (p.x > -.08 && p.x < 2.52 && p.z < 3.01) {
      if (fromX <= -.08) p.x = -.08
      else if (fromX >= 2.52) p.x = 2.52
      else p.z = 3.01
    }
    for (const [cx,cz,radius] of furniture) {
      const dx = p.x-cx, dz = p.z-cz
      const length = Math.hypot(dx,dz)
      if (length < radius && length > 0) {
        p.x = cx+dx*radius/length
        p.z = cz+dz*radius/length
      }
    }
  }

  update(dt: number, motion: boolean) {
    const delta = Math.min(dt, .075)
    const held = (code: string, alt?: string) => Number(this.keys.has(code) || !!alt && this.keys.has(alt))
    this.targetYaw += delta * 1.64 * (held('KeyE','ArrowRight') - held('KeyQ','ArrowLeft'))
    const ease = motion ? 1 - Math.exp(-delta*19) : 1
    this.yaw = MathUtils.lerp(this.yaw, this.targetYaw, ease)
    this.pitch = MathUtils.lerp(this.pitch, this.targetPitch, ease)
    const angle = MathUtils.smoothstep(-Math.cos(this.yaw), -.7, .88)
    this.wide = motion ? MathUtils.damp(this.wide, angle, 7, delta) : angle
    const side = held('KeyD')-held('KeyA')+this.stick.x
    const forward = held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-this.stick.y
    const step = delta * 1.65 / Math.max(1,Math.hypot(side,forward))
    const scroll = this.roll * ease
    this.roll -= scroll
    if (side || forward || scroll) this.move(side*step, forward*step+scroll)
    this.position.lerp(this.destination, ease)
    this.direction.set(Math.sin(this.yaw)*Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw)*Math.cos(this.pitch))
    if (!motion && (this.keys.size || this.stick.lengthSq())) invalidate()
  }
}

export function Walking({walk}: {walk: Walk}) {
  const [away, setAway] = useState(walk.active)
  function start() {
    walk.active = true
    walk.reset = false
    setAway(true)
    invalidate()
  }
  function reset() {
    walk.stop()
    walk.active = false
    walk.reset = true
    setAway(false)
    invalidate()
  }
  useEffect(() => {
    let pointer: number | undefined
    let x = 0, y = 0, yaw = 0, pitch = 0
    let moved = false
    const surface = (e: Event) => e.target instanceof Element && e.target.closest('.scene,.glint')
    const down = (e: PointerEvent) => {
      if ((e.button !== 0) || pointer !== undefined) return
      moved = false
      if (!surface(e)) return
      pointer = e.pointerId
      x = e.clientX
      y = e.clientY
      yaw = walk.targetYaw
      pitch = walk.targetPitch
    }
    const drag = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return
      const dx = e.clientX-x, dy = e.clientY-y
      if (!moved && Math.hypot(dx,dy) < 6) return
      if (!moved) start()
      moved = true
      const ratio = 1.65 / Math.max(400, Math.min(innerWidth, innerHeight))
      walk.targetYaw = yaw - dx*ratio
      walk.targetPitch = MathUtils.clamp(pitch + dy*ratio, -.98, .72)
      invalidate()
    }
    const release = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return
      pointer = undefined
    }
    const click = (e: MouseEvent) => {
      if (moved && e.detail && surface(e)) e.stopImmediatePropagation()
    }
    const scroll = (e: WheelEvent) => {
      if (e.ctrlKey || !surface(e)) return
      e.preventDefault()
      start()
      walk.scroll(-e.deltaY * (e.deltaMode === 0 ? .003 : .09))
    }
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || document.querySelector('dialog[open]')) return
      if (e.code === 'Home' || (e.code === 'Escape' && !document.fullscreenElement && walk.active)) {
        e.preventDefault()
        reset()
      } else if (bindings.includes(e.code)) {
        e.preventDefault()
        start()
        walk.keys.add(e.code)
      }
    }
    const releaseKey = (e: KeyboardEvent) => { walk.keys.delete(e.code) }
    const stop = () => { pointer = undefined; walk.stop() }
    const focus = () => { if (document.querySelector('dialog[open]')) stop() }
    window.addEventListener('pointerdown',down,true)
    window.addEventListener('pointermove',drag,true)
    window.addEventListener('pointerup',release,true)
    window.addEventListener('pointercancel',release,true)
    window.addEventListener('click',click,true)
    window.addEventListener('wheel',scroll,{passive:false})
    window.addEventListener('keydown',key)
    window.addEventListener('keyup',releaseKey)
    window.addEventListener('blur',stop)
    window.addEventListener('focusin',focus)
    return () => {
      stop()
      window.removeEventListener('pointerdown',down,true)
      window.removeEventListener('pointermove',drag,true)
      window.removeEventListener('pointerup',release,true)
      window.removeEventListener('pointercancel',release,true)
      window.removeEventListener('click',click,true)
      window.removeEventListener('wheel',scroll)
      window.removeEventListener('keydown',key)
      window.removeEventListener('keyup',releaseKey)
      window.removeEventListener('blur',stop)
      window.removeEventListener('focusin',focus)
    }
  }, [walk])

  function steer(e: React.PointerEvent<HTMLButtonElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const {left,top,width,height} = e.currentTarget.getBoundingClientRect()
    walk.stick.set(e.clientX-left-width/2, e.clientY-top-height/2).divideScalar(26).clampLength(0,1)
    e.currentTarget.style.setProperty('--dx', walk.stick.x*19+'px')
    e.currentTarget.style.setProperty('--dy', walk.stick.y*19+'px')
    invalidate()
  }
  return <>
    {away ? <button className="back centre" onClick={reset}><ArrowCounterClockwiseIcon />Reset view</button> :
      <div className="walk-hint"><span>Drag to look around</span><span>WASD to walk</span><span>Use the pad to walk</span></div>}
    <button className="walk-stick" aria-label="Drag to walk" onPointerDown={e=>{
      e.currentTarget.setPointerCapture(e.pointerId)
      start()
      steer(e)
    }} onPointerMove={steer} onLostPointerCapture={e=>{
      walk.stick.set(0,0)
      e.currentTarget.removeAttribute('style')
    }} onClick={e=>{if (!e.detail) {start(); walk.scroll(.45)}}}>
      <ArrowsOutCardinalIcon />
    </button>
  </>
}
