import * as T from 'three'
import { bauble, pine, type Point } from '../views'
import { paint, sequence, tau, Workshop } from './workshop'
import { presents } from './presents'
import { attachments, branchSpots } from './branches'
import { reach, spruce } from './spruce'
import { lacquer } from './keepsake'

const gold = '#efb354'
const ivory = '#fff1cc'
const origin: Point = [0, 0, 0]

function star(b: Workshop) {
  // A folded, pierced lantern. Map the same punchwork from the hub
  // toward the point on both halves of each ray.
  const shade = paint(256, 96, c => {
    const paper = c.createLinearGradient(0, 0, 232, 47)
    paper.addColorStop(0, '#ffefae')
    paper.addColorStop(.26, '#ffc35c')
    paper.addColorStop(.64, '#e19430')
    paper.addColorStop(1, '#a75415')
    c.fillStyle = paper
    c.fillRect(0, 0, 256, 96)
    c.fillStyle = '#fffde4'
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 14 - row * 3; i++) {
        c.beginPath()
        c.arc(21 + i * 14 + row * 19, 14 + row * 13, 3 + (i % 2), 0, tau)
        c.fill()
      }
    }
  })
  const lantern = new T.MeshBasicMaterial({ map: shade, vertexColors: true, toneMapped: false })
  const outline: Point[] = Array.from({ length: 10 }, (_, i) => {
    const a = tau * i / 10
    const r = i % 2 === 0 ? .212 : .091
    return [Math.sin(a) * r, 2.69 + Math.cos(a) * r, 0]
  })
  for (let i = 0; i < 10; i++) {
    const a = outline[i]
    const z = outline[(i + 1) % 10]
    for (const side of [1, -1]) {
      const points = [[0, 2.69, .071 * side], z, a]
      const uv = [[0, 0], i % 2 ? [1,0] : [.38,1], i % 2 ? [.38,1] : [1,0]]
      if (side < 0) {
        points.reverse()
        uv.reverse()
      }
      const facet = new T.BufferGeometry()
      facet.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
      facet.setAttribute('uv', new T.Float32BufferAttribute(uv.flat(), 2))
      facet.computeVertexNormals()
      b.put(facet, origin, i % 2 ? '#f3c890' : '#fffbf2', lantern)
    }
    b.pole(a, z, .004, gold, 'metal')
    b.pole([0, 2.69, .071], a, .002, '#ffdc80', 'metal', 1, 5)
    b.ball(a, .006, '#eeb454', 'metal')
    if (i % 2 === 0) b.glow(a, .125, '#ffc746', .7)
  }
  b.ball([0, 2.69, .066], .023, '#fffadb', 'lit')
  b.put(new T.TorusGeometry(.024, .0035, 6, 20), [0, 2.69, .066], gold, 'metal')
  b.glow([0, 2.69, .095], .91, '#ff9824', .78)
  b.glow([0, 2.69, .095], .33, '#ffdd72', 1.15)
  b.cord(Array.from({length: 52}, (_, k) => {
    const r = .032 - .00046 * k
    return [r * Math.sin(.78 * k), 2.465 + k * .003, r * Math.cos(.78 * k)]
  }), .003, gold, 'metal')
}

// Warm lights in loose swags, with the lamps spaced by cable length so
// the narrow top and the broad bottom of the tree feel equally bright.
function lights(b: Workshop) {
  const rng = sequence(350)
  const path: Point[] = []
  const bulbs: Point[] = []
  let slack = 0
  for (let i = 0; i <= 492; i++) {
    const u = i / 492
    const a = (u * 8.7 - 0.205) * tau
    const y = 0.503 + u * 1.963 - 0.068 * Math.cos(a * 2.82 + 1.3) + 0.023 * Math.sin(a * 4.71)
    const r = reach(y) + .006 + .042 * Math.cos(a * 3.63) + (rng() - .5) * .028
    const p: Point = [r * Math.sin(a), y, r * Math.cos(a)]
    path.push(p)
    slack += r * 8.7 * tau / 492
    if (slack >= 0) {
      slack -= .074 + rng() * .052
      const flare = .59 + rng() * .62
      const warmth = rng() < .35 ? '#ffb455' : '#ff8e25'
      const axis = new T.Vector3(Math.sin(a), (rng() - .47) * 2.4, Math.cos(a)).normalize()
      const lamp = new T.Vector3(...p).addScaledVector(axis, .024).toArray()
      bulbs.push(lamp)
      const socket = new T.Vector3(...p).addScaledVector(axis, .015).toArray()
      b.pole(p, socket, .0054, '#485237', 'matte', 1, 6)
      const size = .0084 * flare
      const turn = new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, axis)
      b.instance('fairylight', () => new T.IcosahedronGeometry(), lamp, [size, .013, size],
        rng() < .76 ? '#fffae0' : '#ffdb83', 'lit', turn)
      b.glow(lamp, .289 * flare, warmth, .81 * flare)
      b.glow(lamp, .102 * flare, '#ffdc95', 1.05 * flare)
    }
  }
  b.cord(path, .0018, '#273629')
  return bulbs
}

function winterPine(b: Workshop, radius: number) {
  // Follow the back of the sphere so the inlay stays in contact as it turns.
  const p = (x: number, y: number): Point => [x, y, Math.sqrt(radius ** 2 - x ** 2 - y ** 2) + 0.0007]
  b.cord([-0.049, -0.025, 0, 0.025, 0.043].map(y => p(0, y)), 0.002, gold, 'metal')
  for (let i = 0; i < 4; i++) {
    const h = 0.036 - i * 0.019
    const w = 0.019 + i * 0.008
    for (const side of [-1, 1]) {
      b.cord([p(0, h), p(side * w * 0.52, h - 0.013), p(side * w, h - 0.019),
        p(side * w * 0.67, h - 0.021)], 0.0022, ivory)
      b.ball(p(side * w, h - 0.019), 0.0025, gold, 'metal')
    }
  }
  const star = Array.from({ length: 10 }, (_, i) => {
    const angle = tau * i / 10
    const length = i % 2 ? 0.005 : 0.011
    return p(Math.sin(angle) * length, 0.053 + Math.cos(angle) * length)
  })
  b.cord([...star, star[0]], 0.0015, gold, 'metal')
  b.ball(p(0, 0.053), 0.0036, ivory)
  b.cord([p(-0.062, -0.044), p(-0.033, -0.041), p(0, -0.048), p(0.033, -0.053),
    p(0.062, -0.046)], 0.0018, ivory)
  for (const side of [-1, 1]) {
    for (const [x, y] of [[0.028, 0.044], [0.047, 0.025], [0.061, -0.014], [0.072, 0.007]]) {
      b.ball(p(x * side, y), 0.0025, ivory)
    }
  }
}

function ornament(room: Workshop) {
  const r = 0.128
  const facing: Point = [0, -0.06, 0]
  room.at(bauble, facing, () => {
    room.cord([[0, 0.17, -0.006], [0, 0.157, 0], [0, 0.17, 0.006], [0.004, 0.239, 0],
      [0.009, 0.252, -0.025], [0.08, 0.226, -0.312]], 0.002, gold, 'metal')
    room.put(new T.TorusGeometry(0.016, 0.0024, 8, 24), [0, 0.157, 0], gold, 'metal')
  })

  // Batch the glass, cap and relief separately from the room. Local Y is
  // the swivel axis through the loop, and zero rotation is the front view.
  const b = new Workshop()
  const surface = paint(1024, 512, c => lacquer(c, '#ab0625'))
  const glaze = new T.MeshPhysicalMaterial({
    map: surface, bumpMap: surface, bumpScale: .00047, metalness: .39,
    roughness: .17, clearcoat: .86, clearcoatRoughness: .105,
  })
  b.at(origin, facing, () => {
    b.put(new T.CylinderGeometry(0.028, 0.034, 0.029, 24), [0, 0.1345, 0], gold, 'metal')
    b.pole([0,.146,0], [0,.151,0], .031, gold, 'metal', 1, 28)
    for (let i = 0; i < 18; i++) {
      const a = i * tau / 18
      b.pole([0.034 * Math.sin(a), 0.121, 0.034 * Math.cos(a)],
        [0.027 * Math.sin(a), 0.148, 0.027 * Math.cos(a)], 0.0024, gold, 'metal', 1, 5)
    }
    b.put(new T.SphereGeometry(r, 64, 42), origin, '', glaze)
    for (const k of [-1, 1]) {
      for (const y of [0.092, 0.099]) {
        const ring = Math.sqrt(r * r - y * y)
        b.put(new T.TorusGeometry(ring, y === 0.092 ? 0.0021 : 0.0012, 6, 64), [0, k * y, 0], gold, 'metal', [tau / 4, 0, 0])
      }
      for (let j = 0; j < 32; j++) {
        const a = j * tau / 32
        const y = (j % 2 ? 0.083 : 0.078) * k
        const radius = Math.sqrt(r * r - y * y)
        const size = j % 2 ? 0.0016 : 0.0027
        b.instance('stud', () => new T.IcosahedronGeometry(), [radius * Math.sin(a), y, radius * Math.cos(a)],
          [size, size, size], gold, 'metal', origin)
      }
    }
    // A relief in warm ivory, laid along the curve of the glass.
    for (let i = 0; i < 6; ++i) {
      b.at(origin, [0, 0, i * tau / 6], () => {
        const p = (x: number, y: number): Point => [x, y, Math.sqrt(r * r - x * x - y * y) + 0.001]
        b.cord([0, 0.018, 0.044, 0.072].map(y => p(0, y)), 0.0026, ivory)
        for (const k of [-1, 1]) {
          b.cord([p(0, 0.035), p(k * 0.014, 0.046), p(k * 0.021, 0.058)], 0.0021, ivory)
          b.pole(p(0, 0.051), p(k * 0.011, 0.062), 0.0017, ivory)
          b.pole(p(0, 0.012), p(k * 0.016, 0.0277), 0.0017, ivory)
          b.ball(p(k * 0.021, 0.058), 0.0028, gold, 'metal')
        }
        b.ball(p(0, 0.071), 0.0046, ivory)
        b.ball(p(0.016, 0.0277), 0.0032, gold, 'metal')
        b.ball(p(0.024, 0.0415), 0.0021, gold, 'metal')
      })
    }
    b.ball([0, 0, 0.13], 0.009, gold, 'metal')
    b.ball([0, 0, 0.135], 0.0056, ivory, 'glaze')
    b.at(origin, [0, Math.PI, 0], () => winterPine(b, r))
  })
  const piece = b.finish()
  piece.name = 'First snow'
  piece.position.set(...bauble)
  room.root.add(piece)
  return piece
}

export function tree(b: Workshop) {
  b.at(pine, origin, () => {
    b.shadow([0, 0.017, 0], 2.54, 2.39)
    b.put(new T.CylinderGeometry(0.009, 0.079, 2.463, 12), [0, 1.246, 0], '#54301d')
    b.put(new T.CylinderGeometry(0.31, 0.254, 0.336, 24), [0, 0.182, 0], '#702519')
    b.put(new T.CylinderGeometry(0.319, 0.319, 0.035, 24), [0, 0.333, 0], '#b98041', 'metal')
    spruce(b, lights(b), attachments, branchSpots)
    b.at(origin, [0, 0.15, 0], () => star(b))
  })
  presents(b)
  return ornament(b)
}
