import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Point } from '../views'
import { paint, sequence, Workshop } from './workshop'

// A periodic lattice shared by the broad variations in the timber and the
// much shorter fractures in the hearth stone. Sample in lattice units.
export function grain(seed: number) {
  const random = sequence(seed)
  const samples = Float32Array.from({ length: 256 * 256 }, () => random() * 2 - 1)
  return (x: number, y: number) => {
    const u = Math.floor(x), v = Math.floor(y)
    const i = u & 255, j = (u + 1) & 255
    const row = (v & 255) << 8, next = ((v + 1) & 255) << 8
    const a = (x - u) ** 2 * (3 - 2 * (x - u))
    const b = (y - v) ** 2 * (3 - 2 * (y - v))
    return (1 - b) * ((1 - a) * samples[row + i] + a * samples[row + j])
      + b * ((1 - a) * samples[next + i] + a * samples[next + j])
  }
}

function wood() {
  const random = sequence(87)
  const noise = grain(3822)
  const map = paint(1024, 512, c => {
    const data = c.createImageData(1024, 512)
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 1024; x++) {
        // Push latewood out around each knot. A second, finer layer of
        // pores follows the same contour, even near the centre of a knot.
        const dx = x - (y < 240 ? 265 : 782)
        const dy = y - (y < 240 ? 122 : 353)
        const radius = Math.sqrt(dx * dx * .23 + dy * dy)
        const flow = noise(x / 344, y / 96)
        const u = y + flow * 14 + noise(x / 96, y / 52) * 3 + noise(x / 24, y / 18) * .83
          - dy * 26 / (radius + 8)
        const ring = u * .44 + noise(x / 367, u / 25) * 4.2
        const late = Math.max(0, Math.sin(ring)) ** 6
        const grain = noise(x / 100, u / 3) * 12 + noise(x / 17, u) * 9
        const knot = Math.max(0, 1 - radius / 20)
        const pigment = 229 + flow * 14 + grain - late * 26 + (random() - .5) * 17
          - knot * (87 + Math.sin(radius * 1.2) * 32)
        const i = (y * 1024 + x) * 4
        data.data[i] = pigment
        data.data[i + 1] = pigment - late * 5 - knot * 23 - 4
        data.data[i + 2] = pigment - late * 8 - knot * 35 - 9
        data.data[i + 3] = 255
      }
    }
    c.putImageData(data, 0, 0)
  })
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping
  return new T.MeshStandardMaterial({
    map, vertexColors: true, roughness: .58, bumpMap: map, bumpScale: .0013,
  })
}

const boards = new WeakMap<Workshop, ReturnType<typeof mill>>()

export function mill(b: Workshop, oakMaterial: T.Material = wood()) {
  const random = sequence(134)
  const board = (pos: Point, size: Point, color = '#894626', bevel = .008) => {
    const [w, h, d] = size
    const box = new RoundedBoxGeometry(w, h, d, 1, bevel)
    const { uv, position } = box.attributes
    const ox = random() * 1.8, oy = random() * 1.8
    const length = Math.max(w, h, d)
    const scale = (random() < .5 ? 1 : -1) / (1.76 + .24 * length)
    for (let i = 0; i < position.count; i++) {
      // Project in local metres, including board edges. Keep contiguous
      // grain across the bevel from face to edge on each length of wood.
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
      const u = length === w ? x : length === h ? y : z
      const v = length === w ? y + z : length === h ? x + z : x + y
      uv.setXY(i, ox + u * scale, oy + v * 1.08)
    }
    b.put(box, pos, color, oakMaterial)
  }
  return { board, oakMaterial }
}

export function timber(b: Workshop) {
  if (!boards.has(b)) boards.set(b, mill(b))
  return boards.get(b)!
}
