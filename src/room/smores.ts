import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { paint, sequence, tau } from './workshop'

const { lerp, smootherstep } = T.MathUtils
const shades = ['#fffae9', '#ffe6bf', '#e5a45d', '#b66627', '#7b3515', '#3d190e', '#160d0a'].map(c => new T.Color(c))

// Rounded lips, a soft waist and a few uneven bubbles along the sugar skin.
function marshmallow() {
  const rng = sequence(717)
  const map = paint(512, 256, c => {
    c.fillStyle = '#fffdf4'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 13000; ++i) {
      c.fillStyle = i % 11 ? '#85472523' : '#793d2438'
      c.fillRect(rng() * 512, rng() * 256, rng() * 2, rng() * 1.6)
    }
  })
  const sections = [[0, -.136], [.048, -.139], [.102, -.146], [.124, -.145], [.133, -.138]]
  for (let i = 0; i <= 32; ++i) {
    sections.push([.135 - .004 * Math.sin(Math.PI * i / 32), -.128 + .008 * i])
  }
  sections.push([.133, .137], [.122, .146], [.095, .147], [.051, .142], [0, .139])
  const geo = new T.LatheGeometry(sections.map(([r,x]) => new T.Vector2(r,x)), 72).rotateZ(-Math.PI / 2)
  const p = geo.attributes.position
  const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('color', colors)
  const samples = Array.from({ length: p.count }, (_, i) => {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const wave = Math.sin(x*34 + y*42) * Math.sin(36*z - x*29) + .55 * Math.cos(48*z + y*23)
    const stretch = 1 + .025 * wave
    p.setXYZ(i, x + .0016 * Math.sin(y*63 + z*39), y * stretch, z * stretch)
    const angle = (Math.atan2(z, y) / tau + 1) * 4
    const face = Math.floor(angle)
    const edge = T.MathUtils.smoothstep(Math.hypot(y,z), .045, .12)
    const mottling = .96 + .125 * wave + .12 * rng() + (rng() < .04 ? .22 : 0)
    return { a: face % 4, b: (face + 1) % 4, weight: angle - face, edge, mottling }
  })
  geo.computeVertexNormals()
  const material = new T.MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: .0018, roughness: .8 })
  const tint = new T.Color()
  function brown(heat: number[]) {
    const core = heat.reduce((sum, h) => sum + h, 0) / 4
    samples.forEach(({a,b,weight,edge,mottling}, i) => {
      const value = Math.min(5.999, lerp(core, lerp(heat[a], heat[b], weight), edge) * mottling)
      const level = Math.floor(value)
      tint.copy(shades[level]).lerp(shades[level + 1], value - level)
      colors.setXYZ(i, tint.r, tint.g, tint.b)
    })
    colors.needsUpdate = true
    material.roughness = .8 - .29 * smootherstep(core, 0, 3)
  }
  return { sugar: new T.Mesh(geo, material), brown }
}

function biscuit() {
  const rng = sequence(1942)
  const map = paint(512, 512, c => {
    c.fillStyle = '#d89042'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = ['#7f34144c', '#ffe9ab5a', '#ffce8182', '#9a441c45'][i%4]
      c.fillRect(512*rng(), 512*rng(), 1 + rng()*3, 1 + rng()*3)
    }
    for (let i = 0; i < 24; ++i) {
      c.strokeStyle = '#742c100b'
      c.strokeRect(i,i,512-2*i,512-2*i)
    }
    for (let x = 0; x < 512; x += 17) {
      c.fillStyle = '#ffdc887d'
      c.fillRect(x, 255, 12, 6)
      c.fillStyle = '#854116b8'
      c.fillRect(x, 254, 12, 4)
    }
    for (let col = 0; col < 5; col++) {
      for (let row = 0; row < 4; row++) {
        const x = 69 + col*93, y = 66 + row*126
        const dent = c.createRadialGradient(x,y,1,x,y+1,13)
        dent.addColorStop(0, '#52200c')
        dent.addColorStop(.52, '#9a4b1b')
        dent.addColorStop(.7, '#ffd88a')
        dent.addColorStop(1, '#ffc86b00')
        c.fillStyle = dent
        c.fillRect(x-14,y-14,28,28)
      }
    }
  })
  const geo = new RoundedBoxGeometry(.443,.048,.404, 3, .014)
  const {position:p, normal, uv} = geo.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const noise = Math.sin(154*x + 107*z) * .0014 + Math.sin(y*272 + 95*z)*.0008
    p.setXYZ(i,x + noise,y + noise,z + noise)
    // Wrap crust around each edge without stretching a single texel
    // through the full thickness of the cracker.
    const lip = (y - .024) * 1.35
    uv.setXY(i, .5 + x/.448 + lip*normal.getX(i), .5 + z/.41 + lip*normal.getZ(i))
  }
  return new T.Mesh(geo, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .004, roughness: .91 }))
}

function skewer() {
  const stick = new T.Group()
  const steel = new T.MeshStandardMaterial({ color:'#d9cabe', metalness:.44, roughness:.28 })
  const brass = new T.MeshStandardMaterial({ color:'#d89145', metalness:.51, roughness:.29 })
  const handle = new T.MeshStandardMaterial({ color:'#893522', roughness:.55 })
  function rod(x: number, length: number, r: number, mat: T.Material, tip = r) {
    const geo = new T.CylinderGeometry(r, tip, length, 20).rotateZ(-Math.PI / 2)
    const mesh = new T.Mesh(geo,mat)
    mesh.position.x = x
    stick.add(mesh)
  }
  rod(.249,.868,.0085,steel)
  rod(-.21,.05,.0085,steel,0)
  rod(.678,.105,.029,brass)
  rod(.707,.015,.034,brass)
  rod(1.18,.93,.047,handle)
  for (let i = 0; i < 4; ++i) rod(.739 + i*.04,.009,.048,brass)
  return stick
}

export function makeSmores() {
  const root = new T.Group()
  const foam = new T.Group()
  const { sugar, brown } = marshmallow()
  foam.add(sugar)
  const stick = skewer()
  const top = biscuit()
  const base = new T.Group()
  base.add(top.clone())
  const chocolate = new T.MeshStandardMaterial({ color:'#522011', roughness:.27 })
  const square = new RoundedBoxGeometry(.204,.047,.194,3,.012)
  base.rotation.y = .087
  top.rotation.y = -.078
  for (const i of [-1,1]) {
    for (const j of [-1,1]) {
      const piece = new T.Mesh(square, chocolate)
      piece.position.set(.103*i,.045,.097*j)
      base.add(piece)
    }
  }
  const drop = new T.SphereGeometry(1,16,12)
  for (const [x, length] of [[-.147,.023],[-.11,.036],[.073,.016],[.165,.047]]) {
    const melt = new T.Mesh(drop, chocolate)
    melt.scale.set(.032,length,.018)
    melt.position.set(x,.046 - length*.7,.193)
    base.add(melt)
  }
  root.add(stick, foam, top, base)
  root.visible = false
  let reach = 0, roll = 0, packed = 0, lastHeat = -1
  function pose(heat: number[], turns: number, near: boolean, x: number, y: number, serve: boolean, dt: number, motion: boolean) {
    const sum = heat.reduce((total, h) => total + h, 0)
    if (sum !== lastHeat) {
      brown(heat)
      lastHeat = sum
    }
    packed = serve ? (motion ? Math.min(1, packed + dt / 1.24) : 1) : 0
    const lift = smootherstep(packed, 0, .55)
    const pull = smootherstep(packed, .28, .84)
    const press = smootherstep(packed, .52, 1)
    const turn = turns * Math.PI / 2
    roll = motion ? T.MathUtils.damp(roll, turn, 11, dt) : turn
    reach = motion ? T.MathUtils.damp(reach, near ? 1 : 0, 9, dt) : Number(near)
    root.visible = true
    root.position.set(
      lerp(-.909 - .085 * reach + x, -.978, lift),
      lerp(.656 + .04 * reach + y, .739, lift),
      lerp(1.452 - .425 * reach, 1.45, lift),
    )
    root.rotation.set(.28 * lift, -.47 + .15 * lift, -.31 * (1 - lift))
    sugar.rotation.x = roll
    // Allow the uneven sugar skin to press into the melted chocolate.
    foam.scale.set(1 + .19*press, 1 - .368*press, 1 + .35*press)
    foam.position.set(0, .013 * press, .012 * press)
    stick.position.x = 1.9 * pull
    stick.visible = pull < 1
    top.visible = base.visible = packed > .17
    const enter = smootherstep(packed, .17, .53)
    top.scale.setScalar(enter)
    base.scale.setScalar(enter)
    top.position.y = .112 + .127*(1-press) + .28*(1-enter)
    base.position.y = -.124 - .13*(1-press) - .28*(1-enter)
  }
  return { root, pose }
}
