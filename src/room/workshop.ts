import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from '../views'

export const tau = 2 * Math.PI
export function sequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

const matte = () => new T.MeshStandardMaterial({ vertexColors: true })
const surfaces = () => ({
  matte: matte(),
  metal: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.77, roughness: 0.24 }),
  glaze: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.12, roughness: 0.16 }),
  lit: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  shade: new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, toneMapped: false,
  }),
})
type Finish = keyof ReturnType<typeof surfaces>
const zero: Point = [0, 0, 0]
const up = new T.Vector3(0, 1, 0)
const rotation = (r: Point) => new T.Quaternion().setFromEuler(new T.Euler(...r))

// RoundedBoxGeometry expands the indexed faces of a regular box. Restore
// each face's own lattice after rounding, preserving its UV seams. A common
// one-segment bevel needs only 96 distinct vertices instead of 324.
const lattices = new Map<number, T.BufferAttribute>()
function indexBevel(geo: RoundedBoxGeometry) {
  if (geo.index) return
  const n = Math.sqrt(geo.attributes.position.count / 36)
  if (!Number.isInteger(n)) return
  if (!lattices.has(n)) lattices.set(n, new T.BoxGeometry(1, 1, 1, n, n, n).index!)
  const index = lattices.get(n)!
  const vertices = 6 * (n + 1) ** 2
  for (const [key, attribute] of Object.entries(geo.attributes)) {
    const size = attribute.itemSize
    const compact = new Float32Array(vertices * size)
    const source = attribute.array
    for (let i = 0; i < index.count; i++) {
      const to = index.array[i] * size
      for (let j = 0; j < size; j++) compact[to + j] = source[i * size + j]
    }
    geo.setAttribute(key, new T.BufferAttribute(compact, size))
  }
  geo.setIndex(index)
}

// Smooth normals and atlas coordinates use 16 bits per channel. Keep
// position, tiling coordinates and shader-specific data at full precision.
function pack(geo: T.BufferGeometry, material: T.Material) {
  const { normal, uv } = geo.attributes
  if (normal) {
    if (material instanceof T.MeshBasicMaterial && !material.envMap) geo.deleteAttribute('normal')
    else {
      const data = new Int16Array(normal.array.length)
      for (let i = 0; i < data.length; i++) data[i] = Math.round(normal.array[i] * 32767)
      geo.setAttribute('normal', new T.BufferAttribute(data, 3, true))
    }
  }
  if (uv && uv.array.every(n => n >= 0 && n <= 1)) {
    const data = new Uint16Array(uv.array.length)
    for (let i = 0; i < data.length; i++) data[i] = Math.round(uv.array[i] * 65535)
    geo.setAttribute('uv', new T.BufferAttribute(data, 2, true))
  }
}

// Collect the static geometry once. Each finish is one draw call across the
// room, and repeated shapes (foliage, lights, baubles) use instanced meshes.
export class Workshop {
  root = new T.Group()
  private frame = new T.Matrix4()
  private transform = new T.Matrix4()
  private bevels = new Map<string, T.BufferGeometry>()
  private materials = surfaces()
  private pieces = new Map<T.Material, T.BufferGeometry[]>()
  private repeats = new Map<string, { geo: T.BufferGeometry, mat: Finish, items: [T.Matrix4, T.Color][] }>()
  private halos: number[] = []

  at(center: Point, turn: Point, build: () => void) {
    const previous = this.frame
    this.frame = previous.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(rotation(turn)).setPosition(...center))
    build()
    this.frame = previous
  }

  put(geo: T.BufferGeometry, pos: Point, color: string, finish: Finish | T.Material = 'matte', turn: Point = zero) {
    const material = typeof finish === 'string' ? this.materials[finish] : finish
    if (geo instanceof RoundedBoxGeometry) indexBevel(geo)
    this.transform.makeRotationFromQuaternion(rotation(turn)).setPosition(...pos).premultiply(this.frame)
    geo.applyMatrix4(this.transform)
    this.collect(geo, material, material.vertexColors && !geo.hasAttribute('color') ? new T.Color(color) : null)
  }

  private collect(geo: T.BufferGeometry, material: T.Material, tint: T.Color | null) {
    if (tint) {
      const count = geo.attributes.position.count
      const rgb = new Uint16Array(count * 3)
      const channels = tint.toArray().map(c => Math.round(c * 65535))
      for (let i = 0; i < count; ++i) rgb.set(channels, i * 3)
      geo.setAttribute('color', new T.BufferAttribute(rgb, 3, true))
    }
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
    if (!this.pieces.has(material)) this.pieces.set(material, [])
    this.pieces.get(material)!.push(geo)
  }

  box(pos: Point, size: Point, color: string, bevel = 0, finish: Finish | T.Material = 'matte', turn: Point = zero) {
    if (!bevel) return this.put(new T.BoxGeometry(...size), pos, color, finish, turn)
    const key = size.join('/') + '/' + bevel
    let template = this.bevels.get(key)
    if (!template) {
      const shape = new RoundedBoxGeometry(...size, 1, bevel)
      indexBevel(shape)
      this.bevels.set(key, shape)
      template = shape
    }
    this.put(new T.BufferGeometry().copy(template), pos, color, finish, turn)
  }

  instance(key: string, make: () => T.BufferGeometry, pos: Point, scale: Point, color: string, finish: Finish, turn: Point | T.Quaternion) {
    const id = key + finish
    if (!this.repeats.has(id)) this.repeats.set(id, { geo: make(), mat: finish, items: [] })
    const q = Array.isArray(turn) ? rotation(turn) : turn
    const matrix = new T.Matrix4().compose(new T.Vector3(...pos), q, new T.Vector3(...scale))
    this.repeats.get(id)!.items.push([matrix.premultiply(this.frame), new T.Color(color)])
  }

  ball(pos: Point, size: number | Point, color: string, finish: Finish = 'matte', turn: Point = zero) {
    const scale: Point = typeof size === 'number' ? [size, size, size] : size
    const extent = Math.max(...scale)
    const n = extent < 0.035 ? 8 : extent < 0.051 ? 12 : 20
    this.instance('ball' + n, () => new T.SphereGeometry(1, n, n / 2 + 2), pos, scale, color, finish, turn)
  }

  pole(a: Point, b: Point, radius: number, color: string, finish: Finish = 'matte', taper = 1, faces = 10) {
    const direction = new T.Vector3(...b).sub(new T.Vector3(...a))
    const mid = new T.Vector3(...a).lerp(new T.Vector3(...b), 0.5)
    const scale: Point = [radius, direction.length(), radius]
    const q = new T.Quaternion().setFromUnitVectors(up, direction.normalize())
    this.instance('rod' + faces + '/' + taper, () => new T.CylinderGeometry(taper, 1, 1, faces),
      mid.toArray(), scale, color, finish, q)
  }

  cord(path: Point[], radius: number, color: string, finish: Finish = 'matte') {
    const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)))
    this.put(new T.TubeGeometry(curve, Math.max(12, path.length * 2), radius, 6), zero, color, finish)
  }

  shadow(pos: Point, w: number, d: number, wall = false) {
    this.materials.shade.map ??= paint(128, 128, c => {
      const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      gradient.addColorStop(0, '#000e')
      gradient.addColorStop(0.47, '#0008')
      gradient.addColorStop(1, '#0000')
      c.fillStyle = gradient
      c.fillRect(0, 0, 128, 128)
    })
    this.put(new T.PlaneGeometry(w, d), pos, '#000000', 'shade', wall ? zero : [-Math.PI / 2, 0, 0])
  }

  glow(pos: Point, diameter: number, color = '#ff9a32', strength = 0.65) {
    const center = new T.Vector3(...pos).applyMatrix4(this.frame)
    this.halos.push(...center.toArray(), diameter * 0.9, ...new T.Color(color).toArray(), strength * 0.51)
  }

  finish() {
    // A single knob, finial or tiny run of posts can share the draw call
    // for the room's existing metal, wood or enamel. Instance larger sets.
    for (const [key, { geo, mat, items }] of this.repeats) {
      if (!geo.index || items.length > 8 || items.length * geo.attributes.position.count > 650) continue
      for (const [matrix, color] of items) {
        this.collect(new T.BufferGeometry().copy(geo).applyMatrix4(matrix), this.materials[mat], color)
      }
      this.repeats.delete(key)
      geo.dispose()
    }
    for (const [material, geometries] of this.pieces) {
      const combined = mergeGeometries(geometries)
      pack(combined, material)
      const mesh = new T.Mesh(combined, material)
      mesh.castShadow = mesh.receiveShadow = material instanceof T.MeshStandardMaterial
      this.root.add(mesh)
      for (const g of geometries) g.dispose()
    }
    for (const { geo, mat, items } of this.repeats.values()) {
      const white = new Uint8Array(geo.attributes.position.count * 3).fill(255)
      geo.setAttribute('color', new T.BufferAttribute(white, 3, true))
      pack(geo, this.materials[mat])
      const batch = new T.InstancedMesh(geo, this.materials[mat], items.length)
      items.forEach(([m, c], i) => {
        batch.setMatrixAt(i, m)
        batch.setColorAt(i, c)
      })
      batch.castShadow = batch.receiveShadow = mat !== 'lit'
      this.root.add(batch)
    }
    if (this.halos.length) this.root.add(haloLights(this.halos))
    this.bevels.clear()
    this.pieces.clear()
    this.repeats.clear()
    return this.root
  }
}

// Local falloff around each bulb, before light scatters through the lens.
function haloLights(points: number[]) {
  const data = new T.InstancedInterleavedBuffer(new Float32Array(points), 8, 1)
  const geo = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  geo.setIndex(quad.index)
  geo.setAttribute('position', quad.attributes.position)
  geo.setAttribute('origin', new T.InterleavedBufferAttribute(data, 4, 0))
  geo.setAttribute('tint', new T.InterleavedBufferAttribute(data, 4, 4))
  geo.instanceCount = data.count
  const mat = new T.ShaderMaterial({
    name: 'Light halos',
    uniforms: { seconds: {value: 0}, pulse: {value: new T.Vector4()} },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      uniform float seconds;
      uniform vec4 pulse;
      attribute vec4 origin, tint;
      varying vec2 vPoint;
      varying vec4 vTint;
      void main() {
        vec4 center = modelViewMatrix * vec4(origin.xyz, 1.);
        center.xy += position.xy * origin.w;
        center.z += min(.025, origin.w * .06);
        gl_Position = projectionMatrix * center;
        vPoint = position.xy * 2.;
        vTint = tint;
        float phase = dot(origin.xyz, vec3(35., 71., 17.));
        float shimmer = sin(seconds*1.83 + phase) * sin(seconds*1.01 + phase*.61);
        float welcome = pulse.w * (1. - smoothstep(.08, .56, distance(origin.xyz, pulse.xyz)));
        vTint.a *= 1. + .23 * shimmer + 1.8 * welcome;
      }`,
    fragmentShader: `
      varying vec2 vPoint;
      varying vec4 vTint;
      void main() {
        float falloff = max(0., 1. - length(vPoint));
        gl_FragColor = vec4(vTint.rgb, vTint.a * pow(falloff, 3.5));
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return mesh
}

export function disposeRoom(root: T.Group) {
  const materials = new Set<T.Material>()
  root.traverse(obj => {
    if (obj instanceof T.InstancedMesh) obj.dispose()
    if (obj instanceof T.Mesh || obj instanceof T.Points) {
      obj.geometry.dispose()
      materials.add(obj.material)
    }
  })
  const textures = new Set<T.Texture>()
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof T.Texture) textures.add(value)
    }
    if (material instanceof T.ShaderMaterial) {
      for (const uniform of Object.values(material.uniforms)) {
        if (uniform.value instanceof T.Texture) textures.add(uniform.value)
      }
    }
    material.dispose()
  }
  for (const texture of textures) texture.dispose()
}
