import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const vertexShader = `
  varying vec2 coords;
  void main() {
    coords = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`

// Diffuse the brightest areas across progressively smaller buffers. Keeping
// this in linear light lets the fire light the air without lifting the blacks.
const scatter = `
  varying vec2 coords;
  uniform sampler2D source;
  uniform vec2 stepSize;
  uniform bool extract;

  void main() {
    vec2 d = stepSize;
    vec3 s = texture2D(source, coords - d).rgb + texture2D(source, coords + d).rgb
         + texture2D(source, coords + vec2(d.x,-d.y)).rgb
         + texture2D(source, coords + vec2(-d.x,d.y)).rgb;
    s *= .25;
    if (extract) {
      float luminance = max(s.r,max(s.g,s.b));
      s = min(vec3(5.), s * smoothstep(.28,1.2,luminance));
    }
    gl_FragColor = vec4(s, 1.);
  }
`

const finish = `
  #include <tonemapping_pars_fragment>
  varying vec2 coords;
  uniform sampler2D source, nearGlow, wideGlow, depth;
  uniform vec2 px, clip;
  uniform float focus, aperture, fade;
  uniform bool economize;

  float distanceAt(vec2 point) {
    float z = texture2D(depth, point).x;
    return clip.x * clip.y / mix(clip.y, clip.x, z);
  }

  float grain(vec2 p) {
    return fract(52.982 * fract(dot(p, vec2(.06711056, .00583715))));
  }

  void main() {
    float z = distanceAt(coords);
    float noise = grain(gl_FragCoord.xy);
    vec2 v = vec2(cos(noise*3.14159),sin(noise*3.14159));
    mat2 rotate = mat2(-.73737,.67549,-.67549,-.73737);
    float occlusion = 0.;
    float range = min(.42, .155 * z);
    float radius = clamp(.064/z,.008,.035);
    vec2 scale = vec2(px.x/px.y,1.);
    int pairs = economize ? 2 : 4;
    for(int i = 0; i < pairs; ++i) {
      float r = (float(i)+1.)/float(pairs);
      vec2 delta = scale * v * radius * r;
      // Opposite samples cancel the slope of uninterrupted flat surfaces.
      vec2 edges = (z - vec2(distanceAt(coords+delta),distanceAt(coords-delta))) / range;
      vec2 weights = 1.-smoothstep(vec2(.28),vec2(1.2),abs(edges));
      vec2 bend = clamp(edges/(.02+.42*r),-1.,1.);
      occlusion += max(0.,dot(bend,weights)-.06);
      v = rotate * v;
    }
    vec3 base = texture2D(source,coords).rgb;
    // Keep the relief and the hanging tag in focus together.
    float tolerance = focus < .65 ? .16 : .0;
    float blur = min(.012, aperture * max(0., abs(1.-focus/z)-tolerance));
    if(blur > px.y * .65) {
      vec3 sum = base;
      float weight = 1.;
      int samples = economize ? 8 : 14;
      for (int i = 0; i < samples; ++i) {
        vec2 point = coords + v * scale * blur * sqrt((float(i)+.5)/float(samples));
        float diff = abs(distanceAt(point)-z)/z;
        float w = 1.-smoothstep(.08,.34,diff);
        sum += texture2D(source, point).rgb * w;
        weight += w;
        v = rotate*v;
      }
      base = sum/weight;
    }
    base *= 1. - min(.62, occlusion * (.51 / float(pairs)));
    base += texture2D(nearGlow,coords).rgb * .056 + texture2D(wideGlow,coords).rgb * .093;
    if(focus < .65) base *= 1. - .47 * smoothstep(.73,1.1,z);
    // Keep the blue of the street in the shadows and a warmer shoulder on
    // the inside of the room. Slight dithering avoids bands in the firelight.
    vec3 color = ACESFilmicToneMapping(max(base,vec3(0.)));
    float luma = dot(color,vec3(.2126,.7152,.0722));
    color = mix(vec3(luma),color,.885);
    color += vec3(.0014,.0027,.0041) * (1.-smoothstep(0.,.18,luma));
    gl_FragColor = sRGBTransferOETF(vec4(mix(color, vec3(.012, .005, .004), fade),1.));
    gl_FragColor.rgb += (noise-.5)*.014;
  }
`

// At lower resolution run the expensive depth reads on the smaller image.
// Resample the finished, display-encoded frame with a slight edge lift to
// preserve the contrast of the thread, fir needles and gilded lettering.
const enlarge = `
  varying vec2 coords;
  uniform sampler2D source;
  uniform vec2 px;
  void main() {
    vec3 center = texture2D(source, coords).rgb;
    vec2 dx = vec2(px.x, 0.), dy = vec2(0., px.y);
    vec3 ring = texture2D(source, coords+dx).rgb + texture2D(source, coords-dx).rgb
              + texture2D(source, coords+dy).rgb + texture2D(source, coords-dy).rgb;
    gl_FragColor = vec4(center + clamp(.056 * (4. * center - ring), -.035, .035), 1.);
  }
`

// Assess sustained frame pressure only at rest. Discard shader compilation,
// tab resumes and camera cuts. Recovery is intentionally much slower.
function frameBudget() {
  let level = 0, frames = 0, seconds = 0, fast = 0
  return (dt: number, moving: boolean, paused: boolean, lowPower: boolean) => {
    if (paused || moving || lowPower || document.hidden || dt <= 0) {
      frames = seconds = fast = 0
    } else {
      frames++
      // A single long frame must not trigger a downshift, even though a
      // genuinely slow GPU may need more than 200ms for every frame.
      seconds += Math.min(dt, .14)
      if (seconds >= .66) {
        const fps = frames / seconds
        fast = fps >= 53 ? fast + 1 : 0
        if (fps < (level ? 26 : 34)) level = Math.min(2, level + 1)
        if (fast >= 8) {
          level = Math.max(0, level - 1)
          fast = 0
        }
        frames = seconds = 0
      }
    }
    return lowPower ? 2 : paused ? 0 : level
  }
}

const settledPixels = [1800000, 870000, 500000]
const movingPixels = [740000, 580000, 390000]

function makeLens(renderer: T.WebGLRenderer) {
  const quality = frameBudget()
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const target = new T.WebGLRenderTarget(1, 1, {
    type, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const pyramid = [2,4,8,16,32].map(() => new T.WebGLRenderTarget(1, 1, {type, depthBuffer:false}))
  const scatterMaterial = new T.ShaderMaterial({
    uniforms: {
      source: { value: target.texture }, stepSize: { value: new T.Vector2() }, extract: { value: true },
    },
    vertexShader, fragmentShader: scatter, toneMapped: false, depthTest: false, depthWrite: false,
  })
  const composite = new T.ShaderMaterial({
    uniforms: {
      source: { value: target.texture }, depth: { value: target.depthTexture },
      nearGlow: { value: pyramid[2].texture }, wideGlow: { value: pyramid[4].texture },
      px: { value: new T.Vector2() }, clip: { value: new T.Vector2() },
      focus: { value: 4 }, aperture: { value: 0 }, fade: { value: 0 },
      toneMappingExposure: { value: renderer.toneMappingExposure }, economize: { value: false },
    },
    vertexShader, fragmentShader: finish, toneMapped: false, depthTest: false, depthWrite: false,
  })
  const display = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const upscale = new T.ShaderMaterial({
    uniforms: { source: { value: display.texture }, px: composite.uniforms.px },
    vertexShader, fragmentShader: enlarge, toneMapped: false, depthTest: false, depthWrite: false,
  })
  const quad = new FullScreenQuad(scatterMaterial)
  const size = new T.Vector2()
  return {
    draw(scene: T.Scene, lens: T.PerspectiveCamera, dt: number, paused: boolean, lowPower: boolean) {
      renderer.getDrawingBufferSize(size)
      const moving = lens.userData.travelling
      const level = quality(dt, moving, paused, lowPower)
      const limit = (moving ? movingPixels : settledPixels)[level]
      const scale = Math.min(1, Math.sqrt(limit / (size.x * size.y)))
      const enlargeFrame = scale < .89
      composite.uniforms.economize.value = level === 2 || moving
      size.multiplyScalar(scale).floor().clampScalar(1, Infinity)
      target.setSize(size.x, size.y)
      renderer.setRenderTarget(target)
      renderer.render(scene, lens)
      quad.material = scatterMaterial
      let input = target
      for (const output of pyramid) {
        output.setSize(Math.max(1, input.width >> 1), Math.max(1, input.height >> 1))
        const u = scatterMaterial.uniforms
        u.source.value = input.texture
        u.extract.value = input === target
        u.stepSize.value.set(0.72/input.width, 0.72/input.height)
        renderer.setRenderTarget(output)
        quad.render(renderer)
        input = output
      }
      composite.uniforms.px.value.set(1/size.x, 1/size.y)
      composite.uniforms.clip.value.set(lens.near,lens.far)
      composite.uniforms.focus.value = lens.focus
      composite.uniforms.aperture.value = lens.userData.aperture ?? 0
      composite.uniforms.fade.value = lens.userData.fade ?? 0
      quad.material = composite
      if (enlargeFrame) display.setSize(size.x, size.y)
      renderer.setRenderTarget(enlargeFrame ? display : null)
      quad.render(renderer)
      if (enlargeFrame) {
        renderer.setRenderTarget(null)
        quad.material = upscale
        quad.render(renderer)
      }
    },
    dispose() {
      for (const buffer of [target,display,...pyramid]) buffer.dispose()
      quad.dispose()
      scatterMaterial.dispose()
      composite.dispose()
      upscale.dispose()
    },
  }
}

export function Lens({ lowPower = false }: { lowPower?: boolean }) {
  const renderer = useThree(state => state.gl)
  const invalidate = useThree(state => state.invalidate)
  const lens = useMemo(() => makeLens(renderer), [renderer])
  useEffect(() => { invalidate() }, [lowPower, invalidate])
  useEffect(() => () => lens.dispose(), [lens])
  useFrame(({ scene, camera, frameloop }, dt) =>
    lens.draw(scene, camera as T.PerspectiveCamera, dt, frameloop === 'demand', lowPower), 1)
  return null
}
