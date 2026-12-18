import * as T from 'three'
import { bySlot, members, type Member } from '../collection'
import type { Arrival } from './arrival'
import { drawMotif } from '../motif'
import { bauble, pine, type Point } from '../views'
import { reach } from './spruce'
import { paint, sequence, tau, type Workshop } from './workshop'
import { miniatures, type Thumbnails } from './inlay'

interface Spot { center: Point; radius: number }

function spot(angle: number, y: number, radius: number): Spot {
  const r = reach(y) + 0.083
  // The long sprays on the hearth side need extra clearance for the tags.
  const extra = Math.max(0, -Math.sin(angle)) * .075
  return { center: [pine[0] + r * Math.sin(angle), y, pine[2] + r * Math.cos(angle) + extra], radius }
}

// Reserve the first branches in the open parts of the crown. For later places
// fill the widest gap in the view from the tree stop, leaving room for the
// drops below the glass. This layout never depends on the current guest list.
function layout() {
  const result = [
    spot(0.34, 1.45, .056), spot(-0.55, 1.133, .054), spot(0.02, 2.02, .05),
    spot(0.56, 1.04, .053), spot(-0.8, 1.83, .049), spot(-0.035, .896, .054),
    spot(0.735, 1.786, .049), spot(0.034, 1.21, .051), spot(-0.465, .85, .055),
    spot(-0.32, 2.315, .044),
  ]
  const random = sequence(5241)
  function project({ center: [x, y, z], radius }: Spot) {
    const k = 2.03 / (3.57 - z)
    return { x: (x - 1.1) * k - .09, y: (y - 1.46) * k - .12, r: radius * k }
  }
  const candidates = Array.from({ length: 3600 }, () => {
    const place = spot(random() * 2.74 - 1.42, .642 + random() * 1.727, .033 + random() * .009)
    return { ...project(place), place, gap: Infinity }
  }).filter(p => Math.abs(p.x) < .691 && p.y > -1.062)

  function reserve(place: Spot) {
    const { x, y, r } = project(place)
    for (const p of candidates) {
      // Each drop needs about 1.1 radii above its centre and 1.73 below,
      // including the nameplate. Also keep the centres apart for touch.
      const dx = Math.abs(p.x - x) - r
      const dy = p.y > y
        ? (p.y - y - r * 1.115 - .009) / 1.73
        : (y - p.y - r * 1.73 - .009) / 1.13
      const spacing = Math.sqrt((x - p.x) ** 2 + (y - p.y) ** 2)
      p.gap = Math.min(p.gap, Math.max(dx, dy), spacing * .35)
    }
  }
  reserve({ center: bauble, radius: .147 })
  reserve({ center: [bauble[0], 1.727, bauble[2]], radius: .048 })
  result.forEach(reserve)
  while (result.length < 100) {
    const best = candidates.reduce((a, b) => a.gap > b.gap ? a : b)
    const place = best.place
    if (result.length < 32) place.radius += .009
    else place.radius = Math.min(place.radius, best.gap * .84 * place.radius / best.r)
    result.push(place)
    reserve(place)
  }
  return result
}

export const branchSpots = layout()

// Unlabelled vintage glass at the hem and tips keeps the silhouette decorated
// even before the first contribution. Open interior spots get temporary trim.
const trim = [
  spot(.21, .638, .058), spot(.98, .654, .051), spot(-.62, .584, .057),
  spot(.38, .563, .053), spot(-.044, .515, .069), spot(1.43, .867, .052),
  spot(-.31, .647, .052), spot(1.09, 1.038, .049), spot(.67, .595, .052),
  spot(-1.14, .669, .047),
]
const firstPlaces = 24
export const attachments = [...trim, ...branchSpots.slice(0, firstPlaces)]
const colors = ['#9a1023', '#fada91', '#e9dec0', '#af152a', '#c58a39', '#26574a', '#7b0b20', '#d89b4c', '#dd4427']
const gold = '#efb354'
const tile = 160

interface Ornament extends Spot { member?: Member }

// Each tile packs the wrapping artwork above its matching die-cut name card.
// The inset around both keeps adjacent colors out of the lower mip levels.
function artwork(items: Ornament[], columns: number) {
  return paint(columns * tile, Math.ceil(items.length / columns) * tile, c => {
    items.forEach(({ member }, i) => {
      c.save()
      c.translate(i % columns * tile, Math.floor(i / columns) * tile)
      const color = member?.color ?? colors[i % colors.length]
      const glaze = c.createLinearGradient(0, 0, 0, 96)
      glaze.addColorStop(0, '#3a2115')
      glaze.addColorStop(.28, color)
      glaze.addColorStop(.59, color)
      glaze.addColorStop(1, new T.Color(color).multiplyScalar(.36).getStyle())
      c.fillStyle = glaze
      c.fillRect(0, 0, tile, 96)
      if (member || i % 3 === 1) {
        c.fillStyle = '#ffda88'
        for (const y of [25, 71]) {
          c.fillRect(0, y - 1, tile, 1.7)
          c.fillRect(0, y + (y < 48 ? -4 : 3), tile, .8)
          for (let k = 0; k < 36; k++) {
            c.fillRect(6 + k * 148 / 36, y + (y < 48 ? 2 : -3), 1.25, 1.25)
          }
        }
      }
      if (!member && i % 4 === 0) {
        // A garland painted in two passes around the equator.
        for (let j = 0; j < 2; j++) {
          c.strokeStyle = j ? '#ecbc65' : '#fff2d6'
          c.lineWidth = j ? 1.3 : 2.8
          c.beginPath()
          for (let k = 0; k <= 148; k++) {
            c.lineTo(6 + k, 46 + 5 * j + 5 * Math.cos(k * tau * 6 / 148))
          }
          c.stroke()
        }
        c.fillStyle = '#ffde86'
        for (let k = 0; k < 12; k++) {
          c.beginPath()
          c.arc(6 + k * 148 / 12, k % 2 ? 54 : 42, 2.1, 0, tau)
          c.fill()
        }
      }
      if (member) {
        if (!member.art) drawMotif(c, member.motif, 80, 48, 15, '#ffecb2')
        c.fillStyle = '#624026'
        c.strokeStyle = '#d09b55'
        c.lineWidth = 2
        const card = new Path2D('M16 106 H144 L153 115 V145 L144 154 H16 L7 145 V115 Z')
        c.fill(card)
        c.stroke(card)
        c.fillStyle = '#fff1c9'
        c.textAlign = 'center'
        c.font = '600 33px "Source Sans 3", sans-serif'
        c.fillText(member.name, 80, 140, 134)
      }
      c.restore()
    })
  })
}

export function branches(b: Workshop, arrival: Arrival, cache: Thumbnails) {
  const items: Ornament[] = [...trim]
  branchSpots.forEach((place, slot) => {
    const member = bySlot.get(slot)
    if (member || slot < firstPlaces) items.push({ ...place, member })
  })
  const columns = Math.ceil(Math.sqrt(items.length))
  const rows = Math.ceil(items.length / columns)
  const map = artwork(items, columns)
  const glass = new T.MeshStandardMaterial({ map, roughness: .115, metalness: .49 })
  const satin = new T.MeshStandardMaterial({ map, roughness: .36, metalness: .31 })
  const mirror = new T.MeshStandardMaterial({ map, roughness: .16, metalness: .86 })
  const paper = new T.MeshStandardMaterial({ map, roughness: .76, alphaTest: .4, side: T.DoubleSide })
  const brass = new T.MeshStandardMaterial({vertexColors: true, metalness: .76, roughness: .24})
  for (const mat of [glass, satin, mirror, paper, brass]) arrival.prepare(mat)
  const photos = miniatures(members.filter(member => member.art), cache)
  if (photos) arrival.prepare(photos.material)
  items.forEach(({ center, radius, member }, i) => {
    function hang(geo: T.BufferGeometry, at: Point, material: T.Material, turn: Point = [0,0,0], color = gold) {
      const ids = new Float32Array(geo.attributes.position.count).fill(member?.slot ?? -2)
      geo.setAttribute('hanger', new T.BufferAttribute(ids, 1))
      b.put(geo, at, color, material, turn)
    }
    function remap(geo: T.BufferGeometry, top: number, bottom: number) {
      const uv = geo.attributes.uv
      for (let j = 0; j < uv.count; j++) {
        const u = (6 + uv.getX(j) * 148) / tile
        const v = (bottom + uv.getY(j) * (top - bottom)) / tile
        uv.setXY(j, (i % columns + u) / columns, 1 - (Math.floor(i / columns) + v) / rows)
      }
    }
    const [x, y, z] = center
    const twist = Math.atan2(1.1 - x, 3.57 - z)
    const variation = member ? trim.length + member.slot : i
    const ribbed = !member?.art && variation % 6 === 2
    const drop = !member && variation % 6 === 3
    const height = radius * (ribbed ? 1.19 : drop ? 1.39 : 1)
    const sphere = new T.SphereGeometry(radius, ribbed ? 32 : 18, 12, -Math.PI / 2)
    if (height !== radius) {
      const p = sphere.attributes.position
      for (let k = 0; k < p.count; k++) {
        const t = p.getY(k) / radius
        const flute = ribbed
          ? .861 + .061 * Math.cos(8 * Math.atan2(p.getX(k), p.getZ(k)) + 3 * t)
          : .78 + .31 * t - .15 * t * t
        p.setXYZ(k, p.getX(k) * flute, p.getY(k) * height / radius, p.getZ(k) * flute)
      }
      sphere.computeVertexNormals()
    }
    remap(sphere, 9, 87)
    const pitch = member?.art ? Math.atan2(y - 1.46, 3.57 - z) : 0
    const finish = member ? glass : variation % 3 === 1 ? mirror : variation % 5 < 2 ? satin : glass
    hang(sphere, center, finish, [pitch, twist, 0])
    if (photos && member?.art) {
      hang(photos.face(member.slot, radius), center, photos.material, [pitch, twist, 0])
    }
    const end = y + height
    hang(new T.CylinderGeometry(radius*.19, radius*.27, .013, 12), [x,end+.0045,z], brass)
    hang(new T.TorusGeometry(.007, .0014, 4, 10), [x,end+.016,z], brass, [0,twist,0])
    const wire = new T.CatmullRomCurve3([
      new T.Vector3(x,end+.021,z), new T.Vector3(x,end+.05,z),
      new T.Vector3(x+(pine[0]-x)*.035, end+.064, z+(pine[2]-z)*.035),
      new T.Vector3(x+(pine[0]-x)*.32, end+.05, z+(pine[2]-z)*.32),
    ])
    hang(new T.TubeGeometry(wire,10,.00116,5),[0,0,0],brass,[0,0,0],'#a68842')
    if (member) {
      const base = y - height
      const width = radius * 1.74
      const tagHeight = width * .33
      const tag = new T.PlaneGeometry(width, tagHeight)
      remap(tag, 102, 158)
      hang(new T.CylinderGeometry(.0012,.0012,.018,5),[x,base-.0025,z+.006],brass,[-.75,0,0])
      hang(tag,[x,base-.006-tagHeight/2,z+.012],paper,[0,twist,.12*Math.sin(variation*7)])
    }
  })
}
