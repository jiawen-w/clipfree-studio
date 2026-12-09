import { downloadBlob, formatBytes } from '../utils/media.js'

const FILTERS = {
  none: { label: '原片无滤镜', css: 'none' },
  film: { label: '暖阳胶片', css: 'contrast(1.08) saturate(1.22) sepia(0.18)' },
  cinema: { label: '青橙电影', css: 'contrast(1.16) saturate(1.15) hue-rotate(-8deg)' },
  cyber: { label: '冷调赛博', css: 'contrast(1.2) saturate(1.3) hue-rotate(15deg) brightness(0.95)' },
  noir: { label: '黑白默片', css: 'grayscale(1) contrast(1.28)' },
  vivid: { label: '通透提亮', css: 'brightness(1.08) contrast(1.08) saturate(1.25)' },
}

export function renderVideoProcessor(container, ctx) {
  let videoUrl = null
  let exporting = false

  container.innerHTML = `
    <div class="ws-grid-2">
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="dropzone" id="vpDrop" style="padding:24px 18px;">
          <input type="file" id="vpFile" accept="video/*" class="hidden" />
          <div class="dropzone-icon" style="width:42px;height:42px;font-size:18px;">🎬</div>
          <h3>拖入本地视频（MP4 / MOV / WEBM）</h3>
          <p>浏览器内实时调色、裁剪起止点、倍速、一键静音与画幅裁切，无水印直接导出</p>
        </div>

        <div class="panel">
          <div class="panel-head"><div class="panel-title">🎛 剪辑与调色参数</div></div>
          <div class="panel-body">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div class="field">
                <label><span>入点 In (秒)</span></label>
                <input type="number" class="input mono" id="vpStart" value="0" min="0" step="0.5" />
              </div>
              <div class="field">
                <label><span>出点 Out (秒)</span></label>
                <input type="number" class="input mono" id="vpEnd" value="10" min="0.5" step="0.5" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div class="field">
                <label><span>播放倍速</span></label>
                <select class="select" id="vpSpeed">
                  <option value="0.5">0.5x 慢动作</option>
                  <option value="0.75">0.75x 舒缓</option>
                  <option value="1" selected>1.0x 原速</option>
                  <option value="1.25">1.25x 紧凑口播</option>
                  <option value="1.5">1.5x 快节奏</option>
                  <option value="2">2.0x 极速</option>
                </select>
              </div>
              <div class="field">
                <label><span>输出画幅裁切</span></label>
                <select class="select" id="vpAspect">
                  <option value="orig" selected>保持原画幅</option>
                  <option value="16:9">16:9 横屏</option>
                  <option value="9:16">9:16 抖音竖屏</option>
                  <option value="1:1">1:1 方形</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label><span>电影调色滤镜</span></label>
              <div class="preset-grid" id="vpFilterBtns">
                ${Object.entries(FILTERS)
                  .map(
                    ([k, v], i) => `<button class="preset-btn ${i === 0 ? 'active' : ''}" data-filter="${k}">${v.label}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--text-2);margin-bottom:16px;cursor:pointer;">
              <input type="checkbox" id="vpMute" style="accent-color:var(--amber);" />
              一键消除原视频声音（静音导出）
            </label>

            <button class="btn btn-primary" id="btnExportVideo" disabled style="width:100%;">
              🎬 实时渲染并无水印导出视频
            </button>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div class="panel-title">实时调色监视器</div>
          <span class="replace-badge">零水印导出</span>
        </div>
        <div class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="preview-stage">
            <video id="vpVideo" controls playsinline style="display:none;"></video>
            <div id="vpPlaceholder" style="color:var(--text-3);font-size:13px;">拖入视频后可实时预览滤镜效果</div>
          </div>
          <div id="vpProgressBox" class="hidden">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;">
              <span id="vpStatus" style="color:var(--amber);">正在本地渲染导出...</span>
              <span class="mono" id="vpPct">0%</span>
            </div>
            <div class="progress-track"><div class="progress-bar" id="vpBar"></div></div>
          </div>
          <div id="vpResult"></div>
        </div>
      </div>
    </div>
  `

  let selectedFilter = 'none'
  const drop = container.querySelector('#vpDrop')
  const fileInput = container.querySelector('#vpFile')
  const video = container.querySelector('#vpVideo')
  const placeholder = container.querySelector('#vpPlaceholder')
  const startInput = container.querySelector('#vpStart')
  const endInput = container.querySelector('#vpEnd')
  const speedSelect = container.querySelector('#vpSpeed')
  const aspectSelect = container.querySelector('#vpAspect')
  const muteCheck = container.querySelector('#vpMute')
  const exportBtn = container.querySelector('#btnExportVideo')

  container.querySelectorAll('#vpFilterBtns button').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('#vpFilterBtns button').forEach((b) => b.classList.remove('active'))
      btn.classList.add('active')
      selectedFilter = btn.dataset.filter
      video.style.filter = FILTERS[selectedFilter].css
    })
  })

  const clampTrimInputs = () => {
    const maxDur = video.duration ? Number(video.duration.toFixed(1)) : 3600
    let s = Number(startInput.value)
    let e = Number(endInput.value)
    if (Number.isNaN(s) || s < 0) s = 0
    if (s > maxDur - 0.5) s = Math.max(0, Number((maxDur - 0.5).toFixed(1)))
    if (Number.isNaN(e) || e < s + 0.5) e = Math.min(maxDur, Number((s + 0.5).toFixed(1)))
    if (e > maxDur) e = maxDur
    startInput.value = s
    endInput.value = e
  }

  startInput.addEventListener('change', clampTrimInputs)
  endInput.addEventListener('change', clampTrimInputs)

  speedSelect.addEventListener('change', () => {
    video.playbackRate = Number(speedSelect.value)
  })
  muteCheck.addEventListener('change', () => {
    video.muted = muteCheck.checked
  })

  const loadVideo = (file) => {
    if (videoUrl) URL.revokeObjectURL(videoUrl)
    videoUrl = URL.createObjectURL(file)
    video.src = videoUrl
    video.style.display = 'block'
    placeholder.style.display = 'none'
    video.onloadedmetadata = () => {
      startInput.value = 0
      endInput.value = Number(video.duration.toFixed(1))
      endInput.max = Number(video.duration.toFixed(1))
      exportBtn.disabled = false
      ctx.toast('视频已载入，可实时切换滤镜预览')
    }
  }

  drop.addEventListener('click', () => fileInput.click())
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover') })
  drop.addEventListener('dragleave', () => drop.classList.remove('dragover'))
  drop.addEventListener('drop', (e) => {
    e.preventDefault()
    drop.classList.remove('dragover')
    if (e.dataTransfer.files[0]) loadVideo(e.dataTransfer.files[0])
  })
  fileInput.addEventListener('change', (e) => { if (e.target.files[0]) loadVideo(e.target.files[0]) })

  exportBtn.addEventListener('click', async () => {
    if (exporting || !video.duration) return
    if (typeof MediaRecorder === 'undefined') {
      return ctx.toast('当前浏览器不支持 MediaRecorder 本地导出，请使用 Chrome / Edge')
    }

    exporting = true
    exportBtn.disabled = true
    const pBox = container.querySelector('#vpProgressBox')
    const pBar = container.querySelector('#vpBar')
    const pPct = container.querySelector('#vpPct')
    pBox.classList.remove('hidden')

    const start = Math.max(0, Number(startInput.value) || 0)
    const end = Math.min(video.duration, Math.max(start + 0.5, Number(endInput.value) || video.duration))
    const speed = Number(speedSelect.value) || 1
    const aspect = aspectSelect.value
    const muted = muteCheck.checked

    // Compute output dimensions
    let outW = video.videoWidth
    let outH = video.videoHeight
    if (aspect === '16:9') { outW = Math.min(1280, outW); outH = Math.round((outW * 9) / 16) }
    else if (aspect === '9:16') { outH = Math.min(1280, outH); outW = Math.round((outH * 9) / 16) }
    else if (aspect === '1:1') { const s = Math.min(720, outW, outH); outW = s; outH = s }

    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const cctx = canvas.getContext('2d')

    const canvasStream = canvas.captureStream(30)
    const tracks = [...canvasStream.getVideoTracks()]

    if (!muted && video.captureStream) {
      try {
        const vStream = video.captureStream()
        const aTracks = vStream.getAudioTracks()
        if (aTracks.length) tracks.push(aTracks[0])
      } catch {}
    }

    const combined = new MediaStream(tracks)
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm'

    const recorder = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 4_000_000 })
    const chunks = []
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' })
      const outUrl = URL.createObjectURL(blob)
      pBar.style.width = '100%'
      pPct.textContent = '100%'
      const resEl = container.querySelector('#vpResult')
      resEl.innerHTML = `
        <div style="border:1px solid rgba(45,212,191,0.35);border-radius:12px;padding:14px;background:var(--bg-0);display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <div style="font-size:12px;">
            <div style="color:var(--teal);font-weight:600;">无水印视频导出成功！</div>
            <div class="mono" style="color:var(--text-3);margin-top:2px;">${outW}×${outH} · ${formatBytes(blob.size)}</div>
          </div>
          <button class="btn btn-teal btn-sm" id="btnDownVid">⬇ 下载视频</button>
        </div>
      `
      resEl.querySelector('#btnDownVid').addEventListener('click', () => {
        downloadBlob(blob, 'clipfree_edited.webm')
        URL.revokeObjectURL(outUrl)
      })
      exporting = false
      exportBtn.disabled = false
      ctx.toast('无水印视频已渲染完成')
    }

    video.pause()
    video.currentTime = start
    video.playbackRate = speed
    video.muted = muted

    await new Promise((r) => {
      const h = () => { video.removeEventListener('seeked', h); r() }
      video.addEventListener('seeked', h)
    })

    recorder.start(200)
    await video.play()

    const drawLoop = () => {
      if (!exporting) return
      const pct = Math.min(100, Math.round(((video.currentTime - start) / (end - start)) * 100))
      pBar.style.width = `${pct}%`
      pPct.textContent = `${pct}%`

      cctx.filter = FILTERS[selectedFilter].css
      const scale = Math.max(outW / video.videoWidth, outH / video.videoHeight)
      const dw = video.videoWidth * scale
      const dh = video.videoHeight * scale
      cctx.drawImage(video, (outW - dw) / 2, (outH - dh) / 2, dw, dh)

      if (video.currentTime >= end || video.ended) {
        video.pause()
        recorder.stop()
        return
      }
      requestAnimationFrame(drawLoop)
    }
    requestAnimationFrame(drawLoop)
  })

  return () => {
    exporting = false
    if (videoUrl) URL.revokeObjectURL(videoUrl)
  }
}
