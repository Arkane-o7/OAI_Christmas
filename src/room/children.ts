import * as T from 'three'
import { tau, type Workshop } from './workshop'

type Joint = T.Object3D
type Point = [number, number, number]
// Each cutting line gives the height, half width and depth, then the forward
// offset, shading under the seam and lateral offset. All distances in metres.
type Seam = [number, number, number, number?, number?, number?]
const { sin, cos } = Math

export function joint(parent: Joint, x = 0, y = 0, z = 0) {
  const pivot = new T.Object3D()
  pivot.position.set(x, y, z)
  parent.add(pivot)
  return pivot
}

// Sew the clothes straight onto each joint in bind space. A single palette
// of rigid transforms animates both figures, down to the laces and tassels.
function tailor(b: Workshop) {
  const positions: number[] = [], indices: number[] = [], bones: number[] = [], colors: number[] = []
  const joints: Joint[] = []
  const jointIds = new Map<Joint, number>()
  const color = new T.Color()
  function vertex(j: Joint, x: number, y: number, z: number, shade: number) {
    if (!jointIds.has(j)) jointIds.set(j, joints.push(j) - 1)
    bones.push(jointIds.get(j)!)
    positions.push(x, y, z)
    colors.push(color.r * shade, color.g * shade, color.b * shade)
  }
  function loft(j: Joint, tint: string, profile: Seam[], n = 12, gather = 0) {
    color.set(tint)
    for (let row = 0; row < profile.length; ++row) {
      const [y, w, d, z = 0, shade = 1, x = 0] = profile[row]
      const start = bones.length
      for (let i = 0; i < n; ++i) {
        const a = i * tau / n
        const fold = gather * (cos(a * 5 + y * 9) + .6 * sin(a * 3 - y * 18))
        vertex(j, x + w * sin(a) * (1 + fold), y + gather * .15 * sin(a * 2 + y * 12),
          z + d * cos(a) * (1 + fold), shade * (1 + 2 * fold))
        if (row) {
          const k = start + i, l = start + (i + 1) % n
          indices.push(k - n, l - n, k, l - n, l, k)
        }
      }
    }
  }
  const egg = new T.SphereGeometry(1, 9, 6)
  const v = new T.Vector3(), origin = new T.Vector3(), rotation = new T.Euler()
  function pad(j: Joint, tint: string, center: Point, radius: Point, tilt = 0, turn = 0) {
    color.set(tint)
    rotation.set(0, turn, tilt)
    origin.set(...center)
    const start = bones.length
    for (let i = 0; i < egg.attributes.position.count; ++i) {
      v.fromBufferAttribute(egg.attributes.position, i)
      const shade = .9 + .12 * v.y
      v.set(v.x * radius[0], v.y * radius[1], v.z * radius[2]).applyEuler(rotation).add(origin)
      vertex(j, v.x, v.y, v.z, shade)
    }
    for (const i of egg.index!.array) indices.push(start + i)
  }
  function finish() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('albedo', new T.Float32BufferAttribute(colors, 3))
    geometry.setAttribute('bone', new T.Uint8BufferAttribute(bones, 1))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    geometry.boundingSphere = new T.Sphere(new T.Vector3(1.8, .71, -3.18), 6.1)
    const material = new T.ShaderMaterial({
      uniforms: { pose: { value: joints.map(j => j.matrixWorld) } },
      vertexShader: `
        uniform mat4 pose[${joints.length}];
        attribute vec3 albedo;
        attribute float bone;
        varying vec3 tint;
        void main() {
          mat4 joint = pose[int(bone)];
          vec4 p = joint * vec4(position, 1.);
          vec3 n = normalize(mat3(joint) * normal);
          vec3 eye = normalize(cameraPosition - p.xyz);
          vec3 lamp = vec3(.04, 1.68, -3.11) - p.xyz;
          vec3 post = vec3(3.96, 1.68, -1.91) - p.xyz;
          float warm = pow(max(dot(n, normalize(lamp)) * .78 + .22, 0.), 1.4) / (1. + .19 * dot(lamp,lamp))
            + .88 * max(0., dot(n, normalize(post))) / (1. + .23 * dot(post,post));
          float moon = max(dot(n, normalize(vec3(.39, .68, -.81))), 0.);
          float edge = pow(1. - clamp(dot(n,eye), 0., 1.), 3.);
          vec3 sky = vec3(.23, .31, .51) + .11 * n.y + vec3(.13,.16,.20) * max(0., n.z);
          vec3 rim = vec3(.72,.86,1.) * moon + vec3(1.,.55,.17) * warm;
          tint = (albedo * (sky + vec3(1.88,1.08,.46) * warm + vec3(.33,.54,.9) * moon)
            + edge * (.28 * rim + .023)) * (.55 + .45 * smoothstep(.02, .21, p.y));
          gl_Position = projectionMatrix * modelViewMatrix * p;
        }`,
      fragmentShader: `
        varying vec3 tint;
        void main() {
          gl_FragColor = vec4(tint, 1.);
          #include <colorspace_fragment>
        }`,
    })
    b.root.add(new T.Mesh(geometry, material))
    egg.dispose()
  }
  return { loft, pad, finish }
}

type Tailor = ReturnType<typeof tailor>
const cream = '#ffefd0', sole = '#1b1721'

function portrait({ loft, pad }: Tailor, back: Joint, older: boolean) {
  const skin = older ? '#f9b28a' : '#c9754c', cheek = older ? '#e77961' : '#ac4233'
  const hair = older ? '#78361a' : '#21141a', knit = older ? cream : '#15706d'
  const head = joint(back, 0, .472, .028)
  const eyes = joint(head, 0, .002, 0)
  loft(head, skin, [
    [-.105,.015,.021,.039,.54],[-.094,.042,.055,.032,.73],[-.068,.073,.079,.024],
    [-.034,.097,.098,.013],[.001,.099,.099,.007,.97],[.019,.099,.103,.006,.86],
    [.049,.103,.104,.002,.61],[.106,.065,.081,-.012,.54],[.122,.002,.002],
  ], 24)
  pad(head, hair, [0,.016,-.04],[.112,.122,.104])
  pad(head, skin, [0,-.012,.108],[.014,.021,.015])
  pad(head, cheek, [0,-.02,.119],[.013,.009,.006])
  pad(head, '#70222a', [0,-.05,.104],[.025,.008,.005])
  pad(head, '#f1b5a2', [0,-.054,.107],[.013,.003,.004])
  for (const s of [-1,1]) {
    pad(head, '#73293b', [s * .021,-.046,.103],[.011,.003,.004],s * .51,s * .34)
    pad(head, cheek, [s * .066,-.032,.082],[.019,.011,.004],0,s * .74)
    pad(eyes, '#fff1d6', [s * .042,0,.098],[.016,.009,.005],0,s * .43)
    pad(eyes, '#2d1716', [s * .04,0,.103],[.009,.011,.004],0,s * .38)
    pad(eyes, cream, [s * .04 - .002,.004,.107],[.003,.003,.002])
    pad(head, hair, [s * .044,.023,.101],[.021,.004,.005],-s * .04,s * .49)
    pad(head, hair, [s * .094,.013,.027],[.02,.056,.033],s * .21)
    pad(head, skin, [s * .101,-.013,.003],[.016,.027,.019])
    if (older) {
      // Two loose plaits emerge from behind the ear warmers.
      for (let i = 0; i < 5; i++) {
        pad(head, i % 2 ? '#9e4625' : hair, [s * (.108 + i * .007),-.049 - .024 * i,-.026 + .018 * i],
          [.028 - i * .002,.036,.028], i % 2 ? -.32 : .32)
      }
      pad(head, '#b62d2b', [s * .137,-.162,.048],[.024,.014,.025])
      pad(head, hair, [s * .145,-.185,.054],[.017,.021,.017],s * .53)
      pad(head, knit, [s * .113,.006,-.005],[.027,.052,.053])
    }
  }
  for (let i = -3; i <= 3; i++) {
    const z = .102 - i*i * .0048
    pad(head, hair, [.025*i,.054 + .008 * sin(i*3.5),z],[.022,older ? .036 : .023,.015],-.46,i*.21)
  }
  loft(head, knit, [
    [.034,.109,.112,-.011,.57],[.046,.128,.136,-.011],[.082,.127,.136,-.013],
    [.09,.118,.129,-.013,.7],[.116,.118,.123,-.022],[.15,.103,.11,-.035],
    [.177,.074,.085,-.053,1,-.009],[.193,.042,.048,-.071,.73,-.022],[.201,.002,.002,-.075],
  ], 24,.019)
  loft(head, older ? '#ae2536' : '#80cbc5', [
    [.057,.131,.139,-.011],[.066,.131,.139,-.011],[.071,.131,.139,-.011,.36],[.077,.131,.139,-.011],
  ],24)
  if (older) {
    for (let i = 0; i < 9; ++i) {
      pad(head, i%2 ? '#b41e2e' : '#ef5336', [-.025 + .025 * cos(i * 2.4),.208 + i * .004,-.075 + .019 * sin(i * 2.4)],
        [.026,.031,.026])
    }
  }
  return { head, eyes }
}

function dress(tailor: Tailor, root: Joint, side: number) {
  const { loft, pad } = tailor
  const older = side < 0
  const coat = older ? '#c92a31' : '#ef9b23'
  const seam = older ? '#761829' : '#97451c'
  const trim = older ? '#efb85f' : '#197779'
  const pants = older ? '#263355' : '#333640'
  const boot = older ? '#5a2b21' : '#844129'
  const hips = joint(root)
  const back = joint(hips)
  const height = older ? 1 : .924
  hips.scale.setScalar(height)
  const { head, eyes } = portrait(tailor, back, older)
  // A flared wool duffel coat and a down parka have different silhouettes.
  loft(back, coat, older ? [
    [-.107,.004,.004,0,.45],[-.102,.181,.141,0,.72],[-.085,.185,.144],
    [.064,.155,.122],[.119,.143,.115,0,.85],[.189,.147,.117],
    [.289,.156,.116,-.006],[.342,.136,.096,-.01,.9],[.372,.081,.08,0,.45],[.374,.004,.004],
  ] : [
    [-.069,.004,.004],[-.061,.144,.116,0,.63],[-.036,.167,.139],[.011,.164,.14],
    [.034,.153,.129,0,.73],[.073,.164,.14],[.114,.162,.134],[.14,.151,.126,0,.73],
    [.184,.161,.136],[.227,.158,.131],[.241,.149,.123,0,.73],[.27,.162,.13],
    [.317,.146,.11],[.352,.119,.088,0,.7],[.364,.001,.001],
  ], 20, .018)
  pad(back, coat,[0,.275,-.095],[.165,.107,.093])
  pad(back, older ? '#d9b895' : '#54402b',[0,.329,-.09],[.166,.068,.094])
  pad(back, seam,[0,.116,.127],[.011,.197,.015])
  for (let i = 0; i < 3; ++i) {
    const y = .051 + i * .079
    pad(back, seam,[0,y,.135],[.058,.012,.008])
    pad(back, cream,[.015,y,.143],[older ? .029 : .009,.008,.008],.1)
  }
  loft(back, trim, [
    [.318,.111,.111,0,.72],[.335,.142,.145],[.357,.141,.145],[.362,.131,.14,0,.66],
    [.384,.145,.141,-.004],[.404,.124,.124,-.01],[.414,.072,.091],
  ],20,.03)
  const scarf = joint(back,.081,.37,.108)
  loft(scarf,trim,[[-.222,.034,.012],[-.183,.038,.016,.007],[-.096,.039,.019,.021],[0,.038,.025]],10)
  for (const y of [-.208,-.19]) loft(scarf, cream, [[y,.038,.017,.004],[y+.009,.039,.018,.005]])
  for (let i = -2; i <= 2; ++i) pad(scarf,trim,[i * .013,-.224,.001],[.005,.018,.006],i * .08)
  const limbs = [-1, 1].map(s => {
    pad(back, seam,[s*.099,.051,older ? .095 : .106],[.044,.012,.011],s*.53,s*.55)
    const arm = joint(back, s * .145, .296, 0)
    const elbow = joint(arm, 0, -.205, 0)
    const hand = joint(elbow, 0, -.211, 0)
    loft(arm, coat, [
      [-.247,.006,.008],[-.232,.046,.052],[-.193,.06,.064],[-.163,.058,.057,0,.73],
      [-.145,.065,.066],[-.03,.072,.075],[.019,.07,.065],[.051,.047,.047],[.062,.005,.005],
    ],14,.029)
    loft(elbow, coat, [
      [-.157,.052,.052,0,.72],[-.134,.066,.066],[-.109,.061,.06],[-.09,.066,.066],
      [-.03,.062,.062],[-.008,.055,.06,0,.8],[.027,.044,.047],[.043,.004,.004],
    ],14,.028)
    loft(elbow, older ? cream : seam, [[-.179,.047,.047],[-.165,.06,.06],[-.137,.062,.063],[-.128,.052,.054]])
    loft(hand, trim, [[-.07,.002,.002],[-.06,.024,.027],[-.029,.04,.049],[.008,.044,.048],[.055,.038,.038]])
    pad(hand, trim,[-s * .031,.004,.034],[.023,.042,.023],-s * .45)
    const thigh = joint(hips, s * .083, 0, 0)
    const knee = joint(thigh, 0, -.256, 0)
    const foot = joint(knee, 0, -.243, 0)
    loft(thigh, pants, [
      [-.3,.002,.002],[-.284,.05,.058],[-.245,.068,.074],[-.218,.064,.064,0,.73],
      [-.196,.073,.08],[-.034,.082,.092,0,.63],[.034,.074,.081],[.061,.002,.002],
    ],12,.022)
    loft(knee, pants, [
      [-.157,.052,.053],[-.128,.059,.061],[-.11,.066,.069],[-.045,.067,.071],
      [-.024,.062,.064,0,.73],[.004,.07,.069],[.039,.052,.056],[.055,.004,.004],
    ],12,.028)
    loft(foot, boot, [
      [-.063,.068,.113,.041],[-.04,.069,.115,.04],[-.018,.068,.111,.035],[.002,.061,.087,.018],
      [.027,.058,.065,0,.77],[.052,.043,.057],[.063,.002,.002],
    ],16,.014)
    loft(foot, sole, [[-.079,.002,.002],[-.077,.07,.116,.042],[-.052,.071,.118,.042],[-.048,.065,.113,.042]],16)
    loft(knee,boot,[[-.267,.043,.052],[-.228,.057,.062],[-.142,.068,.073],[-.126,.073,.078]])
    loft(knee, older ? cream : '#445455', [[-.147,.073,.079],[-.14,.078,.083],[-.112,.076,.082],[-.106,.062,.069]])
    for (let i = 0; i < 3; ++i) pad(knee,'#e3b374',[0,-.213+i*.026,.067],[.039,.004,.005],i%2 ? -.22 : .22)
    return { s, arm, elbow, hand, thigh, knee, foot }
  })
  return { side, hips, back, head, eyes, scarf, limbs, height, hand: limbs[older ? 0 : 1].hand }
}

export function children(b: Workshop, root: Joint) {
  const cloth = tailor(b)
  const pair = [-1, 1].map(side => dress(cloth, root, side))
  cloth.finish()
  return pair
}

export type Child = ReturnType<typeof dress>
