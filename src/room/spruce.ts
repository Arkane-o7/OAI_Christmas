import * as T from 'three'
import { bauble, cameraShot, pine, type Point } from '../views'
import { paint, sequence, tau, Workshop } from './workshop'

export const reach = (y: number) => 1.113 - 0.397 * y

// The two dense sprays fill the shadowed centre. Separate, narrower fans
// and forked tips leave sky between the outer needles, even in silhouette.
function needleAtlas() {
  const random = sequence(2855)
  return paint(1024, 1024, ctx => {
    const greens = ['#072521', '#103a30', '#135439', '#236344', '#3d8059', '#599669', '#86b58c', '#b1cfa0']
    function twig(x: number, y: number, dx: number, dy: number, order: number, slender: boolean) {
      const len = Math.hypot(dx, dy)
      const nx = -dy / len
      const ny = dx / len
      ctx.lineCap = 'round'
      ctx.lineWidth = [7, 4, 2.5][order]
      ctx.strokeStyle = order === 0 ? '#69482b' : '#3a4626'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + dx, y + dy)
      ctx.stroke()
      const steps = Math.ceil(len / (slender ? 4.35 : 3.2))
      const hue = random() * 1.35
      for (let i = 0; i <= steps; ++i) {
        const f = i / steps
        const u = x + dx * f
        const v = y + dy * f
        for (const side of [-1, 1]) {
          const width = slender ? .87 + random() * 1.02 : 1.15 + random() * 2.1
          const offset = side * (14 + 24 * random()) * (1 - 0.62 * f ** 4)
          const rise = 7 + 16 * random() + f * 12
          const tx = nx * offset - ny * rise
          const ty = ny * offset + nx * rise
          const tint = Math.min(7, Math.floor(hue + random() * 3.2 + (order ? 2.1 : 0) * f + (i % 4 ? 0 : 1.6)))
          ctx.fillStyle = greens[tint]
          ctx.beginPath()
          ctx.moveTo(u - ny * width, v + nx * width)
          ctx.lineTo(u + tx * .66 - ny * width * .6, v + ty * .66 + nx * width * .6)
          ctx.lineTo(u + tx, v + ty)
          ctx.lineTo(u + tx * .54 + ny * width, v + ty * .54 - nx * width)
          ctx.lineTo(u + ny * width * .52, v - nx * width * .52)
          ctx.fill()
        }
      }
    }
    for (let n = 0; n < 4; n++) {
      ctx.save()
      ctx.translate(512 * (n % 2), 512 * Math.floor(n / 2))
      ctx.beginPath()
      ctx.rect(3, 3, 506, 506)
      ctx.clip()
      const lean = 46 * (random() - 0.5)
      const count = [8, 7, 5, 3][n]
      twig(256, 502, lean, -452, 0, n > 1)
      for (const side of [-1, 1]) {
        for (let i = 0; i < count; ++i) {
          const f = (i + random() * .67) * .85 / count
          const x = 256 + lean * f
          const y = 493 - f * 452
          const dx = side * (139 + random() * 65) * (1 - .85 * f ** 1.5)
          const dy = -(106 + 76 * random() + n * 28) * (1 - .82 * f)
          for (let j = 0; j < 3 - n; j++) {
            const k = .17 + .22 * j
            const spread = j % 2 ? .08 : .39
            twig(x + dx * k, y + dy * k, dx * spread, dy * (.24 + random() * .39), 2, false)
          }
          twig(x, y, dx, dy, 1, n > 1)
        }
      }
      ctx.restore()
    }
  })
}

interface Attachment { center: Point; radius: number }

// Each bough carries overlapping, curved sprays at different angles. Bake
// the dense interior shade and nearby bulb warmth into their vertex colors.
export function spruce(b: Workshop, bulbs: Point[], attachments: Attachment[], slots: Attachment[]) {
  const random = sequence(388)
  const positions: number[] = []
  const colors: number[] = []
  const uv: number[] = []
  const sprays: { depth: number; indices: number[] }[] = []
  const needles: number[] = []
  const tips: number[] = []
  const growth = sequence(508)
  const lights = Array.from({ length: 32 }, (_, i) => bulbs.filter(p => Math.abs(p[1] - i / 10) < .225))
  const hero = new T.Vector3(...bauble).sub(new T.Vector3(...pine))
  const eye = cameraShot('tree', 1).position.sub(new T.Vector3(...pine))
  const sightlines = slots.map(({ center, radius }) => {
    const { x, y, z } = new T.Vector3(...center).sub(new T.Vector3(...pine))
    return { x: (x - eye.x) / (eye.z - z), y: (y - eye.y) / (eye.z - z), limit: z - .018, radius }
  })
  const p = new T.Vector3()

  // At arm's length the tips need real depth. Give the last section of
  // each exposed twig a spiral of tapered needles, in one opaque batch.
  function terminal(start: number) {
    const base = new T.Vector3().fromArray(positions, start)
    const end = new T.Vector3().fromArray(positions, start + 9)
    const axis = end.clone().sub(base)
    const count = Math.min(54, Math.floor(axis.length() / .0021))
    axis.normalize()
    const side = new T.Vector3(axis.z, 0, -axis.x).normalize()
    const up = axis.clone().cross(side)
    const edge = new T.Vector3()
    const point = new T.Vector3()
    const direction = new T.Vector3()
    for (let n = 0; n < count; n++) {
      const f = .79 * n / count
      const a = n * 2.4 + growth() * .6
      const length = (.013 + growth() * .019) * (1 - .41 * f)
      const breadth = .0012 + .001 * growth()
      point.lerpVectors(base, end, f)
      direction.copy(side).multiplyScalar(Math.sin(a)).addScaledVector(up, Math.cos(a))
      edge.copy(direction).cross(axis).multiplyScalar(breadth)
      needles.push(point.x - edge.x, point.y - edge.y, point.z - edge.z,
        point.x + edge.x, point.y + edge.y, point.z + edge.z)
      point.addScaledVector(axis, .012 + f * .017).addScaledVector(direction, length)
      needles.push(point.x, point.y, point.z)
      const light = .62 + growth()
      const r = colors[start] * .093 * light
      const g = colors[start + 1] * .265 * light
      const b = colors[start + 2] * .15 * light
      tips.push(.34*r, .42*g, .38*b, .34*r, .42*g, .38*b, 1.63*r, 1.52*g, 1.67*b)
    }
  }

  function spray(angle: number, y: number, radius: number, length: number, width: number,
    slope: number, tilt: number, skew: number, atlas: number) {
    const dx = Math.sin(angle)
    const dz = Math.cos(angle)
    // The main camera and tree camera look toward -Z. Draw the front-most
    // boughs early so the depth buffer can reject much of the inner canopy.
    const indices: number[] = []
    sprays.push({ depth: (radius - .5 * length) * (dz + .18 * dx), indices })
    const brightness = .56 + random() * .77 + .08 * atlas
    const sag = length * (.037 - .18 * random())
    const fold = .13 + random() * .33
    for (let j = 0; j < 5; j++) {
      const f = j * .25
      const r = radius - length * (1 - f)
      const h = y + slope * (1 - f) + sag * Math.sin(Math.PI * f)
      const twist = tilt + .55 * (f - .5) * Math.sin(angle * 7)
      for (let i = 0; i < 3; ++i) {
        const across = (i - 1) * width
        const side = across * Math.cos(twist) + skew * f * f
        const height = h + across * Math.sin(twist) - fold * Math.abs(across)
        p.set(dx * r + dz * side, height, dz * r - dx * side)
        // Keep the bent leader below the star, and bend the lowest boughs
        // back behind the gift lids. Leave room for the glass to swivel.
        if (height > 2.435) {
          const crown = 1 - T.MathUtils.smoothstep(height, 2.435, 2.59)
          p.set(p.x * crown, 2.435 + .1 * Math.tanh((height - 2.435) / .1), p.z * crown)
        }
        if (p.z > .57 && p.y < .44) p.y = .44 + .072 * Math.tanh((p.y - .44) / .072)
        if (p.distanceToSquared(hero) < .042) p.z = Math.min(p.z, hero.z - .15)
        // Bend the last few centimetres back around the sightlines to the
        // glass and the tags below it. Reserve all 100, even on an empty
        // tree, so adding a name never makes the foliage jump.
        if (p.z > .06) {
          const depth = eye.z - p.z
          for (const v of sightlines) {
            if (p.z <= v.limit || Math.abs(p.x - eye.x - v.x * depth) > v.radius + .036) continue
            const dy = p.y - eye.y - v.y * depth
            if (dy < v.radius + .005 && dy > -v.radius * 1.84 - .024) p.z = v.limit
          }
        }
        const start = positions.length / 3
        positions.push(p.x, p.y, p.z)
        const bevel = (i - 1) * .54 - twist
        const outward = .55 + f * .32
        uv.push((atlas % 2 + i * .5) * .5, (Math.floor(atlas / 2) + f) * .5)
        const exposure = T.MathUtils.clamp((r + .055) / reach(y), .19, 1.15)
        const light = brightness * (.18 + .99 * f) * exposure
        let gold = 0
        for (const point of lights[Math.round(height * 10)] ?? []) {
          const d2 = (point[0] - p.x) ** 2 + (point[1] - p.y) ** 2 + (point[2] - p.z) ** 2
          gold += .0022 / (.0012 + d2)
        }
        // Shading overlapping transparent needles for every point light
        // is costly. Bake the room's stationary key and blue rim here.
        const facing = dz * outward - dx * bevel
        const sideLight = dx * outward + dz * bevel
        const key = Math.max(0, .38 + .51 * facing - .53 * sideLight)
        const blue = Math.max(0, .17 + .83 * sideLight - .4 * facing) * (.47 + .37 * height)
        colors.push(
          light * (.052 + .39 * key + .05 * blue) + gold * 1.7,
          light * (.048 + .245 * key + .15 * blue) + gold * .37,
          light * (.082 + .195 * key + .85 * blue) + gold * .105,
        )
        if (j < 4 && i < 2) indices.push(start, start + 3, start + 1, start + 1, start + 3, start + 4)
      }
    }
    // The stem is the middle vertex in each three-vertex row.
    if (atlas === 3 && dz > .05) terminal(positions.length - (3 + 2) * 3)
  }

  // Older branches droop under their weight. The new growth near the top
  // lifts, and some tiers reach past their neighbours on only one side.
  for (let tier = 0; tier < 15; tier++) {
    const y = .427 + tier * .142 + .029 * Math.sin(tier * 1.6)
    const radius = reach(y)
    const count = Math.round(5 + 14 * radius)
    const turn = random() * tau
    for (let i = 0; i < count; ++i) {
      const a = (i + random() * .56) * tau / count + turn
      const outer = T.MathUtils.smoothstep(Math.abs(Math.sin(a)), .55, .96)
      const uneven = Math.sin(a * 4 + tier * .83) * .066 + .17 * (random() - .38)
      const end = radius * (.943 + uneven * (.5 + .69 * outer)) + outer * .068
      const h = y + (random() - .39) * .137
      const width = (.085 + radius * .133) * Math.min(1, radius * 4)
      const span = Math.min(end * .92, .41 + random() * .27)
      const slope = (.12 + random() * .14) * radius - .026
      const drift = (random() - .5) * .134
      spray(a, h, end, span, width, slope, (random() - .5) * 1.46, drift, 1)
      for (const side of [-1, 1]) {
        const bend = side * (.48 + random() * .82)
        spray(a, h + random() * .124, end * .926, span * .83, width * .78,
          slope - random() * .118, bend, drift + side * width * .73, random() < .6 ? 1 : 2)
      }
      spray(a, h - .056, end * .73, end * .75, width * 1.2, .18, random() - .5, drift, 0)
      const rise = .044 + random() * .116
      spray(a, h + rise, end + outer * .04, span * .46, width * .51,
        -rise * .91, random() * 2.1 - 1.05, drift, 2)
      if (outer > .6 || random() < .31) {
        spray(a, h + .032, end + .039 + outer * random() * .086, span * .44, width * .45,
          -.02, random() - .5, drift, 3)
      }
    }
  }

  // Reach out to the long hangers with a fork of new growth. These boughs
  // are part of the tree even when a guest takes their decoration down.
  for (const { center: [x, y, z], radius } of attachments) {
    const angle = Math.atan2(x - pine[0], z - pine[2])
    const end = Math.hypot(x - pine[0], z - pine[2])
    const h = Math.min(y + radius + .054, 2.454)
    const span = Math.min(end * .92, .35)
    spray(angle, h, end + .042, span, .117, .008, random() - .5, 0, 2)
    spray(angle, h + .034, end + .066, span * .85, .077, -.068, 1.12, .046, 3)
  }
  const bearing = Math.atan2(hero.x, hero.z)
  const tip = Math.hypot(hero.x, hero.z)
  spray(bearing, hero.y + .249, tip + .037, .34, .126, -.008, .26, .022, 2)
  spray(bearing, hero.y + .275, tip + .066, .27, .09, -.026, -.83, -.061, 3)

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Uint16BufferAttribute(uv.map(x => Math.round(x * 65535)), 2, true))
  geo.setAttribute('color', new T.Float16BufferAttribute(colors.map(T.DataUtils.toHalfFloat), 3))
  geo.setIndex(sprays.sort((a,b) => b.depth - a.depth).flatMap(s => s.indices))
  const atlas = needleAtlas()
  atlas.anisotropy = 2
  const foliage = new T.Mesh(geo, new T.MeshBasicMaterial({
    map: atlas, vertexColors: true,
    alphaTest: .255, side: T.DoubleSide,
  }))
  foliage.renderOrder = 1
  foliage.position.set(...pine)
  foliage.castShadow = true
  b.root.add(foliage)
  const shoots = new T.BufferGeometry()
  shoots.setAttribute('position', new T.Float32BufferAttribute(needles, 3))
  shoots.setAttribute('color', new T.Float16BufferAttribute(tips.map(T.DataUtils.toHalfFloat), 3))
  const details = new T.Mesh(shoots, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  details.position.set(...pine)
  b.root.add(details)
}
