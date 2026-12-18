import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { members, type Member } from '../collection'
import type { Point } from '../views'
import { paint, sequence, tau, Workshop } from './workshop'

const brass = '#dba150'
const cream = '#fff0cd'
const berry = '#bd122c'
const sag = (u: number) => 0.054 * u * u

// Walk around the cabin in groups of five. Within a group the slots read
// left to right in the camera, even as the wall changes direction.
const bays = Array.from({ length: 20 }, (_, page) => {
  const center: Point = page === 0 ? [-1.02, 1.195, 0.882]
    : page <= 6 ? [-4.43, 1.36, 1.29 + (page - 1) * 0.97]
    : page <= 13 ? [-3.6 + (page - 7) * 1.2, 1.36, 6.86]
    : [4.43, 1.36, 6.14 - (page - 14) * 0.97]
  const yaw = page === 0 ? 0 : page <= 6 ? Math.PI / 2 : page <= 13 ? Math.PI : -Math.PI / 2
  const rear = page >= 7 && page <= 13
  const pitch = page === 0 ? 0.417 : rear ? 0.24 : 0.194
  const scale = page === 0 ? 1 : rear ? 0.63 : 0.51
  return { center, yaw, pitch, scale }
})

export const stockingSpots = bays.flatMap(({ center: [x, y, z], yaw, pitch, scale }, page) =>
  Array.from({ length: 5 }, (_, i) => {
    const dx = (i - 2) * pitch
    const dy = page ? sag((i - 2) / 2.5) : [0.004, -0.008, 0.012, -0.002, 0.007][i]
    const center: Point = [x + dx * Math.cos(yaw), y + dy, z - dx * Math.sin(yaw)]
    return { center, yaw, scale }
  }))

const snowflake = [
  '      #      ', '  #   #   #  ', ' ## # # # ## ', '   # ### #   ', '  # # # # #  ',
  '   #  #  #   ', '#############', '   #  #  #   ', '  # # # # #  ', '   # ### #   ',
  ' ## # # # ## ', '  #   #   #  ', '      #      ',
]
const pine = [
  '      #      ', '     ###     ', '    #####    ', '   #######   ', '     ###     ',
  '    #####    ', '   #######   ', '  #########  ', '    #####    ', '   #######   ',
  '  #########  ', ' ########### ', '     ###     ',
]
const star = [
  '      #      ', '      #      ', '     ###     ', '     ###     ', '#############',
  ' ########### ', '  #########  ', '   #######   ', '   #######   ', '   ### ###   ',
  '  ###   ###  ', '  ##     ##  ', '  #       #  ',
]
const heart = [
  '             ', '  ###   ###  ', ' ##### ##### ', '#############', '#############',
  '#############', ' ########### ', '  #########  ', '   #######   ', '    #####    ',
  '     ###     ', '      #      ', '             ',
]
const bell = [
  '     ###     ', '     # #     ', '    #####    ', '   #######   ', '  #########  ',
  '  #########  ', '  #########  ', '  #########  ', ' ########### ', '             ',
  '#############', '     ###     ', '      #      ',
]
const patterns = [snowflake, pine, star, heart, bell]

function embroider(c: CanvasRenderingContext2D, { color, motif, name }: Member) {
  // Reserve the top of the tile for a high-contrast, ribbed name cuff.
  c.fillStyle = cream
  c.fillRect(0, 0, 200, 200)
  for (let x = 0; x < 200; x += 7) {
    c.fillStyle = '#5b2d191a'
    c.fillRect(x, 0, 2, 65)
    c.fillStyle = '#ffffff66'
    c.fillRect(x + 2, 0, 1.5, 65)
  }
  c.fillStyle = new T.Color(color).multiplyScalar(0.28).getStyle()
  c.textAlign = 'center'
  c.font = '600 40px "Source Sans 3", sans-serif'
  c.fillText(name, 100, 45, 150)

  // Each Fair Isle motif is charted stitch by stitch.
  c.translate(0, 17)
  c.scale(0.625, 0.5)
  c.fillStyle = color
  c.fillRect(0, 99, 320, 267)
  c.fillStyle = cream
  c.fillRect(0, 118, 320, motif % 2 ? 5 : 3)
  c.fillRect(0, 228, 320, 4)
  for (const x of [35, 265]) {
    c.beginPath()
    c.ellipse(x, x === 35 ? 321 : 284, 51, 74, 0.22, 0, tau)
    c.fill()
  }
  patterns[motif].forEach((row, j) => {
    for (let k = 0; k < row.length; ++k) {
      if (row[k] === '#') c.fillRect(65 + k * 7, 130 + j * 7, 7, 7)
    }
  })
  for (let x = 11; x < 306; x += 21) {
    for (const y of [139, 162, 185, 208, 246, 268, 290]) {
      if (y < 218 && x >= 59 && x < 164) continue
      c.fillStyle = y > 220 ? '#ffc68d' : cream
      c.fillRect(x + (y % 2 ? 5 : 0), y, 5, 5)
    }
  }
}

// A single shared atlas, capped at 2000² even with all one hundred names.
// Knit one repeat of the stitches and tile it across both cuffs and bodies.
function wool() {
  const cols = Math.ceil(Math.sqrt(members.length))
  const rows = Math.ceil(members.length / cols)
  const density = cols <= 5 ? 2 : 1
  const map = paint(200 * cols * density, 200 * rows * density, c => {
    c.scale(density, density)
    members.forEach((member, index) => {
      c.save()
      c.translate(index % cols * 200, Math.floor(index / cols) * 200)
      c.beginPath()
      c.rect(0, 0, 200, 200)
      c.clip()
      embroider(c, member)
      c.restore()
    })
    const weave = document.createElement('canvas')
    weave.width = weave.height = 96
    const thread = weave.getContext('2d')!
    const rng = sequence(234)
    for (let y = 0; y < 96; y += 6) {
      for (let x = 0; x < 96; x += 6) {
        thread.strokeStyle = rng() > 0.38 ? '#260c1560' : '#240e142c'
        thread.lineWidth = 1.5
        thread.beginPath()
        thread.moveTo(x, y)
        thread.lineTo(x + 3, y + 5)
        thread.lineTo(x + 6, y)
        thread.stroke()
        thread.fillStyle = '#ffe8ca3b'
        thread.fillRect(x + 1, y, 1.5, 3)
      }
    }
    c.scale(0.5, 0.5)
    c.fillStyle = c.createPattern(weave, 'repeat')!
    c.fillRect(0, 0, 400 * cols, 400 * rows)
  })
  const material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.0008, roughness: 0.97 })
  return { cols, rows, material }
}

function stockingShape() {
  // A sequence of elliptical fabric sections rounds the heel and toe.
  const sections = [
    [-0.081, 0.08, 0, 0.034], [-0.077, 0.076, -0.062, 0.04],
    [-0.074, 0.071, -0.132, 0.035], [-0.076, 0.077, -0.169, 0.037],
    [-0.079, 0.096, -0.185, 0.039], [-0.081, 0.148, -0.189, 0.04],
    [-0.081, 0.173, -0.192, 0.043], [-0.08, 0.197, -0.208, 0.046],
    [-0.078, 0.207, -0.238, 0.049], [-0.067, 0.201, -0.262, 0.048],
    [-0.047, 0.184, -0.285, 0.042], [-0.023, 0.14, -0.301, 0.029],
    [0.001, 0.098, -0.308, 0.018], [0.046, 0.046, -0.311, 0.001],
  ]
  const geo = new T.PlaneGeometry(1, 1, 16, sections.length - 1)
  const pos = geo.attributes.position
  sections.forEach(([left, right, y, depth], j) => {
    for (let n = 0; n <= 16; ++n) {
      const a = (n / 16 - 0.5) * tau
      const x = left + (right - left) * (1 + Math.sin(a)) / 2
      const fold = 0.0028 * Math.sin(62 * x + 7 * y) + 0.0014 * Math.cos(137 * x - 5 * y)
      pos.setXYZ(j * 17 + n, x, y + 0.016 * x, (depth + fold) * Math.cos(a) - y * 0.055)
    }
  })
  geo.computeVertexNormals()
  return geo
}

function hangSock(b: Workshop, { slot, color }: Member, tile: number, woolAtlas: ReturnType<typeof wool>,
  sock: T.BufferGeometry, cuff: T.BufferGeometry) {
  const { center, yaw, scale: s } = stockingSpots[slot]
  const { cols, rows, material } = woolAtlas
  b.at(center, [0, yaw, 0], () => {
    if (slot >= 5) b.shadow([0.01, -0.025, -0.142], 0.4 * s, 0.59 * s, true)
    const tilt = -0.2 + Math.sin(slot * 3.6) * 0.105
    b.at([0, 0.147 * s, 0], [0, -0.095 + 0.088 * Math.cos(slot * 2), tilt], () => {
      b.pole([-0.049 * s, 0, 0], [-0.053 * s, 0.087 * s, -0.02 * s], 0.009 * s, color, 'matte', 1, 6)
      b.pole([-0.053 * s, 0.087 * s, -0.02 * s], [-0.01 * s, 0, 0], 0.009 * s, color, 'matte', 1, 6)
      b.pole([-0.053 * s, 0.084 * s, slot >= 5 ? -0.219 : -0.094], [-0.053 * s, 0.084 * s, 0],
        0.011 * s, brass, 'metal')
      b.ball([-0.053 * s, 0.084 * s, 0], 0.022 * s, brass, 'metal')
      for (const template of [sock, cuff]) {
        const geo = template.clone()
        const { uv, position } = geo.attributes
        for (let j = 0; j < uv.count; ++j) {
          const x = position.getX(j), y = position.getY(j)
          const u = template === cuff ? 100 + 960 * x : (110 + 930 * x) * 0.625
          const v = template === cuff ? 33 - 780 * (y + 0.012) : Math.max(61, 44 - 465 * y)
          uv.setXY(j, (tile % cols + u / 200) / cols, 1 - (Math.floor(tile / cols) + v / 200) / rows)
        }
        b.put(geo.scale(s, s, s), [0, 0, 0], '', material)
      }
    })
  })
}

// Two staggered layers of needled branches follow the drape of the cord.
// Each one-metre spray is drawn once, shared along the three walls.
function greenery() {
  const rng = sequence(8271)
  const map = paint(1536, 176, c => {
    const needle = (x: number, y: number, dx: number, dy: number, w: number, color: string) => {
      c.strokeStyle = color
      c.lineWidth = w
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + dx, y + dy)
      c.stroke()
    }
    for (let j = 0; j < 110; j++) {
      const x = j * 14
      const y = 89 + rng() * 13 - 6
      const sign = x < 768 ? -1 : 1
      const dx = sign * (48 + rng() * 88)
      const dy = (j % 2 ? 1 : -1) * (8 + rng() * 49)
      needle(x, y, dx, dy, 5, '#2c4222')
      for (let i = 0; i < 60; ++i) {
        const t = i / 60
        const reach = 3 + rng() * 14 + 19 * (1 - t)
        const angle = Math.atan2(dy, dx) + (i % 2 ? 1 : -1) * (0.37 + rng() * 0.77)
        const tint = ['#1b5337', '#23553b', '#3c7147', '#51804f', '#316540', '#6e965b'][Math.floor(rng() * 6)]
        needle(x + t * dx, y + t * dy, Math.cos(angle) * reach, Math.sin(angle) * reach, 1 + 2 * rng(), tint)
      }
    }
  })
  return new T.MeshStandardMaterial({ map, alphaTest: 0.37, roughness: 0.91, side: T.DoubleSide })
}

function bow(b: Workshop, pos: Point, velvet: T.Material) {
  b.at(pos, [0, 0, Math.sin(pos[0] * 7) * 0.093], () => {
    for (const side of [-1, 1]) {
      for (const tail of [false, true]) {
        const ribbon = new T.PlaneGeometry(1, 1, 12, 2)
        const p = ribbon.attributes.position
        for (let i = 0; i < p.count; i++) {
          const t = p.getX(i) + 0.5
          const edge = p.getY(i) * 2
          const loop = Math.sin(Math.PI * t)
          const width = (0.009 + 0.018 * loop) * edge
          const x = tail ? 0.055 * t + edge * 0.017 : 0.076 * loop
          const y = tail ? -0.111 * t + (edge ? 0 : 0.016 * t) : width + 0.016 * loop
          const z = tail ? -0.013 + 0.008 * Math.sin(t * 8) : 0.015 * Math.sin(t * tau) + width * edge * 0.17
          p.setXYZ(i, side * x, y, z)
        }
        ribbon.computeVertexNormals()
        b.put(ribbon, [0, 0, 0], berry, velvet)
      }
    }
    b.ball([0, 0, 0], [0.017, 0.019, 0.018], brass, 'metal')
  })
}

function run(b: Workshop, page: number, fir: T.Material, velvet: T.Material, last: boolean) {
  const { center, yaw, pitch, scale } = bays[page]
  const half = 2.5 * pitch
  const height = (u: number) => 0.263 * scale + sag(u)
  b.at(center, [0, yaw, 0], () => {
    b.shadow([0, height(0), -0.14], 3 * half, 0.193, true)
    const path = Array.from({ length: 7 }, (_, i): Point => {
      const u = i / 3 - 1
      return [u * half, height(u), -0.034]
    })
    b.cord(path, 0.009, '#29432d')
    for (const layer of [-1, 1]) {
      const spray = new T.PlaneGeometry(2, 0.103, 18, 1)
      const p = spray.attributes.position
      for (let i = 0; i < p.count; ++i) {
        const u = p.getX(i)
        const v = p.getY(i)
        p.setXYZ(i, u * half, height(u) + v + 0.006 * layer, -0.029 + layer * (0.011 + 0.52 * v))
        if (layer === 1) spray.attributes.uv.setX(i, (1 - u) / 2)
      }
      spray.computeVertexNormals()
      b.put(spray, [0, 0, 0], '', fir)
    }
    const rng = sequence(85 + page)
    for (let i = 0; i < 10; ++i) {
      const u = (i + 0.5) * 0.2 - 1
      const x = u * half
      const y = height(u) + (rng() - 0.5) * 0.033
      b.ball([x, y, 0.003], 0.007, '#fff8d4', 'lit')
      b.glow([x, y, 0.01], 0.16 + rng() * 0.08, '#ffa33a', 0.92)
      if (i % 2) b.ball([x - 0.028, y + 0.01, 0], 0.011, brass, 'metal')
    }
    bow(b, [half, height(1), 0.011], velvet)
    if (last) bow(b, [-half, height(1), 0.011], velvet)
  })
}

function corner(b: Workshop, side: number, fir: T.Material) {
  const curve = new T.QuadraticBezierCurve3(
    new T.Vector3(side * 4.464, 1.548, 6.625),
    new T.Vector3(side * 4.464, 1.5, 6.894),
    new T.Vector3(side * 4.2, 1.58, 6.894),
  )
  const spray = new T.PlaneGeometry(1, 0.101, 12, 1)
  const p = spray.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = curve.getPoint(p.getX(i) + 0.5)
    p.setXYZ(i, v.x, v.y + p.getY(i), v.z)
  }
  spray.computeVertexNormals()
  b.put(spray, [0, 0, 0], '', fir)
  b.put(new T.TubeGeometry(curve, 12, 0.01, 6), [0, 0, 0], '#29432d')
  for (const t of [0.25, 0.5, 0.75]) {
    const v = curve.getPoint(t)
    const pos: Point = [v.x - 0.015 * side, v.y, v.z - 0.015]
    b.ball(pos, 0.007, '#fff8d4', 'lit')
    b.glow(pos, 0.16, '#ffa33a', 0.92)
  }
}

export function stockings(b: Workshop) {
  if (!members.length) return
  const atlas = wool()
  const sock = stockingShape()
  const cuff = new RoundedBoxGeometry(0.195, 0.077, 0.103, 1, 0.027).translate(0, -0.012, 0)
  const pages = new Set(members.map(({ slot }) => Math.floor(slot / 5)))
  // Batch each wall separately so the renderer can omit those out of frame.
  const walls = new Map<number, Workshop>([[0, b]])
  const fir = members.some(({ slot }) => slot >= 5) ? greenery() : null
  if (fir) {
    const velvet = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.69 })
    for (const page of pages) {
      if (!page) continue
      const { yaw } = bays[page]
      if (!walls.has(yaw)) walls.set(yaw, new Workshop())
      const wall = walls.get(yaw)!
      run(wall, page, fir, velvet, !pages.has(page + 1) || page === 6 || page === 13)
      if (page === 7 && pages.has(6)) corner(wall, -1, fir)
      if (page === 14 && pages.has(13)) corner(wall, 1, fir)
    }
  }
  members.forEach((member, tile) => {
    const { yaw } = stockingSpots[member.slot]
    hangSock(walls.get(yaw)!, member, tile, atlas, sock, cuff)
  })
  for (const wall of walls.values()) {
    if (wall === b) continue
    const group = wall.finish()
    group.name = 'Stocking wall'
    b.root.add(group)
  }
  sock.dispose()
  cuff.dispose()
}

// A sphere around a long wall can intersect the camera even when every
// stocking is behind it. Use one tight, static box per wall instead.
export function stockingVisibility(room: T.Group, furnishings?: T.Object3D) {
  const groups = room.children.filter(child => child.name === 'Stocking wall')
  if (furnishings) groups.push(furnishings)
  const walls = groups.map(group => {
    const box = new T.Box3()
    for (const child of group.children) {
      // The glow shader moves its quads to the bulbs at render time.
      if (child.frustumCulled) box.expandByObject(child)
    }
    return { group, box: box.expandByScalar(0.13) }
  })
  const frustum = new T.Frustum()
  const projection = new T.Matrix4()
  return (camera: T.Camera) => {
    if (!walls.length) return
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const { group, box } of walls) group.visible = frustum.intersectsBox(box)
  }
}
