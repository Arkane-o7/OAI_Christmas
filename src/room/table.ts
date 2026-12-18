import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { table, type Point } from '../views'
import { grain, timber } from './millwork'
import { paint, sequence, tau, Workshop } from './workshop'
import { drinks } from './cocoa'
import { dessert } from './cake'

function upholstery() {
  const grainAt = grain(737)
  const rng = sequence(57)
  const map = paint(256, 256, c => {
    const data = c.createImageData(256, 256)
    for (let i = 0; i < data.data.length; i += 4) {
      const x = i / 4 % 256, y = Math.floor(i / 1024)
      const cracks = Math.abs(grainAt(x / 3, y / 4))
      const pigment = 216 + grainAt(x / 31, y / 56) * 13 + rng() * 16 - Math.max(0, 1 - 5 * cracks) * 33
      data.data.set([pigment, pigment - 4, pigment - 12, 255], i)
    }
    c.putImageData(data, 0, 0)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .00051, roughness: .54, vertexColors: true })
}

function chair(b: Workshop, leather: T.Material, x: number, z: number, heading: number) {
  const { board } = timber(b)
  const oxblood = '#8d3a2c'
  const piping = '#52251e'
  const brass = '#b57434'
  b.at([x, 0, z], [0, heading, 0], () => {
    b.shadow([0, .01, 0], 1.25, 1.12)
    board([0, .274, .015], [.677, .071, .622], '#58251a')
    for (const k of [-1, 1]) {
      for (const j of [-1, 1]) {
        const end: Point = [k * .31, .023, j * .288]
        b.pole(end, [k * .25, .349, j * .245], .026, '#532615', 'matte', 1.67)
        b.ball(end, [.03, .024, .03], brass, 'metal')
        b.shadow([end[0], .011, end[2]], .17, .14)
      }
      b.put(new RoundedBoxGeometry(.139, .271, .666, 3, .065), [k * .321, .455, 0], oxblood, leather)
      b.put(new RoundedBoxGeometry(.154, .13, .693, 3, .064), [k * .321, .557, -.014], '#a44a38', leather)
      for (let j = 0; j < 8; j++) {
        b.ball([k * .321, .354 + j * .027, -.333], .007, brass, 'metal')
      }
      b.cord([[k * .321, .547, -.358], [k * .255, .546, -.311], [k * .247, .545, -.174],
        [k * .247, .545, .21]], .003, piping)
    }
    b.put(new RoundedBoxGeometry(.552, .172, .645, 3, .065), [0, .365, -.024], '#a3513c', leather)
    b.cord([[-.271, .399, .222], [-.269, .399, -.248], [-.224, .399, -.341], [0, .399, -.346],
      [.224, .399, -.341], [.269, .399, -.248], [.271, .399, .222]], .004, piping)
    b.shadow([0, .452, .174], .74, .25)
    b.at([0, .554, .304], [.158, 0, 0], () => {
      b.put(new RoundedBoxGeometry(.737, .471, .174, 4, .081), [0, 0, 0], oxblood, leather)
      // A quilted insert gathered around covered buttons. The recesses
      // change the normals so that the light tracks across each tuft.
      const inset = new T.PlaneGeometry(.602, .297, 36, 18).rotateY(Math.PI)
      const p = inset.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i)
        const a = Math.cos(x * tau / .157), q = Math.cos(y * tau / .144)
        const edge = Math.min(1, (.301 - Math.abs(x)) * 30, (.1485 - Math.abs(y)) * 28)
        p.setZ(i, -.076 - .064 * edge * (1 - ((1 - a * q) * .5) ** 3))
      }
      inset.computeVertexNormals()
      b.put(inset, [0, .057, 0], '#9c4034', leather)
      for (let j = -1; j <= 1; j++) {
        for (let i = -3; i <= 3; i++) {
          if ((i + j) % 2) b.ball([i * .0785, .057 + j * .072, -.092], [.013, .013, .008], piping)
        }
      }
      for (const k of [-1, 1]) {
        for (let j = 0; j < 11; j++) b.ball([k * .314, j * .022 - .062, -.08], .006, brass, 'metal')
      }
    })
  })
}

function reading(b: Workshop) {
  // A leather-bound volume left face up, with a silk page marker and
  // wire spectacles folded across the boards.
  b.at([-.388, .493, .192], [0, -.151, 0], () => {
    b.shadow([.016, .0001, .014], .444, .556)
    b.box([0, .025, 0], [.211, .038, .298], '#c49261', .004)
    for (const y of [.013, .026, .029, .037]) {
      b.box([.002, y, 0], [.208, .001, .299], '#f1d19a')
    }
    for (const y of [.004, .047]) b.box([0, y, 0], [.217, .008, .309], '#2a5647', .004)
    b.box([-.104, .026, 0], [.023, .05, .309], '#1d443b', .01)
    b.box([.031, .02, .168], [.018, .002, .056], '#b62525', .001, 'matte', [.17, -.11, 0])
    for (const k of [-1, 1]) {
      b.box([.086 * k, .051, 0], [.001, .001, .269], '#e8b966', 0, 'metal')
      b.box([0, .051, .134 * k], [.173, .001, .001], '#e8b966', 0, 'metal')
      for (const j of [-1, 1]) {
        b.box([.079 * k, .051, .127 * j], [.009, .001, .009], '#e8b966', 0, 'metal', [0, tau / 8, 0])
      }
    }
    b.at([.002, .057, .013], [0, .65, 0], () => {
      b.shadow([0, -.005, .003], .208, .151)
      const gold = '#ce9d53'
      for (const k of [-1, 1]) {
        b.put(new T.TorusGeometry(.033, .002, 6, 36), [.041 * k, .004, 0], gold, 'metal', [tau / 4, 0, 0])
        b.cord([[.074 * k, .004, 0], [.061 * k, .001, -.02], [-.018 * k, -.002, -.031],
          [-.045 * k, -.002, -.019]], .0019, gold, 'metal')
        b.pole([-.018 * k, -.002, -.031], [-.049 * k, -.002, -.018], .0032, '#382015')
      }
      b.cord([[-.009, .004, .001], [0, .004, -.004], [.009, .004, .001]], .0023, gold, 'metal')
    })
  })
}

export function teaTable(b: Workshop, time: {value:number}) {
  const leather = upholstery()
  const { oakMaterial } = timber(b)
  b.at(table, [0, 0, 0], () => {
    b.shadow([0, 0.011, 0], 2.32, 2)
    b.pole([0, 0.397, 0], [0, 0.489, 0], 0.762, '#854022', 'matte', 1, 64)
    b.pole([0, 0.442, 0], [0, 0.458, 0], 0.765, '#cc8934', 'metal', 1, 64)
    b.put(new T.CircleGeometry(.76, 96), [0, .492, 0], '#9c603c', oakMaterial, [-tau / 4, 0, .39])
    for (const r of [.72, .727]) {
      b.put(new T.TorusGeometry(r, .0015, 5, 96), [0, .492, 0], '#d4ac69', 'metal', [-tau / 4, 0, 0])
    }
    b.put(new T.TorusGeometry(.749, .015, 8, 90), [0, .478, 0], '#783b23', 'matte', [-tau / 4, 0, 0])
    for (let i = 0; i < 4; i++) {
      const a = i * tau / 4 + 0.83
      b.pole([0.59 * Math.sin(a), 0, 0.59 * Math.cos(a)], [0.514 * Math.sin(a), 0.398, 0.514 * Math.cos(a)], 0.041, '#582919')
    }
    reading(b)
    drinks(b, time)
    dessert(b)
    chair(b, leather, -1.038, -0.229, -1.91)
    chair(b, leather, 0.856, 0.779, 0.744)
    chair(b, leather, -0.453, 1.074, -0.39)
  })
}
