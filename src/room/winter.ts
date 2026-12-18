import * as T from 'three'
import { paint, sequence, tau, Workshop } from './workshop'

const { sin, cos } = Math

// The exterior is lit independently from the room. Every layer has its own
// depth so the trees, lamps and house fronts separate during the camera move.
function sky(b: Workshop) {
  const rng = sequence(450)
  // The top rafters and the ground conceal the outer rows for every shot.
  // Crop those rows while keeping the moon in the same world position.
  const start = 160, height = 960, scale = 29 / 2048
  const map = paint(2048, height, c => {
    c.translate(0, -start)
    const blue = c.createLinearGradient(0, 0, 0, 1130)
    blue.addColorStop(0, '#010417')
    blue.addColorStop(0.5, '#050e2b')
    blue.addColorStop(0.79, '#113363')
    blue.addColorStop(1, '#6585a3')
    c.fillStyle = blue
    c.fillRect(0, 0, 2048, 1344)

    // Long folds of light with intermittent curtains of finer vertical rays.
    c.globalCompositeOperation = 'lighter'
    for (let layer = 0; layer < 2; layer++) {
      const alpha = layer ? 0.58 : 0.31
      for (let x = 0; x < 2048; x++) {
        const phase = x / 127 + 0.22 * Math.sin(x / 30) + 0.036 * Math.cos(x / 10) + layer * 0.8
        const base = 754 + layer * 85 + Math.cos(phase) * 50 + Math.sin(x / 220) * 95
        const len = 200 + Math.cos(phase + 2) * 84 + 20 * rng()
        const ray = c.createLinearGradient(x, base - len, x, base + 55)
        ray.addColorStop(0, '#6426af00')
        ray.addColorStop(0.32, '#7859e742')
        ray.addColorStop(0.59, '#26c6fe7e')
        ray.addColorStop(0.77, '#54ffd3df')
        ray.addColorStop(0.84, '#23fdcf70')
        ray.addColorStop(1, '#13e7ff00')
        c.fillStyle = ray
        c.globalAlpha = alpha * (.79 + .11 * cos(x / 38) + .056 * sin(x / 6) - .14 * rng())
        c.fillRect(x, base - len, 1, len + 55)
      }
    }

    for (let i = 0; i < 2400; i++) {
      const x = rng() * 2048, y = 980 * rng()
      const r = Math.pow(rng(), 5) * 0.94 + 0.32
      c.fillStyle = '#d7e8ff'
      c.globalAlpha = rng()
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      c.fill()
      if (r > 1.16) {
        c.globalAlpha *= 0.42
        c.fillRect(x - 2.5, y, 5, 0.72)
        c.fillRect(x, y - 2.5, 0.72, 5)
      }
    }

    c.globalAlpha = 1
    const halo = c.createRadialGradient(1240, 808, 16, 1240, 808, 164)
    halo.addColorStop(0, '#b1dafe98')
    halo.addColorStop(0.19, '#a6cdff48')
    halo.addColorStop(1, '#3b7abb00')
    c.fillStyle = halo
    c.fillRect(1076, 644, 328, 328)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#effbff'
    c.beginPath()
    c.arc(1240, 808, 21, 0, tau)
    c.fill()
    c.save()
    c.clip()
    c.fillStyle = '#a3c3f118'
    for (let i = 0; i < 160; i++) {
      c.beginPath()
      c.arc(1219 + rng() * 42, 787 + rng() * 42, rng() * 4, 0, tau)
      c.fill()
    }
    c.restore()

    for (let layer = 0; layer < 3; layer++) {
      c.fillStyle = ['#375d95', '#214475', '#163867'][layer]
      let crest = 0
      for (let x = 0; x < 2048; x++) {
        crest = crest * 0.948 + (rng() - 0.5) * 4
        const ridge = 903 + 53 * layer + Math.sin(x / 50 + layer) * 10 +
          Math.cos(x / 105 + layer * 3) * 46 + crest
        c.fillRect(x, ridge - (layer ? rng() * 9 : 0), 1, 500)
      }
    }
  })
  const y = 6.24 + (672 - start - height / 2) * scale
  b.put(new T.PlaneGeometry(29, height * scale), [4.5, y, -9], '',
    new T.MeshBasicMaterial({ map, toneMapped: false }))
}

function firBoughs(seed: number) {
  const rng = sequence(seed)
  return paint(384, 640, c => {
    c.lineCap = 'round'
    c.fillStyle = '#11274c'
    c.fillRect(188, 46, 8, 594)
    for (let level = 0; level < 44; ++level) {
      const y = 554 - level * 12.32
      const length = 139 - level * 3
      for (const side of [-1, 1]) {
        const width = side * (length * (0.52 + rng() * 0.63) + 3)
        const fall = (length + 14) * (0.24 + rng() * 0.43)
        const slope = (rng() - 0.51) * 40
        const snow = side === 1 ? '#a2c9ef' : '#83abda'
        for (let j = 0; j < 30; j++) {
          const t = j / 29
          const x = 192 + width * t
          const drop = Math.sin(t * 1.97) * fall + t * slope
          const crest = y + drop + rng() * 4
          const tip = Math.min(1, (length + 9) * 0.04) * (1.25 - t) * (0.37 + rng())
          c.fillStyle = j % 2 ? '#0b2145' : '#183767'
          c.beginPath()
          c.moveTo(x - side * 8 * tip, crest - tip * 8)
          c.lineTo(x + side * 3 * tip, crest + tip * 26)
          c.lineTo(x + side * 7 * tip, crest - tip * 2)
          c.fill()
          c.fillStyle = rng() < 0.39 ? '#395f99' : '#5881b7'
          c.beginPath()
          c.ellipse(x, crest, 5.5 * tip, 9 * tip, -side * 0.6, 0, tau)
          c.fill()
          c.fillStyle = snow
          c.beginPath()
          c.ellipse(x, crest - 7 * tip, 5 * tip, 3.5 * tip, side * 0.39, 0, tau)
          c.fill()
        }
      }
    }
  })
}

function forest(b: Workshop) {
  const rng = sequence(834)
  const cards = [590, 101].map(seed => new T.MeshBasicMaterial({
    map: firBoughs(seed), alphaTest: 0.35, toneMapped: false, vertexColors: true,
  }))
  function pine(x: number, z: number, h: number, tint: string) {
    b.put(new T.PlaneGeometry((0.44 + rng() * 0.16) * h, h), [x, h / 2, z],
      tint, cards[rng() > 0.5 ? 1 : 0], [0, (rng() - 0.5) * 0.6, (rng() - 0.5) * 0.084])
  }
  for (let i = 0; i < 68; i++) {
    pine(rng() * 21 - 8, -7.8 - rng(), 1.4 + rng() * 2.04, '#8aa4dd')
  }
  for (const x of [-3.6, -2.7, -1.21, -0.96, -0.1, 3.23, 3.68, 4.55, 7.61, 8.23, 8.78]) {
    pine(x, -4.4 - rng(), 1.7 + 1.8 * rng(), '#dbe9ff')
  }
  pine(-0.59, -2.15, 3.24, '#adc8e6')
  pine(5.42, -2.91, 2.37, '#bed9ff')
}

// A single baked snow surface carries pools of lamplight and soft contact shadows.
const lamps = [[0.042, -3.11], [3.964, -1.91], [6.56, -3.89]]
function street(b: Workshop) {
  const rng = sequence(900)
  const snow = paint(1536, 768, c => {
    c.scale(1536 / 18, 1536 / 18)
    c.translate(5, 9)
    const blue = c.createLinearGradient(0, -9, 0, 0)
    blue.addColorStop(0, '#234472')
    blue.addColorStop(0.37, '#42669d')
    blue.addColorStop(0.62, '#5d81b2')
    blue.addColorStop(1, '#94afd2')
    c.fillStyle = blue
    c.fillRect(-5, -9, 19, 10)
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = rng() < 0.5 ? '#172d4f08' : '#fffeeb0a'
      c.beginPath()
      c.ellipse(rng() * 18 - 5, -rng() * 9, 0.37 * rng(), 0.037 * rng(), -0.12, 0, tau)
      c.fill()
    }
    for (const [x, z] of [...lamps, [1.48, -5.42], [6, -5.1]]) {
      const light = c.createRadialGradient(x, z, 0, x, z, 1.67)
      light.addColorStop(0, '#ffcb86e4')
      light.addColorStop(0.29, '#ffd497bc')
      light.addColorStop(1, '#f9b98a00')
      c.fillStyle = light
      c.fillRect(x - 1.5, z - 1.5, 3, 3)
      c.fillStyle = '#3a3a6155'
      c.beginPath()
      c.ellipse(x - 0.15, z, 0.21, 0.06, 0.03, 0, tau)
      c.fill()
    }
    for (const x of [-1.9, -0.54, 3.37, 4.76, 5.24]) {
      const shade = c.createRadialGradient(x, -3.94, 0, x, -3.94, 1.61)
      shade.addColorStop(0, '#1021478b')
      shade.addColorStop(1, '#00133a00')
      c.fillStyle = shade
      c.fillRect(x - 1.62, -5.56, 3.24, 3.24)
    }
    // Low winds leave streaks in the snow. Keep a shallow trough along the
    // fence, with a brighter windward lip and the deeper prints beneath it.
    for (let j = 0; j < 3700; j++) {
      const x = rng() * 9 - 2.5, z = -rng() * 6.2
      c.fillStyle = rng() > .47 ? '#2139660b' : '#f7faff13'
      c.beginPath()
      c.ellipse(x, z, .23 * rng(), .017 * rng(), -.08 + .13 * sin(x * 3), 0, tau)
      c.fill()
    }
    for (let i = 0; i < 95; ++i) {
      const x = -.8 + i * .062
      if (x > .86 && x < 2.32) continue
      const z = -3.82 + sin(x * 7) * .065 + rng() * .062
      c.fillStyle = '#24427637'
      c.beginPath()
      c.ellipse(x, z, .177, .084, -.08, 0, tau)
      c.fill()
      c.fillStyle = '#bbddff38'
      c.beginPath()
      c.ellipse(x, z - .061, .181, .061, -.08, 0, tau)
      c.fill()
    }
    for (let j = 0; j < 20; j++) {
      const x = 1.46 + sin(j * .35) * .19 + (j % 2 ? .102 : -.102)
      const z = -5.43 + j * .241
      c.save()
      c.translate(x, z)
      c.rotate(.17 - rng() * .37 + .18 * cos(j * .4))
      for (let rim = 1; rim >= 0; --rim) {
        c.fillStyle = rim ? '#e9f8ff51' : '#2345756b'
        c.beginPath()
        c.ellipse(0, rim ? .011 : 0, .047 + rim * .012, .064 + rim * .015, 0, 0, tau)
        c.fill()
        c.fillRect(-.035, -.102, .068, .041)
      }
      c.restore()
    }
    for (let i = 0; i < 3400; ++i) {
      c.fillStyle = i % 4 ? '#46689721' : '#fff9dfcf'
      c.fillRect(rng() * 8 - 2.1, -rng() * 4.1, .005 + .014 * rng(), .005 + .012 * rng())
    }
  })
  b.put(new T.PlaneGeometry(18, 9), [4, 0.024, -4.5], '',
    new T.MeshBasicMaterial({ map: snow, toneMapped: false }), [-tau / 4, 0, 0])
  for (const x of [-4.1, 5.03, 10.21]) {
    b.box([x, 0.421, -3.95], [5.3, 0.067, 0.098], '#142449', 0, 'lit')
    b.box([x, 0.471, -3.95], [5.3, 0.038, 0.117], '#92bdeb', 0.01, 'lit')
    b.box([x, 0.176, -3.95], [5.3, 0.07, 0.086], '#20365a', 0, 'lit')
    for (let i = -4; i <= 4; i++) {
      b.box([x + i * 0.647, 0.29, -3.9], [0.087, 0.58, 0.087], '#152644', 0, 'lit')
      b.instance('snow cap', () => new T.SphereGeometry(1, 10, 6), [x + i * 0.647, 0.584, -3.9],
        [0.072, 0.035, 0.074], '#a2caff', 'lit', [0, 0, 0])
    }
  }
  // Snow pillows accumulate at the fence posts and leeward side of the lamps.
  const drift = (x: number, z: number, w: number, h: number, d: number) => {
    const mound = new T.SphereGeometry(1, 12, 5, 0, tau, 0, Math.PI / 2)
    const { position } = mound.attributes
    const tint = new T.Uint16BufferAttribute(new Uint16Array(position.count * 3), 3, true)
    const a = new T.Color('#365789'), light = new T.Color('#b8d6f9')
    for (let i = 0; i < position.count; ++i) {
      const y = position.getY(i)
      const shade = a.clone().lerp(light, (.29 + .67 * y) * (.93 + .07 * position.getX(i)))
      tint.setXYZ(i, shade.r, shade.g, shade.b)
      position.setY(i, y * (.88 + .12 * rng()))
    }
    mound.setAttribute('color', tint)
    mound.scale(w, h, d)
    b.put(mound, [x, .021, z], '', 'lit')
  }
  for (let i = 0; i < 17; ++i) {
    const x = -1.53 + i * .423
    if (x > .62 && x < 2.54) continue
    drift(x, -3.96 + rng() * .14, .32 + .25 * rng(), .07 + .14 * rng(), .24 + .16 * rng())
  }
  for (const [x, z] of lamps) {
    drift(x - .12, z - .025, .21, .078, .174)
    drift(x + .06, z + .074, .164, .052, .13)
  }
}

function streetLights(b: Workshop) {
  for (const [x, z] of lamps) {
    b.at([x, 0, z], [0, 0.17, 0], () => {
      const profile = [[0, 0.106], [0.08, 0.106], [0.084, 0.084], [0.24, 0.071],
        [0.32, 0.057], [0.356, 0.082], [0.411, 0.054], [0.44, 0.038], [1.32, 0.025],
        [1.36, 0.052], [1.39, 0.032], [1.48, 0.055], [1.51, 0.123], [1.54, 0.123]]
      const metal = '#0d1937'
      b.put(new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(r, y)), 10), [0, 0, 0], metal, 'lit')
      const lantern = new T.CylinderGeometry(.153,.101,.287,6,5)
      const { position } = lantern.attributes
      const tint = new T.Uint16BufferAttribute(new Uint16Array(position.count * 3), 3, true)
      const amber = new T.Color('#ffac52'), core = new T.Color('#fffee6')
      for (let i = 0; i < position.count; i++) {
        const y = position.getY(i)
        const light = amber.clone().lerp(core, Math.exp(-124 * (y + .021) ** 2))
        tint.setXYZ(i, light.r, light.g, light.b)
      }
      lantern.setAttribute('color', tint)
      b.put(lantern, [0, 1.683, 0], '', 'lit')
      for (let j = 0; j < 6; j++) {
        const x = Math.sin(j * tau / 6), z = Math.cos(j * tau / 6)
        b.pole([0.104 * x, 1.54, 0.104 * z], [0.16 * x, 1.837, 0.16 * z], 0.011, '#503622', 'lit')
      }
      b.pole([0, 1.82, 0], [0, 1.85, 0], 0.186, metal, 'lit', 1, 6)
      b.pole([0, 1.85, 0], [0, 1.971, 0], 0.218, metal, 'lit', 0.175, 6)
      b.pole([0, 1.879, 0], [0, 1.999, 0], 0.212, '#a3bfdf', 'lit', 0.175, 6)
      b.ball([0, 2.015, 0], 0.039, metal, 'lit')
      b.glow([0, 1.67, 0.181], 2.34, '#ff903a', .68)
      b.glow([0, 1.67, 0.186], 1.08, '#ffad50', .62)
      b.glow([0, 1.68, 0.188], 0.62, '#ffefaa', 0.94)
    })
  }
}

function lamplitGlass() {
  const map = paint(128, 160, c => {
    const light = c.createRadialGradient(72, 103, 4, 72, 104, 97)
    light.addColorStop(0, '#fff7ba')
    light.addColorStop(0.52, '#ffc26a')
    light.addColorStop(1, '#d67a43')
    c.fillStyle = light
    c.fillRect(0, 0, 128, 160)
    c.fillStyle = '#5b292545'
    for (let i = 0; i < 5; ++i) {
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(50 - i * 8, 0)
      c.quadraticCurveTo(31 - i * 6, 49, 23 - i * 5, 101)
      c.lineTo(32 - i * 6, 160)
      c.lineTo(0, 160)
      c.fill()
    }
    c.fillStyle = '#83402d98'
    c.fillRect(78, 140, 24, 20)
    c.fillRect(87, 103, 5, 41)
    for (let j = 0; j < 5; j++) {
      c.beginPath()
      c.ellipse(90 + 6 * Math.sin(j * 4), 135 - j * 7, 13, 6, j, 0, tau)
      c.fill()
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false, vertexColors: true })
}

// Bake the spill from each cottage window and the shadow under the eaves
// on the siding. The boards share the existing lit batch with the roofs.
function siding(b: Workshop, boards: string) {
  const tint = new T.Color(boards)
  for (let j = 0; j < 22; ++j) {
    const y = .05 + j * .109
    const w = Math.min(2.38, (2.398 - y) * 2.67)
    const face = new T.PlaneGeometry(w, .1, 14)
    const { position } = face.attributes
    const shade = new T.Uint16BufferAttribute(new Uint16Array(position.count * 3), 3, true)
    for (let i = 0; i < position.count; ++i) {
      const x = Math.abs(position.getX(i))
      const h = y + position.getY(i)
      const eave = T.MathUtils.smoothstep(2.38 - h - .76 * x, 0, .4)
      const sky = (.41 + .59 * eave) * (position.getY(i) > 0 ? .92 : 1.08)
      const light = .086 * Math.exp(-7 * ((x - .701) ** 2 + (h - .851) ** 2))
                  + .062 * Math.exp(-10 * (x*x + (h - 1.807) ** 2))
      shade.setXYZ(i, tint.r * sky + light, tint.g * sky + light * .46, tint.b * sky + light * .16)
    }
    face.setAttribute('color', shade)
    b.put(face, [0, y, .9425], '', 'lit')
  }
}

function cottage(b: Workshop, panes: T.Material, x: number, z: number, angle: number, boards: string) {
  const rng = sequence(Math.round(x * 10500))
  const timber = x < 0 ? '#152b37' : x < 4 ? '#182443' : '#302334'
  const frost = '#a5bfe0'
  b.at([x, 0, z], [0, angle, 0], () => {
    b.box([0, 0.763, 0], [2.38, 1.526, 1.84], timber, 0, 'lit')
    const gable = new T.PlaneGeometry(2.38, .872)
    gable.attributes.position.setX(0, 0).setX(1, 0)
    b.put(gable, [0, 1.962, .92], timber, 'lit')
    siding(b, boards)
    for (const side of [-1, 1]) {
      b.at([side * 0.665, 1.96, 0], [0, 0, -side * 0.678], () => {
        b.box([0, 0, 0], [1.81, 0.123, 2.27], '#0a1935', 0, 'lit')
        b.box([0, 0.115, 0], [1.883, 0.169, 2.29], side > 0 ? '#86a9e3' : '#5979ac', 0.04, 'lit')
        for (let j = 0; j < 13; j++) {
          const px = j * 0.134 - 0.829
          b.instance('fairylight', () => new T.IcosahedronGeometry(), [px, -.052, 1.14],
            [.012, .012, .012], '#ffda81', 'lit', [0, 0, 0])
          const icicle = new T.ConeGeometry(0.011 + 0.009 * rng(), 0.071 + 0.123 * rng(), 6)
          b.put(icicle, [px + 0.045, 0.021, 1.143], '#85a1c6', 'lit', [0, 0, Math.PI + side * 0.678])
        }
      })
      b.box([side * 1.166, 0.769, 0.96], [0.076, 1.537, 0.09], timber, 0, 'lit')
      b.box([side * 0.28, 0.596, 0.995], [0.058, 1.192, 0.096], '#6282ae', 0, 'lit')
    }
    b.box([-0.57, 1.92, -0.25], [0.298, 1.52, 0.319], '#352841', 0, 'lit')
    b.box([-0.57, 2.734, -0.25], [0.404, 0.094, 0.41], '#7196c9', 0.016, 'lit')
    b.box([0, 0.588, 0.96], [0.51, 1.176, 0.089], '#3f2438', 0, 'lit')
    for (const dx of [-0.113, 0.113]) {
      b.box([dx, 0.419, 1.006], [0.19, 0.406, 0.008], '#23162a', 0, 'lit')
      b.box([dx, 0.406, 1.011], [0.168, 0.38, 0.008], '#532e3b', 0, 'lit')
    }
    b.put(new T.PlaneGeometry(0.411, 0.132), [0, 1.072, 1.011], '#ffe4b4', panes)
    b.box([0, 1.186, 1.017], [0.731, 0.071, 0.297], timber, 0, 'lit')
    b.box([0, 1.254, 1.017], [0.791, 0.079, 0.323], frost, 0.029, 'lit')
    b.box([0, 0.066, 1.115], [0.773, 0.132, 0.424], '#2d314e', 0, 'lit')
    b.box([0, 0.146, 1.115], [0.794, 0.036, 0.427], '#d2c3be', 0.01, 'lit')
    // A bowed garland above the door catches a little light from the transom.
    for (let j = -7; j <= 7; ++j) {
      const u = j / 7
      const py = 1.195 - .08 * cos(u * 1.56)
      b.ball([.317 * u, py, 1.147], [.062, .032, .024], j % 2 ? '#183334' : '#25504c',
        'lit', [0,0, .69 * u])
      if (j % 2 === 0) {
        b.ball([.317 * u, py, 1.172], .011, '#ffcd77', 'lit')
        b.glow([.317 * u, py, 1.174], .219, '#ff9f46', .56)
      }
    }
    b.ball([0.197, 0.652, 1.038], 0.024, '#cb9046', 'lit')
    b.put(new T.TorusGeometry(0.112, 0.041, 7, 22), [0, 0.804, 1.044], '#143335', 'lit')
    for (let i = 0; i < 11; ++i) {
      const a = tau * i / 11
      b.ball([0.115 * Math.cos(a), 0.804 + 0.115 * Math.sin(a), 1.081], 0.014,
        i % 2 ? '#ffcf7c' : '#b71a23', 'lit')
    }
    for (const j of [-1, 0, 1]) {
      const wx = j * 0.701, y = j ? 0.851 : 1.807
      const w = j ? 0.37 : 0.273, h = j ? 0.531 : 0.335
      if (x < 4 && j) {
        for (const side of [-1, 1]) {
          const panel = wx + side * .326
          b.box([panel,y,.966],[.174,h,.054], x < 0 ? '#163737' : '#452131',0,'lit')
          for (const offset of [-.174,.174]) b.box([panel,y+offset,1.001],[.163,.032,.029],timber,0,'lit')
        }
      }
      b.box([wx, y, 0.951], [w + 0.089, h + 0.09, 0.124], timber, 0, 'lit')
      b.put(new T.PlaneGeometry(w, h), [wx, y, 1.024], x > 4 && j === 1 ? '#455577' : j === 1 ? '#ffce9a' : '#ffffee', panes)
      b.box([wx, y, 1.032], [0.026, h, 0.037], '#633536', 0, 'lit')
      b.box([wx, y + h * 0.11, 1.032], [w, 0.024, 0.037], '#633536', 0, 'lit')
      b.box([wx, y - h / 2, 1.04], [w + 0.096, 0.037, 0.12], '#afbdd1', 0, 'lit')
      b.box([wx, y + h / 2 + 0.038, 1.025], [w + 0.09, 0.042, 0.12], frost, 0.012, 'lit')
      if (x > 4 && j === 1) continue
      b.glow([wx, y, 1.072], 1.79, '#ff983b', .62)
      b.glow([wx, y, 1.075], .69, '#ffcf75', .51)
    }
  })
}

function snowfall(b: Workshop, time: T.IUniform<number>) {
  const rng = sequence(215)
  const geometry = new T.BufferGeometry()
  const flecks = new Float32Array(1536 * 3)
  for (let i = 0; i < flecks.length; i += 3) {
    flecks[i] = rng() * 9 - 1.5
    flecks[i + 1] = rng() * 5
    flecks[i + 2] = -0.15 - rng() * 5.2
  }
  geometry.setAttribute('position', new T.BufferAttribute(flecks, 3))
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time },
    vertexShader: `
      uniform float time;
      varying float opacity;
      void main() {
        vec3 p = position;
        float seed = fract(p.x * 135.374 + p.z * 53.38);
        p.x += .185 * sin(time * .62 + seed * 21. + p.y) + .08 * sin(time * 1.16 + p.z);
        p.z += .053 * cos(time * .74 + seed * 12.);
        p.y = mod(p.y - time * (.21 + seed * .33), 5.);
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp((5. + 19. * seed * seed) / -eye.z, 1., 11.);
        opacity = (.22 + seed * .57) * smoothstep(.04, .36, p.y);
      }`,
    fragmentShader: `
      varying float opacity;
      void main() {
        float a = opacity * (1. - smoothstep(.09, .49, length(gl_PointCoord - .5)));
        gl_FragColor = vec4(.67, .84, 1., a);
        #include <colorspace_fragment>
      }`,
  })
  b.root.add(new T.Points(geometry, material))
}

export function winter(b: Workshop, time: T.IUniform<number>) {
  sky(b)
  street(b)
  streetLights(b)
  forest(b)
  const panes = lamplitGlass()
  cottage(b, panes, 1.36, -6.62, 0.17, '#283960')
  cottage(b, panes, 6.19, -6.24, -0.41, '#463042')
  cottage(b, panes, -2.8, -6.39, 0.32, '#173451')
  snowfall(b, time)
}
