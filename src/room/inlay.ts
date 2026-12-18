import * as T from 'three'
import { invalidate } from '@react-three/fiber'
import type { Member } from '../collection'
import { drawMotif } from '../motif'
import { paint, tau } from './workshop'

// Use the same centered, circular crop as the editor. The artwork has planar
// UVs on a curved section of glass, so letters and portraits don't stretch
// at the poles. A little relief keeps the surface clear of the faceted globe.
export function inlay(radius: number, close: boolean) {
  const geo = new T.RingGeometry(0, 1, close ? 64 : 16, close ? 12 : 3)
  const { position, normal } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) * .54
    const y = position.getY(i) * .54
    const z = Math.sqrt(1 - x*x - y*y)
    position.setXYZ(i, x * radius, y * radius, (z + (close ? .004 : .013)) * radius)
    normal.setXYZ(i, x, y, z)
  }
  return geo
}

export function porcelain(map: T.CanvasTexture) {
  return new T.MeshStandardMaterial({
    map, emissiveMap: map, emissive: '#fffaff', emissiveIntensity: .31,
    metalness: .03, roughness: .39,
  })
}

// Uploaded files have already been normalized. Never resolve a member's
// artwork to a third-party origin. Fall back to the motif on decode errors.
export async function readArt(src: string, signal: AbortSignal) {
  const image = new Image()
  const cancel = () => image.removeAttribute('src')
  try {
    if (signal.aborted || (!src.startsWith('data:image/png;base64,') &&
      new URL(src, location.href).origin !== location.origin)) return
    image.decoding = 'async'
    image.crossOrigin = 'anonymous'
    image.referrerPolicy = 'no-referrer'
    signal.addEventListener('abort', cancel, { once: true })
    image.src = src
    await image.decode()
    if (!signal.aborted && image.naturalWidth === image.naturalHeight) return image
  } catch {
    // A replaced or unavailable design leaves the existing motif in view.
  } finally {
    signal.removeEventListener('abort', cancel)
  }
}

const cell = 72
const size = 64
export type Thumbnails = Map<string, HTMLCanvasElement>

// All branch portraits share one material. Keep just one 64px thumbnail per
// URL and decode at most three at once, even on a full tree. The only full
// image on screen belongs to the hanging ornament selected for inspection.
export function miniatures(people: Member[], cache: Thumbnails) {
  const urls = people.map(person => person.thumb || person.art!)
  const active = new Set(urls)
  for (const key of cache.keys()) if (!active.has(key)) cache.delete(key)
  if (!people.length) return
  const cols = Math.ceil(Math.sqrt(people.length))
  const rows = Math.ceil(people.length / cols)
  const map = paint(cols * cell, rows * cell, () => {})
  const context = map.image.getContext('2d')!
  const slots = new Map<number, number>()
  const pending: number[] = []
  function stamp(index: number, image?: HTMLCanvasElement) {
    const member = people[index]
    const x = index % cols * cell
    const y = Math.floor(index / cols) * cell
    context.fillStyle = member.color
    context.fillRect(x, y, cell, cell)
    if (image) context.drawImage(image, x + 4, y + 4, size, size)
    else drawMotif(context, member.motif, x + 36, y + 36, 24, '#fff0c9')
    context.beginPath()
    context.arc(x + 36, y + 36, 32, 0, tau)
    context.strokeStyle = '#ffcd74'
    context.lineWidth = 4
    context.stroke()
  }
  people.forEach((member, i) => {
    slots.set(member.slot, i)
    const image = cache.get(urls[i])
    stamp(i, image)
    if (!image) pending.push(i)
  })
  const task = new AbortController()
  map.addEventListener('dispose', () => task.abort())
  async function next() {
    while (pending.length && !task.signal.aborted) {
      const index = pending.shift()!
      const image = await readArt(urls[index], task.signal)
      if (!image || task.signal.aborted) continue
      const small = document.createElement('canvas')
      small.width = small.height = size
      small.getContext('2d')!.drawImage(image, 0, 0, size, size)
      cache.set(urls[index], small)
      stamp(index, small)
      map.needsUpdate = true
      invalidate()
    }
  }
  for (let i = 0; i < 3; i++) void next()

  const template = inlay(1, false)
  function face(slot: number, radius: number) {
    const geo = template.clone().scale(radius, radius, radius)
    const { uv } = geo.attributes
    const index = slots.get(slot)!
    for (let i = 0; i < uv.count; ++i) {
      const u = (uv.getX(i) * size + 4) / cell
      const v = (uv.getY(i) * size + 4) / cell
      uv.setXY(i, (index % cols + u) / cols, 1 - (Math.floor(index / cols) + 1 - v) / rows)
    }
    return geo
  }
  return { face, material: porcelain(map) }
}
