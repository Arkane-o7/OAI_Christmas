import * as T from 'three'
import { paint, sequence, tau, Workshop } from './workshop'

const gold = '#efbc6b'
const ivory = '#fff2d2'
const flat: [number, number, number] = [-tau / 4, 0, 0]

export function porcelain(points: [number, number][]) {
  return new T.LatheGeometry(points.map(([x,y]) => new T.Vector2(x,y)), 48)
}

function mug(color: string) {
  // Painted six-point stars between the two gilt lines around each cup.
  const rng = sequence(176)
  const map = paint(1024, 256, c => {
    c.fillStyle = color
    c.fillRect(0,0,1024,256)
    c.fillStyle = ivory
    c.strokeStyle = ivory
    c.lineWidth = 4
    c.lineCap = 'round'
    for (let i = 0; i < 6; i++) {
      c.save()
      c.translate((i + .5) * 1024 / 6, 123)
      for (let j = 0; j < 6; j++) {
        c.rotate(tau / 6)
        c.beginPath()
        c.moveTo(0,0)
        c.lineTo(0,53)
        c.moveTo(-13,48)
        c.lineTo(0,32)
        c.lineTo(13,48)
        c.moveTo(-10,19)
        c.lineTo(0,10)
        c.lineTo(10,19)
        c.stroke()
        c.beginPath()
        c.arc(0,60,4,0,tau)
        c.fill()
      }
      c.restore()
      c.save()
      c.translate((i + 1) * 1024 / 6, 123)
      c.rotate(tau / 8)
      c.fillRect(-5, -5, 10, 10)
      c.restore()
    }
    // The glaze pools darker at the foot, with tiny mineral inclusions
    // still visible through the fired surface.
    const wash = c.createLinearGradient(0, 0, 0, 256)
    wash.addColorStop(0, '#e4c89a44')
    wash.addColorStop(.13, '#e4c89a05')
    wash.addColorStop(.67, '#3b0b0000')
    wash.addColorStop(1, '#1b0c00a5')
    c.fillStyle = wash
    c.fillRect(0, 0, 1024, 256)
    for (let i = 0; i < 4300; i++) {
      c.fillStyle = i % 4 ? '#1d0c0438' : '#ffedcf42'
      c.fillRect(rng() * 1024, rng() * 256, .5 + rng() * 2, 1 + rng() * 1.5)
    }
  })
  const shell = porcelain([[.042,.009],[.053,.009],[.054,.014],[.063,.018],[.068,.025],
    [.07,.034],[.072,.064],[.0725,.109],[.072,.128],[.075,.149],[.074,.154]])
  const { uv, position } = shell.attributes
  for (let i=0;i<uv.count;i++) uv.setY(i,(position.getY(i)-.009)/.145)
  return { shell, glaze: new T.MeshStandardMaterial({map,roughness:.205,bumpMap:map,bumpScale:.00022}) }
}

function chocolate() {
  const random = sequence(2401)
  const map = paint(256,256,c => {
    const crema = c.createRadialGradient(128,128,5,128,128,128)
    crema.addColorStop(0,'#4a1d0c')
    crema.addColorStop(.89,'#713112')
    crema.addColorStop(.98,'#d89454')
    crema.addColorStop(1,'#532214')
    c.fillStyle = crema
    c.fillRect(0,0,256,256)
    for (let i=0;i<620;i++) {
      const a = random()*tau, r = 120 - Math.pow(random(),5)*92
      c.beginPath()
      c.arc(128+r*Math.cos(a), 128+r*Math.sin(a), .4 + random()*2.3, 0,tau)
      c.fillStyle = '#ffca8e90'
      c.fill()
      c.strokeStyle = '#502313'
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({map,roughness:.21})
}

function steam(time: {value:number}) {
  return new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, uniforms:{time},
    vertexShader:`
      varying vec2 vUv;
      varying float phase;
      void main(){
        phase = position.z * 7. + position.x * 2.;
        vUv = uv;
        // Face the wisps toward the viewer even when looking across the
        // table from the opposite chair. Their bases stay on the drinks.
        vec4 view = modelViewMatrix * vec4(position,1.);
        view.x += (uv.x - .5) * .208;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader:`
      uniform float time;
      varying vec2 vUv;
      varying float phase;
      void main() {
        float y = vUv.y;
        float s = 8. * y - time * 1.6 + phase;
        float trail = vUv.x - .5 + sin(s) * (.025 + y * .126) + y * .086 * cos(s*.46 + phase);
        float t = .0;
        for(int i = 0; i < 3; ++i) {
          float a = float(i) * 2.1;
          float x = (trail - .13 * sin(1.66*s+a) - .038 * cos(3.*s+a)) / (.034+.12*y);
          t += exp(-x*x) * (.6+.38*cos(s+a));
        }
        gl_FragColor = vec4(1.,.88,.7, .118*t*smoothstep(.0,.18,y)*(1.-y)*(1.-y));
      }`,
  })
}

export function drinks(b: Workshop, time: {value:number}) {
  const mist = steam(time)
  const cocoa = chocolate()
  const random = sequence(115)
  function cup(x: number, z: number, turn: number, color: string) {
    b.at([x, 0.492, z], [0, turn, 0], () => {
      b.shadow([0,.001,0],.31,.31)
      b.pole([0,.001,0],[0,.009,0],.103,'#974423','matte',1,32)
      b.pole([0,.006,0],[0,.008,0],.104,gold,'metal',1,32)
      b.shadow([0,.0092,0],.19,.19)
      const { shell, glaze } = mug(color)
      b.put(shell,[0,0,0], color, glaze)
      b.put(porcelain([[.074,.153],[.073,.155],[.068,.155],[.066,.152],[.063,.119]]),[0,0,0],ivory,'glaze')
      for(const [y,r] of [[.035,.07],[.135,.073],[.155,.071]]) {
        b.put(new T.TorusGeometry(r,.00145,5,44), [0,y,0],gold,'metal',flat)
      }
      b.cord([[.066,.126,0],[.108,.132,0],[.13,.109,0],[.12,.068,0],[.071,.034,0]],.011,color,'glaze')
      b.put(new T.CircleGeometry(.066,40),[0,.146,0],ivory,cocoa,flat)
      for (let i = 0; i < 4; i++) {
        const a = i * tau / 4 + random() * .52
        const marshmallow = new T.LatheGeometry([[0,-.013],[.011,-.013],[.015,-.01],[.014,.001],
          [.015,.011],[.012,.014],[0,.013]].map(([r,y]) => new T.Vector2(r,y)), 12)
        b.put(marshmallow, [.027*Math.cos(a),.15+random()*.004,.025*Math.sin(a)], ivory,
          'matte', [.41 + .47*random(), a, random()-.35])
      }
      // A rolled stick of cinnamon showing the darker hollow centre.
      b.pole([.021,.136,-.041],[.059,.22,-.061],.008,'#a75a2f')
      b.pole([.019,.137,-.036],[.057,.221,-.056],.004,'#7b3719')
      b.pole([.059,.22,-.061],[.0595,.221,-.061],.0045,'#3d180c')
      b.put(new T.PlaneGeometry(.00001,.31),[0,.298,0],ivory,mist)
    })
  }
  cup(-.343,-.275,2.95,'#ac1727')
  cup(.248,-.306,-.32,'#164837')
  cup(.165,.4,-.53,'#264969')
}
