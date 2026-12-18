import * as T from 'three'
import type { Point } from '../views'
import { paint, sequence, Workshop } from './workshop'

// Two bent sheets sit between the logs. Heat rises at different speeds through
// each one and the noise distorts the fuel columns before the color is sampled.
function flames(b: Workshop, time: T.IUniform<number>) {
  const random = sequence(392)
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 128 * 128 * 4 }, () => random() * 256), 128, 128,
  )
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.needsUpdate = true
  const material = new T.ShaderMaterial({
    uniforms: { time, noiseMap: { value: noise } },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      varying float layer;
      void main(){
        vUv = uv;
        layer = step(.45, position.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D noiseMap;
      uniform float time;
      varying vec2 vUv;
      varying float layer;
      vec3 turbulence(vec2 p) {
        vec2 u = fract(p);
        return texture2D(noiseMap, (floor(p) + .5 + u*u*(3.-2.*u)) / 128.).rgb - .5;
      }
      void main() {
        vec2 uv = vUv;
        float x = (uv.x - .5) * 2.;
        float y = uv.y;
        float t = time * (1. + .19 * layer);
        // Different updrafts peel apart as they rise. Feed a finer ripple
        // back through the broad curl to form narrow, irregular tongues.
        vec2 p = vec2(x * 3.9 + layer * 32., y * 3.4 - t * 2.18);
        vec3 curl = turbulence(p + vec2(sin(.94*t+y*3.)*.36,0.));
        vec3 eddy = turbulence(p * vec2(2.3,1.61) + curl.gr * 1.72 - vec2(.0,t*.6));
        vec3 licks = turbulence(p * vec2(6.4,3.85) + eddy.rb*1.35 + curl.gr*2.);
        vec3 flow = curl + .52*eddy + .19*licks;
        float bend = x * (1. + .45*y) + (.09 + .37*y) * flow.r;
        float stream = bend*18.4 + flow.b*3.7 + layer*4. + .42*sin(t*4.8);
        float flame = .54*cos(stream) + .31*cos(1.7*stream+2.1) + .15*cos(2.55*stream);
        float plume = .681 - .58*abs(bend) - y + .465*flow.g + .22*flame;
        float heat = smoothstep(.015,.35,plume);
        float rim = exp(-abs(plume-.042)*25.);
        float edge = smoothstep(-.066,.047,plume);
        float veil = (1.-smoothstep(.77,1.,abs(x))) * (1.-smoothstep(.86,1.,y)) * smoothstep(.0,.125,y);
        vec3 color = mix(vec3(1.,.055,.004), vec3(1.28,.55,.029),heat);
        color += vec3(.1,.35,.39) * smoothstep(.25,.6,plume + .12*flame);
        color += vec3(.09,.24,.05) * rim;
        float alpha = edge*(.58+.39*heat) + rim*.2 + .105*exp(-abs(plume)*5.);
        gl_FragColor = vec4(color, alpha * veil * mix(.94,.87,layer));
        #include <colorspace_fragment>
      }`,
  })
  for (let i = 0; i < 2; ++i) {
    const height = i ? 0.62 : 0.743
    const sheet = new T.PlaneGeometry(i ? 0.928 : 1.12, height, 20, 3)
    const pos = sheet.attributes.position
    for (let j = 0; j < pos.count; ++j) {
      const x = pos.getX(j)
      pos.setZ(j, 0.035 * Math.cos(x * 12 + i) - 0.192 * x * x)
    }
    b.put(sheet, [0, 0.243 + height / 2, i ? 0.64 : 0.368], '', material)
  }
  b.glow([0, 0.485, 0.69], 2.18, '#ff711b', 0.32)
  b.glow([0, 0.339, 0.84], 1.34, '#ff4e05', 0.28)
}

function sparks(b: Workshop, time: T.IUniform<number>) {
  const rng = sequence(509)
  const material = new T.ShaderMaterial({
    uniforms: { time }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time;
      varying vec2 vUv;
      varying float intensity;
      void main() {
        vUv = uv * 2. - 1.;
        vec3 p = position;
        float seed = p.y;
        float life = fract(time * (.42 + p.z * .82) + seed);
        p.y = .265 + life * (.47 + .22 * cos(seed * 5.)) + vUv.y * .017;
        p.x += sin(life * 6. + seed * 20.) * (.036 + life * .038);
        intensity = sin(life * 3.14) * (.75 + .24 * sin(time * 7. + seed * 19.));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying float intensity;
      void main() {
        float r = length(vUv);
        float hot = 1. - smoothstep(.04,.29,r);
        gl_FragColor = vec4(1.,.1 + .51 * hot,.027, intensity * (hot + .46 * exp(-r * 4.)));
        #include <colorspace_fragment>
      }`,
  })
  for (let i = 0; i < 38; ++i) {
    b.put(new T.PlaneGeometry(0.017, 0.00001), [rng() * 0.774 - 0.387, rng() * 5, 0.314 + rng() * 0.32], '', material)
  }
}

function charcoal() {
  const rng = sequence(8231)
  const map = paint(384, 768, c => {
    c.fillStyle = '#241510'
    c.fillRect(0, 0, 384, 768)
    for (let i = 0; i < 1600; ++i) {
      c.fillStyle = i % 2 ? '#00000074' : '#d2724833'
      c.fillRect(rng() * 384, rng() * 768, 4 * rng(), 115 * rng())
    }
    // Along the grain the bark splits into hot fissures, with shorter cross cracks.
    for (let i = 0; i < 570; ++i) {
      const hot = rng() < 0.34
      const along = rng() < 0.65
      let x = rng() * 384
      let y = rng() * 768
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 5; ++j) {
        x += along ? rng() * 8 - 4 : rng() * 11
        y += along ? rng() * 20 : rng() * 14 - 7
        c.lineTo(x, y)
      }
      c.lineWidth = 2 + rng() * 7
      c.strokeStyle = hot ? '#bb301177' : '#000000b0'
      c.stroke()
      if (hot) {
        c.strokeStyle = i % 3 ? '#da3810' : '#ffc750'
        c.lineWidth = 0.4 + rng() * 2.4
        c.stroke()
      }
    }
  })
  return new T.MeshStandardMaterial({
    color: '#352724', map, bumpMap: map, bumpScale: -0.0023,
    emissive: '#ffbf78', emissiveIntensity: 1.8, emissiveMap: map,
  })
}

export function fire(b: Workshop, time: T.IUniform<number>) {
  const rng = sequence(13)
  const char = charcoal()
  const iron = '#261a17'
  const brass = '#cb8c40'
  b.shadow([0, .19, .56], 1.77, 1.12)
  b.shadow([0, .192, .782], 1.45, .358)
  for (const k of [-1, 1]) b.shadow([.467 * k, .187, .86], .25, .21)
  // Ash and charcoal sit on the hearth, with pinpricks of light between.
  for (let i = 0; i < 138; i++) {
    const r = .002 + rng() ** 2 * .011
    const x = (rng() - .5) * .998
    const z = .534 + (.407 - x * x * .33) * rng()
    b.instance('coal', () => new T.IcosahedronGeometry(1), [x, .183 + .3 * r, z],
      [r * 1.45, r * .64, r], i % 4 ? '#382821' : '#866d5d', 'matte', [rng(), rng(), rng()])
  }
  const coals = ['#480c08', '#ea500d', '#9a1604', '#f69623', '#2b1912', '#311512', '#6c1803']
  for (let i = 0; i < 230; i++) {
    const x = rng() * 0.943 - 0.471
    const r = rng() * 0.011 + 0.004
    b.instance('coal', () => new T.IcosahedronGeometry(1), [x, 0.194 + rng() * 0.023, 0.44 + rng() * 0.355],
      [r * 1.5, r * 0.75, r], coals[i % coals.length],
      'lit', [rng(), rng(), rng()])
  }
  const log = (a: Point, z: Point, r: number) => {
    const start = new T.Vector3(...a)
    const end = new T.Vector3(...z)
    const dir = end.clone().sub(start)
    const geo = new T.CylinderGeometry(r * 0.93, r, dir.length(), 24, 8)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; ++i) {
      const k = 1 + 0.089 * Math.cos(pos.getX(i) * 116 + pos.getY(i) * 23) + 0.019 * Math.sin(pos.getZ(i) * 187)
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k)
    }
    geo.computeVertexNormals()
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
    b.put(geo, start.lerp(end, 0.5).toArray(), '', char)
  }
  log([-0.423, 0.313, 0.632], [0.399, 0.294, 0.674], 0.071)
  log([-0.48, 0.287, 0.471], [0.204, 0.393, 0.463], 0.083)
  log([-0.252, 0.425, 0.67], [0.429, 0.338, 0.775], 0.063)
  log([-0.452, 0.325, 0.746], [0.028, 0.476, 0.481], 0.054)
  for (let i = -4; i <= 4; ++i) {
    b.box([i * 0.104, 0.243, 0.576], [0.024, 0.026, 0.515], iron, 0.004, 'metal')
    b.box([i * 0.104, 0.293, 0.84], [0.018, 0.129, 0.024], iron, 0.005, 'metal', [0.32, 0, 0])
  }
  for (const k of [-1, 1]) {
    const x = k * 0.467
    b.pole([x, 0.166, 0.86], [x, 0.446, 0.86], 0.017, iron, 'metal')
    for (const y of [0.199, 0.378, 0.41]) {
      b.pole([x, y, 0.86], [x, y + 0.012, 0.86], 0.025, brass, 'metal')
    }
    b.cord([[x, .325, .856], [x - k*.058, .329, .85], [x - k*.077, .372, .84],
      [x - k*.051, .39, .849], [x - k*.04, .373, .85]], .009, iron, 'metal')
    b.ball([x - k*.04, .373, .85], .011, brass, 'metal')
    b.ball([x, 0.45, 0.86], [0.037, 0.045, 0.037], brass, 'metal')
    b.ball([x, 0.181, 0.86], [0.058, 0.022, 0.055], iron, 'metal')
  }
  b.box([0, 0.267, 0.847], [0.967, 0.059, 0.029], iron, 0.004, 'metal')
  b.box([0, 0.294, 0.864], [0.965, 0.006, 0.007], brass, 0, 'metal')
  for (const x of [-0.385, -0.195, 0, 0.195, 0.385]) b.ball([x, 0.265, 0.862], 0.009, brass, 'metal')
  flames(b, time)
  sparks(b, time)
}
