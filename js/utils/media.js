/**
 * Browser-native Web Audio extraction, enhancement, waveform rendering, and WAV encoding.
 * 100% local, zero server upload.
 */

export async function decodeMediaAudio(file) {
  const arrayBuffer = await file.arrayBuffer()
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  const ctx = new AudioCtx()
  try {
    const buffer = await ctx.decodeAudioData(arrayBuffer.slice(0))
    return buffer
  } catch {
    throw new Error('无法解码该文件的音轨，请使用标准 MP4 / MOV / WEBM / MP3 / WAV / M4A 文件。')
  } finally {
    await ctx.close()
  }
}

export async function processAudioToWav(audioBuffer, options = {}) {
  const {
    sampleRate = 16000,
    channels = 1,
    startSec = 0,
    endSec = audioBuffer.duration,
    denoise = false,
    normalize = false,
    gainDb = 0,
    fadeInSec = 0,
    fadeOutSec = 0,
  } = options

  const safeStart = Math.max(0, Math.min(startSec, audioBuffer.duration - 0.1))
  const safeEnd = Math.max(safeStart + 0.1, Math.min(endSec, audioBuffer.duration))
  const dur = safeEnd - safeStart
  const targetLen = Math.max(1, Math.ceil(dur * sampleRate))

  const offlineCtx = new OfflineAudioContext(channels, targetLen, sampleRate)
  const src = offlineCtx.createBufferSource()
  src.buffer = audioBuffer

  let node = src

  if (denoise) {
    // High-pass filter to cut AC hum / wind rumble (< 90Hz)
    const hp = offlineCtx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 90
    hp.Q.value = 0.7

    // Low-pass filter to tame high-frequency hiss (> 7800Hz)
    const lp = offlineCtx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 7800
    lp.Q.value = 0.7

    // Subtle vocal presence boost around 2.8kHz
    const presence = offlineCtx.createBiquadFilter()
    presence.type = 'peaking'
    presence.frequency.value = 2800
    presence.Q.value = 1.1
    presence.gain.value = 2.5

    node.connect(hp)
    hp.connect(lp)
    lp.connect(presence)
    node = presence
  }

  if (normalize) {
    const comp = offlineCtx.createDynamicsCompressor()
    comp.threshold.value = -20
    comp.knee.value = 18
    comp.ratio.value = 4
    comp.attack.value = 0.005
    comp.release.value = 0.18
    node.connect(comp)
    node = comp
  }

  const gainNode = offlineCtx.createGain()
  const linearGain = Math.pow(10, gainDb / 20)
  gainNode.gain.setValueAtTime(linearGain, 0)

  if (fadeInSec > 0 && fadeInSec < dur) {
    gainNode.gain.setValueAtTime(0.0001, 0)
    gainNode.gain.linearRampToValueAtTime(linearGain, fadeInSec)
  }
  if (fadeOutSec > 0 && fadeOutSec < dur) {
    const fadeStart = Math.max(fadeInSec, dur - fadeOutSec)
    gainNode.gain.setValueAtTime(linearGain, fadeStart)
    gainNode.gain.linearRampToValueAtTime(0.0001, dur)
  }

  node.connect(gainNode)
  gainNode.connect(offlineCtx.destination)

  src.start(0, safeStart, dur)
  const rendered = await offlineCtx.startRendering()

  // Peak normalize if requested
  if (normalize) {
    let peak = 0
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      const data = rendered.getChannelData(ch)
      for (let i = 0; i < data.length; i++) {
        const a = Math.abs(data[i])
        if (a > peak) peak = a
      }
    }
    if (peak > 0.001) {
      const scale = 0.92 / peak
      for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
        const data = rendered.getChannelData(ch)
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.max(-1, Math.min(1, data[i] * scale))
        }
      }
    }
  }

  const wavBlob = encodeWavBuffer(rendered)
  return { wavBlob, renderedBuffer: rendered, duration: dur }
}

export function encodeWavBuffer(audioBuffer) {
  const numCh = audioBuffer.numberOfChannels
  const sampleRate = audioBuffer.sampleRate
  const length = audioBuffer.length
  const bytesPerSample = 2
  const blockAlign = numCh * bytesPerSample
  const dataSize = length * blockAlign
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i))
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numCh, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, dataSize, true)

  const channelData = []
  for (let ch = 0; ch < numCh; ch++) {
    channelData.push(audioBuffer.getChannelData(ch))
  }

  let offset = 44
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numCh; ch++) {
      const s = Math.max(-1, Math.min(1, channelData[ch][i]))
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

export function drawWaveform(canvas, audioBuffer, opts = {}) {
  if (!canvas || !audioBuffer) return
  const dpr = window.devicePixelRatio || 1
  const width = canvas.clientWidth || 600
  const height = canvas.clientHeight || 96
  canvas.width = width * dpr
  canvas.height = height * dpr

  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, width, height)

  const data = audioBuffer.getChannelData(0)
  const step = Math.max(1, Math.floor(data.length / width))
  const mid = height / 2

  const startRatio = opts.startSec != null ? opts.startSec / audioBuffer.duration : 0
  const endRatio = opts.endSec != null ? opts.endSec / audioBuffer.duration : 1

  // Subtle center line
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'
  ctx.beginPath()
  ctx.moveTo(0, mid)
  ctx.lineTo(width, mid)
  ctx.stroke()

  // Highlight region background
  if (opts.startSec != null || opts.endSec != null) {
    ctx.fillStyle = 'rgba(245, 166, 35, 0.08)'
    ctx.fillRect(startRatio * width, 0, (endRatio - startRatio) * width, height)
  }

  const barWidth = 2
  const gap = 1
  for (let x = 0; x < width; x += barWidth + gap) {
    const idx = Math.floor((x / width) * data.length)
    let max = 0
    for (let j = 0; j < step && idx + j < data.length; j += Math.max(1, Math.floor(step / 12))) {
      const v = Math.abs(data[idx + j])
      if (v > max) max = v
    }
    const barH = Math.max(3, max * (height * 0.86))
    const ratio = x / width
    const inRange = ratio >= startRatio && ratio <= endRatio
    ctx.fillStyle = inRange ? (opts.color || '#2dd4bf') : 'rgba(113,113,122,0.35)'
    ctx.fillRect(x, mid - barH / 2, barWidth, barH)
  }
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(i >= 2 ? 2 : 1)} ${units[i]}`
}

export function formatDuration(seconds) {
  const s = Math.max(0, seconds || 0)
  const hrs = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const secs = Math.floor(s % 60)
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadText(content, filename, mime = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([content], { type: mime }), filename)
}
