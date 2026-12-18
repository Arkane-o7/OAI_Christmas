import * as T from 'three'
import { paint, sequence, tau, Workshop } from './workshop'

const wool = '#fff4d9'
const pine = '#164c42'
const red = '#921630'
const deer = [
  '           #  #  ',
  '          # # # #',
  '           ## ## ',
  '            ###  ',
  '           ##### ',
  '           ######',
  ' #        ###    ',
  '  ###########    ',
  '   #########     ',
  '   ########      ',
  '   ##    ##      ',
  '  # #    # #     ',
  '  # #    # #     ',
]
const flake = [
  '    #    ',
  ' # ### # ',
  '  # # #  ',
  ' # ### # ',
  '#########',
  ' # ### # ',
  '  # # #  ',
  ' # ### # ',
  '    #    ',
]

function stitch(c: CanvasRenderingContext2D, motif: string[], x: number, y: number, step: number) {
  c.fillStyle = wool
  motif.forEach((row, j) => {
    for (let i = 0; i < row.length; ++i) {
      if (row[i] === '#') c.fillRect(x + step * i, y + step * j, step + 0.5, step + 0.5)
    }
  })
}

// A small tile of alternating strands gives the cloth a directional nap.
// It is used both for the flecks in the dyed yarn and the surface relief.
function knitted(w: number, h: number, pattern: (c: CanvasRenderingContext2D) => void) {
  const rng = sequence(25)
  const tile = paint(128, 128, c => {
    c.fillStyle = '#383838'
    c.fillRect(0, 0, 128, 128)
    for (let y = -8; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        for (const side of [-1, 1]) {
          const col = 110 + rng() * 96
          c.fillStyle = 'rgb(' + [col, col, col] + ')'
          c.beginPath()
          c.ellipse(x + 4 + side * 2, y + 4, 2, 4.92, side * 0.41, 0, tau)
          c.fill()
          c.fillStyle = '#ffffff50'
          c.beginPath()
          c.ellipse(x + 3 + side * 2, y + 3.5, 0.65, 3.42, side * 0.41, 0, tau)
          c.fill()
        }
      }
    }
    for (let i = 0; i < 4800; i++) {
      c.fillStyle = rng() < 0.5 ? '#ffffff63' : '#00000065'
      c.fillRect(rng() * 128, rng() * 128, 1, 1)
    }
  })
  const map = paint(w, h, c => {
    pattern(c)
    c.globalCompositeOperation = 'soft-light'
    c.globalAlpha = 0.77
    c.fillStyle = c.createPattern(tile.image, 'repeat')!
    c.fillRect(0, 0, w, h)
  })
  tile.colorSpace = T.NoColorSpace
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.repeat.set(w / 128, h / 128)
  return { map, bumpMap: tile, bumpScale: 0.0017, roughness: 1 }
}

// Knotted bundles share an alpha-cut thread texture rather than hundreds of
// cylinders. The attachment edge of the fringe follows the sag of the cloth.
function fringe(seed: number) {
  const rng = sequence(seed)
  const map = paint(1024, 64, c => {
    c.lineCap = 'round'
    for (let j = 0; j < 48; ++j) {
      const x = 1024 * (j + 0.5) / 48
      const length = 43 + 9 * rng()
      const drift = (rng() - 0.5) * 13
      for (let i = -6; i <= 6; i++) {
        c.strokeStyle = ['#e4be92', '#ffecd1', '#ffdaac', '#b79061'][Math.floor(4 * rng())]
        c.lineWidth = 1.4 + rng()
        c.beginPath()
        c.moveTo(x + i, 0)
        c.quadraticCurveTo(x + i * 0.42 + drift, 13, x + i * 1.54 + drift, length + rng() * 11)
        c.stroke()
      }
      c.strokeStyle = '#d4a770'
      c.lineWidth = 3.8
      c.beginPath()
      c.moveTo(x - 5, 8)
      c.lineTo(x + 6, 10)
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide, alphaTest: 0.33, alphaToCoverage: true })
}

// Chart the lettering onto the same rows as the background knit. The
// cream loops have a slightly raised edge where the yarn changes colour.
function lettering(c: CanvasRenderingContext2D) {
  const ink = document.createElement('canvas')
  ink.width = 1536
  ink.height = 896
  const brush = ink.getContext('2d')!
  brush.textAlign = 'center'
  brush.font = '600 119px "Source Sans 3", sans-serif'
  const heading = 'THE COLLECTIVE'
  const widths = [...heading].map(char => brush.measureText(char).width + 21)
  let left = (1536-widths.reduce((a,b)=>a+b,0))/2
  for (let i=0; i<heading.length; i++) {
    brush.fillText(heading[i], left+widths[i]*.5, 367)
    left += widths[i]
  }
  brush.font = '600 277px Lora, serif'
  brush.lineWidth = 6
  brush.strokeText('Christmas', 768, 627, 1332)
  brush.fillText('Christmas', 768, 627, 1332)
  const grid = brush.getImageData(0,0,1536,896).data
  const yarn = sequence(272)
  for (let y=240;y<664;y+=8) {
    for (let x=48;x<1488;x+=8) {
      const i = ((y+4)*1536+x+4)*4+3
      if (grid[i]<105) continue
      if (grid[i+8*1536*4]<105) {
        c.fillStyle = '#5b0e1c'
        c.fillRect(x,y+5,8,9)
      }
      c.fillStyle = yarn()>.6 ? '#ffebc7' : '#fff5e0'
      c.fillRect(x,y,8,7.7)
      for (const s of [-1,1]) {
        c.beginPath()
        c.ellipse(x+4+s*2,y+4,2.12,5.46,s*.45,0,tau)
        c.fill()
      }
    }
  }
}

function tapestry(c: CanvasRenderingContext2D) {
  c.fillStyle = red
  c.fillRect(0, 0, 1536, 896)
  for (const y of [0, 764]) {
    c.fillStyle = pine
    c.fillRect(0, y, 1536, 132)
    c.fillStyle = wool
    for (const i of [8, 116]) c.fillRect(0, y + i, 1536, 8)
    for (let i = 0; i < 6; i++) {
      const x = 256 * i
      c.save()
      c.translate(x + (i % 2 ? 224 : 32), y + 26)
      c.scale(i % 2 ? -1 : 1, 1)
      stitch(c, deer, 0, 0, 6)
      c.restore()
      stitch(c, flake, x + (i % 2 ? 36 : 166), y + 39, 6)
    }
  }
  for (const y of [132, 724]) {
    c.fillStyle = pine
    c.fillRect(0, y, 1536, 40)
    for (let i = 0; i < 384; ++i) {
      c.fillStyle = '#a4d5bc'
      c.fillRect(i * 4, y + 5 + Math.abs(i % 16 - 8) * 3, 4, 6)
      if (i % 16 === 0) {
        c.fillStyle = '#db2041'
        c.fillRect(i * 4 - 6, y + 3, 16, 8)
      }
    }
  }
  c.fillStyle = '#ffdea4'
  for (let i = 0; i < 48; i++) {
    for (const y of [184, 704]) c.fillRect(32 * i + 6, y, 16, 8)
  }
  for (const x of [104, 1360]) stitch(c, flake, x, 288, 8)
  lettering(c)
  const shade = c.createLinearGradient(0, 0, 0, 896)
  shade.addColorStop(0,'#31141145')
  shade.addColorStop(.25,'#39171500')
  shade.addColorStop(.88,'#421b0700')
  shade.addColorStop(1,'#521b2442')
  c.fillStyle = shade
  c.fillRect(0,0,1536,896)
}

function drape(isFringe: boolean) {
  const cloth = new T.PlaneGeometry(1.78, 1, 96, isFringe ? 2 : 18)
  const { position, uv } = cloth.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const t = isFringe ? 0 : uv.getY(i)
    const drop = isFringe ? 0.09 * (1 - uv.getY(i)) - 0.006 : 0
    const pleat = Math.cos(tau * x / 0.208) * Math.pow(t, 6)
    const y = 1.691 + 1.043 * t + 0.039 * x * x + 0.007 * pleat + 0.006 * Math.sin(10 * x) * (1 - t)
    const z = (0.021 + 0.017 * x * x) * Math.sin(16 * x + 1.6 * t) +
      0.011 * Math.cos(27 * x - 2.1 * t) + 0.006 * Math.sin(34 * x + 4 * t)
    position.setXYZ(i, x, y - drop, 0.268 + z * (1 - 0.69 * t ** 8) - 0.007 * pleat)
  }
  cloth.computeVertexNormals()
  return cloth
}

export function hanging(b: Workshop, time: T.IUniform<number>) {
  const weave = knitted(1536, 896, tapestry)
  const material = new T.MeshStandardMaterial({
    ...weave, emissiveMap: weave.map, emissive: '#f0dacb', emissiveIntensity: 0.125, side: T.DoubleSide,
  })
  // The upper hem stays fixed to the rail. The two materials share the
  // same wave so that the tassels follow the heavier cloth above them.
  const tassels = fringe(1)
  for (const fabric of [material, tassels]) {
    fabric.onBeforeCompile = shader => {
      shader.uniforms.clothTime = time
      shader.vertexShader = 'uniform float clothTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', `
          #include <begin_vertex>
          float freedom = 1. - smoothstep(1.56, 2.68, position.y);
          float ripple = sin(4.8 * position.x + 1.18 * clothTime)
                       + .47 * sin(10. * position.x - 1.65 * clothTime + position.y);
          transformed.z += freedom * (.022 + .021 * ripple);
          transformed.y += freedom * .004 * ripple;
          transformed.x += freedom * .006 * sin(.78 * clothTime);
        `)
    }
  }
  b.put(drape(false), [0, 0, 0], wool, material)
  b.put(drape(true), [0, 0, 0], wool, tassels)
  b.shadow([0, 2.18, 0.202], 2.52, 1.66, true)
  b.pole([-1.02, 2.802, 0.24], [1.02, 2.802, 0.24], 0.023, '#b68748', 'metal')
  for (const x of [-1.024, 1.024]) b.ball([x, 2.802, 0.24], 0.043, '#edb660', 'metal')
  const tabs = new T.MeshStandardMaterial({
    color: '#e4c094', side: T.DoubleSide, emissive: '#683f20', roughness: 1,
  })
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.208
    const hem = 2.737 + 0.039 * x * x
    const path = [[hem, 0.211], [2.802, 0.21], [2.824, 0.219], [2.833, 0.241],
      [2.825, 0.264], [2.802, 0.272], [hem + 0.01, 0.283], [hem - 0.009, 0.284]]
    const tab = new T.PlaneGeometry(0.059, 0.1, 2, path.length - 1)
    const pos = tab.attributes.position
    for (let j = 0; j < pos.count; ++j) {
      const [y, z] = path[Math.floor(j / 3)]
      pos.setXYZ(j, pos.getX(j), y, z + (j % 3 === 1 ? 0.004 : 0))
    }
    tab.computeVertexNormals()
    b.put(tab, [x, 0, 0], wool, tabs)
  }
}

export function rug(b: Workshop) {
  const weave = knitted(1024, 700, c => {
    c.fillStyle = '#7c1a29'
    c.fillRect(0, 0, 1024, 700)
    for (const inset of [10, 18, 38, 62, 74, 202, 208, 265]) {
      c.strokeStyle = inset === 38 ? '#225046' : inset === 18 || inset === 62 ? '#e9b579' : '#c3724c'
      c.lineWidth = inset === 38 ? 40 : 4
      c.strokeRect(inset, inset, 1024 - inset * 2, 700 - inset * 2)
    }
    for (let i = 0; i < 25; i++) {
      for (const y of [27, 646]) stitch(c, flake, 19 + i * 40, y, 3)
    }
    for (let i = 0; i < 14; i++) {
      for (const x of [27, 970]) stitch(c, flake, x, 77 + i * 40, 3)
    }
    for (let i = 0; i < 5; i++) {
      for (const y of [100, 520]) stitch(c, deer, 115 + i * 170, y, 6)
    }
    c.fillStyle = '#d8935b'
    for (let i = 0; i < 45; i++) {
      for (const y of [86, 188, 508, 607]) c.fillRect(88 + 19 * i, y, 9, 3)
    }
  })
  b.put(new T.PlaneGeometry(3.7, 2.53), [-0.22, 0.008, 2.96], wool,
    new T.MeshStandardMaterial(weave), [-tau / 4, 0, 0])
  const tassels = fringe(314)
  tassels.map!.wrapS = T.RepeatWrapping
  tassels.map!.repeat.x = 2
  for (const side of [1, -1]) {
    const z = 2.96 + side * 1.265
    b.put(new T.PlaneGeometry(3.7, 0.115), [-0.22, 0.006, z + side * 0.052], wool,
      tassels, [-tau / 4, 0, side < 0 ? Math.PI : 0])
    b.pole([-2.07, 0.008, z], [1.63, 0.008, z], 0.005, '#8c2935')
  }
}
