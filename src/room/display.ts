import * as T from 'three'
import { members, type Member } from '../collection'
import type { Arrival } from './arrival'
import { branches } from './branches'
import type { Thumbnails } from './inlay'
import { stockings, stockingVisibility } from './stockings'
import { disposeRoom, Workshop } from './workshop'

// The room, camera, inspection model and games live through a roster change.
// Only the two batches that carry member data and their atlases are replaced.
export function makeDisplay(room: T.Group, arrival: Arrival, probe: T.Texture | null, time: T.IUniform<number>) {
  const cache: Thumbnails = new Map()
  let previous: Map<number, Member> | undefined
  let trim: T.Group
  let wall: T.Group
  let cullWall: ReturnType<typeof stockingVisibility>

  function light(group: T.Group) {
    group.traverse(object => {
      if (!(object instanceof T.Mesh)) return
      const surface = object.material
      if (surface.name === 'Light halos') {
        surface.uniforms.seconds = time
        surface.uniforms.pulse = arrival.pulse
      }
      if (probe && surface instanceof T.MeshStandardMaterial && surface.roughness < .52 && !surface.envMap) {
        surface.envMap = probe
        surface.envMapIntensity = surface.metalness > .4 ? 1.18 : .52
      }
    })
  }

  function replace(old: T.Group | undefined, batch: Workshop) {
    const next = batch.finish()
    light(next)
    room.add(next)
    if (old) {
      old.removeFromParent()
      // The same reflection probe also belongs to the static cabin.
      if (probe) old.traverse(object => {
        if (object instanceof T.Mesh && object.material.envMap === probe) object.material.envMap = null
      })
      disposeRoom(old)
    }
    return next
  }

  function refresh() {
    let rehang = previous?.size !== members.length
    let embroider = rehang
    let arriving: number | undefined
    for (const member of members) {
      const old = previous?.get(member.slot)
      if (!old || old.color !== member.color || old.name !== member.name || old.motif !== member.motif) {
        embroider = true
        rehang = true
      }
      if (old?.art !== member.art || old?.thumb !== member.thumb) rehang = true
      if (previous && !old) arriving = member.slot
    }
    if (!rehang) return false
    if (arriving !== undefined) arrival.queue(arriving)
    previous = new Map(members.map(member => [member.slot, member]))
    const drops = new Workshop()
    branches(drops, arrival, cache)
    trim = replace(trim, drops)
    if (embroider) {
      const fabric = new Workshop()
      stockings(fabric)
      wall = replace(wall, fabric)
      cullWall = stockingVisibility(wall, room.getObjectByName('Rear furnishings'))
    }
    return true
  }

  light(room)
  refresh()
  return { refresh, cull: (camera: T.Camera) => cullWall(camera) }
}
