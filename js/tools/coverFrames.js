import { encodeGif } from '../utils/gifEncoder.js'
import { downloadBlob, formatBytes } from '../utils/media.js'

export function renderCoverFrames(container, ctx) {
  let videoUrl = null
  let capturedFrames = []

  container.innerHTML = `
    <div class="ws-grid-2">
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="dropzone" id="cfDrop" style="padding:24px 18px;">
          <input type="file" id="cfFile" accept="video/*" class="hidden" />
          <div class="dropzone-icon" style="width:42px;height:42px;font-size:18px;">🎞</div>
          <h3>拖入本地视频（MP4 / MOV / WEBM）</h3>
          <p>逐帧精准截取高清无损封面，或一键将精彩片段转为循环 GIF 动图</p>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div class="panel-title">视频监视器</div>
            <span class="mono" id="cfTimecode" style="font-size:12px;color:var(--amber);">00:00.00</span>
          </div>
          <div class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
            <div class="preview-stage">
              <video id="cfVideo" controls muted playsinline style="display:none;"></video>
              <div id="cfPlaceholder" style="color:var(--text-3);font-size:13px;">请先拖入视频文件</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary" id="btnSnapFrame" disabled style="flex:1;">📸 截取当前高清帧</button>
              <button class="btn btn-ghost" id="btnBatchSnap" disabled>✨ 等间隔抽 6 帧</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: GIF Maker + Captured Frames Gallery (Balanced Layout) -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="panel">
          <div class="panel-head">
            <div class="panel-title">🔁 离线 GIF 动图制作</div>
            <span class="replace-badge">纯 JS 无水印</span>
          </div>
          <div class="panel-body">
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
              <div class="field">
                <label><span>起点(秒)</span></label>
                <input type="number" class="input mono" id="gifStart" value="0" min="0" step="0.5" />
              </div>
              <div class="field">
                <label><span>时长(0.5~8秒)</span></label>
                <input type="number" class="input mono" id="gifDur" value="3" min="0.5" max="8" step="0.5" />
              </div>
              <div class="field">
                <label><span>帧率 FPS</span></label>
                <select class="select" id="gifFps">
                  <option value="6">6 fps（体积小）</option>
                  <option value="10" selected>10 fps（流畅）</option>
                  <option value="12">12 fps（丝滑）</option>
                </select>
              </div>
            </div>
            <button class="btn btn-teal" id="btnMakeGif" disabled style="width:100%;">
              ⚡ 本地合成循环 GIF 动图
            </button>
            <div id="gifResult" style="margin-top:12px;"></div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div class="panel-title">已截取的高清候选封面（<span id="cfCount">0</span>）</div>
            <button class="btn btn-ghost btn-sm" id="btnClearFrames">清空画廊</button>
          </div>
          <div class="panel-body">
            <div id="frameGallery" class="frame-grid">
              <div class="empty-state" style="grid-column:1/-1;">
                截取的画面会显示在这里，支持一键下载 PNG 或直接「送到爆款封面工坊」加标题排版
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `

  const drop = container.querySelector('#cfDrop')
  const fileInput = container.querySelector('#cfFile')
  const video = container.querySelector('#cfVideo')
  const placeholder = container.querySelector('#cfPlaceholder')
  const timecodeEl = container.querySelector('#cfTimecode')
  const snapBtn = container.querySelector('#btnSnapFrame')
  const batchBtn = container.querySelector('#btnBatchSnap')
  const gifBtn = container.querySelector('#btnMakeGif')
  const gallery = container.querySelector('#frameGallery')
  const countEl = container.querySelector('#cfCount')

  const renderGallery = () => {
    countEl.textContent = capturedFrames.length
    if (!capturedFrames.length) {
      gallery.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">截取的画面会显示在这里，支持一键下载 PNG 或直接「送到爆款封面工坊」加标题排版</div>`
      return
    }
    gallery.innerHTML = ''
    capturedFrames.forEach((f, idx) => {
      const card = document.createElement('div')
      card.className = 'frame-card'
      card.innerHTML = `
        <img src="${f.dataUrl}" alt="Frame ${idx + 1}" />
        <div class="frame-card-foot">
          <span class="mono" style="color:var(--text-3);">${f.timeLabel}</span>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-ghost btn-sm to-cover" style="padding:3px 7px;font-size:11px;color:var(--amber);">做封面</button>
            <button class="btn btn-ghost btn-sm dl-frame" style="padding:3px 7px;font-size:11px;">⬇</button>
          </div>
        </div>
      `
      card.querySelector('.to-cover').addEventListener('click', () => {
        ctx.state.coverImageDataUrl = f.dataUrl
        ctx.navigate('cover-designer')
        ctx.toast('已将该高清帧送入爆款封面工坊')
      })
      card.querySelector('.dl-frame').addEventListener('click', () => {
        const a = document.createElement('a')
        a.href = f.dataUrl
        a.download = `clipfree_frame_${f.timeLabel.replace(/[:.]/g, '-')}.png`
        a.click()
      })
      gallery.appendChild(card)
    })
  }

  const captureCurrentFrame = () => {
    if (!video.videoWidth) return null
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    const dataUrl = canvas.toDataURL('image/png')
    const t = video.currentTime
    const timeLabel = `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`
    return { dataUrl, timeLabel }
  }

  const seekVideo = (timeSec) =>
    new Promise((resolve) => {
      const onSeeked = () => {
        video.removeEventListener('seeked', onSeeked)
        resolve()
      }
      video.addEventListener('seeked', onSeeked)
      video.currentTime = Math.min(Math.max(0, timeSec), Math.max(0, video.duration - 0.05))
    })

  const loadVideo = (file) => {
    if (videoUrl) URL.revokeObjectURL(videoUrl)
    videoUrl = URL.createObjectURL(file)
    video.src = videoUrl
    video.style.display = 'block'
    placeholder.style.display = 'none'
    video.onloadedmetadata = () => {
      snapBtn.disabled = false
      batchBtn.disabled = false
      gifBtn.disabled = false
      ctx.toast(`视频已载入 (${video.videoWidth}×${video.videoHeight})`)
    }
  }

  video.addEventListener('timeupdate', () => {
    const t = video.currentTime
    timecodeEl.textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`
  })

  drop.addEventListener('click', () => fileInput.click())
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover') })
  drop.addEventListener('dragleave', () => drop.classList.remove('dragover'))
  drop.addEventListener('drop', (e) => {
    e.preventDefault()
    drop.classList.remove('dragover')
    if (e.dataTransfer.files[0]) loadVideo(e.dataTransfer.files[0])
  })
  fileInput.addEventListener('change', (e) => { if (e.target.files[0]) loadVideo(e.target.files[0]) })

  snapBtn.addEventListener('click', () => {
    const f = captureCurrentFrame()
    if (f) {
      capturedFrames.unshift(f)
      renderGallery()
      ctx.toast('已截取当前高清帧')
    }
  })

  batchBtn.addEventListener('click', async () => {
    if (!video.duration) return
    batchBtn.disabled = true
    batchBtn.textContent = '抽帧中...'
    video.pause()
    const count = 6
    for (let i = 0; i < count; i++) {
      const target = ((i + 0.5) / count) * video.duration
      await seekVideo(target)
      const f = captureCurrentFrame()
      if (f) capturedFrames.push(f)
    }
    renderGallery()
    batchBtn.disabled = false
    batchBtn.textContent = '✨ 等间隔抽 6 帧'
    ctx.toast('已批量抽取 6 张高清候选封面')
  })

  gifBtn.addEventListener('click', async () => {
    if (!video.duration) return
    const start = Number(container.querySelector('#gifStart').value) || 0
    const dur = Math.min(8, Math.max(0.5, Number(container.querySelector('#gifDur').value) || 3))
    const fps = Number(container.querySelector('#gifFps').value) || 10
    const totalFrames = Math.max(2, Math.floor(dur * fps))

    const targetW = Math.min(480, video.videoWidth)
    const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW)
    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const cctx = canvas.getContext('2d', { willReadFrequently: true })

    gifBtn.disabled = true
    video.pause()
    const frames = []
    for (let i = 0; i < totalFrames; i++) {
      gifBtn.textContent = `采样帧 ${i + 1}/${totalFrames}...`
      await seekVideo(start + i / fps)
      cctx.drawImage(video, 0, 0, targetW, targetH)
      frames.push(cctx.getImageData(0, 0, targetW, targetH))
    }

    gifBtn.textContent = '正在编码 GIF89a...'
    await new Promise((r) => setTimeout(r, 30))
    const gifBlob = encodeGif(frames, targetW, targetH, Math.round(100 / fps))
    const gifUrl = URL.createObjectURL(gifBlob)

    const resBox = container.querySelector('#gifResult')
    resBox.innerHTML = `
      <div style="border:1px solid var(--border);border-radius:10px;padding:12px;background:var(--bg-0);display:flex;flex-direction:column;gap:10px;">
        <img src="${gifUrl}" style="max-width:100%;border-radius:8px;margin:0 auto;display:block;" />
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
          <span class="mono" style="color:var(--teal);">${targetW}×${targetH} · ${formatBytes(gifBlob.size)}</span>
          <button class="btn btn-primary btn-sm" id="btnDownGif">⬇ 下载 GIF</button>
        </div>
      </div>
    `
    resBox.querySelector('#btnDownGif').addEventListener('click', () => downloadBlob(gifBlob, 'clipfree_clip.gif'))
    gifBtn.disabled = false
    gifBtn.textContent = '⚡ 本地合成循环 GIF 动图'
    ctx.toast('GIF 动图本地合成完成！')
  })

  const gifStartInput = container.querySelector('#gifStart')
  const gifDurInput = container.querySelector('#gifDur')

  const clampGifInputs = () => {
    let s = Number(gifStartInput.value)
    if (Number.isNaN(s) || s < 0) s = 0
    if (video.duration && s >= video.duration) s = Math.max(0, Number((video.duration - 0.5).toFixed(1)))
    gifStartInput.value = s

    let d = Number(gifDurInput.value)
    if (Number.isNaN(d) || d < 0.5) d = 0.5
    if (d > 8) d = 8
    gifDurInput.value = d
  }
  gifStartInput.addEventListener('change', clampGifInputs)
  gifDurInput.addEventListener('change', clampGifInputs)

  container.querySelector('#btnClearFrames').addEventListener('click', () => {
    if (!capturedFrames.length) {
      ctx.toast('画廊已经是空的')
      return
    }
    capturedFrames = []
    renderGallery()
    ctx.toast('已清空候选封面画廊')
  })

  return () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl)
  }
}
