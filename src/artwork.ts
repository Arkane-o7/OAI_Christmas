// Read the size from the file itself before asking the browser to decode it.
// The file picker can supply an empty or unreliable MIME type.
function checkSize(width: number, height: number) {
  if (!width || !height || width > 8192 || height > 8192 || width * height > 4096 ** 2) {
    throw new Error('Resize the image to at most 16 megapixels and 8192 pixels per side.')
  }
}

function checkHeader(data: DataView) {
  const size = data.byteLength
  const u8 = (i: number) => data.getUint8(i)
  const tag = (i: number) => data.getUint32(i)
  const little = (i: number) => data.getUint32(i, true)
  const invalid = new Error('Choose a still PNG, JPEG or WebP image.')
  if (size < 30) throw invalid
  if (tag(0) === 0x89504e47 && tag(4) === 0x0d0a1a0a && tag(12) === 0x49484452) {
    checkSize(tag(16), tag(20))
    for (let i = 8; i + 12 <= size; i += tag(i) + 12) {
      if (tag(i + 4) === 0x6163544c) throw invalid // acTL
      if (tag(i + 4) === 0x49444154) return // IDAT
    }
  } else if (data.getUint16(0) === 0xffd8) {
    let i = 2
    while (i + 9 < size && u8(i) === 0xff) {
      while (i < size && u8(i) === 0xff) ++i
      if (i + 8 > size) break
      const marker = u8(i++)
      if (marker === 0xda || marker === 0xd9) break
      const length = data.getUint16(i)
      if (length < 2 || i + length > size) break
      // Start of frame for sequential or progressive JPEG.
      if (marker >= 0xc0 && marker <= 0xc3 && length >= 8) {
        return checkSize(data.getUint16(i + 5), data.getUint16(i + 3))
      }
      i += length
    }
  } else if (tag(0) === 0x52494646 && tag(8) === 0x57454250) { // RIFF WEBP
    for (let i = 12; i + 8 <= size;) {
      const length = little(i + 4)
      const start = i + 8
      if (start + length > size) break
      const type = tag(i)
      if (type === 0x56503858 && length >= 10) { // VP8X
        if (u8(start) & 2) throw invalid
        checkSize((little(start + 3) >>> 8) + 1, (little(start + 6) >>> 8) + 1)
      } else if (type === 0x5650384c && length >= 5) { // VP8L
        const bits = little(start + 1)
        return checkSize((bits & 16383) + 1, ((bits >>> 14) & 16383) + 1)
      } else if (type === 0x56503820 && length >= 10) { // VP8
        const bits = little(start + 6)
        return checkSize(bits & 16383, (bits >>> 16) & 16383)
      }
      i = start + length + (length & 1)
    }
  }
  throw invalid
}

function medallion(source: HTMLImageElement | HTMLCanvasElement, diameter: number, fit = false) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = diameter
  const c = canvas.getContext('2d')
  if (!c) throw new Error('The preview needs more memory. Try a smaller image.')
  const width = source instanceof HTMLImageElement ? source.naturalWidth : source.width
  const height = source instanceof HTMLImageElement ? source.naturalHeight : source.height
  // Discard original metadata and every pixel outside the visible circular crop.
  c.beginPath()
  c.arc(diameter / 2, diameter / 2, diameter / 2, 0, 2 * Math.PI)
  c.clip()
  c.imageSmoothingQuality = 'high'
  if (fit) {
    // Scale even the farthest corner inside the circle.
    const scale = (diameter - 2) / Math.hypot(width, height)
    const w = width * scale, h = height * scale
    c.drawImage(source, (diameter - w)/2, (diameter - h)/2, w, h)
  } else {
    const side = Math.min(width, height)
    c.drawImage(source, (width-side)/2, (height-side)/2, side, side, 0, 0, diameter, diameter)
  }
  return canvas
}

function encode(canvas: HTMLCanvasElement, maxKiB: number) {
  const prefix = 'data:image/png;base64,'
  const url = canvas.toDataURL('image/png')
  const maxLength = prefix.length + 4 * Math.ceil(maxKiB * 1024 / 3)
  if (!url.startsWith(prefix) || url.length > maxLength) {
    throw new Error('The image couldn’t be resized. Try a simpler design.')
  }
  return url
}

export async function prepareArtwork(file: File, fit = false) {
  if (file.size > 8 * 1024 ** 2) throw new Error('Choose an image up to 8 MB.')
  checkHeader(new DataView(await file.arrayBuffer()))
  const source = new Image()
  const url = URL.createObjectURL(file)
  try {
    source.src = url
    try { await source.decode() }
    catch { throw new Error('This image couldn’t be read. Try another file.') }
    checkSize(source.naturalWidth, source.naturalHeight)
    const image = medallion(source, 256, fit)
    const rgba = image.getContext('2d')!.getImageData(0, 0, 256, 256).data
    if (!rgba.some((value,i) => i % 4 === 3 && value > 0)) {
      throw new Error('The center of this image is transparent. Try a different crop.')
    }
    return { art: encode(image, 300), thumb: encode(medallion(image, 64), 24) }
  } finally {
    URL.revokeObjectURL(url)
  }
}
