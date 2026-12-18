import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Point, pine } from '../views'
import { paint, sequence, tau, Workshop } from './workshop'

const gold = '#f5b953'
const cherry = '#ac1930'
const ivory = '#ffefcf'
const origin: Point = [0, 0, 0]

export const parcels = [
  { x: -.859, z: .769, w: .384, h: .312, yaw: .36, color: 'gold', toy: 'Snowman' },
  { x: -.452, z: 1.047, w: .336, h: .194, yaw: -.11, color: 'cranberry', toy: 'Christmas express' },
  { x: -.021, z: 1.27, w: .409, h: .289, yaw: .135, color: 'pine green', toy: 'Teddy bear' },
  { x: .423, z: 1.146, w: .346, h: .331, yaw: -.25, color: 'scarlet', toy: 'Gingerbread cottage' },
  { x: .841, z: .829, w: .374, h: .203, yaw: .135, color: 'ivory', toy: 'Little drummer' },
]

// A ruled strip twists around the bow as it comes back into the knot.
function loop(path: Point[], width: number, tail: boolean) {
  const curve = new T.CatmullRomCurve3(path.map(pt => new T.Vector3(...pt)))
  const geo = new T.PlaneGeometry(1, 1, 2, 22)
  const positions = geo.attributes.position
  const direction = new T.Vector3()
  for (let j = 0; j <= 22; j++) {
    const t = j / 22
    const center = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t)
    direction.set(0, 0, 1).addScaledVector(tangent, -tangent.z).normalize()
      .applyAxisAngle(tangent, tail ? 0.12 * t : 0.83 * Math.sin(tau * t))
    const spread = width * (.28 + .24 * Math.sin(Math.PI * t))
    for (let i = 0; i < 3; i++) {
      const p = center.clone().addScaledVector(direction, spread * (i - 1))
      if (i === 1) p.y += width * (.047 + .044 * Math.cos(tau * t))
      if (i === 1 && j === 22 && tail) p.addScaledVector(tangent, -width * 0.28)
      positions.setXYZ(j * 3 + i, p.x, p.y, p.z)
    }
  }
  geo.computeVertexNormals()
  return geo
}

// Blocks of carved pine, printed at different angles on the ivory paper.
function sprig(c: CanvasRenderingContext2D, ink: string) {
  c.strokeStyle = ink
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(0, 32)
  c.quadraticCurveTo(-7, 4, 1, -38)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const y = j * 5 - 23
      c.moveTo(-3, y + 6)
      c.lineTo(-3 + side * (9 + 2 * j), y - 9)
    }
  }
  c.stroke()
  c.fillStyle = '#b42023'
  for (const [x,y] of [[-9,16],[3,20],[11,13]]) {
    c.beginPath()
    c.arc(x, y, 5.8, 0, tau)
    c.fill()
  }
}

// Five papers, a gift tag and the lid linings share a single atlas.
function wrapping() {
  const papers = [['#dc9d47', '#ffe7ae'], ['#a01330', '#fbc57b'], ['#185345', '#e5b963'],
    ['#bd1f23', '#ffe0a7'], ['#f9e6bd', '#26654f'], ['#ffe1a8', '#25604a']]
  const tile = 336, width = papers.length * tile + 16
  const map = paint(width, tile, c => {
    c.fillStyle = '#66222c'
    c.fillRect(0, 0, width, tile)
    papers.forEach(([color, ink], sheet) => {
      const rng = sequence(305 + sheet)
      c.save()
      c.translate(sheet * tile, 0)
      c.scale(tile / 512, tile / 512)
      c.beginPath()
      c.rect(0, 0, 512, 512)
      c.clip()
      c.fillStyle = color
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = ink
      c.save()
      if (sheet === 1 || sheet === 3) {
        c.translate(256, 256)
        if (sheet === 3) c.rotate(-.58)
        // Tartan and diagonal candy stripes.
        for (let pass = 0; pass < (sheet === 1 ? 2 : 1); pass++) {
          for (let i = -5; i <= 5; i++) {
            const x = i * (sheet === 1 ? 125 : 79)
            if (sheet === 1) {
              c.fillStyle = '#2b1323a0'
              c.fillRect(x - 27, -364, 54, 728)
              c.fillStyle = '#242c22c4'
              c.fillRect(x - 17, -364, 34, 728)
              c.fillStyle = ink
              c.fillRect(x - 1, -364, 2.5, 728)
              c.fillRect(x + 60, -364, 2, 728)
            } else {
              c.fillStyle = '#8a1025'
              c.fillRect(x - 31, -364, 26, 728)
              c.fillStyle = ink
              c.fillRect(x, -364, 6, 728)
              c.fillRect(x + 12, -364, 2, 728)
            }
          }
          c.rotate(tau / 4)
        }
      } else if (sheet === 5) {
        c.strokeStyle = '#bb8344'
        c.lineWidth = 9
        c.strokeRect(31, 31, 450, 450)
        c.translate(256, 282)
        c.scale(5.3, 3.9)
        c.rotate(.33)
        sprig(c, ink)
      } else {
        const count = sheet === 4 ? 5 : 7
        for (let j = 0; j < count; j++) {
          for (let i = 0; i < count; i++) {
            c.save()
            c.translate((i + (j % 2 ? .25 : .75)) * 512 / count, (j + .5) * 512 / count)
            c.rotate(rng() * 1.3 - .65)
            if (sheet === 4) {
              sprig(c, ink)
            } else if (sheet === 0) {
              // Snowflakes in cream ink on honey-gold paper.
              c.strokeStyle = ink
              c.lineWidth = 2
              c.beginPath()
              for (let k = 0; k < 6; k++) {
                c.rotate(tau / 6)
                c.moveTo(0, 0)
                c.lineTo(0, 22)
                c.moveTo(-6, 17)
                c.lineTo(0, 11)
                c.lineTo(6, 17)
              }
              c.stroke()
            } else {
              const scale = rng() * .8 + .46
              c.scale(scale, scale)
              c.beginPath()
              for (let n = 0; n < 10; n++) {
                const r = n % 2 ? 6 : 15
                c.lineTo(r * Math.sin(n * tau / 10), r * Math.cos(n * tau / 10))
              }
              c.fill()
            }
            c.restore()
          }
        }
      }
      c.restore()
      for (let i = 0; i < 5400; i++) {
        c.fillStyle = i % 2 ? ink : '#431d16'
        c.globalAlpha = rng() * .24
        c.fillRect(rng() * 512, rng() * 512, 2, 2)
      }
      c.restore()
    })
  })
  const paper = new T.MeshStandardMaterial({ map, roughness: .73, metalness: .04 })
  return (b: Workshop, sheet: number, position: Point, size: Point, bevel: number, turn = origin) => {
    const panel = new RoundedBoxGeometry(...size, 1, bevel)
    const { uv } = panel.attributes
    // Use the physical face dimensions. Printing a full sheet on each
    // narrow lid edge compresses the pattern into a stack of stripes.
    const [w,h,d] = size
    const sides = [[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]]
    for (let i = 0; i < uv.count; i++) {
      const [u,v] = sides[Math.floor(i * 6 / uv.count)]
      const across = sheet === 5 ? 1 : u / .44
      const down = sheet === 5 ? 1 : v / .44
      const x = sheet < 0 ? width - 8 : (sheet + .5) * tile + (tile - 8) * (uv.getX(i) - .5) * across
      uv.setXY(i, x / width, .5 + .976 * (uv.getY(i) - .5) * down)
    }
    b.put(panel, position, '', paper, turn)
  }
}

// Hand-painted wooden miniatures use one unit for the height of a toy.
// They stand on a small brass music-box turntable inside each package.
function miniature(index: number) {
  const b = new Workshop()
  const black = '#241420'
  const fir = '#155445'
  const oak = '#a85625'
  const white = '#fffaf1'
  const brass = (y: number, r: number, h: number) =>
    b.pole([0, y, 0], [0, y + h, 0], r, gold, 'metal', 1, 28)
  const eyes = (y: number, z: number, x: number) => {
    for (const side of [-1, 1]) {
      b.ball([x * side, y, z], .031, black, 'glaze')
      b.ball([x * side - .008, y + .011, z + .026], .007, white, 'lit')
    }
  }
  brass(0, .395, .028)
  b.pole([0, .022, 0], [0, .077, 0], .38, cherry, 'glaze', 1, 28)
  brass(.073, .372, .021)
  if (index === 0) {
    b.ball([0, .371, 0], .317, white)
    b.ball([0, .772, 0], .248, white)
    b.ball([0, .591, 0], [.283, .089, .272], cherry)
    b.box([.142, .467, .265], [.108, .284, .067], cherry, .021, 'matte', [.12, .2, .22])
    for (const y of [.282, .421]) b.ball([0, y, .304], .026, black)
    for (const s of [-1, 1]) {
      b.pole([s * .204, .446, 0], [s * .447, .727, 0], .023, oak)
      b.pole([s * .35, .615, 0], [s * .493, .653, 0], .017, oak)
      b.ball([s * .443, .718, 0], [.074, .109, .062], fir, 'matte', [0, 0, s * -.59])
    }
    eyes(.799, .227, .089)
    b.pole([0, .733, .21], [.065, .713, .405], .054, '#ff8532', 'matte', .012)
    b.at([0, .952, 0], [0, 0, -.136], () => {
      b.pole(origin, [0, .034, 0], .263, black, 'glaze', 1, 28)
      b.pole(origin, [0, .218, 0], .176, black, 'glaze', 1.06, 28)
      b.pole([0, .04, 0], [0, .096, 0], .189, cherry)
      b.ball([.14, .086, .123], .047, cherry, 'glaze')
      b.ball([.192, .126, .118], [.034, .087, .027], fir, 'matte', [0, 0, -.85])
    })
  } else if (index === 1) {
    b.at([0, 0, 0], [0, .39, 0], () => {
      b.box([0, .346, 0], [1.04, .11, .387], cherry, .026, 'glaze')
      b.pole([-.486, .545, 0], [.198, .545, 0], .184, fir, 'glaze', 1, 24)
      for (const x of [-.475, -.265, .019]) {
        b.pole([x, .545, 0], [x + .034, .545, 0], .19, gold, 'metal', 1, 24)
      }
      b.ball([-.501, .545, 0], [.053, .127, .127], black, 'glaze')
      b.ball([-.553, .545, 0], .059, '#ffdd80', 'lit')
      b.pole([-.333, .691, 0], [-.333, .944, 0], .073, black, 'glaze', 1.42)
      b.pole([-.333, .908, 0], [-.333, .951, 0], .12, gold, 'metal')
      b.box([.303, .638, 0], [.347, .502, .39], cherry, .027, 'glaze')
      b.box([.303, .727, 0], [.222, .188, .404], '#ffd580', .016, 'lit')
      b.box([.303, .727, 0], [.03, .22, .414], gold, .008, 'metal')
      b.box([.303, .909, 0], [.428, .074, .488], fir, .021, 'glaze')
      for (const x of [-.349, -.033, .299]) {
        b.pole([x, .239, -.231], [x, .239, .231], .145, black, 'glaze', 1, 20)
        b.pole([x, .239, -.24], [x, .239, .24], .113, gold, 'metal', 1, 20)
        b.pole([x, .239, -.25], [x, .239, .25], .081, cherry, 'glaze')
      }
      b.pole([-.35, .239, .258], [.297, .239, .258], .025, gold, 'metal')
    })
  } else if (index === 2) {
    b.ball([0, .427, 0], [.317, .356, .253], oak)
    b.ball([0, .879, 0], [.337, .305, .3], '#bd7033')
    for (const s of [-1, 1]) {
      b.ball([s * .276, 1.079, 0], .138, oak)
      b.ball([s * .279, 1.079, .064], .093, '#f4b972')
      b.ball([s * .286, .483, .084], [.127, .231, .144], oak, 'matte', [-.38, 0, s * .67])
      b.ball([s * .228, .233, .146], .176, oak)
      b.ball([s * .228, .233, .233], [.13, .117, .112], '#f4b972')
      b.ball([s * .092, .636, .238], [.105, .076, .051], cherry, 'glaze', [0, 0, s * .18])
    }
    b.ball([0, .636, .273], .051, cherry)
    b.ball([0, .8, .261], [.161, .128, .107], '#f4b972')
    b.ball([0, .843, .355], [.062, .044, .031], black, 'glaze')
    eyes(.951, .266, .122)
  } else if (index === 3) {
    b.box([0, .363, 0], [.642, .535, .51], '#ab5829', .026)
    for (const s of [-1, 1]) {
      b.box([s * .187, .741, 0], [.523, .119, .646], '#7f351d', .017, 'matte', [0, 0, -s * .713])
      b.box([s * .187, .794, 0], [.53, .092, .66], ivory, .027, 'matte', [0, 0, -s * .713])
      b.box([s * .216, .362, 0], [.124, .166, .518], '#ffb43f', .011, 'lit')
      b.box([s * .216, .362, 0], [.02, .166, .53], ivory)
      for (let j = 0; j < 7; j++) {
        b.ball([s * j * .06, .955 - .051 * j, .328], .04, j % 2 ? cherry : white)
      }
    }
    b.box([0, .631, 0], [.405, .405, .494], oak, .018, 'matte', [0, 0, tau / 8])
    b.box([0, .265, .268], [.166, .345, .039], cherry, .017)
    b.ball([.047, .241, .293], .021, gold, 'metal')
    b.pole([0, .692, .239], [0, .692, .264], .092, '#ffd25a', 'lit', 1, 18)
    b.put(new T.TorusGeometry(.095, .018, 6, 22), [0, .692, .268], ivory)
    b.box([.202, .851, -.112], [.11, .31, .124], '#a33a2c', .013)
    b.box([.202, 1.002, -.112], [.139, .053, .148], ivory, .014)
  } else {
    for (const s of [-1, 1]) {
      b.pole([s * .082, .166, 0], [s * .082, .526, 0], .064, black, 'glaze')
      b.ball([s * .082, .14, .039], [.081, .063, .13], black, 'glaze')
      b.pole([s * .181, .693, 0], [s * .221, .61, .21], .069, cherry, 'glaze')
      b.ball([s * .221, .61, .21], .066, ivory)
      b.pole([s * .246, .626, .18], [s * .035, .701, .337], .013, oak)
      b.ball([s * .035, .701, .337], .029, gold, 'metal')
    }
    b.pole([0, .388, 0], [0, .754, 0], .155, cherry, 'glaze', 1.12, 22)
    b.ball([0, .873, 0], .187, '#f3b57f')
    eyes(.904, .166, .069)
    b.ball([0, .816, .168], [.094, .022, .029], ivory)
    b.pole([0, .974, 0], [0, 1.248, 0], .192, '#18243b', 'glaze', 1.13, 22)
    brass(.989, .199, .029)
    brass(1.21, .221, .045)
    b.ball([0, 1.111, .2], .062, gold, 'metal')
    b.at([0, .401, .256], origin, () => {
      b.pole(origin, [0, .19, 0], .189, fir, 'glaze', 1, 22)
      brass(0, .199, .03)
      brass(.177, .199, .027)
      for (let i = 0; i < 12; i++) b.at(origin, [0, tau*i/12, 0], () =>
        b.pole([-.05, .029, .186], [.05, .178, .186], .009, gold, 'metal'))
    })
  }
  return b.finish()
}

// A parcel starts with just its wrapping. Model the contents on first lift
// so a visitor who never opens the gifts pays no geometry cost for the toys.
export function prepareToy(toy: T.Object3D, index: number) {
  if (toy.children.length) return
  const model = miniature(index)
  const ribbon = toy.userData.ribbon as T.MeshStandardMaterial
  model.traverse(piece => {
    if (!(piece instanceof T.Mesh) || !(piece.material instanceof T.MeshStandardMaterial)) return
    if (piece.material.roughness < .52) {
      piece.material.envMap = ribbon.envMap
      piece.material.envMapIntensity = piece.material.metalness > .4 ? 1.18 : .52
    }
  })
  toy.add(model)
}

export function presents(b: Workshop) {
  const silk = paint(128, 128, c => {
    const sheen = c.createLinearGradient(0, 0, 128, 0)
    for (const [stop, value] of [.55, .97, .82, .91, 1, .98, .88, .73, .93, .57].entries()) {
      const level = Math.round(255 * value)
      sheen.addColorStop(stop / 9, `rgb(${level},${level},${level})`)
    }
    c.fillStyle = sheen
    c.fillRect(0, 0, 128, 128)
    for (let j = 0; j < 128; j += 3) {
      c.fillStyle = '#74250d1a'
      c.fillRect(0, j, 128, 1)
      c.fillStyle = '#ffeed29c'
      c.fillRect(6, j, 2, 2)
      c.fillRect(120, j, 2, 2)
    }
  })
  const satin = new T.MeshStandardMaterial({
    map: silk, side: T.DoubleSide, roughness: .317, metalness: .36, vertexColors: true,
  })
  // Keep the selvedges parallel to the length of each ribbon, including
  // where it folds across the edge of the hinged lid.
  function band(target: Workshop, pos: Point, size: Point, color: string, acrossZ: boolean) {
    const strip = new RoundedBoxGeometry(...size, 1, .001)
    const { position, uv } = strip.attributes
    for (let k = 0; k < uv.count; k++) {
      const x = acrossZ ? position.getZ(k) / size[2] : position.getX(k) / size[0]
      uv.setX(k, .5 + x)
    }
    target.put(strip, pos, color, satin)
  }
  const wrap = wrapping()
  const bowLoop = loop([[0, 0, 0], [.14, .121, -.08], [.26, .096, -.046],
    [.232, -.016, .029], [.131, -.034, .024], [0, 0, 0]], .117, false)
  const bowTail = loop([[0, 0, 0], [.175, -.038, .12], [.25, -.044, .29], [.4, -.04, .339]], .151, true)

  parcels.forEach(({x, z, w, h, yaw}, i) => {
    const position: Point = [pine[0] + x, 0, pine[2] + z]
    const d = w * .83
    const ribbon = [cherry, '#ffce7a', gold, ivory, '#94122a'][i]
    const breadth = w * [.12, .1, .153, .119, .09][i]
    const offset = w * [.086, -.072, 0, .074, -.077][i]
    const box = new T.Group()
    box.name = 'parcel-' + i
    box.position.set(...position)
    box.rotation.y = yaw
    b.root.add(box)
    b.at(position, [0, yaw, 0], () => {
      b.shadow([0, .014, 0], w * 2.42, d * 2.46)
      wrap(b, i, [0, .023, 0], [w-.008, .039, d-.008], .005)
      b.box([0, .05, 0], [w - .018, .032, d - .018], '#4b1924')
      for (const side of [-1, 1]) {
        wrap(b, i, [0, h/2-.004, (d-.014)/2 * side], [w, h - .012, .014], .003)
        wrap(b, i, [(w-.014)/2 * side, h/2-.004, 0], [.014, h - .012, d - .022], .003)
        band(b, [offset, h/2, d/2 * side], [breadth, h-.018, .003], ribbon, false)
        band(b, [w/2 * side, h/2, 0], [.003, h-.018, breadth], ribbon, true)
        b.box([0, h-.01, (d-.014)/2 * side], [w, .006, .015], gold, .001, 'metal')
        b.box([(w-.014)/2 * side, h-.01, 0], [.015, .006, d-.02], gold, .001, 'metal')
      }
    })
    const cover = new Workshop()
    const ribbonBow = new Workshop()
    const mid: Point = [0, .019, d / 2]
    wrap(cover, i, mid, [w+.014, .052, d+.014], .005)
    band(cover, [offset,.019,d/2], [breadth, .055, d+.018], ribbon, false)
    band(cover, mid, [w+.018, .056, breadth], ribbon, true)
    wrap(cover, -1, [0, -.011, d/2], [w-.029, .009, d-.034], .004)
    if (i === 1 || i === 4) {
      // The twine and card lift with the cover, clear of the toy.
      const x = .24 * w
      const angle = i === 1 ? .29 : -.17
      wrap(cover, 5, [x, -.027, d+.017], [.068,.092,.002], .001, [0,0,angle])
      const eyelet: Point = [x - .034 * Math.sin(angle), .006, d+.019]
      cover.put(new T.TorusGeometry(.0046,.0015,4,12), eyelet, gold, satin)
      cover.put(new T.TubeGeometry(new T.CatmullRomCurve3([
        new T.Vector3(offset, .068, d/2),
        new T.Vector3(x - .038, .049, d - .035),
        new T.Vector3(x - .018, .044, d + .011),
        new T.Vector3(...eyelet),
      ]), 16, .0014, 5), origin, gold, satin)
    }
    const lid = cover.finish()
    lid.name = 'lid'
    lid.position.set(0, h-.011, -d/2)
    box.add(lid)
    ribbonBow.box(origin, [w * .119, w * .119, w * .17], ribbon, .018, satin)
    for (const k of [-1, 1]) {
      const height = .91 + .23 * Math.sin(2.4 * i + k)
      const width = 1 - .08 * k * Math.cos(1.6 * i)
      ribbonBow.put(bowLoop.clone().scale(w * k * width, w * height, w * k), origin, ribbon, satin)
      ribbonBow.put(bowTail.clone().scale(w * k * .84, w, w * k * .87), origin, ribbon, satin)
    }
    const bow = ribbonBow.finish()
    bow.name = 'bow'
    bow.position.set(offset, .047 + w*.056, d/2)
    bow.rotation.y = [.22, -.08, .31, -.36, .08][i]
    lid.add(bow)
    const toy = new T.Group()
    toy.name = 'toy'
    toy.userData.ribbon = satin
    toy.visible = false
    box.add(toy)
  })
}
