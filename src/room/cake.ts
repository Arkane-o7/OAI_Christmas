import * as T from 'three'
import { porcelain } from './cocoa'
import { grain } from './millwork'
import { paint, sequence, tau, Workshop } from './workshop'

const cream = '#fff0cb'
const gold = '#eabb69'
const flat: [number, number, number] = [-tau/4,0,0]

function crumb() {
  const rng = sequence(838)
  const map = paint(512,512,c => {
    c.fillStyle = '#9f5229'
    c.fillRect(0,0,512,512)
    const speck = (r:number, color:string) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(512*rng(),512*rng(),r, r*(.6+.5*rng()),rng()*tau,0,tau)
      c.fill()
    }
    for(let i=0;i<360;i++) speck(3+8*rng(),['#5c2412','#f4b675','#991c0e','#321415'][i%4])
    for(let i=0;i<16500;i++) speck(2*rng(),i%2 ? '#2e0f0a80' : '#ffcd7542')
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(3.7,3.7)
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.002,roughness:.92})
}

function icing() {
  const noise = grain(19)
  const rng = sequence(68)
  const map = paint(256, 256, c => {
    const data = c.createImageData(256, 256)
    for (let i = 0; i < data.data.length; i += 4) {
      const x = i / 4 % 256, y = Math.floor(i / 1024)
      const value = 234 + 11 * noise(x * .047, y * .051) + rng() * 17
      data.data.set([value, value - 10, value - 28, 255], i)
    }
    c.putImageData(data, 0, 0)
  })
  map.repeat.set(3.2, 3.2)
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .001, roughness: .54 })
}

function wedge(from:number, to:number, radius:number, height:number, bevel:number) {
  const path = new T.Shape()
  path.moveTo(0,0)
  path.absarc(0,0,radius,from,to,false)
  path.lineTo(0,0)
  const geometry = new T.ExtrudeGeometry(path,{
    depth:height,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:Math.ceil((to-from)*(bevel > .002 ? 24 : 8)),
  })
  return geometry
}

export function dessert(b: Workshop) {
  b.shadow([0,.494,.012],.726,.704)
  b.put(porcelain([[.14,.494],[.16,.494],[.221,.51],[.229,.519],[.229,.523],[.22,.522],[.163,.506],[0,.506]]),[0,0,0],cream,'glaze')
  for(const r of [.212,.224]) b.put(new T.TorusGeometry(r,.0018,6,64),[0,r>.22?.523:.52,0],gold,'metal',flat)
  b.shadow([.008,.507,-.018],.408,.427)
  const crust = crumb()
  const sugar = icing()
  const flow = grain(921)
  const rng = sequence(134)
  const start = -2.78, end = -1.98
  function portion(a:number, z:number) {
    b.put(wedge(a,z,.145,.088,.002),[0,.51,0],cream,crust,flat)
    // Vary the bottom lip of the icing, keeping the sliced edges clean.
    const top = wedge(a, z, .144, .009, .005)
    const p = top.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i)
      const w = flow(x * 77, y * 77)
      const drip = Math.max(0, w) ** 2 * .029 + .009
        + flow(x * 30, y * 30) * .004
      const outside = T.MathUtils.smoothstep(Math.hypot(x, y), .137, .144)
      const height = T.MathUtils.smoothstep(p.getZ(i), -.005, .005)
      p.setZ(i, p.getZ(i) + outside * (.0013 * w - drip * (1 - height)))
    }
    top.computeVertexNormals()
    b.put(top, [0, .6, 0], cream, sugar, flat)
    // A crown of glistening redcurrants on powdered sugar.
    for(let t=a+.26;t<z-.14;t+=.87 + .21 * rng()) {
      const r = .098 + rng() * .018
      b.at([r*Math.cos(t),.616,-r*Math.sin(t)],[0,t+.49+rng()*.54,0],()=>{
        b.shadow([0,-.001,0],.084,.058)
        for(let i=0;i<3;i++) {
          const x = (i-1)*.017
          const y = .008+rng()*.007
          const z = i===1 ? .011 : -.006
          b.ball([x,y,z],.009 + rng() * .005,i===1?'#990f17':'#cc1a15','glaze')
          b.ball([x,y+.012,z],.0026,'#501109')
        }
        for(let i=0;i<2;i++) {
          b.ball([.006,.005,-.021-i*.008],[.024,.003,.008],i?'#466934':'#274621','matte',[0,.82-i*1.6,.18])
        }
        b.ball([-.019, .003, .009], [.02, .002, .007], '#6c8a3e', 'matte', [.02, .49, -.12])
      })
    }
  }
  b.at([.014,0,-.019],[0,0,0],()=>portion(end,start+tau))
  b.at([-.028,0,.029],[0,-.056,0],()=>portion(start+.046,end-.06))
  for (let i = 0; i < 51; i++) {
    const angle = -1.78 + rng() * 2.13
    const radial = .153 + rng() * .042
    const r = .0008 + rng() ** 2 * .0034
    b.instance('crumb', () => new T.IcosahedronGeometry(1), [radial * Math.sin(angle), .508 +
      Math.max(0, radial - .162) * .26, radial * Math.cos(angle)],
    [r, r * .69, r * 1.44], i % 4 ? '#824321' : cream, 'matte', [rng(), rng(), rng()])
  }
  // A brass dessert fork rests on a folded linen napkin.
  b.at([.336,.496,.052],[0,-.18,0],()=>{
    b.shadow([0,-.003,0],.275,.478)
    const linen = paint(192, 384, c => {
      c.fillStyle = '#f6e9ca'
      c.fillRect(0, 0, 192, 384)
      c.fillStyle = '#913629'
      for (const x of [8, 178]) c.fillRect(x, 0, 6, 384)
      for (const x of [19, 171]) c.fillRect(x, 0, 2, 384)
      c.fillStyle = '#7b583627'
      for (let i = 0; i < 384; i += 3) {
        c.fillRect(i, 0, 1, 384)
        c.fillRect(0, i, 192, 1)
      }
    })
    const napkin = new T.MeshStandardMaterial({ map: linen, bumpMap: linen, bumpScale: .0006 })
    b.box([0,.002,0],[.167,.009,.359],'#b19b77',.004)
    b.box([.004,.007,0],[.163,.004,.356],'#eee0bd',.002)
    const cloth = new T.PlaneGeometry(.166, .358, 19, 24)
    const p = cloth.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i)
      p.setZ(i, Math.abs(x) ** 2 * (.52 + .39 * Math.sin(x * 107 + y * 22)))
    }
    cloth.computeVertexNormals()
    b.put(cloth, [0,.009,0], '', napkin, flat)
    b.shadow([0,.012,0],.108,.364)
    b.box([0,.016,.056],[.017,.009,.171],gold,.004,'metal')
    b.ball([0,.016,.12], [.014,.005,.041], gold, 'metal')
    b.ball([0,.017,-.042], [.012,.006,.027], gold, 'metal')
    b.ball([0,.017,-.064], [.025,.005,.023], gold, 'metal')
    for (let i=0;i<4;i++) {
      const x = (i-1.5)*.014
      b.pole([x*.81,.017,-.069],[x,.029,-.139],.0036,gold,'metal',.38)
    }
  })
}
