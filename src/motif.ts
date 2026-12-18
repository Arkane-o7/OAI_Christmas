// Shared decorations for the small tree ornaments and their close-ups.
export function drawMotif(c: CanvasRenderingContext2D, motif: number, x: number, y: number, radius: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(radius, radius)
  c.strokeStyle = c.fillStyle = color
  c.lineCap = c.lineJoin = 'round'
  c.lineWidth = .075
  const stroke = (d: string) => c.stroke(new Path2D(d))
  function dot(u: number, v: number, r: number) {
    c.beginPath()
    c.arc(u, v, r, 0, 2 * Math.PI)
    c.fill()
  }
  if (motif === 0) {
    for (let j = 0; j < 6; j++) {
      c.rotate(Math.PI / 3)
      stroke('M0 0 V-.92 M-.19 -.79 L0 -.59 L.19 -.79 M-.16 -.43 L0 -.28 L.16 -.43')
      dot(0,-.95,.055)
    }
  } else if (motif === 1) {
    stroke('M0 -.78 V.94 M-.63 .94 Q-.22 .82 .18 .91 L.65 .94')
    for (let j = 0; j < 4; j++) {
      const w = .3 + j * .17, v = -.71 + j * .33
      for (const side of [-1, 1]) {
        c.beginPath()
        c.moveTo(0, v)
        c.quadraticCurveTo(.42 * w * side, v + .3, w * side, v + .36)
        c.stroke()
        dot(w * side, v + .36, .058)
      }
    }
    dot(0,-.9,.11)
  } else if (motif === 2) {
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * i / 5, r = i % 2 ? .48 : 1
      c.lineTo(Math.sin(a) * r, -Math.cos(a) * r)
    }
    c.closePath()
    c.stroke()
    dot(0,0,.18)
  } else if (motif === 3) {
    stroke('M0 .85 C-.4 .53 -.93 .13 -.91 -.36 A.48 .48 0 0 1 0 -.52 A.48 .48 0 0 1 .91 -.36 C.93 .13 .4 .53 0 .85 Z')
    stroke('M-.68 -.26 Q-.68 -.48 -.45 -.51')
  } else {
    c.rotate(.17)
    stroke('M-.83 .56 C-.4 .28 -.78 -.61 0 -.68 C.78 -.61 .4 .28 .83 .56 Q0 .77 -.83 .56 Z')
    stroke('M-.62 .29 Q0 .42 .62 .29 M-.15 -.67 A.18 .18 0 1 1 .15 -.67')
    dot(0,.81,.145)
  }
  c.restore()
}
