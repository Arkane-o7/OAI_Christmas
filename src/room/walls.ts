import * as T from 'three'
import { mill } from './millwork'
import { candle, wreath } from './fireplace'
import type { Point } from '../views'
import { paint, sequence, tau, Workshop } from './workshop'

type Board = (pos: Point, size: Point, color: string, bevel?: number) => void

const bronze = '#754228'
const brass = '#bf8241'
const walnut = '#612e1c'
const planks = ['#9e5e3c', '#975634', '#8d492e', '#a56643', '#985533']
const profile = [
  { height: 0.1185, depth: -0.012, slope: 0.965 },
  { height: 0.115, depth: -0.002, slope: 0.57 },
  { height: 0.109, depth: 0, slope: 0 },
]

// The ends disappear into the posts. Only the front and two rolled edges
// have to be drawn, so the whole wall uses ten triangles per plank.
function plank(width: number, random: () => number) {
  const sheet = new T.PlaneGeometry(width, 1, 1, 5)
  const { position, normal, uv } = sheet.attributes
  const x0 = random() * 1.83, y0 = random() * 1.93
  const flip = random() < 0.5
  for (let i = 0; i < position.count; ++i) {
    const row = Math.floor(i / 2)
    const edge = profile[Math.min(row, 5 - row)]
    const sign = Math.sign(position.getY(i))
    const y = sign * edge.height
    const ny = sign * edge.slope
    normal.setXYZ(i, 0, ny, Math.sqrt(1 - ny * ny))
    position.setY(i, y)
    position.setZ(i, edge.depth)
    uv.setXY(i, x0 + 0.73 * (flip ? 1 - uv.getX(i) : uv.getX(i)), y0 + 1.04 * y)
  }
  return sheet
}

function lantern(b: Workshop, pool: T.Material) {
  // A fixed wash of reflected light stays on the wall at oblique angles.
  b.put(new T.PlaneGeometry(1.54, 1.85), [0, -0.072, 0.001], '', pool)
  b.box([0, 0, 0.016], [0.086, 0.271, 0.035], bronze, 0.015, 'metal')
  b.box([0, -0.097, 0.085], [0.026, 0.026, 0.15], brass, 0.006, 'metal')
  const ring = (y: number, top: number, bottom: number, h: number, tint: string) =>
    b.put(new T.CylinderGeometry(top, bottom, h, 8), [0, y, 0.157], tint, 'metal')
  b.put(new T.CylinderGeometry(0.07, 0.05, 0.162, 8), [0, 0, 0.157], '#ffedb6', 'lit')
  ring(-0.09, 0.061, 0.043, 0.02, brass)
  ring(0.088, 0.085, 0.085, 0.014, brass)
  ring(0.114, 0.027, 0.086, 0.041, bronze)
  b.ball([0, 0.143, 0.157], 0.015, brass, 'metal')
  b.ball([0, -0.111, 0.157], [0.024, 0.028, 0.024], brass, 'metal')
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      b.pole([0.036 * x, -0.08, 0.157 + 0.036 * z],
        [0.05 * x, 0.082, 0.157 + 0.05 * z], 0.004, bronze, 'metal')
    }
  }
  b.glow([0, 0, 0.22], 0.85, '#ff952b', 0.63)
  b.glow([0, 0, 0.22], 0.38, '#ffe19e', 0.51)
}

// A small series of matted alpine prints between the wall sconces. All
// four are cut from the same sheet and share a single draw call.
function landscapes() {
  const rng = sequence(451)
  const palettes = [
    ['#608599', '#ffc789', '#816c6d', '#454f57', '#202d31'],
    ['#1f364f', '#b6c6cc', '#59828c', '#255665', '#172d34'],
    ['#a14c2f', '#fbd688', '#ad673f', '#614634', '#322528'],
    ['#244746', '#cfd5aa', '#50756b', '#334c42', '#122629'],
  ]
  const map = paint(1024, 640, c => {
    for (let tile = 0; tile < 4; tile++) {
      c.save()
      c.translate(tile % 2 * 512, Math.floor(tile / 2) * 320)
      c.beginPath()
      c.rect(0, 0, 512, 320)
      c.clip()
      const [sky, horizon, ...peaks] = palettes[tile]
      c.fillStyle = '#eedbbc'
      c.fillRect(0, 0, 512, 320)
      c.beginPath()
      c.rect(33, 27, 446, 257)
      c.clip()
      const wash = c.createLinearGradient(0, 20, 0, 170)
      wash.addColorStop(0, sky)
      wash.addColorStop(1, horizon)
      c.fillStyle = wash
      c.fillRect(0, 0, 512, 320)
      c.fillStyle = '#ffe4b2'
      c.beginPath()
      c.arc(tile % 2 ? 386 : 124, 88, tile > 1 ? 24 : 18, 0, tau)
      c.fill()
      peaks.forEach((shade, layer) => {
        const height = 141 + layer * 55
        const phase = rng() * tau
        const ridge = (x: number) => height - 32 * Math.sin(x * .014 + phase)
          + Math.abs(Math.sin(x * .023 + phase)) * 31 - Math.abs(Math.cos(x * .013 - phase)) * 22
        c.fillStyle = shade
        c.beginPath()
        c.moveTo(0, 314)
        for (let x = 0; x <= 512; x += 4) c.lineTo(x, ridge(x) + rng() * 9)
        c.lineTo(512, 314)
        c.fill()
        if (layer === 0) return
        for (let i = 0; i < 112; i++) {
          const x = rng() * 512
          const y = ridge(x) + 14
          const h = 9 + layer ** 2 * rng() ** 2 * 16
          for (let j = 0; j < 4; j++) {
            c.beginPath()
            c.moveTo(x, y - h + j * h * .21)
            c.lineTo(x - h * (.06 + .032 * j), y - h * .61 + j * h * .21)
            c.lineTo(x + h * (.06 + .032 * j), y - h * .62 + j * h * .21)
            c.fill()
          }
        }
      })
      c.fillStyle = '#ffeac736'
      for (let i = 0; i < 5400; i++) c.fillRect(rng() * 512, rng() * 320, 1.4, 1.4)
      c.restore()
    }
  })
  const paper = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#775e45' })
  let index = 0
  return (b: Workshop) => {
    const tile = index++ % 4
    const sheet = new T.PlaneGeometry(.889, .556)
    const uv = sheet.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, .5 * (tile % 2 + uv.getX(i)), .5 * (1 - Math.floor(tile / 2) + uv.getY(i)))
    }
    b.shadow([0, -.048, .003], 1.523, .954, true)
    b.box([0, 0, .021], [.968, .633, .039], '#51281c', .01)
    b.box([0, 0, .041], [.917, .581, .009], brass, .004, 'metal')
    b.put(sheet, [0, 0, .047], '', paper)
    for (const k of [-1, 1]) {
      b.pole([0, .437, .016], [k * .307, .315, .014], .002, '#412e24')
    }
    b.ball([0, .436, .016], .012, brass, 'metal')
  }
}

// The settle and trunk stay below the rail, clear of all the
// stocking slots and inside the outer half metre of the room.
function furniture(b: Workshop, board: Board) {
  // A small writing desk between the bench and chest.
  b.shadow([0,.003,.26],2.28,1.16)
  board([0,.691,.28],[1.42,.063,.473],'#985735',.015)
  board([0,.602,.26],[1.32,.129,.39],walnut,.012)
  for (const k of [-1,1]) {
    board([k*.313,.602,.457],[.596,.103,.022],'#9b532f',.008)
    b.ball([k*.313,.602,.487],.023,brass,'metal')
    for (const z of [.137,.437]) {
      b.pole([k*.632,.019,z],[k*.609,.674,z],.048,walnut,'matte',.67,12)
      b.ball([k*.618,.48,z],[.058,.079,.058],walnut)
    }
  }
  candle(b,-.54,.724,.224,.24)
  candle(b,-.366,.724,.248,.136)
  candle(b,.523,.724,.192,.183)
  for (let i=0; i<6; i++) b.box([.063,.726+i*.003,.308],[.333,.003,.196],
    i%2 ? '#ecd6b9' : '#c5ad8e',0,'matte',[0,Math.sin(i*45)*.17,0])
  b.pole([-.06,.748,.307],[.122,.748,.38],.009,'#30342e')
  b.pole([.122,.748,.38],[.147,.748,.39],.009,brass,'metal',.08)
  b.at([-1.91, 0, 0], [0, 0, 0], () => {
    b.shadow([0, .008, .257], 2.21, .937)
    for (const k of [-1, 1]) {
      board([.695 * k, .184, .24], [.071, .371, .326], '#784126')
      board([.695 * k, .038, .24], [.107, .076, .365], '#94502c')
    }
    board([0, .138, .21], [1.461, .071, .047], walnut)
    board([0, .358, .236], [1.718, .081, .39], '#914e27', .014)
    b.box([0, .441, .231], [1.651, .118, .385], '#8e3525', .058)
    b.box([0, .438, .424], [1.553, .009, .008], '#c68044', .004)
    b.at([.443, .501, .236], [0, .06, 0], () => {
      b.shadow([0, .002, 0], .823, .492)
      for (let i = 0; i < 3; i++) {
        const tint = ['#26483c', '#c79960', '#752a24'][i]
        b.box([i * .013, .033 + .064 * i, 0], [.51, .074, .321], tint, .035)
        for (const k of [-1, 1]) {
          b.box([i * .013 + k * .19, .035 + .064 * i, 0], [.017, .074, .322], '#e1b77d', .008)
        }
      }
    })
  })
  b.at([2.18, 0, .248], [0, 0, 0], () => {
    b.shadow([0, .004, .017], 1.878, .936)
    for (const k of [-1, 1]) {
      for (const j of [-1, 1]) {
        b.ball([.464 * k, .039, .151 * j], [.051, .052, .044], '#4b2619')
      }
    }
    board([0, .226, 0], [1.105, .343, .394], '#754127', .017)
    board([0, .464, 0], [1.124, .131, .409], '#925a35', .023)
    for (const k of [-1, 1]) {
      b.box([k * .385, .292, 0], [.062, .479, .419], '#402215', .012)
      for (let j = 0; j < 5; j++) {
        b.ball([k * .385, .105 + .094 * j, .211], [.01, .01, .005], brass, 'metal')
      }
      for (const y of [.09, .463]) {
        b.box([.526 * k, y, .189], [.067, .066, .033], brass, .006, 'metal')
      }
    }
    b.box([0, .401, .206], [.138, .121, .016], brass, .008, 'metal')
    b.ball([0, .383, .215], [.011, .016, .003], '#27140d')
    b.box([0, .367, .215], [.011, .017, .005], '#27140d')
  })
}

export function stockingWalls(b: Workshop, board: Board, oak: T.Material) {
  const random = sequence(919)
  const picture = landscapes()
  const pool = new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    map: paint(128, 128, c => {
      const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      glow.addColorStop(0, '#ff9f4c5a')
      glow.addColorStop(0.27, '#ff7b2e32')
      glow.addColorStop(0.63, '#ff6b230f')
      glow.addColorStop(1, '#ff702300')
      c.fillStyle = glow
      c.fillRect(0, 0, 128, 128)
    }),
  })

  // All three wall faces share local +Z, with up to 55 mm of relief
  // behind the stocking pins. Keep the chair rail below their toes.
  function wall(width: number, bays: number) {
    const span = width / bays
    const start = -width / 2
    for (let i = 0; i < bays; i++) {
      const x = start + (i + 0.5) * span
      for (let row = 0; row < 11; ++row) {
        const tint = planks[Math.floor(random() * planks.length)]
        b.put(plank(span, random), [x, 0.833 + 0.238 * row, 0], tint, oak)
      }
      if (i % 2) b.at([x, 2.248, 0], [0, 0, 0], () => picture(b))
      else if (!(bays === 5 && i === 2)) {
        b.at([x, 2.128, 0], [0, 0, 0], () => lantern(b, pool))
        b.put(new T.PlaneGeometry(2.4, 2.6), [x, .002, .13], '', pool, [-tau / 4, 0, 0])
        b.put(new T.PlaneGeometry(1.38, 1.61), [x, 3.459, .17], '', pool, [tau / 4, 0, 0])
      }
      b.shadow([x, .004, .001], span * 1.86, .71)
      b.shadow([x, 3.125, .003], span * 1.72, .705, true)
      for (const j of [-1, 0, 1]) {
        const mid = x + j * span / 3
        board([mid, 0.412, -0.014], [span / 3 - 0.046, 0.526, 0.067], '#245047', 0.022)
        b.box([mid, .413, .019], [span / 3 - .113, .386, .023], '#193e38', .011)
        b.box([mid, 0.705, 0.064], [0.024, 0.024, 0.006], brass, 0, 'metal', [0, 0, Math.PI / 4])
      }
      if (i) board([x - span / 2, 1.958, 0.014], [0.123, 2.5, 0.082], walnut, 0.011)
    }
    // Recessed fir panels, a stepped rail and a fine brass bead.
    b.box([0, 0.37, -0.016], [width, 0.74, 0.034], '#301b16')
    board([0, 0.09, 0.032], [width, 0.18, 0.088], walnut)
    board([0, 0.182, 0.026], [width, 0.027, 0.068], '#8e482a')
    board([0, 0.693, 0.018], [width, 0.091, 0.09], walnut)
    board([0, 0.757, 0.032], [width, 0.045, 0.118], '#824327')
    b.box([0, 0.675, 0.063], [width, 0.005, 0.004], brass, 0, 'metal')
    board([0, 3.292, 0.067], [width, 0.34, 0.167], '#50271d', 0.018)
    board([0, 3.115, 0.051], [width, 0.05, 0.124], walnut)
  }

  board([0, 1.8, 7.15], [9.46, 3.6, 0.14], '#39191a')
  for (const side of [-1, 1]) {
    b.at([side * 4.63, 0, 3.53], [0, -side * Math.PI / 2, 0], () => wall(7.06, 4))
    for (const z of [0.059, 7.001]) board([side * 4.571, 1.94, z], [0.132, 2.5, 0.132], walnut)
  }
  b.at([0, 0, 7.06], [0, Math.PI, 0], () => wall(9.26, 5))

  // Keep these meshes out of the large cabin batches. In most views even
  // the nearest corner of the desk is completely behind the visitor.
  const rear = new Workshop()
  rear.at([0, 0, 7.06], [0, Math.PI, 0], () => {
    rear.at([0,1.998,0],[0,0,0],()=>wreath(rear))
    furniture(rear, mill(rear,oak).board)
  })
  const group = rear.finish()
  group.name = 'Rear furnishings'
  b.root.add(group)
}
