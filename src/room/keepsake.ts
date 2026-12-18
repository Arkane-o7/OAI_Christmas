import * as T from 'three'
import { invalidate } from '@react-three/fiber'
import { bauble, type Point } from '../views'
import type { Member } from '../collection'
import { drawMotif } from '../motif'
import { paint, sequence, tau, Workshop } from './workshop'
import { inlay, porcelain, readArt } from './inlay'

const gold = '#e8b863'
const ivory = '#fff2d1'
const origin: Point = [0, 0, 0]

// Ball ornaments are silvered on the inside, with a layer of colored
// lacquer outside. Darken the edges and scatter flecks under the glaze.
export function lacquer(c: CanvasRenderingContext2D, color: string) {
  const enamel = new T.Color(color)
  const shade = enamel.clone().multiplyScalar(.28).getStyle()
  const depth = c.createLinearGradient(0, 0, 0, 512)
  depth.addColorStop(0, shade)
  depth.addColorStop(.38, color)
  depth.addColorStop(.56, color)
  depth.addColorStop(1, shade)
  c.fillStyle = depth
  c.fillRect(0, 0, 1024, 512)
  const random = sequence(109)
  c.save()
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = i % 2 ? '#fff3c7' : '#1d0f0c'
    c.globalAlpha = random() ** 3 * .28
    c.fillRect(random() * 1024, random() * 512, 1, 1)
  }
  c.restore()
}

// One reusable inspection model. Only the enamel and the engraved plaque
// change between selections. Keep the thread still while the globe turns.
export function makeKeepsake(room: Workshop) {
  const surface = paint(1024, 512, () => {})
  const tag = paint(768, 192, () => {})
  const body = new Workshop()
  const enamel = new T.MeshPhysicalMaterial({
    map: surface, bumpMap: surface, bumpScale: .00057, roughness: .175, metalness: .37,
    clearcoat: .88, clearcoatRoughness: .12,
  })
  body.put(new T.SphereGeometry(.127, 64, 42), origin, '', enamel)
  body.pole([0,.119,0],[0,.145,0],.034,gold,'metal',.83,32)
  body.pole([0,.143,0],[0,.148,0],.031,gold,'metal',1,32)
  for (let k = 0; k < 24; k++) {
    const a = k * tau / 24
    body.pole([.034 * Math.sin(a), .12, .034 * Math.cos(a)],
      [.028 * Math.sin(a),.145,.028 * Math.cos(a)], .0027, gold, 'metal', 1, 5)
  }
  for (const sign of [-1,1]) {
    for (const y of [.082,.089]) {
      body.put(new T.TorusGeometry(Math.sqrt(.127 ** 2 - y ** 2), .0016, 6, 64),
        [0,y * sign,0],gold,'metal',[tau/4,0,0])
    }
    for (let i = 0; i < 36; i++) {
      const a = i * tau / 36
      body.ball([.1032 * Math.sin(a), .074 * sign, .1032 * Math.cos(a)], i%2 ? .0015 : .0025, gold, 'metal')
    }
  }

  const pendant = new Workshop()
  pendant.put(new T.TorusGeometry(.016,.0024,7,22),[0,.157,0],gold,'metal')
  pendant.pole([0,.168,0],[0,.68,0],.0016,gold,'metal')
  pendant.pole([0,-.124,0],[0,-.137,0],.007,gold,'metal')
  pendant.put(new T.TorusGeometry(.012,.002,6,18),[0,-.146,0],gold,'metal')
  pendant.box([0,-.184,0],[.22,.058,.009],gold,.004,'metal')
  pendant.put(new T.PlaneGeometry(.214,.052),[0,-.184,.005],ivory,
    new T.MeshStandardMaterial({ map: tag, emissiveMap: tag, emissive: '#fff0ca', emissiveIntensity: .41, roughness: .57 }))
  for (const side of [-1,1]) pendant.ball([.098 * side,-.184,.005],.0032,gold,'metal')
  const group = pendant.finish()
  const globe = body.finish()
  // A convex porcelain insert and a polished brass bezel rotate with the
  // globe. The image is decoded on inspection only, never at room startup.
  const portrait = paint(256, 256, () => {})
  const insert = new Workshop()
  insert.put(inlay(.127, true), origin, '', porcelain(portrait))
  const bezel = .0692
  insert.put(new T.TorusGeometry(bezel, .002, 8, 64),
    [0, 0, Math.sqrt(.127 ** 2 - bezel ** 2) + .0009], gold, 'metal')
  const face = insert.finish()
  face.visible = false
  globe.add(face)
  group.add(globe)
  group.rotation.y = -.06
  group.position.set(...bauble)
  room.root.add(group)
  group.visible = false
  let loading: AbortController | undefined
  let current: Member | undefined
  portrait.addEventListener('dispose', () => loading?.abort())
  function setArt(member: Member) {
    if (face.visible && current?.art === member.art && current?.color === member.color) return
    loading?.abort()
    face.visible = false
    if (!member.art) return
    loading = new AbortController()
    const { signal } = loading
    void readArt(member.art, signal).then(image => {
      if (!image || signal.aborted) return
      const c = portrait.image.getContext('2d')!
      c.fillStyle = member.color
      c.fillRect(0, 0, 256, 256)
      c.drawImage(image, 0, 0, 256, 256)
      portrait.needsUpdate = true
      current = member
      face.visible = true
      invalidate()
    })
  }
  function decorate(member: Member) {
    setArt(member)
    const c = surface.image.getContext('2d')!
    lacquer(c, member.color)
    for (const x of [256,768]) {
      // The front faces +Z at U=.25. Turn the ball to see the monogram.
      for (let i = 0; i < 36; i++) {
        const a = i * tau / 36
        c.fillStyle = i%3 ? '#f7ce79' : ivory
        c.beginPath()
        c.arc(x + 81 * Math.sin(a), 256 + 81 * Math.cos(a), i%3 ? 1.3 : 2.6, 0, tau)
        c.fill()
      }
      if (x === 256) {
        drawMotif(c, member.motif, x, 256, 62, ivory)
      } else {
        c.fillStyle = ivory
        c.font = '600 133px "Lora", serif'
        c.textAlign = 'center'
        const initial = typeof Intl.Segmenter === 'function'
          ? new Intl.Segmenter().segment(member.name).containing(0)?.segment
          : Array.from(member.name)[0]
        c.fillText(initial ?? '',x,298,109)
      }
    }
    const t = tag.image.getContext('2d')!
    const brass = t.createLinearGradient(0, 0, 0, 192)
    brass.addColorStop(0,'#994a20')
    brass.addColorStop(.3,'#64290f')
    brass.addColorStop(1,'#45180e')
    t.fillStyle = brass
    t.fillRect(0,0,768,192)
    t.strokeStyle = '#ecbc6d'
    t.lineWidth = 3
    t.strokeRect(9,9,750,174)
    t.fillStyle = ivory
    t.font = '600 136px "Source Sans 3", sans-serif'
    t.textAlign = 'center'
    t.fillText(member.name,384,132,605)
    tag.needsUpdate = surface.needsUpdate = true
  }
  return { group, globe, decorate }
}
