import * as T from 'three'
import { sequence } from './workshop'

// An HDR reflection probe for the brass, glazed ceramics and glass. Small
// highlights stay bright after the roughness prefilter blurs them.
export function reflections() {
  const w = 512, h = w / 2
  // Half floats retain the bulb highlights above 1 while halving both
  // the probe's backing store and the initial upload.
  const pixels = new Uint16Array(w * h * 4)
  const rng = sequence(47)
  function rect(x: number, y: number, width: number, height: number, rgb: number[]) {
    const sample = rgb.map(T.DataUtils.toHalfFloat)
    for (let j = y; j < y + height; ++j) {
      for (let i = x; i < x + width; ++i) {
        pixels.set(sample, (j * w + i) * 4)
      }
    }
  }
  rect(0, 0, w, h, [.042, .018, .01, 1])
  for (let i = 8; i < w - 20; i += 32) rect(i, 100, 31, 88, [.07 + rng() * .09, .043, .018, 1])
  // Bounce from the hearth below the horizon. The brighter, shorter
  // tongues of flame break up the long reflection along brass edges.
  for (let i = 0; i < 75; i++) {
    const heat = Math.sin(i * Math.PI / 75)
    rect(28 + i, 75, 1, Math.floor(13 + 35 * heat * rng()), [6 * heat, 1.34 * heat, .11, 1])
  }
  for (let j = 0; j < 2; ++j) {
    for (let i = 0; i < 3; ++i) {
      rect(222 + i * 17, 126 + 25 * j, 15, 23, [1.8 + j, 3.25 + j, 6 + j * 2, 1])
      rect(400 + i * 13, 136 + j * 18, 11, 16, [1.55 + j, .82 + j * .38, .36, 1])
    }
  }
  for (let i = 0; i < 38; i++) {
    const x = 274 + 6 * i
    const y = Math.round(168 + 11 * Math.cos(i * .37))
    rect(x, y, 2, 2, [24, 11, 3.6, 1])
  }
  for (let i = 0; i < 48; ++i) {
    const size = i % 5 ? 2 : 3
    const bright = 13 + rng() * 24
    rect(287 + Math.floor(rng() * 198), 78 + Math.floor(rng() * 80), size, size,
      [bright, bright * .4, bright * .1, 1])
  }
  const texture = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  return texture
}
