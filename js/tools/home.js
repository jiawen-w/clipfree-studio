import { icon } from '../utils/icons.js'

export const TOOLS_CATALOG = [
  {
    id: 'subtitle-studio',
    iconName: 'subtitles',
    name: '智能字幕 & SRT 工作台',
    replaces: '替 VIP 识别字幕',
    span: 2,
    desc: '免费浏览器实时语音听写、毫秒级时间轴平移、竖屏智能断行与离线去口癖，导出标准 SRT 直接拖回剪映。',
    cta: '打开字幕工作台',
    previewHtml: `
      <div class="tool-mini-preview mono" style="display:flex;flex-direction:column;gap:5px;">
        <div style="display:flex;gap:10px;align-items:center;overflow:hidden;">
          <span style="color:var(--amber);flex-shrink:0;">00:01.2 → 00:04.5</span>
          <span style="color:var(--text-1);font-family:var(--font-sans);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">导出标准 SRT 字幕，零会员免费导入剪映</span>
        </div>
        <div style="display:flex;gap:10px;align-items:center;opacity:0.7;overflow:hidden;">
          <span style="color:var(--teal);flex-shrink:0;">00:04.7 → 00:08.1</span>
          <span style="color:var(--text-2);font-family:var(--font-sans);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">毫秒偏移 · 竖屏自动断行 · 一键去口癖</span>
        </div>
      </div>
    `,
  },
  {
    id: 'audio-extract',
    iconName: 'waveform',
    name: '视频本地抽音频',
    replaces: '替提取音频',
    span: 1,
    desc: '本地秒级提取 16kHz/44.1kHz WAV，省下 95% 体积并实时绘制专业波形。',
    cta: '立即提取',
  },
  {
    id: 'bilingual-srt',
    iconName: 'bilingual',
    name: '双语合成 & 转换',
    replaces: '替 SVIP 双语',
    span: 1,
    desc: '两份单语 SRT 按时间轴自动对齐合成双语字幕，支持 VTT/LRC 互转。',
    cta: '合成双语',
  },
  {
    id: 'voice-teleprompter',
    iconName: 'mic',
    name: '免费配音 & 提词器',
    replaces: '替配音/提词',
    span: 1,
    desc: '调用系统全套神经音色朗读；内置全屏镜像提词器（分光镜适配）。',
    cta: '启动提词器',
  },
  {
    id: 'audio-enhance',
    iconName: 'sliders',
    name: '音频降噪 & 裁剪',
    replaces: '替人声降噪',
    span: 1,
    desc: '人声滤波切底噪、动态防爆音标准化、区间裁剪与首尾淡入淡出。',
    cta: '优化人声',
  },
  {
    id: 'cover-designer',
    iconName: 'sparkles',
    name: '爆款封面工坊',
    replaces: '替 VIP 封面模板',
    span: 2,
    desc: '支持抖音 9:16、小红书 3:4、B站 16:9 一键切换，内置 6 套电影与杂志级排版预设，自动安全换行缩放导出无水印 PNG。',
    cta: '开始设计封面',
    previewHtml: `
      <div class="mini-cover-strip">
        <div class="mini-cover-pill" style="background:linear-gradient(135deg,#24180b,#0b0b0d);color:#fde68a;">
          <span style="font-size:9px;color:var(--amber);">16:9 胶片琥珀</span>
          <span>告别剪映 VIP</span>
        </div>
        <div class="mini-cover-pill" style="background:linear-gradient(135deg,#1f1f24,#08080a);color:#fde047;">
          <span style="font-size:9px;color:#fb7185;">3:4 爆款大字报</span>
          <span>3秒免费出字幕</span>
        </div>
        <div class="mini-cover-pill" style="background:linear-gradient(135deg,#f5f0e6,#e6dfd1);color:#18181b;">
          <span style="font-size:9px;color:#ea580c;">9:16 暖白极简</span>
          <span>本地零水印</span>
        </div>
      </div>
    `,
  },
  {
    id: 'cover-frames',
    iconName: 'film',
    name: '高清抽帧 & 离线 GIF 动图',
    replaces: '替截封面/转 GIF',
    span: 2,
    desc: '逐帧精准定位截取无损 PNG 封面、等间隔批量抽 6 帧直通封面工坊；内置纯 JS GIF89a 编码器离线合成循环动图。',
    cta: '抽帧 / 做动图',
  },
  {
    id: 'video-processor',
    iconName: 'clapper',
    name: '视频裁剪调色 & 无水印导出',
    replaces: '替基础剪辑/滤镜',
    span: 2,
    desc: '浏览器内实时完成起止点裁剪、0.5x~2.0x 倍速、一键静音、6 种电影级调色滤镜与画幅裁切，零水印直接导出。',
    cta: '进入调色台',
  },
]

const COMPARE_ROWS = [
  { fn: '识别字幕 / 导出标准 SRT', capcut: 'VIP 收费 / 限次', free: '100% 免费 · 本地听写 & BYOK' },
  { fn: '双语字幕合并与校对', capcut: 'SVIP 专属', free: '100% 免费 · 双文件对齐 & 去口癖' },
  { fn: '人声降噪 / 音量标准化', capcut: 'VIP 收费', free: '100% 免费 · Web Audio 实时滤波' },
  { fn: '全屏镜像提词器 & 配音', capcut: '部分收费 / 限时长', free: '100% 免费 · 无限字数全屏镜像' },
  { fn: '高清封面排版 & 逐帧截取', capcut: '热门模板均需 VIP', free: '100% 免费 · 6 套高级预设无水印' },
  { fn: '视频转 GIF / 调色滤镜导出', capcut: '水印 / 会员限制', free: '100% 免费 · 零水印本地直接导出' },
]

const MONITOR_LINES = [
  { zh: '浏览器本地 3 秒提取无损音频，省下 95% 带宽', en: 'Extract lossless WAV locally in 3s — 95% smaller payload' },
  { zh: '导出标准 SRT 字幕，拖回剪映零会员免费导入', en: 'Export standard SRT subtitles directly into CapCut for free' },
  { zh: '6 套电影级爆款封面预设，一键高清无水印导出', en: '6 cinema-grade cover presets, crisp PNG export with zero watermark' },
]

export function renderHome(container, ctx) {
  let rafId = null

  container.innerHTML = `
    <section class="hero-box">
      <div class="hero-split">
        <div>
          <div class="hero-eyebrow">
            <span class="pulse-dot"></span>
            <span><strong>100% 免费开源</strong> · 无需登录 · 零水印 · 本地运行</span>
          </div>
          <h1 class="hero-title" style="font-size:clamp(26px,3.1vw,38px);line-height:1.22;">
            告别昂贵的剪映 VIP，<br />
            <span class="accent">浏览器里的全能创作暗房</span>
          </h1>
          <p class="hero-desc">
            将自媒体创作者最高频、剪映最爱收费的 8 大核心能力全部搬进本地浏览器引擎。原视频永不上传任何服务器，零带宽等待、零订阅套路。
          </p>
          <div class="hero-actions">
            <button class="btn btn-primary btn-lg" data-go="audio-extract">
              ${icon('waveform', 16)} 立即拖入视频抽音频
            </button>
            <button class="btn btn-ghost btn-lg" data-go="cover-designer">
              ${icon('sparkles', 16)} 爆款封面工坊
            </button>
          </div>
        </div>

        <!-- Live Darkroom Timeline Monitor -->
        <div class="hero-monitor" aria-hidden="true">
          <div class="hm-bar mono">
            <span class="hm-rec"><span class="pulse-dot"></span>LOCAL ENGINE</span>
            <span id="hmTimecode" style="color:var(--text-1);font-weight:600;">00:00:00:00</span>
            <span>4K · 100% OFFLINE</span>
          </div>
          <div class="hm-screen">
            <span class="hm-safe-tag mono">PROGRAM MONITOR · 16:9</span>
            <div class="hm-sub-zh" id="hmSubZh">${MONITOR_LINES[0].zh}</div>
            <div class="hm-sub-en" id="hmSubEn">${MONITOR_LINES[0].en}</div>
          </div>
          <div class="hm-timeline">
            <div class="hm-track">
              <span class="hm-clip-sub" style="width:34%;">SRT #01 · 中英双语</span>
              <span class="hm-clip-sub" style="width:38%;background:rgba(45,212,191,0.16);border-color:rgba(45,212,191,0.45);color:#99f6e4;">SRT #02 · 去口癖</span>
              <span class="hm-clip-sub" style="width:24%;">SRT #03</span>
            </div>
            <div class="hm-track" style="height:30px;padding:2px 4px;">
              <canvas id="hmWave" class="hm-wave-canvas"></canvas>
            </div>
            <div class="hm-playhead" id="hmPlayhead"></div>
          </div>
        </div>
      </div>

      <div class="hero-metrics">
        <div>
          <div class="metric-val mono">¥0</div>
          <div class="metric-lbl">永久免费 · 无会员墙</div>
        </div>
        <div>
          <div class="metric-val mono">8 Tools</div>
          <div class="metric-lbl">覆盖字幕 / 声音 / 封面 / 剪辑</div>
        </div>
        <div>
          <div class="metric-val mono">100%</div>
          <div class="metric-lbl">本地处理 · 原片不离本机</div>
        </div>
        <div>
          <div class="metric-val mono">MIT</div>
          <div class="metric-lbl">GitHub 开源 · 随时私有部署</div>
        </div>
      </div>
    </section>

    <div class="section-head">
      <div>
        <h2 class="section-title">8 大免费创作工具</h2>
        <p class="section-sub">工具间素材自动流转：抽完音频直通字幕/降噪，截完视频帧直通封面工坊</p>
      </div>
    </div>

    <section class="bento-grid">
      ${TOOLS_CATALOG.map(
        (t) => `
        <button class="tool-card ${t.span === 2 ? 'span-2' : ''}" data-go="${t.id}">
          <div>
            <div class="tool-card-top">
              <div class="tool-icon-box">${icon(t.iconName, 19)}</div>
              <span class="replace-badge">${t.replaces}</span>
            </div>
            <h3>${t.name}</h3>
            <p>${t.desc}</p>
            ${t.previewHtml || ''}
          </div>
          <div class="tool-card-foot">
            <span>${t.cta}</span>
            ${icon('arrowRight', 13)}
          </div>
        </button>
      `
      ).join('')}
    </section>

    <div class="section-head">
      <div>
        <h2 class="section-title">为什么用 ClipFree 搭配或替代剪映？</h2>
        <p class="section-sub">把剪映最贵的功能剥离出来免费做完，导出标准 SRT / WAV / PNG / WEBM 无缝衔接</p>
      </div>
    </div>

    <div class="panel">
      <div style="overflow-x:auto;">
        <table class="compare-table">
          <thead>
            <tr>
              <th>高频创作功能</th>
              <th>剪映现状</th>
              <th>ClipFree Studio</th>
            </tr>
          </thead>
          <tbody>
            ${COMPARE_ROWS.map(
              (r) => `
              <tr>
                <td style="font-weight:600;color:var(--text-1);">${r.fn}</td>
                <td><span class="tag-paid">${r.capcut}</span></td>
                <td><span class="tag-free">${r.free}</span></td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <section class="qr-banner">
      <div style="max-width:560px;">
        <div class="hero-eyebrow" style="margin-bottom:12px;">
          <span class="pulse-dot"></span>
          <span><strong>持续更新</strong> · 更多开源效率神器与 AI 工具</span>
        </div>
        <h3 style="font-size:22px;font-weight:800;letter-spacing:-0.02em;margin-bottom:8px;">
          扫码获取更多免费好玩的工具
        </h3>
        <p style="font-size:13px;color:var(--text-2);line-height:1.7;">
          如果 ClipFree Studio 帮到了你，欢迎微信扫描右侧二维码。后续所有新做的免费开源工具、剪辑效率神器与实用教程都会第一时间同步分享。
        </p>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
        <div class="qr-frame">
          <img src="./assets/qrcode.jpg" alt="微信扫码获取更多免费好玩的工具" />
        </div>
        <span style="font-size:11px;color:var(--amber);font-weight:600;">微信扫一扫 · 免费获取</span>
      </div>
    </section>
  `

  // Spotlight hover effect on Bento cards
  container.querySelectorAll('.tool-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`)
      card.style.setProperty('--my', `${e.clientY - rect.top}px`)
    })
  })

  container.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.go))
  })

  // Live Darkroom Monitor Animation (60fps waveform + playhead + subtitle cycle)
  const waveCanvas = container.querySelector('#hmWave')
  const playhead = container.querySelector('#hmPlayhead')
  const tcEl = container.querySelector('#hmTimecode')
  const subZh = container.querySelector('#hmSubZh')
  const subEn = container.querySelector('#hmSubEn')

  let startTs = 0
  let lastLineIdx = 0
  const bars = Array.from({ length: 76 }, (_, i) => 0.25 + 0.65 * Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.17)))

  const animateMonitor = (ts) => {
    if (!startTs) startTs = ts
    const elapsed = (ts - startTs) / 1000
    const cycle = (elapsed % 12) / 12

    // Playhead sweep
    if (playhead) playhead.style.left = `${4 + cycle * 92}%`

    // Timecode 30fps
    if (tcEl) {
      const secs = Math.floor(elapsed % 60)
      const mins = Math.floor(elapsed / 60) % 60
      const frames = Math.floor((elapsed - Math.floor(elapsed)) * 30)
      tcEl.textContent = `00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`
    }

    // Subtitle cycle every 4s
    const lineIdx = Math.floor(elapsed / 4) % MONITOR_LINES.length
    if (lineIdx !== lastLineIdx && subZh && subEn) {
      lastLineIdx = lineIdx
      subZh.textContent = MONITOR_LINES[lineIdx].zh
      subEn.textContent = MONITOR_LINES[lineIdx].en
    }

    // Waveform canvas
    if (waveCanvas) {
      const w = waveCanvas.clientWidth || 380
      const h = waveCanvas.clientHeight || 26
      if (waveCanvas.width !== w) waveCanvas.width = w
      if (waveCanvas.height !== h) waveCanvas.height = h
      const c = waveCanvas.getContext('2d')
      c.clearRect(0, 0, w, h)
      const step = w / bars.length
      for (let i = 0; i < bars.length; i++) {
        const pulse = 0.72 + 0.28 * Math.sin(elapsed * 4.5 + i * 0.55)
        const bh = Math.max(3, bars[i] * pulse * (h - 4))
        const ratio = i / bars.length
        c.fillStyle = ratio <= cycle ? '#2dd4bf' : 'rgba(161, 161, 173, 0.28)'
        c.fillRect(i * step, (h - bh) / 2, Math.max(1.5, step - 1.5), bh)
      }
    }

    rafId = requestAnimationFrame(animateMonitor)
  }

  rafId = requestAnimationFrame(animateMonitor)

  return () => {
    if (rafId) cancelAnimationFrame(rafId)
  }
}
