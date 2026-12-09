const RATIOS = {
  '16:9': { w: 1280, h: 720, label: 'B站 / YouTube 16:9' },
  '3:4': { w: 960, h: 1280, label: '小红书 3:4' },
  '9:16': { w: 720, h: 1280, label: '抖音 / Reels 9:16' },
}

const PRESETS = [
  {
    id: 'cinema-amber',
    name: '胶片琥珀',
    bgGrad: ['#1b140c', '#09090b'],
    titleColor: '#ffffff',
    accentColor: '#f5a623',
    subColor: '#d4d4d8',
    badgeBg: '#f5a623',
    badgeText: '#120b02',
    vignette: 0.62,
  },
  {
    id: 'viral-yellow',
    name: '爆款大字报',
    bgGrad: ['#18181b', '#050507'],
    titleColor: '#fde047',
    accentColor: '#ef4444',
    subColor: '#ffffff',
    badgeBg: '#ef4444',
    badgeText: '#ffffff',
    vignette: 0.55,
  },
  {
    id: 'swiss-editorial',
    name: '瑞士杂志风',
    bgGrad: ['#101820', '#0a0d12'],
    titleColor: '#f8fafc',
    accentColor: '#2dd4bf',
    subColor: '#94a3b8',
    badgeBg: '#2dd4bf',
    badgeText: '#042f2e',
    vignette: 0.48,
  },
  {
    id: 'neon-cyber',
    name: '冷调科技',
    bgGrad: ['#081624', '#06080f'],
    titleColor: '#e0f2fe',
    accentColor: '#38bdf8',
    subColor: '#7dd3fc',
    badgeBg: '#38bdf8',
    badgeText: '#082f49',
    vignette: 0.58,
  },
  {
    id: 'warm-paper',
    name: '暖白极简',
    bgGrad: ['#f5f0e6', '#e6dfd1'],
    titleColor: '#18181b',
    accentColor: '#ea580c',
    subColor: '#52525b',
    badgeBg: '#18181b',
    badgeText: '#fafaf9',
    vignette: 0.12,
    light: true,
  },
  {
    id: 'noir-mono',
    name: '黑白电影',
    bgGrad: ['#1c1c1e', '#000000'],
    titleColor: '#ffffff',
    accentColor: '#e4e4e7',
    subColor: '#a1a1aa',
    badgeBg: '#ffffff',
    badgeText: '#09090b',
    vignette: 0.72,
    grayscale: true,
  },
]

export function renderCoverDesigner(container, ctx) {
  let bgImage = null
  let currentRatio = '16:9'
  let currentPreset = PRESETS[0]

  container.innerHTML = `
    <div class="ws-grid-2">
      <!-- Left Controls -->
      <div class="panel">
        <div class="panel-head">
          <div class="panel-title">✦ 爆款封面排版控制台</div>
          <span class="replace-badge">无水印高清 PNG</span>
        </div>
        <div class="panel-body">
          <div class="field">
            <label><span>画布比例</span></label>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;" id="ratioBtns">
              ${Object.entries(RATIOS)
                .map(
                  ([k, v]) => `
                <button class="preset-btn ${k === currentRatio ? 'active' : ''}" data-ratio="${k}">${v.label}</button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="field">
            <label><span>视觉风格预设（6 套）</span></label>
            <div class="preset-grid" id="presetBtns">
              ${PRESETS.map(
                (p, i) => `<button class="preset-btn ${i === 0 ? 'active' : ''}" data-preset="${p.id}">${p.name}</button>`
              ).join('')}
            </div>
          </div>

          <div class="field">
            <label><span>底图素材（可上传图片或承接抽帧画面）</span></label>
            <input type="file" id="cdImgInput" accept="image/*" class="hidden" />
            <div style="display:flex;gap:8px;">
              <button class="btn btn-ghost btn-sm" id="btnUploadBg" style="flex:1;">🖼 上传本地底图</button>
              <button class="btn btn-ghost btn-sm" id="btnClearBg">使用纯色高级背景</button>
            </div>
          </div>

          <div class="field">
            <label><span>顶部角标徽章</span></label>
            <input class="input" id="cdBadge" value="干货实测 · 永久免费" />
          </div>

          <div class="field">
            <label><span>主标题（支持换行）</span></label>
            <textarea class="textarea" id="cdTitle" rows="2">告别剪映 VIP！
浏览器 3 秒出字幕</textarea>
          </div>

          <div class="field">
            <label><span>副标题 / 补充金句</span></label>
            <input class="input" id="cdSub" value="100% 本地运行 · 零水印 · 开源免费替代方案" />
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div class="field">
              <label><span>主标题字号</span><span class="mono" id="cdSizeVal">88 px</span></label>
              <input type="range" id="cdSize" min="44" max="140" value="88" />
            </div>
            <div class="field">
              <label><span>背景暗角压暗</span><span class="mono" id="cdDimVal">58%</span></label>
              <input type="range" id="cdDim" min="0" max="90" value="58" />
            </div>
          </div>

          <button class="btn btn-primary" id="btnExportCover" style="width:100%;">
            ⬇ 导出高清无水印 PNG 封面
          </button>
        </div>
      </div>

      <!-- Right Live Canvas -->
      <div class="panel">
        <div class="panel-head">
          <div class="panel-title">实时高清画布预览</div>
          <span class="mono" id="cdResLabel" style="font-size:11px;color:var(--text-3);">1280 × 720 px</span>
        </div>
        <div class="panel-body">
          <div class="preview-stage" style="padding:16px;min-height:420px;">
            <canvas id="coverCanvas" style="border-radius:10px;box-shadow:0 16px 40px rgba(0,0,0,0.55);"></canvas>
          </div>
        </div>
      </div>
    </div>
  `

  const canvas = container.querySelector('#coverCanvas')
  const badgeInput = container.querySelector('#cdBadge')
  const titleInput = container.querySelector('#cdTitle')
  const subInput = container.querySelector('#cdSub')
  const sizeInput = container.querySelector('#cdSize')
  const dimInput = container.querySelector('#cdDim')
  const resLabel = container.querySelector('#cdResLabel')

  const drawCover = () => {
    const { w, h } = RATIOS[currentRatio]
    canvas.width = w
    canvas.height = h
    resLabel.textContent = `${w} × ${h} px`

    const c = canvas.getContext('2d')
    const p = currentPreset

    // 1. Background gradient
    const grad = c.createLinearGradient(0, 0, w, h)
    grad.addColorStop(0, p.bgGrad[0])
    grad.addColorStop(1, p.bgGrad[1])
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)

    // Decorative ambient light if no image
    if (!bgImage) {
      const rg = c.createRadialGradient(w * 0.8, h * 0.22, 10, w * 0.8, h * 0.22, w * 0.55)
      rg.addColorStop(0, p.light ? 'rgba(234,88,12,0.12)' : 'rgba(245,166,35,0.22)')
      rg.addColorStop(1, 'transparent')
      c.fillStyle = rg
      c.fillRect(0, 0, w, h)

      // Subtle architectural grid
      c.strokeStyle = p.light ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.04)'
      c.lineWidth = 1
      for (let x = 0; x < w; x += 64) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke()
      }
      for (let y = 0; y < h; y += 64) {
        c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke()
      }
    } else {
      // Cover-fit image
      c.save()
      if (p.grayscale) c.filter = 'grayscale(100%) contrast(115%)'
      const scale = Math.max(w / bgImage.width, h / bgImage.height)
      const iw = bgImage.width * scale
      const ih = bgImage.height * scale
      c.drawImage(bgImage, (w - iw) / 2, (h - ih) / 2, iw, ih)
      c.restore()
    }

    // 2. Dim / Vignette overlay
    const dimAlpha = Number(dimInput.value) / 100
    const overlayGrad = c.createLinearGradient(0, 0, 0, h)
    overlayGrad.addColorStop(0, `rgba(0,0,0,${dimAlpha * 0.45})`)
    overlayGrad.addColorStop(0.55, `rgba(0,0,0,${dimAlpha * 0.65})`)
    overlayGrad.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, dimAlpha * 1.15)})`)
    if (!p.light || bgImage) {
      c.fillStyle = overlayGrad
      c.fillRect(0, 0, w, h)
    }

    // 3. Framing border accent
    const pad = Math.round(Math.min(w, h) * 0.065)
    c.strokeStyle = p.light ? 'rgba(24,24,27,0.18)' : 'rgba(255,255,255,0.14)'
    c.lineWidth = 2
    c.strokeRect(pad * 0.6, pad * 0.6, w - pad * 1.2, h - pad * 1.2)

    // 4. Top-left Badge
    const badgeText = badgeInput.value.trim()
    let topSafeY = pad
    if (badgeText) {
      const badgeFontSize = Math.max(18, Math.round(Math.min(w, h) * 0.03))
      c.font = `700 ${badgeFontSize}px -apple-system, "PingFang SC", sans-serif`
      const tw = c.measureText(badgeText).width
      const bh = Math.round(badgeFontSize * 1.9)
      const bw = Math.min(w - pad * 2, tw + bh * 0.9)
      c.fillStyle = p.badgeBg
      roundRect(c, pad, pad, bw, bh, 10)
      c.fill()
      c.fillStyle = p.badgeText
      c.textBaseline = 'middle'
      c.fillText(badgeText, pad + bh * 0.45, pad + bh / 2 + 1, bw - bh * 0.7)
      topSafeY = pad + bh + 36
    }

    // Helper: wrap text into lines without horizontal glyph squishing
    const maxTextWidth = w - pad * 2
    const wrapLines = (rawText, size) => {
      c.font = `900 ${size}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`
      const out = []
      const paragraphs = rawText.split('\n')
      for (const para of paragraphs) {
        const trimmed = para.trim()
        if (!trimmed) continue
        let current = ''
        for (const ch of trimmed) {
          const next = current + ch
          if (current && c.measureText(next).width > maxTextWidth) {
            out.push(current)
            current = ch
          } else {
            current = next
          }
        }
        if (current) out.push(current)
      }
      return out
    }

    // 5. Main Title & Subtitle with automatic safe font scaling (never clips or overlaps badge)
    const rawTitle = (titleInput.value || '').trim()
    const subText = subInput.value.trim()
    const hasAnyText = Boolean(rawTitle || subText)

    if (hasAnyText) {
      let fontSize = Number(sizeInput.value)
      let wrappedLines = rawTitle ? wrapLines(rawTitle, fontSize) : []
      let subSize = Math.max(20, Math.round(fontSize * 0.32))
      const availableH = Math.max(120, h - pad - topSafeY - 32)

      // Shrink font proportionally if title block exceeds vertical safe zone
      while (fontSize > 28) {
        const lh = fontSize * 1.22
        subSize = Math.max(18, Math.round(fontSize * 0.32))
        const subH = subText ? subSize * 1.5 + 14 : 0
        const blockH = wrappedLines.length * lh + subH
        if (blockH <= availableH) break
        fontSize = Math.max(28, fontSize - 4)
        wrappedLines = rawTitle ? wrapLines(rawTitle, fontSize) : []
      }

      const lineHeight = fontSize * 1.22
      const subH = subText ? subSize * 1.5 + 14 : 0
      const bottomBlockH = wrappedLines.length * lineHeight + subH
      const startY = Math.max(topSafeY + 24, h - pad - bottomBlockH)

      // Accent bar (only rendered when title or subtitle exists)
      c.fillStyle = p.accentColor
      c.fillRect(pad, startY - 22, 86, 8)

      c.font = `900 ${fontSize}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`
      c.textBaseline = 'top'
      wrappedLines.forEach((line, idx) => {
        const y = startY + idx * lineHeight
        if (!p.light) {
          c.shadowColor = 'rgba(0,0,0,0.65)'
          c.shadowBlur = 22
          c.shadowOffsetY = 6
        }
        c.fillStyle = idx === 1 && p.id === 'viral-yellow' ? '#ffffff' : p.titleColor
        c.fillText(line, pad, y)
        c.shadowBlur = 0
        c.shadowOffsetY = 0
      })

      // 6. Subtitle
      if (subText) {
        c.font = `500 ${subSize}px -apple-system, "PingFang SC", sans-serif`
        c.fillStyle = p.subColor
        c.fillText(subText, pad, startY + wrappedLines.length * lineHeight + 14, maxTextWidth)
      }
    }
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath()
    c.moveTo(x + r, y)
    c.arcTo(x + w, y, x + w, y + h, r)
    c.arcTo(x + w, y + h, x, y + h, r)
    c.arcTo(x, y + h, x, y, r)
    c.arcTo(x, y, x + w, y, r)
    c.closePath()
  }

  // Load image from shared state if sent from Cover Frames tool
  if (ctx.state.coverImageDataUrl) {
    const img = new Image()
    img.onload = () => { bgImage = img; drawCover() }
    img.src = ctx.state.coverImageDataUrl
  }

  container.querySelectorAll('#ratioBtns button').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('#ratioBtns button').forEach((b) => b.classList.remove('active'))
      btn.classList.add('active')
      currentRatio = btn.dataset.ratio
      drawCover()
    })
  })

  container.querySelectorAll('#presetBtns button').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('#presetBtns button').forEach((b) => b.classList.remove('active'))
      btn.classList.add('active')
      currentPreset = PRESETS.find((p) => p.id === btn.dataset.preset) || PRESETS[0]
      dimInput.value = Math.round(currentPreset.vignette * 100)
      container.querySelector('#cdDimVal').textContent = `${dimInput.value}%`
      drawCover()
    })
  })

  const imgInput = container.querySelector('#cdImgInput')
  container.querySelector('#btnUploadBg').addEventListener('click', () => imgInput.click())
  imgInput.addEventListener('change', (e) => {
    const f = e.target.files[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => { bgImage = img; drawCover(); ctx.toast('已替换封面底图') }
      img.src = reader.result
    }
    reader.readAsDataURL(f)
  })
  container.querySelector('#btnClearBg').addEventListener('click', () => {
    bgImage = null
    ctx.state.coverImageDataUrl = null
    drawCover()
  })

  ;[badgeInput, titleInput, subInput].forEach((el) => el.addEventListener('input', drawCover))
  sizeInput.addEventListener('input', () => { container.querySelector('#cdSizeVal').textContent = `${sizeInput.value} px`; drawCover() })
  dimInput.addEventListener('input', () => { container.querySelector('#cdDimVal').textContent = `${dimInput.value}%`; drawCover() })

  container.querySelector('#btnExportCover').addEventListener('click', () => {
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `clipfree_cover_${currentRatio.replace(':', 'x')}.png`
    a.click()
    ctx.toast('高清无水印 PNG 封面已导出')
  })

  drawCover()
}
