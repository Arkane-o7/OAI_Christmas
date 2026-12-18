import * as T from 'three'
import { timber } from './millwork'
import type { Point } from '../views'
import { candle } from './fireplace'
import { rug } from './fabric'
import { paint, sequence, tau, Workshop } from './workshop'
import { stockingWalls } from './walls'
import { winter } from './winter'

const brass = '#d59748'
const oak = '#894626'

type Board = ReturnType<typeof timber>['board']

function frost() {
  const rng = sequence(55)
  return paint(512, 640, c => {
    c.fillStyle = '#9fcceb0c'
    c.fillRect(0, 0, 512, 640)
    for (let i = 0; i < 70; ++i) {
      c.strokeStyle = 'rgba(195,232,255,' + 0.118 * Math.exp(-i / 17) + ')'
      c.strokeRect(i, i, 512 - i * 2, 640 - i * 2)
    }
    c.lineWidth = 0.88
    const crystal = (length: number, depth: number) => {
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(0, -length)
      c.stroke()
      if (!depth) return
      for (const k of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          c.save()
          c.translate(0, -length * (0.14 + i * 0.21))
          c.rotate(k * (0.52 + rng() * 0.46))
          crystal(length * (0.27 + rng() * 0.23) * (1 - 0.136 * i), depth - 1)
          c.restore()
        }
      }
    }
    for (let i = 0; i < 146; i++) {
      c.save()
      if (i % 3 === 0) {
        c.translate(i % 2 ? 512 : 0, rng() * 640)
        c.rotate(i % 2 ? -1.12 : 1.12)
      } else {
        c.translate(rng() * 512, 640)
        c.rotate(rng() - 0.5)
      }
      c.strokeStyle = rng() < 0.66 ? '#aedcff63' : '#effcff90'
      crystal(5 + Math.pow(rng(), 4) * 63, 2)
      c.restore()
    }
    c.fillStyle = '#ddf0ff70'
    for (let i = 0; i < 5400; i++) {
      c.fillRect(rng() * 512, 640 - Math.pow(rng(), 6) * 109, rng() * 2, rng() * 3)
      c.fillRect((i % 2 ? 0 : 512) + (i % 2 ? 1 : -1) * Math.pow(rng(), 5) * 65, rng() * 640, 1.8, 1.8)
    }
  })
}

function windowFrame(b: Workshop, board: Board) {
  const trim = '#723b21'
  for (const x of [0.892, 3.748]) {
    board([x, 1.844, 0.036], [0.172, 2.681, 0.288], trim, 0.014)
    board([x, 1.844, 0.177], [0.126, 2.63, 0.05], '#b47443')
    board([x, 1.844, 0.196], [0.094, 2.63, 0.046], trim)
  }
  for (const y of [0.55, 3.135]) board([2.32, y, 0.098], [3.04, 0.155, 0.23], trim, 0.014)
  board([2.32, 0.55, 0.16], [3.125, 0.11, 0.414], '#965729', 0.015)
  board([2.32, 0.484, 0.158], [3.018, 0.069, 0.31], '#612e1d')
  for (const x of [1.85, 2.79]) {
    board([x, 1.84, 0.012], [0.063, 2.48, 0.124], trim, 0.006)
    board([x, 1.84, 0.068], [0.039, 2.48, 0.048], '#895338', 0.004)
  }
  board([2.32, 1.942, 0.025], [2.812, 0.079, 0.153], trim)
  board([2.32, 1.942, 0.103], [2.812, 0.044, 0.031], '#9f6640')
  for (const x of [1.85, 2.79]) {
    b.box([x, 1.942, 0.127], [0.067, 0.127, 0.018], brass, 0.008, 'metal')
    b.pole([x, 1.926, 0.136], [x, 1.926, 0.181], 0.018, brass, 'metal')
    b.pole([x, 1.926, 0.181], [x + 0.064, 1.948, 0.181], 0.012, brass, 'metal')
    b.ball([x + 0.064, 1.948, 0.181], 0.017, brass, 'metal')
  }
  const glass = new T.MeshBasicMaterial({ map: frost(), transparent: true, depthWrite: false, toneMapped: false })
  for (const x of [1.394, 2.32, 3.246]) {
    for (const y of [1.258, 2.518]) {
      const pane = new T.PlaneGeometry(0.903, y > 2 ? 1.098 : 1.316)
      if (x === 2.32) {
        const uv = pane.attributes.uv
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
      }
      b.put(pane, [x, y, -0.01], '', glass)
    }
  }
}

function curtains(b: Workshop) {
  const rand = sequence(515)
  const linen = paint(256, 256, c => {
    c.fillStyle = '#32554d'
    c.fillRect(0, 0, 256, 256)
    c.translate(128, 128)
    for (let k = 0; k < 2; k++) {
      for (const x of [-64, 64]) {
        c.fillStyle = '#0d2433ac'
        c.fillRect(x - 34, -128, 68, 256)
        c.fillStyle = '#183b2ebf'
        c.fillRect(x - 14, -128, 28, 256)
        c.fillStyle = '#ac986069'
        c.fillRect(x - 2, -128, 4, 256)
        c.fillStyle = '#831a228f'
        c.fillRect(x - 43, -128, 5, 256)
        c.fillRect(x + 38, -128, 5, 256)
      }
      c.rotate(tau / 4)
    }
    for (let i = 0; i < 7500; ++i) {
      c.fillStyle = rand() < .5 ? '#dfd7b021' : '#0516173a'
      c.fillRect(rand() * 256 - 128, rand() * 256 - 128, 1, 3)
    }
  })
  linen.wrapS = linen.wrapT = T.RepeatWrapping
  const wool = new T.MeshStandardMaterial({ map: linen, roughness: 1, side: T.DoubleSide })
  b.pole([.36, 3.069, .255], [4.28, 3.069, .255], .018, '#995429', 'metal')
  for (const k of [-1, 1]) {
    const center = 2.32 + 1.51 * k
    b.ball([center + k * .448, 3.069, .255], [.057, .045, .045], brass, 'metal')
    const curtain = new T.PlaneGeometry(1, 1, 64, 30)
    const { position, uv } = curtain.attributes
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      const waist = Math.exp(-((v - .39) ** 2) * 34)
      const wave = (u * 6 + .067 * Math.sin(u * 8 + v * 9 + k) * (1 - v)) * tau
      const drop = .065 * (1 - v) ** 6 * Math.cos(wave) + .026 * Math.cos(wave + 2.5) * v ** 8
      const x = center + .149 * waist * k + (u - .5) * (.738 - .49 * waist)
      const z = .308 + .135 * (1 - v) - .073 * waist
        + (.067 - .041 * waist) * (Math.cos(wave) + .29 * Math.sin(wave * 2 + 2 * v))
      position.setXYZ(i, x, .093 + v * 2.938 + drop, z)
      uv.setXY(i, u * 4.6, v * 9.7)
    }
    curtain.computeVertexNormals()
    b.put(curtain, [0, 0, 0], '', wool)
    for (let i = 0; i < 6; i++) {
      b.put(new T.TorusGeometry(.043, .005, 5, 16), [center + (i - 2.5) * .123, 3.052, .272],
        '#bb843d', 'metal', [0, tau / 4, 0])
    }
    const x = center + .149 * k
    for (const offset of [0, .017]) {
      b.cord([[x - .165, 1.3 + offset, .28], [x - .105, 1.236 + offset, .367], [x, 1.214 + offset, .377],
        [x + .105, 1.237 + offset, .367], [x + .165, 1.3 + offset, .28]], .011, brass)
    }
    b.cord([[x, 1.23, .374], [x - .045*k, 1.154, .417], [x - .071*k, 1.081, .432]], .008, '#ad6b2c')
    b.ball([x - .071*k, 1.075, .431], .028, brass, 'metal')
    b.put(new T.CylinderGeometry(.014, .042, .147, 16), [x - .071*k, .984, .431], '#b77d32')
  }
}

function clock(b: Workshop) {
  b.at([0.238, 2.52, 0.075], [0, -0.27, 0], () => {
    b.shadow([0, .007, 0], .592, .314)
    b.box([0, 0.02, 0], [0.432, 0.052, 0.167], '#703926', 0.012)
    b.box([0, 0.113, 0], [0.321, 0.166, 0.121], '#4f2417', 0.016)
    b.pole([0, 0.19, -0.063], [0, 0.19, 0.064], 0.161, '#542718', 'matte', 1, 32)
    b.pole([0, 0.19, 0.064], [0, 0.19, 0.072], 0.129, '#f5cf90', 'matte', 1, 32)
    b.put(new T.TorusGeometry(0.132, 0.012, 6, 36), [0, 0.19, 0.072], brass, 'metal')
    b.put(new T.TorusGeometry(0.086, 0.0018, 4, 28), [0, 0.19, 0.074], '#ac6631', 'metal')
    for (let i = 0; i < 60; i++) {
      const a = tau * i / 60
      b.box([Math.sin(a) * .119, .19 + Math.cos(a) * .119, .074],
        [.0025, .006, .002], '#5b3b23', 0, 'matte', [0, 0, -a])
    }
    for (let i = 0; i < 12; i++) {
      const a = tau * i / 12
      b.box([Math.sin(a) * 0.104, 0.19 + Math.cos(a) * 0.104, 0.074],
        [0.007, 0.02, 0.002], '#49231b', 0, 'matte', [0, 0, -a])
    }
    b.pole([0, 0.19, 0.08], [-0.058, 0.216, 0.08], 0.005, '#251813')
    b.pole([0, 0.19, 0.08], [0.077, 0.236, 0.08], 0.004, '#251813')
    b.ball([0, 0.19, 0.08], 0.013, brass, 'metal')
  })
}

function shelving(b: Workshop, board: Board) {
  const rng = sequence(785)
  const gilt = sequence(361)
  const covers = ['#365f53', '#674132', '#ab7538', '#8c3533', '#553530', '#3a5268', '#a9926e', '#4f5b35']
  const binding = () => covers[Math.floor(rng() * covers.length)]
  const trim = '#65341e'
  b.at([-2.993, 0, 0.285], [0, 0, 0], () => {
    board([0, 1.24, -0.195], [1.153, 2.488, 0.072], '#32181a')
    for (const side of [-1, 1]) {
      board([side * 0.61, 1.24, 0], [0.09, 2.48, 0.45], trim)
      board([side * 0.61, 1.24, 0.226], [0.067, 2.48, 0.04], oak)
      board([side * 0.61, 1.24, 0.246], [0.031, 2.48, 0.019], trim)
    }
    board([0, 2.497, 0], [1.394, 0.056, 0.547], trim)
    board([0, 2.45, 0], [1.356, 0.052, 0.5], oak)
    for (let i = 0; i < 5; ++i) {
      const y = i * 0.48 + 0.072
      board([0, y, 0], [1.315, 0.07, 0.478], trim)
      board([0, y, 0.242], [1.31, 0.023, 0.018], oak, 0.004)
      b.shadow([0, y + .037, .024], 1.92, .495)
      if (i === 0) {
        // The bottom shelf is an old map drawer.
        for (const k of [-1, 1]) {
          board([k * .278, y + .233, .038], [.548, .384, .338], '#74462c', .012)
          board([k * .278, y + .233, .205], [.475, .311, .024], '#925735', .013)
          b.box([k * .278, y + .267, .22], [.113, .055, .009], brass, .004, 'metal')
          b.box([k * .278, y + .267, .226], [.095, .037, .004], '#c8a275')
          b.cord([[k*.278-.062, y+.196, .221], [k*.278, y+.171, .265],
            [k*.278+.062, y+.196, .221]], .009, brass, 'metal')
        }
        continue
      }
      if (i === 1 || i === 4) {
        for (let j = 0; j < (i === 1 ? 4 : 3); j++) {
          b.at([0.328 + rng() * 0.038, y + 0.06 + j * 0.05, 0.029], [0, rng() * 0.271, 0], () => {
            const color = binding()
            b.box([0, 0, 0], [0.34, 0.038, 0.26], '#ddbd88')
            b.box([-0.169, 0, 0], [0.012, 0.05, 0.27], color)
            b.box([0, 0.006, 0.13], [0.34, 0.002, 0.001], '#996945')
            if (j === 2) b.box([0.072, -0.031, 0.141], [0.026, 0.074, 0.002],
              '#a92525', 0, 'matte', [-0.22, 0, 0.06])
            for (const k of [-1, 1]) b.box([0, 0.022 * k, 0], [0.352, 0.006, 0.27], color)
          })
        }
      }
      const end = i === 3 ? 0.078 : (i === 1 || i === 4) ? 0.14 : 0.55
      let x = -0.559
      while (x < end - 0.072) {
        const w = Math.min(0.051 + rng() * 0.066, end - x)
        const h = (i === 2 ? .214 : .258) + rng() * .116
        const color = binding()
        const tilt = x + w > end - 0.078 && end < 0.5 ? -.174 : .016 * Math.cos(x * 7 + i)
        b.at([x + w / 2, y + 0.037, rng() * 0.066], [0, .037 * Math.cos(x * 23), tilt], () => {
          b.box([0, h / 2, 0], [w - 0.003, h, 0.282], color, 0.006)
          b.box([0, h / 2, 0.139], [w - 0.004, h, 0.035], color, 0.014)
          const bands = gilt() > .69 ? [.036, .057, h - .037] : gilt() > .32 ? [.022, h - .057, h - .027] : []
          if (gilt() > .66) {
            const lines = 3 + Math.floor(gilt() * 4)
            for (let j = 0; j < lines; j++) {
              const x = w * (gilt() - .5) * .23
              b.box([x, h * .59 + j * .013, .158], [w * .43, .002, .002], '#d0a566')
            }
            b.box([0, h * .32, .158], [.014, .014, .002], brass, 0, 'metal', [0, 0, tau / 8])
            return
          }
          if (gilt() > .65) return
          for (const band of bands) {
            b.box([0, band, 0.153], [w - 0.014, 0.004, 0.008], '#ae7541', 0, 'metal')
          }
          const label = h * (0.578 + gilt() * 0.123)
          b.box([0, label, 0.158], [w * 0.65, 0.048, 0.002], '#8e5930')
          b.box([0, label, 0.16], [w * 0.58, 0.041, 0.002], '#331d1c')
          for (const offset of [-0.01, 0, 0.01]) {
            b.box([0, label + offset, 0.162], [w * (0.23 + gilt() * 0.24), 0.004, 0.001], '#edbe76')
          }
        })
        x += w
      }
    }
    b.shadow([0, .004, .239], 2.134, .599)
    clock(b)
    candle(b, 0.229, 1.547, 0.075, 0.231)
    candle(b, 0.397, 1.547, 0.114, 0.131)
    candle(b, -0.119, 2.525, 0.125, 0.197)
    candle(b, -0.286, 2.525, 0.084, 0.281)
  })
}

function festoon(b: Workshop) {
  const rng = sequence(8)
  for (let j = -1; j < 2; j++) {
    const wire: Point[] = []
    for (let i = 0; i <= 32; i++) {
      const x = -2.298 + j * 3.064 + i * 3.064 / 32
      const y = 3.19 - 0.235 * Math.sin(i * Math.PI / 32)
      wire.push([x, y, 0.359])
      if (i % 2) {
        const drop = 0.02 + rng() * 0.036
        const bulb: Point = [x, y - drop - 0.018, 0.359]
        b.pole([x, y, 0.359], [x, y - drop, 0.359], 0.008, '#322619')
        b.ball(bulb, [0.012, 0.021, 0.012], '#fff1b6', 'lit')
        b.glow(bulb, 0.416, '#ff972d', 0.57 + 0.27 * rng())
        b.glow(bulb, 0.115, '#ffce67', 0.66)
      }
    }
    b.cord(wire, 0.004, '#2c251b')
  }
}

export function cabin(b: Workshop, time: T.IUniform<number> = { value: 0 }) {
  const rng = sequence(34)
  const { board, oakMaterial } = timber(b)
  const plank = () => ['#a2643d', '#9a5634', '#834429', '#ab6740'][Math.floor(rng() * 4)]
  for (let i = 0; i < 16; i++) {
    const y = 0.118 + i * 0.238
    board([-2.052, y, -0.08], [5.9, 0.238, 0.16], plank(), 0.009)
    board([4.38, y, -0.08], [1.4, 0.238, 0.16], plank(), 0.009)
    if (i < 2 || i > 12) board([2.326, y, -0.08], [2.913, 0.238, 0.16], plank(), 0.009)
  }
  for (let i = 0; i < 31; i++) {
    const z = i * 0.253 + 0.127
    const joint = 3.9 * rng() - 1.9
    for (const k of [-1, 1]) {
      const x = 4.9 * k
      board([(joint + x) / 2, -0.071, z], [Math.abs(joint - x) - 0.003, 0.142, 0.25], plank(), 0.004)
    }
  }
  for (const side of [-1, 1]) {
    board([side * 4.72, 1.8, 3.5], [0.14, 3.6, 7.12], '#39191a')
    board([side * 2.95, 3.29, 3.43], [0.244, 0.3, 7.12], '#57291c', 0.02)
  }
  for (let i = 0; i < 22; i++) {
    board([0, 3.52, 0.335 * i], [9.41, 0.12, 0.334], '#69351d')
  }
  board([0, 3.17, 0.16], [9.42, 0.165, 0.25], '#50271d', 0.019)
  board([0, 0.112, 0.055], [9.42, 0.224, 0.116], '#57271a', 0.014)
  for (const x of [-3.81, -2.224, 0.217, 3.963]) board([x, 1.69, 0.067], [0.157, 3.38, 0.172], '#582918', 0.012)
  rug(b)
  winter(b, time)
  windowFrame(b, board)
  curtains(b)
  shelving(b, board)
  festoon(b)
  stockingWalls(b, board, oakMaterial)
}
