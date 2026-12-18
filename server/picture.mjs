// The browser exports only the circular crop. Accept bounded, single-frame
// 8-bit RGB/RGBA PNGs. Verify chunks and inflated scanlines before storage.
const crcTable = Uint32Array.from({length:256}, (_,i) => {
  let n = i
  for (let j=0;j<8;j++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n
})

export async function picture(url, size) {
  const prefix = 'data:image/png;base64,'
  if (typeof url !== 'string' || !url.startsWith(prefix)) throw Error()
  const data = Uint8Array.from(atob(url.slice(prefix.length)), c => c.charCodeAt(0))
  if (data.length > (size === 64 ? 24 : 300)*1024) throw Error()
  const view = new DataView(data.buffer)
  if (view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a) throw Error()
  const chunks = [], pixels = []
  let stride = 0, done = false
  for (let i=8; i<data.length;) {
    const length = view.getUint32(i)
    const end = i+12+length
    if (end>data.length || done || chunks.length>128) throw Error()
    let crc = -1
    for (let p=i+4;p<end-4;p++) crc = crcTable[(crc^data[p])&255] ^ (crc>>>8)
    if ((~crc>>>0)!==view.getUint32(end-4)) throw Error()
    const kind = String.fromCharCode(...data.subarray(i+4,i+8))
    if (i===8) {
      if (kind!=='IHDR' || length!==13 || view.getUint32(16)!==size || view.getUint32(20)!==size ||
        data[24]!==8 || ![2,6].includes(data[25]) || data[26] || data[27] || data[28]) throw Error()
      stride = 1+size*(data[25]===6?4:3)
    } else if (kind==='IDAT') pixels.push(data.subarray(i+8,end-4))
    else if (kind==='IEND' && !length) done=true
    else if (!['sRGB','gAMA','cHRM','iCCP','pHYs','tEXt','iTXt','zTXt','eXIf'].includes(kind)) throw Error()
    if (['IHDR','IDAT','IEND'].includes(kind)) chunks.push(data.subarray(i,end))
    i=end
  }
  if (!done || !pixels.length) throw Error()
  const reader = new Blob(pixels).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  let n=0
  try {
    while (true) {
      const {done, value}=await reader.read()
      if (done) break
      if (n+value.length>stride*size) throw Error()
      for (let j=(stride-n%stride)%stride; j<value.length; j+=stride) if (value[j]>4) throw Error()
      n+=value.length
    }
  } finally { await reader.cancel().catch(()=>{}) }
  if (n!==stride*size) throw Error()
  return new Blob([data.subarray(0,8),...chunks]).arrayBuffer()
}
