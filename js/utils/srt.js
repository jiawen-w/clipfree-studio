/**
 * Subtitle utilities: SRT / VTT / LRC / TXT parsing, export,
 * time shifting, bilingual merging, filler cleanup, and smart splitting.
 */

export function formatSrtTime(seconds) {
  const safe = Math.max(0, seconds || 0)
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = Math.floor(safe % 60)
  const ms = Math.round((safe - Math.floor(safe)) * 1000)
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`
}

export function formatVttTime(seconds) {
  return formatSrtTime(seconds).replace(',', '.')
}

export function formatLrcTime(seconds) {
  const safe = Math.max(0, seconds || 0)
  const mins = Math.floor(safe / 60)
  const secs = Math.floor(safe % 60)
  const cs = Math.floor((safe - Math.floor(safe)) * 100)
  return `[${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}]`
}

export function parseTimecode(str) {
  const cleaned = String(str || '').trim().replace(',', '.')
  const parts = cleaned.split(':')
  if (parts.length === 3) {
    return (Number(parts[0]) || 0) * 3600 + (Number(parts[1]) || 0) * 60 + (Number(parts[2]) || 0)
  }
  if (parts.length === 2) {
    return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0)
  }
  return Number(cleaned) || 0
}

export function parseSubtitleFile(raw) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim()
  if (!text) return []

  // LRC detection
  if (/^\[\d{2}:\d{2}\.\d{2,3}\]/.test(text)) {
    const lines = text.split('\n')
    const rawItems = []
    for (const line of lines) {
      const m = line.match(/^\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)$/)
      if (m) {
        const start = Number(m[1]) * 60 + Number(m[2]) + Number(m[3].padEnd(3, '0')) / 1000
        const body = m[4].trim()
        if (body) rawItems.push({ start, text: body })
      }
    }
    return rawItems.map((it, idx) => ({
      id: idx + 1,
      start: it.start,
      end: rawItems[idx + 1] ? rawItems[idx + 1].start : it.start + 3,
      text: it.text,
      translated: '',
    }))
  }

  // SRT / VTT
  const blocks = text.replace(/^WEBVTT[^\n]*\n+/i, '').split(/\n\s*\n/)
  const items = []
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
    const timeIdx = lines.findIndex((l) => l.includes('-->'))
    if (timeIdx === -1) continue
    const [startStr, endPart] = lines[timeIdx].split('-->')
    const endStr = (endPart || '').trim().split(/\s+/)[0]
    const bodyLines = lines.slice(timeIdx + 1)
    if (!bodyLines.length) continue
    items.push({
      id: items.length + 1,
      start: parseTimecode(startStr),
      end: parseTimecode(endStr),
      text: bodyLines[0],
      translated: bodyLines.length > 1 ? bodyLines.slice(1).join(' ') : '',
    })
  }
  return items
}

export function exportSrt(items, mode = 'original') {
  return items
    .map((it, idx) => {
      let body = it.text
      if (mode === 'bilingual') {
        body = it.translated ? `${it.text}\n${it.translated}` : it.text
      } else if (mode === 'translated') {
        body = (it.translated || '').trim()
      }
      if (!body) return null
      return `${idx + 1}\n${formatSrtTime(it.start)} --> ${formatSrtTime(it.end)}\n${body}`
    })
    .filter(Boolean)
    .map((block, newIdx) => block.replace(/^\d+/, String(newIdx + 1)))
    .join('\n\n')
}

export function exportVtt(items, mode = 'original') {
  const body = items
    .map((it) => {
      let text = it.text
      if (mode === 'bilingual' && it.translated) text = `${it.text}\n${it.translated}`
      else if (mode === 'translated' && it.translated) text = it.translated
      return `${formatVttTime(it.start)} --> ${formatVttTime(it.end)}\n${text}`
    })
    .join('\n\n')
  return `WEBVTT\n\n${body}`
}

export function exportLrc(items) {
  return items.map((it) => `${formatLrcTime(it.start)}${it.text}`).join('\n')
}

export function exportTxt(items) {
  return items.map((it) => it.text).join('\n')
}

export function shiftSubtitles(items, offsetMs) {
  const delta = offsetMs / 1000
  return items.map((it) => ({
    ...it,
    start: Math.max(0, Number((it.start + delta).toFixed(3))),
    end: Math.max(0.1, Number((it.end + delta).toFixed(3))),
  }))
}

export function mergeBilingualSubtitles(primary, secondary) {
  return primary.map((p) => {
    let best = null
    let bestOverlap = -1
    for (const s of secondary) {
      const overlap = Math.min(p.end, s.end) - Math.max(p.start, s.start)
      if (overlap > bestOverlap) {
        bestOverlap = overlap
        best = s
      }
    }
    return {
      ...p,
      translated: best && bestOverlap > -0.5 ? best.text : p.translated || '',
    }
  })
}

export function cleanFillerWords(items) {
  const leadingFiller = /^(嗯+|啊+|呃+|额+|那个|就是说|然后呢|其实吧)[，,、\s]*/
  const midFiller = /([，,、\s]+)(嗯+|啊+|呃+|额+|那个|就是说)(?=[，,、\s]|$)/g
  const inlineFiller = /(?:嗯+|啊+|呃+)(?=那个)|(?<=一下|这个|其实)(?:啊|嗯|呃)+(?=那个|真|我|你|他)|(?:啊|嗯|呃)+那个/g
  const trailingFiller = /[，,、\s]*(嗯+|啊+|呃+|额+)(?=[。！!？?]*$)/g

  return items.map((it) => {
    let txt = it.text
    // Repeatedly strip chained leading fillers (e.g. "嗯，那个，啊，")
    let prev
    do {
      prev = txt
      txt = txt.replace(leadingFiller, '')
    } while (txt !== prev)

    txt = txt
      .replace(midFiller, '$1')
      .replace(inlineFiller, '')
      .replace(trailingFiller, '')
      .replace(/^[，,、\s]+/, '')
      .replace(/[，,]{2,}/g, '，')
      .replace(/\s+/g, ' ')
      .trim()

    return { ...it, text: txt || it.text }
  })
}

export function splitLongSubtitles(items, maxChars = 18) {
  const puncts = ['。', '！', '？', '!', '?', '；', ';', '，', ',', '、', ' ']
  const findBreakPos = (str, limit) => {
    // 1. Prefer natural punctuation within [limit * 0.35, limit + 2]
    const searchEnd = Math.min(str.length - 1, limit + 2)
    let best = -1
    for (const p of puncts) {
      const idx = str.lastIndexOf(p, searchEnd)
      if (idx >= Math.floor(limit * 0.35)) {
        best = Math.max(best, idx + 1)
      }
    }
    if (best !== -1 && best < str.length) return best
    return limit
  }

  const result = []
  for (const it of items) {
    if (it.text.length <= maxChars) {
      result.push({ ...it, id: result.length + 1 })
      continue
    }
    const chunks = []
    let remaining = it.text
    while (remaining.length > maxChars) {
      const cut = findBreakPos(remaining, maxChars)
      chunks.push(remaining.slice(0, cut).trim())
      remaining = remaining.slice(cut).replace(/^[，,、\s]+/, '').trim()
      if (!remaining) break
    }
    if (remaining) chunks.push(remaining)

    const dur = Math.max(0.4, it.end - it.start)
    const totalLen = chunks.reduce((s, c) => s + c.length, 0) || 1
    let cursor = it.start
    for (const chunk of chunks) {
      const seg = (chunk.length / totalLen) * dur
      result.push({
        id: result.length + 1,
        start: Number(cursor.toFixed(2)),
        end: Number((cursor + seg).toFixed(2)),
        text: chunk,
        translated: '',
      })
      cursor += seg
    }
  }
  return result
}
