import { children, joint, type Child } from './children'
import * as T from 'three'
import { paint, tau, type Workshop } from './workshop'

type Game = 'snowman' | 'angels' | 'snowballs'
type Joint = T.Object3D
const games: Game[] = ['snowman', 'angels', 'snowballs']
const { sin, cos, PI } = Math
const ease = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b)
const center = 1.8, street = -3.18, snow = 0.025
const approach = (t: number) => 4.9 * (1 - ease(t, 0, 3.4))
const wool = '#ffe7bc', ice = '#deefff', ink = '#122042'

// Keep articulated transforms on the CPU, but submit the snowman and powder in four
// instanced draws. The street has its own cool sky, amber lamp and blue rim.
function stage(b: Workshop) {
  const root = new T.Group()
  const material = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 tint;
      void main() {
        mat3 axes = mat3(instanceMatrix);
        vec3 n = normalize(axes * (normal / max(vec3(.00000001), vec3(
          dot(axes[0], axes[0]), dot(axes[1], axes[1]), dot(axes[2], axes[2])))));
        vec4 p = instanceMatrix * vec4(position, 1.);
        vec3 v = normalize(cameraPosition - p.xyz);
        float moon = max(0., dot(n, normalize(vec3(.76, .84, -.67))));
        float lamp = max(0., dot(n, normalize(vec3(-.73, .71, .52))));
        float rim = pow(1. - clamp(dot(n, v), 0., 1.), 2.5);
        tint = instanceColor * (vec3(.33, .42, .61) + n.y * .16
          + vec3(.91, .59, .29) * lamp + vec3(.43, .63, .89) * moon)
          + vec3(.14, .22, .34) * rim * (.42 + .55 * moon);
        if (instanceColor.r > .65 && instanceColor.b > .85) {
          float grain = fract(sin(dot(position, vec3(10.2, 1.7, 6.3))) * 208.7);
          tint *= (.914 + .123 * grain) * (.62 + .38 * smoothstep(.0, .14, p.y));
        }
        gl_Position = projectionMatrix * modelViewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main() {
        gl_FragColor = vec4(tint, 1.);
        #include <colorspace_fragment>
      }`,
  })
  const streams: (() => void)[] = []
  const batches: (() => void)[] = []
  function shape(geometry: T.BufferGeometry) {
    const parts: Joint[] = [], colors: string[] = []
    batches.push(() => {
      const mesh = new T.InstancedMesh(geometry, material, parts.length)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.boundingSphere = new T.Sphere(new T.Vector3(center, 0.72, street), 6)
      colors.forEach((c, i) => mesh.setColorAt(i, new T.Color(c)))
      b.root.add(mesh)
      streams.push(() => {
        for (let i = 0; i < parts.length; i++) mesh.setMatrixAt(i, parts[i].matrixWorld)
        mesh.instanceMatrix.needsUpdate = true
      })
    })
    return (parent: Joint, color: string, x: number, y: number, z: number, w: number, h = w, d = w) => {
      const node = joint(parent, x, y, z)
      node.scale.set(w, h, d)
      colors.push(color)
      parts.push(node)
      return node
    }
  }
  const flurry = new T.IcosahedronGeometry(1, 3)
  const { position } = flurry.attributes
  for (let i = 0; i < position.count; ++i) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const r = 1 + .02 * sin(x * 11 + y * 8) * sin(z * 6) + .017 * cos(9 * z + x * 5 - y * 3)
    position.setXYZ(i, x * r, y * r, z * r)
  }
  const packedSnow = shape(flurry)
  const ball = shape(new T.SphereGeometry(1, 10, 7))
  const tube = shape(new T.CylinderGeometry(1, 1, 2, 14))
  const cone = shape(new T.CylinderGeometry(0.12, 1, 2, 9))
  return {
    root, ball, tube, cone, packedSnow,
    finish() { batches.forEach(build => build()) },
    sync() {
      root.updateMatrixWorld()
      streams.forEach(upload => upload())
    },
  }
}
type Cast = ReturnType<typeof stage>

const down = new T.Vector3(0, -1, 0)
const ray = new T.Vector3(), bend = new T.Vector3(), tip = new T.Vector3()
const target = new T.Vector3(), prop = new T.Vector3()
const rotate = new T.Quaternion(), boot = new T.Euler()
const { lerp } = T.MathUtils

// Solve a two-link chain against a boot or mitten target. The pole biases the
// knee forwards or the elbow back, even when the target passes under the body.
function reach(upper: Joint, lower: Joint, end: Joint, x: number, y: number, z: number,
  poleX: number, poleY: number, poleZ: number) {
  const a = -lower.position.y, b = -end.position.y
  ray.set(x, y, z)
  const d = T.MathUtils.clamp(ray.length(), Math.abs(a - b) + .014, a + b - .0005)
  ray.normalize()
  const h = (a * a - b * b + d * d) / (2 * d)
  bend.set(poleX, poleY, poleZ)
  bend.addScaledVector(ray, -ray.dot(bend)).setLength(Math.sqrt(Math.max(0, a * a - h * h)))
  bend.addScaledVector(ray, h)
  tip.copy(ray).multiplyScalar(d).sub(bend).normalize()
  upper.quaternion.setFromUnitVectors(down, bend.normalize())
  lower.quaternion.copy(upper.quaternion).invert().multiply(rotate.setFromUnitVectors(down, tip))
}

function pose(kid: Child, game: Game, t: number, turn: number, phase: number, snowman: ReturnType<typeof makeSnowman>) {
  const { hips, back, head, eyes, scarf, limbs, side, height } = kid
  const older = side < 0, angel = game === 'angels', build = game === 'snowman'
  const travel = approach(t) + 4.9 * ease(t, 12.4, 15.8)
  const walk = ease(travel, 0, .29) * (1 - ease(travel, 4.55, 4.9))
  const stride = .78 * height, steps = (t < 8 ? -travel : travel) / stride
  const beat = tau * steps
  const playing = ease(t, 2.63, 3.48) - ease(t, 11.8, 12.69)
  const breath = sin(t * 3.54 + side * 2.2)
  const settle = angel ? (older ? 0 : .22) : 0
  const lie = angel ? ease(t, 3.62 + settle, 4.81 + settle) - ease(t, 10.44 - settle, 11.72 - settle) : 0
  const sit = sin(PI * lie)
  const sweep = (1 - cos((t - 4.84 - settle) * (older ? 3.37 : 3.82))) * .5
  const push = older && build ? 1 - ease(t, 3.26, 3.91) : 0
  const during = older ? t - 5.73 : t - 3.32
  const lifting = build ? ease(during, .06, .76) - ease(during, 2.72, 3.4) : 0
  const stoop = lifting * (1 - ease(during, 1.04, 2.4))
  const cheer = build ? ease(t + side * .16, 9.18, 9.71) - ease(t + side * .16, 10.24, 11.28) : 0
  const toss = game === 'snowballs' && side === turn
  const gather = toss ? ease(phase, 0, .35) - ease(phase, .46, .93) : 0
  const wind = toss ? ease(phase, .48, 1.02) - ease(phase, 1.06, 1.3) : 0
  const follow = toss ? ease(phase, 1.07, 1.32) - ease(phase, 1.4, 2.06) : 0
  const dodge = game === 'snowballs' && !toss ? ease(phase, 1.29, 1.71) - ease(phase, 1.82, 2.1) : 0
  const crouch = .97 * gather + .91 * stoop + .71 * dodge + .53 * push
  const hop = .074 * cheer * Math.max(0, sin((t + side * .16 - 9.58) * 8.3))
  const stance = angel ? .574 : build ? .552 : .65
  const yaw = -side * (PI * (.5 - ease(t, 11.83, 12.65))
    - (angel ? 1.465 : build ? .74 - .41 * push - .33 * lifting : .4) * playing)
  const weight = .071 * follow - .079 * wind - .089 * crouch
  const bob = .005 * breath - .02 * walk * (1 - cos(beat * 2))
  const hipY = .562 + bob - .282 * crouch - .045 * wind - .054 * follow
  hips.position.set(center + side * (stance + travel) + weight * sin(yaw) + .018 * walk * sin(beat),
    snow + height * (lerp(hipY, .119, lie) - .076 * sit + hop),
    street + (build ? -.06 : 0) + side * .036 - travel * .15 + .079 * dodge + weight * cos(yaw))
  hips.rotation.y = yaw
  back.rotation.set(lerp(.046 + .153 * walk + 1.05 * crouch + .287 * follow - .24 * wind
    + .18 * lifting - .12 * cheer, -1.46, lie) + .44 * sit,
    side * (.39 * follow - .54 * wind + .13 * dodge) + .121 * sin(beat) * walk,
    .058 * walk * sin(beat) + side * (.33 * dodge - .12 * wind + .054 * cheer), 'YXZ')
  const lookDown = build ? .12 * (1 - lifting * ease(during, 1.43, 2.41)) : 0
  head.rotation.set(.5 * lie - .54 * crouch + .05 * breath + lookDown - .09 * cheer - .26 * follow - .34 * dodge,
    -side * (.055 + .21 * wind - .4 * cheer + .26 * lie - .21 * dodge) * playing - back.rotation.y * .59,
    .06 * sin(2.37 * t + side) + .11 * dodge)
  eyes.scale.y = 1 - .93 * Math.max(0, 1 - Math.abs(((t + side + 3) % 2.94) - 1) * 14)
  scarf.rotation.set(-.21 - walk * (.37 + .32 * sin(beat)) - .56 * crouch + .18 * lie,
    .18 * sin(beat) * walk, .12 + .18 * breath + .23 * wind)

  if (lifting) (older ? snowman.head : snowman.chest).getWorldPosition(prop)
  if (push) snowman.base.getWorldPosition(prop)
  for (const { s, arm, elbow, hand, thigh, knee, foot } of limbs) {
    // The supporting boot stays fixed for half a stride. The other rolls up
    // at the heel and swings through before taking the child's weight.
    const u = (steps + 10 + (s > 0 ? .25 : .75)) % 1
    const lift = Math.max(0, -sin(tau * u)) * walk
    const step = stride * (.25 - u + ease(u, .5, 1)) * walk / height
    const stanceZ = -s * side * (game === 'snowballs' ? .103 : .046) * playing
    const legAngle = .09 + .61 * sweep
    reach(thigh, knee, foot, s * lerp(.022 + .07 * crouch, .487 * sin(legAngle), lie),
      lerp(.079 - hipY + .109 * lift, -.022, lie) + .14 * sit,
      lerp(stanceZ + step - weight / height, .487 * cos(legAngle), lie),
      s * (.064 + .36 * crouch), .4 * lie + .46 * sit, 1 - lie)
    foot.quaternion.copy(thigh.quaternion).multiply(knee.quaternion).invert()
    foot.quaternion.multiply(rotate.setFromEuler(boot.set(.59 * lift - lie * 1.34, s * (.12 + .23 * lie), 0)))
    const swing = s * sin(beat) * walk
    const throwArm = s === side
    const wave = throwArm ? cheer * (older ? 1 : .33) : .54 * cheer
    let x = s * (.064 + .02 * breath + .241 * wave + .146 * wind)
    let y = -.367 + .092 * walk + .034 * swing + .57 * wave + .39 * wind
    let z = .114 + .208 * swing + .014 * wave
    if (throwArm) {
      y += (.112 + .21 * sin(PI * follow)) * wind
      z -= .245 * wind
      if (follow) {
        target.set(center + side * .216, .918 - .11 * ease(phase, 1.32, 1.7), street + .121)
        back.worldToLocal(target).sub(arm.position)
        x = lerp(x, target.x, follow)
        y = lerp(y, target.y, follow)
        z = lerp(z, target.z, follow)
      }
    } else {
      y -= .14 * wind
      z += .22 * wind - .32 * follow
    }
    if (gather) {
      target.set(center + side * .31, .082, street + .113 - s * side * .076)
      back.worldToLocal(target).sub(arm.position)
      x = lerp(x, target.x, gather)
      y = lerp(y, target.y, gather)
      z = lerp(z, target.z, gather)
    }
    if (dodge) {
      x = lerp(x, -s * .059, dodge)
      y = lerp(y, .12, dodge)
      z = lerp(z, .228, dodge)
    }
    if (push || lifting) {
      target.copy(prop)
      target.x += side * (push ? .204 : .113)
      target.y += push ? .124 : -.046
      target.z += side * s * (push ? .137 : older ? .129 : .174)
      back.worldToLocal(target).sub(arm.position)
      x = lerp(x, target.x, push + lifting)
      y = lerp(y, target.y, push + lifting)
      z = lerp(z, target.z, push + lifting)
    }
    if (lie) {
      const a = .33 + sweep * 2.03
      x = lerp(x, s * .403 * sin(a), lie)
      y = lerp(y, -.403 * cos(a), lie)
      z = lerp(z, -.032, lie)
    }
    reach(arm, elbow, hand, x, y, z, s * (.63 + .62 * wind), -.68 + .7 * lie, -.83 + .48 * lie)
  }
}

function makeSnowman({ root, ball, tube, cone, packedSnow }: Cast) {
  const model = joint(root, center, snow, street + 0.153)
  const base = joint(model), chest = joint(model), head = joint(model)
  packedSnow(base, ice, 0, 0, 0, 0.296, 0.28, 0.291)
  packedSnow(chest, ice, 0, 0, 0, 0.233, 0.221, 0.233)
  packedSnow(head, ice, 0, 0, 0, 0.179, 0.168, 0.175)
  const trim = joint(model, 0, 0.763, 0)
  const scarf = '#d8243e'
  ball(trim, scarf, 0, 0.002, 0, 0.196, 0.051, 0.195)
  tube(trim, scarf, 0.107, -0.088, 0.194, 0.05, 0.119, 0.026).rotation.z = 0.22
  for (const y of [-0.178, -0.154]) tube(trim, wool, 0.144, y, 0.194, 0.051, 0.005, 0.027).rotation.z = 0.22
  for (const y of [-0.106, 0, 0.096]) ball(chest, ink, 0, y, 0.225 - Math.abs(y) * 0.21, 0.022)
  for (const s of [-1, 1]) {
    tube(trim, '#56342a', s * 0.293, -0.067, 0, 0.015, 0.147, 0.015).rotation.z = -s * 0.97
    tube(trim, '#472622', s * .41, .001, .004, .007, .068, .009).rotation.z = -s * 1.24
    tube(trim, '#56342a', s * 0.36, 0.012, 0, 0.01, 0.051, 0.01).rotation.z = -s * 0.14
    ball(head, ink, s * 0.067, 0.025, 0.157, 0.019)
  }
  for (let i = -2; i <= 2; i++) ball(head, ink, i * 0.031, -0.069 + i * i * 0.007, 0.154, 0.01)
  cone(head, '#ff7721', -0.019, -0.008, 0.222, 0.03, 0.085, 0.031).rotation.set(1.48, 0, 0.26, 'ZXY')
  const hat = joint(head, 0, 0.119, 0)
  hat.rotation.z = -0.16
  tube(hat, ink, 0, 0, 0, 0.209, 0.013, 0.203)
  tube(hat, ink, 0, 0.071, 0, 0.141, 0.083, 0.14)
  tube(hat, scarf, 0, 0.049, 0, 0.143, 0.022, 0.142)
  ball(hat, ice, 0.032, 0.155, -0.026, 0.12, 0.024, 0.097)
  function update(t: number, active: boolean) {
    const roll = approach(t)
    const first = ease(t, 4.37, 5.83)
    const last = ease(t, 6.77, 8.22)
    const melt = 1 - ease(t, 14.3, 16.33)
    model.scale.setScalar(active ? melt : 0)
    base.position.set(-roll, 0.24, -0.015)
    base.rotation.z = roll / 0.28
    chest.position.set(0.385 * (1 - first), 0.2 + first * 0.389 + 0.154 * sin(PI * first), 0.108 * (1 - first))
    chest.scale.setScalar(ease(t, 3.41, 4.22))
    head.position.set(-0.36 * (1 - last), 0.155 + 0.745 * last + 0.136 * sin(PI * last), 0.122 * (1 - last))
    head.scale.setScalar(ease(t, 5.88, 6.8))
    head.rotation.y = -0.17 + 0.53 * (1 - last)
    trim.scale.setScalar(ease(t, 8.23, 8.88))
    hat.scale.setScalar(ease(t, 8.63, 9.13))
    hat.position.y = .119 + .069 * sin(PI * ease(t, 8.68, 9.25))
    hat.rotation.z = -.16 - .26 * sin(PI * ease(t, 8.62, 9.37))
  }
  return { base, chest, head, update }
}

function snowballs({ root, ball }: Cast) {
  const shot = joint(root)
  ball(shot, ice, 0, 0, 0, 0.059)
  const spray = Array.from({ length: 12 }, (_, i) => {
    const flake = joint(root)
    ball(flake, ice, 0, 0, 0, 0.017 + (i % 4) * 0.006)
    return flake
  })
  const from = new T.Vector3(), target = new T.Vector3()
  return (active: boolean, phase: number, side: number, hand: Joint) => {
    // Exact hand contact through the wind-up, then a ballistic arc with
    // 9.81 m/s² gravity, followed by a short outward spray of powder.
    hand.getWorldPosition(from)
    from.y += 0.052
    if (phase < 1.31) shot.position.copy(from)
    else {
      const flight = 0.526
      const u = Math.min(1, (phase - 1.31) / flight)
      target.set(center - side * 0.82, 0.596, street + 0.154)
      shot.position.lerpVectors(from, target, u)
      shot.position.y += 4.905 * flight * flight * u * (1 - u)
    }
    shot.scale.setScalar(active && phase < 1.836 ? ease(phase, 0.27, 0.42) : 0)
    const dt = Math.max(0, phase - 1.836)
    for (let i = 0; i < spray.length; i++) {
      const a = i * 2.4
      const puff = spray[i]
      puff.scale.setScalar(active && dt > 0 ? 1 - ease(dt, 0.07, 0.26) : 0)
      puff.position.set(target.x + dt * (cos(a) - 0.6 * side), target.y + dt * (1.6 * sin(a) + 0.5 - 4.905 * dt),
        target.z + dt * sin(a * 3))
    }
  }
}

function marks(b: Workshop) {
  const shade = new T.MeshBasicMaterial({
    transparent: true, depthWrite: false,
    map: paint(64, 64, c => {
      const blue = c.createRadialGradient(32, 32, 1, 32, 32, 32)
      blue.addColorStop(0, '#112648cf')
      blue.addColorStop(0.61, '#1831655e')
      blue.addColorStop(1, '#112c5b00')
      c.fillStyle = blue
      c.fillRect(0, 0, 64, 64)
    }),
  })
  const angel = new T.MeshBasicMaterial({
    transparent: true, depthWrite: false,
    map: paint(256, 256, c => {
      c.translate(128, 128)
      c.fillStyle = '#5275a579'
      c.lineWidth = 5
      c.strokeStyle = '#e1f3ff5c'
      c.shadowColor = '#314c7a75'
      c.shadowBlur = 14
      for (let i = 0; i < 2; ++i) {
        c.beginPath()
        c.moveTo(0, -11)
        c.quadraticCurveTo(62, -100, 100, -80)
        c.quadraticCurveTo(141, -10, 95, 41)
        c.lineTo(24, 17)
        c.lineTo(66, 95)
        c.quadraticCurveTo(52, 112, 0, 111)
        c.stroke()
        c.fill()
        c.scale(-1, 1)
      }
      c.beginPath()
      c.arc(0, -74, 31, 0, tau)
      c.fill()
      c.stroke()
    }),
  })
  const plane = new T.PlaneGeometry(1, 1)
  const print = (material: T.Material, count: number) => {
    const batch = new T.InstancedMesh(plane, material, count)
    batch.frustumCulled = false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    b.root.add(batch)
    return batch
  }
  const shadows = print(shade, 7), angels = print(angel, 2)
  const stamp = new T.Object3D()
  stamp.rotation.x = -PI / 2
  function place(batch: T.InstancedMesh, i: number, x: number, z: number, width: number, depth: number) {
    stamp.position.set(x, snow + (batch === shadows ? 0.003 : 0.001), z)
    stamp.scale.set(width, depth, 1)
    stamp.updateMatrix()
    batch.setMatrixAt(i, stamp.matrix)
  }
  return (game: Game, t: number, kids: Child[]) => {
    const lying = game === 'angels' ? ease(t, 3.8, 5) - ease(t, 10.38, 11.76) : 0
    const imprint = ease(t, 4.61, 5.83)
    angel.opacity = imprint * (1 - ease(t, 14.2, 16.42))
    angels.visible = game === 'angels' && angel.opacity > 0
    kids.forEach(({ hips, side, limbs }, i) => {
      place(shadows, i, hips.position.x + 0.031, hips.position.z, 0.79 + lying * 0.5, 0.41 + lying)
      for (let j = 0; j < limbs.length; ++j) {
        limbs[j].foot.getWorldPosition(target)
        const contact = .34 * (1 - ease(target.y, .097, .215)) * (1 - lying)
        place(shadows, 2 + i * 2 + j, target.x, target.z, contact, contact * .8)
      }
      if (angels.visible) place(angels, i, center + side * 0.59, street - 0.053, 0.49 + imprint * 0.8, 1.4)
    })
    shadows.count = game === 'snowman' ? 7 : 6
    if (shadows.count === 7) {
      const size = 0.91 * (1 - ease(t, 14.3, 16.33))
      place(shadows, 6, center - approach(t), street + 0.147, size, size)
    }
    shadows.instanceMatrix.needsUpdate = true
    if (angels.visible) angels.instanceMatrix.needsUpdate = true
  }
}

export function makeSnowplay(b: Workshop) {
  const cast = stage(b)
  const kids = children(b, cast.root)
  const build = makeSnowman(cast), toss = snowballs(cast), tracks = marks(b)
  cast.finish()
  const deck: Game[] = []
  function draw(previous?: Game) {
    if (!deck.length) {
      deck.push(...games)
      for (let i = deck.length - 1; i > 0; i--) {
        const other = Math.floor(Math.random() * (i + 1))
        const card = deck[i]
        deck[i] = deck[other]
        deck[other] = card
      }
      if (deck[2] === previous) deck.reverse()
    }
    return deck.pop()!
  }
  const still = { snowman: 10.31, angels: 7.55, snowballs: 4.71 }
  let game = draw(), epoch = -2.68, last = -1
  function update(seconds: number, activity: Game | null, restart: number, motion: boolean) {
    if (last !== restart && activity) {
      game = activity
      epoch = seconds - 2.68
      deck.length = 0
    }
    last = restart
    // Leave the street quiet after each exit. The next entrance is a full walk.
    while (seconds - epoch >= 18.4) {
      epoch += 18.4
      game = draw(game)
    }
    const scene = motion ? game : activity ?? 'snowman'
    const t = motion ? seconds - epoch : still[scene]
    const index = Math.floor((t - 3.2) / 2.1)
    const turn = index % 2 ? 1 : -1
    const exchange = scene === 'snowballs' && index >= 0 && index < 4
    const phase = exchange ? t - 3.2 - index * 2.1 : 0
    const thrower = kids[turn < 0 ? 0 : 1]
    // Sample the exact release transform even on a skipped frame or still.
    const windup = Math.min(phase, 1.31)
    build.update(t, scene === 'snowman')
    pose(thrower, scene, t - phase + windup, turn, windup, build)
    toss(exchange, phase, turn, thrower.hand)
    for (const kid of kids) {
      if (kid !== thrower || phase > 1.31) pose(kid, scene, t, turn, phase, build)
    }
    tracks(scene, t, kids)
    cast.sync()
    return scene
  }
  update(0, null, 0, true)
  return { update }
}
