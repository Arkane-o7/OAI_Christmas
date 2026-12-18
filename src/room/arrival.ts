import * as T from 'three'
import { bySlot, members } from '../collection'
import { playCue } from '../sound'
import type { Destination } from '../useNavigation'
import type { Point } from '../views'

// Keep the tree batched. One slot attribute moves just the selected globe,
// tag and hardware, and a shared pulse briefly brightens nearby bulbs.
export function makeArrival() {
  const slot = { value: -1 }
  const pulse = { value: new T.Vector4() }
  const swing = { value: new T.Vector4() }
  let elapsed = Infinity
  let chimed = false
  let firstVisit = true
  let previous: Destination | undefined
  let queued: number | undefined

  function queue(id: number) {
    queued = id
  }

  function prepare(material: T.MeshStandardMaterial) {
    material.onBeforeCompile = shader => {
      shader.uniforms.arriving = slot
      shader.uniforms.pulse = pulse
      shader.uniforms.swing = swing
      shader.vertexShader = `
        attribute float hanger;
        uniform float arriving;
        uniform vec4 pulse, swing;
      ` + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        if (abs(hanger - arriving) < .25) {
          vec3 pin = pulse.xyz + vec3(0., .09, 0.);
          float c = cos(swing.w), s = sin(swing.w);
          transformed -= pin;
          transformed.xy = mat2(c,s,-s,c) * transformed.xy;
          transformed += pin + swing.xyz;
        }
      `)
    }
  }

  function enter(page: Destination, spots: { center: Point }[]) {
    if (queued !== undefined && !bySlot.has(queued)) queued = undefined
    if (page === previous && queued === undefined && (slot.value < 0 || bySlot.has(slot.value))) return
    const returning = previous?.view === 'ornament' ? previous.slot : null
    slot.value = -1
    pulse.value.w = 0
    elapsed = Infinity
    let start = page.view === 'room' || page.view === 'tree' ? queued : undefined
    if (start === undefined && page.view === 'tree' && members.length) {
      if (returning !== null && bySlot.has(returning)) start = returning
      else if (firstVisit) start = members[members.length - 1].slot
    }
    if (start !== undefined) {
      queued = undefined
      firstVisit = false
      slot.value = start
      pulse.value.set(...spots[slot.value].center, 0)
      elapsed = 0
      chimed = false
    }
    previous = page
  }

  function update(dt: number, motion: boolean) {
    if (slot.value < 0) return
    elapsed += Math.min(.08,dt)
    if (!motion || elapsed >= 2.1) {
      slot.value = -1
      pulse.value.w = 0
      return
    }
    const rise = 1 - T.MathUtils.smootherstep(elapsed, .12, 1.05)
    const after = Math.max(0,elapsed - .92)
    const sway = Math.exp(-after*3.8) * Math.sin(after*14)
    swing.value.set(.07 * rise, .21 * rise, .33 * rise, .31*sway - .2*rise)
    pulse.value.w = Math.exp(-12*(elapsed-1.07)**2)
    if (!chimed && elapsed >= .96) {
      playCue('arrival')
      chimed = true
    }
  }
  return { enter, update, prepare, pulse, queue }
}

export type Arrival = ReturnType<typeof makeArrival>
