import { MathUtils, Vector3 } from 'three'

export type Point = [number, number, number]
export const mantel: Point = [-1.02, 0, 0]
export const pine: Point = [1.24, 0, 1.26]
export const table: Point = [-0.7, 0, 3.928]
export const bauble: Point = [1.06, 1.51, 1.89]

export const places = {
  room: 'The Collective Christmas',
  hearth: 'Hearth',
  stockings: 'Stockings',
  tree: 'Tree',
  window: 'Window',
  table: 'Table',
  gifts: 'Gifts',
  ornament: 'First snow',
} as const
export type View = keyof typeof places

// Projected hints follow the same subject as the raycast targets, including
// when the camera leans with the mouse or the window changes orientation.
export const anchors = {
  tree: [1.35, 1.46, 1.93],
  hearth: [-1.03, 0.63, 0.74],
  stockings: [-1.39, 1.22, 0.9],
  window: [3.25, 1.83, 0.04],
  table: [-0.68, 0.62, 3.88],
  gifts: [1.24, .322, 2.465],
  ornament: [bauble[0] + 0.097, bauble[1] + 0.076, bauble[2] + 0.048],
} satisfies Record<Exclude<View, 'room'>, Point>
export type Marker = keyof typeof anchors
export const cups = {
  red: [table[0]-.343,.592,table[2]-.275],
  green: [table[0]+.248,.592,table[2]-.306],
  blue: [table[0]+.165,.592,table[2]+.4],
} satisfies Record<string, Point>
export type Mug = keyof typeof cups
export type MarkerNodes = Partial<Record<Marker | Mug, HTMLButtonElement>>

// One unit is a metre, +Y is up, and the window wall is at Z = 0.
// The lens opens on smaller screens to keep the subject in the frame.
export function shot(eye: Point, look: Point, height: number, aperture = 0.002, focus?: number) {
  const position = new Vector3(...eye)
  const target = new Vector3(...look)
  const fov = 2 * MathUtils.radToDeg(Math.atan(height / (2 * position.distanceTo(target))))
  return { position, target, fov, aperture, focus: focus ?? position.distanceTo(target) }
}

export function cameraShot(view: View, aspect: number) {
  const portrait = MathUtils.smoothstep(1.28 - aspect, 0, 0.76)
  const mix = (w: number, t: number) => MathUtils.lerp(w, t, portrait)
  const frame = (height: number, width: number) => Math.max(height, width / aspect)
  switch (view) {
    case 'room':
      return shot(
        [mix(0.26, 3.02), 1.26, mix(5.74, 4.91)],
        [mix(0.14, 0.355), mix(1.27, 1.26), 0.95],
        Math.max(mix(4.06, 5.5), mix(4.34, 2.64) / aspect),
      )
    case 'tree':
      return shot([1.1, 1.46, 3.57], [1.19, 1.58, 1.54], frame(aspect < 1.2 ? 3.21 : 2.58, 1.64), 0.005, 1.72)
    case 'ornament':
      return shot([1.02, 1.54, 2.55], [bauble[0], 1.5, bauble[2]], frame(0.54, 0.41), 0.015, 0.563)
    case 'hearth':
      return shot([-0.94, 0.78, 2.65], [-1.02, 0.73, 0.48], frame(1.895, 1.56))
    case 'stockings':
      return shot([-1.02, 1.31, 2.47], [-1.02, 1.24, 0.8], frame(1.44, 2.19), 0.003, 1.55)
    case 'window':
      return shot([2.64, 1.63, 1.88], [2.32, mix(1.56, 1.54), -0.1], frame(1.98, 1.37), 0.001, 4.5)
    case 'gifts':
      return shot([1.24, .922, 4.16], [1.24, .334, 2.35], frame(1.13, 2.29), .004, 1.895)
    case 'table':
      return shot([-0.39, 1.425, 5.05], [-0.7, 0.53, 3.91], frame(1.33, 1.24), 0.008, 1.35)
  }
}
