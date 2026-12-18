import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { grain, timber } from './millwork'
import { mantel, type Point } from '../views'
import { hanging } from './fabric'
import { fire } from './hearth'
import { paint, sequence, tau, Workshop } from './workshop'

const brass = '#dba150'
const cream = '#fff0cd'
const berry = '#bd122c'

export function candle(b: Workshop, x: number, y: number, z: number, h: number) {
  b.shadow([x, y + .001, z], .209, .195)
  b.pole([x, y, z], [x, y + 0.021, z], 0.062, brass, 'metal', 1, 24)
  const wax = new T.LatheGeometry([
    new T.Vector2(0.041, 0.02), new T.Vector2(0.043, 0.028), new T.Vector2(0.043, h - 0.006),
    new T.Vector2(0.041, h), new T.Vector2(0.035, h), new T.Vector2(0.027, h - 0.012), new T.Vector2(0, h - 0.014),
  ], 24)
  const p = wax.attributes.position
  const colors = new T.BufferAttribute(new Uint16Array(p.count * 3), 3, true)
  const lit = new T.Color('#fff2bb')
  const hue = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i))
    const upper = p.getY(i) > h - .018
    if (upper) p.setY(i, p.getY(i) + .004 * Math.cos(a * 3 + x) + .002 * Math.sin(a * 5 - x * 50))
    const glow = upper ? p.getY(i) > h - .005 ? .86 : .61 : .02
    hue.set('#a96742').multiplyScalar(.32 + .46 * Math.cos(a - .64) ** 2).lerp(lit, glow)
    colors.setXYZ(i, hue.r, hue.g, hue.b)
  }
  b.put(wax.setAttribute('color', colors), [x, y, z], cream, 'lit')
  for (const a of [.4, .51, -.7]) {
    const drop = .019 + .013 * Math.sin(a * 20 + x * 78)
    b.ball([x + .042 * Math.sin(a), y + h - drop, z + .042 * Math.cos(a)], [.004, drop, .005], cream)
  }
  b.pole([x, y + h - 0.009, z], [x, y + h + 0.012, z], 0.002, '#201611')
  const flame = new T.LatheGeometry([[0, .008], [.008, .011], [.011, .021], [.009, .031], [0, .065]]
    .map(([r, y]) => new T.Vector2(r, y)), 9)
  b.put(flame, [x, y + h, z], '#fff9df', 'lit', [0, 0, Math.sin(x * 85) * .14])
  b.glow([x, y + h - .015, z + .048], .215, '#ff8625', .68)
  b.glow([x, y + h + 0.02, z + 0.027], 0.245, '#ffb33b', 0.93)
  b.glow([x, y + h + 0.022, z], 0.62, '#ff902b', 0.66)
}

// Build one fan of tapered fir needles and instance it along the mantel.
function sprig() {
  const rng = sequence(1822)
  const triangles: number[] = []
  for (let i = 0; i < 72; ++i) {
    const x = 0.163 * rng()
    const a = i * 2.399963
    const reach = 0.021 + 0.037 * (1 - x * 4) * rng()
    const width = 0.0037 + 0.0022 * rng()
    const tip = [x + 0.018 + rng() * 0.034, reach * Math.cos(a), reach * Math.sin(a)]
    triangles.push(x - width, 0, 0, x + width, 0, 0, ...tip)
    triangles.push(x + width, 0, 0, x - width, 0, 0, ...tip)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(triangles, 3))
  geo.computeVertexNormals()
  return geo
}

// Thin slices of dried orange threaded through the spruce.
function citrus(b: Workshop) {
  const rng = sequence(563)
  const map = paint(192, 192, c => {
    const rind = c.createRadialGradient(96, 96, 0, 96, 96, 96)
    rind.addColorStop(0, '#fff0b3')
    rind.addColorStop(.1, '#ffbb54')
    rind.addColorStop(.74, '#c95512')
    rind.addColorStop(.83, '#ef9636')
    rind.addColorStop(.86, '#ffe3a2')
    rind.addColorStop(.95, '#da6a15')
    rind.addColorStop(1, '#7b2b0e')
    c.fillStyle = rind
    c.fillRect(0, 0, 192, 192)
    c.translate(96, 96)
    for (let i = 0; i < 10; i++) {
      c.rotate(tau / 10)
      c.fillStyle = '#ffeda1c7'
      c.fillRect(0, -1, 83, 2.5)
    }
    for (let i = 0; i < 950; i++) {
      c.rotate(2.39)
      c.fillStyle = i % 2 ? '#fff59562' : '#52140152'
      c.fillRect(rng() * 79, 0, 1 + rng() * 8, 1.6)
    }
  })
  const pulp = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .0009, roughness: .69 })
  for (const x of [-.86, -.5, .124, .719]) {
    b.at([x, 1.497 + rng() * .02, .869], [-.32 + rng() * .27, rng() - .5, x * 2], () => {
      b.put(new T.CircleGeometry(.052, 24), [0, 0, .004], '', pulp)
      b.put(new T.CylinderGeometry(.052, .052, .007, 24), [0, 0, 0], '#bd5313', 'matte', [tau / 4, 0, 0])
    })
  }
}

// Keep the lowest needles clear of the shared stocking rail.
export function wreath(b: Workshop) {
  const next = sequence(725)
  b.shadow([0,0,.004],1.37,1.39,true)
  b.box([0,.54,.022],[.079,.455,.012],'#9e2335',.005)
  b.ball([0,.767,.039],.022,brass,'metal')
  b.put(new T.TorusGeometry(.318,.059,9,52),[0,0,.091],'#143525')
  for (let i=0; i<108; i++) {
    const a = i*tau/108, x = Math.cos(a), y = Math.sin(a)
    const radius = .29 + .062 * next()
    const tint = ['#46845a','#29533e','#366d4c','#19583c'][i%4]
    b.instance('mantelFir',sprig,[x*radius,y*radius,.115+.036*next()],
      [.65+next()*.4,1.02,1.27],tint,'matte',[0,0,a+1.48+(next()-.5)*1.36])
    if (i%6===0) {
      b.ball([x*.327,y*.327,.187],.011,'#fff2cf','lit')
      b.glow([x*.327,y*.327,.2],.22,'#ffab54',.82)
    }
    if (i%12===4) {
      const r = .29+.081*next()
      for (let j=0; j<3; j++) b.ball([x*r+.023*Math.sin(j*tau/3),y*r+.023*Math.cos(j*tau/3),.18+next()*.012],
        .021, j===1 ? '#b3231d' : berry,'glaze')
    }
    if (i%18===9) b.ball([x*.353,y*.353,.185],.033,brass,'metal')
  }
  for (const side of [-1,1]) {
    b.put(new T.TorusGeometry(.071,.025,9,24).scale(1.34,.64,1.2),[side*.087,.378,.211],
      berry,'matte',[.31,.2*side,.32*side])
    b.box([.05*side,.261,.193],[.053,.212,.012],berry,.005,'matte',[.06,0,.41*side])
  }
  b.ball([0,.36,.229],[.041,.045,.032],'#b11a27')
}

function garland(b: Workshop) {
  citrus(b)
  const rng = sequence(933)
  for (const k of [-1, 1]) {
    candle(b, 1.047 * k, 1.472, 0.479, 0.279)
    candle(b, 0.926 * k, 1.472, 0.582, 0.171)
    candle(b, 1.129 * k, 1.472, 0.598, 0.142)
  }
  b.cord([[-1.17, 1.49, 0.777], [-0.68, 1.505, 0.776], [0, 1.506, 0.781], [0.68, 1.501, 0.776],
    [1.17, 1.49, 0.777]], 0.033, '#113524')
  for (let i = 0; i < 134; ++i) {
    const x = i * 0.0164 - 1.09
    const y = 1.495 + Math.cos(x * 10.4) * 0.014 + Math.sin(x * 17) * .025
    const k = Math.sign(x)
    const slope = (rng() - 0.5) * 1.43 + .14 * (1 - 2 * k)
    const tint = ['#4a835e', '#2b6943', '#326345', '#12513c'][i % 4]
    b.instance('mantelFir', sprig, [x, y, 0.757 + rng() * 0.072],
      [.66 + .6 * rng(), 1.41, 1.35], tint, 'matte', [0, k < 0 ? Math.PI + rng() * 0.5 : -rng() * 0.5, slope])
    if (i % 5 === 1) {
      b.ball([x, y, 0.871], 0.011, '#fffbce', 'lit')
      b.glow([x, y, 0.88], 0.236, '#ffa137', 0.83)
    }
    if (i % 9 === 3) {
      for (let j = 0; j < 3; ++j) {
        const a = j * tau / 3 + x
        b.ball([x + 0.021 * Math.sin(a), y + 0.025 * Math.cos(a), 0.854 + rng() * 0.01],
          0.019 + 0.004 * rng(), j === 0 ? '#982028' : berry, 'glaze')
      }
    }
    if (i % 15 === 9) b.ball([x, y + 0.017, 0.833], 0.034, brass, 'metal')
  }
}

// Schist with split faces, small pale inclusions and dark veins running
// across the grain. The same cut is used on the inner faces of the arch.
function schist() {
  const noise = grain(530)
  const random = sequence(376)
  const map = paint(512, 512, c => {
    const data = c.createImageData(512, 512)
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        const split = noise(x / 35, y / 18)
        const v = y + split * 8 + x * .19
        const wash = noise(x / 113, v / 84)
        const seam = noise(x / 52, v / 25) + noise(x / 16, v / 13) * .29
        const fleck = noise(x / 6, v / 3) + noise(x / 3, y / 3)
        const pigment = 191 + 24 * wash + 14 * split + 12 * fleck
          + 20 * seam - 31 * Math.max(0, 1 - Math.abs(seam) * 14)
          + (random() - .5) * 61 + (random() > .994 ? 64 : 0)
        const i = (y * 512 + x) * 4
        data.data[i] = pigment + wash * 6
        data.data[i + 1] = pigment - 4
        data.data[i + 2] = pigment - 8 - wash * 11
        data.data[i + 3] = 255
      }
    }
    c.putImageData(data, 0, 0)
  })
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping
  return new T.MeshStandardMaterial({
    map, vertexColors: true, roughness: .93, bumpMap: map, bumpScale: .0042,
  })
}

function masonry(b: Workshop) {
  const rng = sequence(7219)
  const weather = grain(7282)
  const stone = schist()
  const { board } = timber(b)
  const rock = () => ['#b7947f', '#b8a79b', '#937b6d', '#d2b595', '#938886', '#c29b7d'][Math.floor(rng() * 6)]
  const surround = () => ['#ebceaa', '#bca595', '#dac5ae', '#d5b297'][Math.floor(rng() * 4)]

  function block(pos: Point, [w, h, d]: Point, tint: string, radius: number, arch?: number) {
    // Weld the perimeter so a chipped corner is shared by its three
    // neighbours. Inset the first ring to catch the light on worn edges.
    const raw = new T.BoxGeometry(w, h, d, 6, 4, d < .18 ? 3 : 5)
    raw.deleteAttribute('normal').deleteAttribute('uv')
    const geo = mergeVertices(raw)
    raw.dispose()
    const p = geo.attributes.position
    const colors = new T.BufferAttribute(new Uint16Array(p.count * 3), 3, true)
    const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
    const shade = new T.Color(tint)
    const offset = rng() * 183
    const slope = rng() * .02 - .01
    const edge = (x: number, length: number, n: number) => {
      const distance = .5 - Math.abs(x / length)
      const inset = distance < .001 ? 0 : distance < 1 / n + .001 ? radius
        : radius + (distance - 1 / n) * (length * .5 - radius) / (.5 - 1 / n)
      return Math.sign(x) * (length * .5 - inset)
    }
    for (let i = 0; i < p.count; i++) {
      let x = edge(p.getX(i), w, 6), y = edge(p.getY(i), h, 4), z = edge(p.getZ(i), d, d < .18 ? 3 : 5)
      const faces = Number(Math.abs(x) > w * .499) + Number(Math.abs(y) > h * .499) + Number(Math.abs(z) > d * .499)
      const crease = faces - 1
      const variation = weather(offset + 11 * x + z * 4, 13 * y + 6 * z)
      const chip = radius * (.31 + .13 * variation + .14 * rng()) * crease
      x += (variation * .23 + rng() * .23 - .115) * radius - Math.sign(x) * chip
      y += (x / w) * slope + (.32 * variation - .1) * radius - Math.sign(y) * chip
      z += (.84 * variation + rng() * .22) * radius - Math.sign(z) * chip
      if (arch != null) {
        const angle = (arch + x / w * .97) * Math.PI / 13
        x = Math.sin(angle) * (.578 + y + h / 2)
        y = Math.cos(angle) * (.323 + y + h / 2)
      }
      p.setXYZ(i, x, y, z)
      uv.setXY(i, offset + 1.6 * (x + z * .87), offset + 1.6 * (y + z * .47))
      const light = 1 - .32 * crease + .11 * variation
      colors.setXYZ(i, shade.r * light, shade.g * light, shade.b * light)
    }
    geo.setAttribute('color', colors)
    geo.setAttribute('uv', uv)
    geo.computeVertexNormals()
    b.put(geo, pos, tint, stone)
  }
  b.box([0, 2.43, .076], [2.05, 2, .166], '#291814')
  for (let i = -4; i <= 4; i++) {
    board([i * .227, 2.43, .161], [.226, 2, .058], i % 3 ? '#8b5534' : '#74402b')
  }
  b.box([0, .73, .1], [2.14, 1.46, .18], '#181011')
  for (let i = 0; i < 9; ++i) {
    for (let j = -3; j <= 3; ++j) {
      b.box([j * .236 + .118 * (i % 2), .23 + i * .103, .205],
        [.233, .098, .024], i < 3 ? '#45201a' : '#261818', .004, stone)
    }
  }
  b.box([0, .068, .497], [2.45, .136, 1.02], '#4c352a', .016, stone)
  b.shadow([0, .006, .8], 3.3, 1.5)
  for (let i = -2; i <= 2; i++) {
    block([i * .49, .137, .5], [.486, .078, 1.048], rock(), .009)
    b.shadow([i * .49, .005, .994], 1.06, .31)
  }
  for (const k of [-1, 1]) {
    b.box([.848 * k, .756, .4], [.462, 1.18, .537], '#43312b')
    const seams = [.177, .353, .476, .694, .861, .993, 1.134, 1.29]
    for (let row = 0; row < seams.length - 1; row++) {
      const h = seams[row + 1] - seams[row]
      const y = seams[row] + h / 2
      const cut = (row + k) % 3 && row !== 5 ? .19 + rng() * .145 : 0
      for (const [start, end] of cut ? [[0, cut], [cut, .51]] : [[0, .51]]) {
        const x = .6 + (start + end) / 2
        block([k * x, y, .398], [end - start - .004, h - .005, .614 + rng() * .042], rock(), .017)
      }
    }
    b.shadow([k * .843, .19, .718], .85, .32)
    b.shadow([k * .9, 1.24, .736], .77, .42, true)
    for (let row = 0; row < 3; row++) {
      block([.679 * k, .266 + row * .178, .724], [.204, .173, .094], surround(), .014)
    }
  }
  b.box([0, 1.208, .426], [1.51, .327, .5], '#785847', .01, stone)
  for (let i = -6; i <= 6; ++i) {
    block([0, .706, .439], [.18, i === 0 ? .219 : .197 + .014 * rng(), i === 0 ? .704 : .662 + rng() * .018],
      i === 0 ? '#f2dfc1' : surround(), .013, i)
  }
  for (const k of [-1, 1]) {
    b.at([k * .952, 1.16, .741], [.29, 0, 0], () => board([0, 0, 0], [.108, .194, .104], '#875232', .017))
    board([k * .952, 1.228, .747], [.134, .046, .138], '#9a5d39', .007)
    b.ball([k * .952, 1.147, .796], [.018, .018, .008], brass, 'metal')
  }
  board([0, 1.27, .414], [2.247, .045, .781], '#672e1d')
  board([0, 1.316, .414], [2.311, .044, .805], '#864825')
  board([0, 1.394, .417], [2.403, .116, .836], '#995732', .015)
  b.box([0, 1.349, .838], [2.37, .004, .006], '#ab7034', 0, 'metal')
  board([0, 1.459, .425], [2.425, .026, .826], '#aa6635', .007)
}

export function fireplace(b: Workshop, time: T.IUniform<number>) {
  b.at(mantel, [0, 0, 0], () => {
    masonry(b)
    hanging(b, time)
    garland(b)
    fire(b, time)
  })
}
