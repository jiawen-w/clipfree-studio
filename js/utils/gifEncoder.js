/**
 * Lightweight zero-dependency pure-JS GIF89a Encoder.
 * Encodes an array of ImageData frames into a looping animated GIF Blob
 * using a 216-color web-safe + 40 grayscale palette and standard LZW compression.
 */

function buildPalette() {
  const palette = new Uint8Array(256 * 3)
  let idx = 0
  // 6x6x6 RGB color cube (216 colors)
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette[idx++] = Math.round((r * 255) / 5)
        palette[idx++] = Math.round((g * 255) / 5)
        palette[idx++] = Math.round((b * 255) / 5)
      }
    }
  }
  // 40 grayscale levels for smoother shadows & highlights
  for (let i = 0; i < 40; i++) {
    const v = Math.round((i * 255) / 39)
    palette[idx++] = v
    palette[idx++] = v
    palette[idx++] = v
  }
  return palette
}

function quantizeFrame(rgba) {
  const pixelCount = rgba.length / 4
  const indexed = new Uint8Array(pixelCount)
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    const r = rgba[i]
    const g = rgba[i + 1]
    const b = rgba[i + 2]
    // Near-grayscale check
    const maxC = Math.max(r, g, b)
    const minC = Math.min(r, g, b)
    if (maxC - minC < 10) {
      const lum = Math.round((r * 0.299 + g * 0.587 + b * 0.114) * 39 / 255)
      indexed[p] = 216 + lum
    } else {
      const ri = Math.round((r * 5) / 255)
      const gi = Math.round((g * 5) / 255)
      const bi = Math.round((b * 5) / 255)
      indexed[p] = ri * 36 + gi * 6 + bi
    }
  }
  return indexed
}

function lzwEncode(indexedPixels, minCodeSize = 8) {
  const clearCode = 1 << minCodeSize
  const eoiCode = clearCode + 1
  const out = []
  let bitBuf = 0
  let bitCount = 0

  const emit = (code, size) => {
    bitBuf |= code << bitCount
    bitCount += size
    while (bitCount >= 8) {
      out.push(bitBuf & 0xff)
      bitBuf >>= 8
      bitCount -= 8
    }
  }

  let codeSize = minCodeSize + 1
  let nextCode = eoiCode + 1
  let dict = new Map()

  const resetDict = () => {
    dict = new Map()
    codeSize = minCodeSize + 1
    nextCode = eoiCode + 1
  }

  emit(clearCode, codeSize)
  let prefix = indexedPixels[0]

  for (let i = 1; i < indexedPixels.length; i++) {
    const k = indexedPixels[i]
    const key = (prefix << 8) | k
    const found = dict.get(key)
    if (found !== undefined) {
      prefix = found
    } else {
      emit(prefix, codeSize)
      if (nextCode < 4096) {
        dict.set(key, nextCode++)
        if (nextCode > (1 << codeSize) && codeSize < 12) {
          codeSize++
        }
      } else {
        emit(clearCode, codeSize)
        resetDict()
      }
      prefix = k
    }
  }

  emit(prefix, codeSize)
  emit(eoiCode, codeSize)
  if (bitCount > 0) out.push(bitBuf & 0xff)
  return out
}

export function encodeGif(frames, width, height, delayCs = 10) {
  const bytes = []
  const pushStr = (s) => { for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i)) }
  const pushU16 = (v) => { bytes.push(v & 0xff, (v >> 8) & 0xff) }

  // Header
  pushStr('GIF89a')
  // Logical Screen Descriptor
  pushU16(width)
  pushU16(height)
  bytes.push(0xf7, 0x00, 0x00) // GCT flag=1, 8-bit color, size=256

  // Global Color Table
  const palette = buildPalette()
  for (let i = 0; i < palette.length; i++) bytes.push(palette[i])

  // Netscape 2.0 Looping Extension (infinite loop)
  bytes.push(0x21, 0xff, 0x0b)
  pushStr('NETSCAPE2.0')
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00)

  for (const frameData of frames) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x00)
    pushU16(delayCs)
    bytes.push(0x00, 0x00)

    // Image Descriptor
    bytes.push(0x2c)
    pushU16(0)
    pushU16(0)
    pushU16(width)
    pushU16(height)
    bytes.push(0x00)

    // LZW Image Data
    const minCodeSize = 8
    bytes.push(minCodeSize)
    const indexed = quantizeFrame(frameData.data)
    const lzw = lzwEncode(indexed, minCodeSize)

    for (let i = 0; i < lzw.length; i += 255) {
      const chunkLen = Math.min(255, lzw.length - i)
      bytes.push(chunkLen)
      for (let j = 0; j < chunkLen; j++) bytes.push(lzw[i + j])
    }
    bytes.push(0x00) // Block Terminator
  }

  bytes.push(0x3b) // Trailer
  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' })
}
