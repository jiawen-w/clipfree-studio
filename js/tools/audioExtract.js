import {
  decodeMediaAudio,
  processAudioToWav,
  drawWaveform,
  formatBytes,
  formatDuration,
  downloadBlob,
} from '../utils/media.js'

export function renderAudioExtract(container, ctx) {
  let sampleRate = 16000
  let channels = 1

  container.innerHTML = `
    <div class="ws-grid-2">
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="dropzone" id="aeDrop">
          <input type="file" id="aeFile" accept="video/*,audio/*" class="hidden" />
          <div class="dropzone-icon">♫</div>
          <h3>拖入本地视频或音频（MP4 / MOV / WEBM / MP3）</h3>
          <p>浏览器本地直接解码音轨并重采样为标准 WAV<br />2GB 视频 3 秒压成几 MB 音频，绝不上传服务器</p>
        </div>

        <div class="panel">
          <div class="panel-head"><div class="panel-title">导出参数设置</div></div>
          <div class="panel-body">
            <div class="field">
              <label><span>采样率</span><span class="mono" style="color:var(--teal);">16kHz 适合字幕识别 · 44.1kHz 适合配音</span></label>
              <select class="select" id="aeRate">
                <option value="16000" selected>16,000 Hz（语音识别最佳 · 体积最小）</option>
                <option value="24000">24,000 Hz（均衡清晰）</option>
                <option value="44100">44,100 Hz（CD 级高保真）</option>
              </select>
            </div>
            <div class="field" style="margin-bottom:0;">
              <label><span>声道模式</span></label>
              <select class="select" id="aeChannels">
                <option value="1" selected>单声道 Mono（省 50% 体积）</option>
                <option value="2">立体声 Stereo（保留空间感）</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div class="panel-title">提取结果 &amp; 实时音频波形</div>
          <span id="aeSavedBadge" class="replace-badge hidden">省体积 0%</span>
        </div>
        <div class="panel-body" id="aeResultBody">
          <div class="empty-state">
            拖入任意本地视频或音频后，这里会立刻展示波形图、体积对比与试听控制器
          </div>
        </div>
      </div>
    </div>
  `

  const drop = container.querySelector('#aeDrop')
  const fileInput = container.querySelector('#aeFile')
  const rateSelect = container.querySelector('#aeRate')
  const chSelect = container.querySelector('#aeChannels')
  const resultBody = container.querySelector('#aeResultBody')
  const savedBadge = container.querySelector('#aeSavedBadge')

  const renderResult = () => {
    const shared = ctx.state.audio
    if (!shared) return
    const saved =
      shared.origSize > shared.wavBlob.size
        ? Math.round(((shared.origSize - shared.wavBlob.size) / shared.origSize) * 1000) / 10
        : 0

    savedBadge.textContent = `体积直降 ${saved}%`
    savedBadge.classList.remove('hidden')

    resultBody.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div style="font-size:14px;font-weight:600;color:var(--text-1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
          ${shared.fileName}
        </div>
        <div class="stats-strip">
          <div><div class="k">原文件体积</div><div class="v mono">${formatBytes(shared.origSize)}</div></div>
          <div><div class="k">提取后 WAV</div><div class="v mono" style="color:var(--teal);">${formatBytes(shared.wavBlob.size)}</div></div>
          <div><div class="k">音频时长</div><div class="v mono">${formatDuration(shared.duration)}</div></div>
        </div>
        <canvas class="wave-canvas" id="aeWave"></canvas>
        <audio controls src="${shared.wavUrl}" style="width:100%;height:38px;"></audio>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-primary" id="aeDownload">⬇ 下载无损 WAV</button>
          <button class="btn btn-ghost" id="aeToSub">💬 送到字幕工作台 →</button>
          <button class="btn btn-ghost" id="aeToEnhance">〰 送到音频降噪/裁剪 →</button>
        </div>
      </div>
    `

    requestAnimationFrame(() => {
      drawWaveform(resultBody.querySelector('#aeWave'), shared.renderedBuffer, { color: '#2dd4bf' })
    })

    resultBody.querySelector('#aeDownload').addEventListener('click', () => {
      const base = shared.fileName.replace(/\.[^.]+$/, '')
      downloadBlob(shared.wavBlob, `${base}_${shared.sampleRate}hz.wav`)
      ctx.toast('已开始下载 WAV 音频')
    })
    resultBody.querySelector('#aeToSub').addEventListener('click', () => ctx.navigate('subtitle-studio'))
    resultBody.querySelector('#aeToEnhance').addEventListener('click', () => ctx.navigate('audio-enhance'))
  }

  const processFile = async (file) => {
    sampleRate = Number(rateSelect.value)
    channels = Number(chSelect.value)
    resultBody.innerHTML = `
      <div class="empty-state">
        <div style="color:var(--amber);font-weight:600;margin-bottom:10px;">正在浏览器本地解码并提取音轨...</div>
        <div class="progress-track" style="max-width:320px;margin:0 auto;"><div class="progress-bar" style="width:72%;"></div></div>
      </div>
    `
    try {
      const audioBuffer = await decodeMediaAudio(file)
      const { wavBlob, renderedBuffer, duration } = await processAudioToWav(audioBuffer, {
        sampleRate,
        channels,
      })
      if (ctx.state.audio?.wavUrl) URL.revokeObjectURL(ctx.state.audio.wavUrl)
      ctx.state.audio = {
        fileName: file.name,
        origSize: file.size,
        rawBuffer: audioBuffer,
        renderedBuffer,
        wavBlob,
        wavUrl: URL.createObjectURL(wavBlob),
        duration,
        sampleRate,
      }
      renderResult()
      ctx.toast('本地音频提取完成，原视频未离开你的设备')
    } catch (err) {
      resultBody.innerHTML = `<div class="empty-state" style="color:var(--rose);">${err.message}</div>`
    }
  }

  drop.addEventListener('click', () => fileInput.click())
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover') })
  drop.addEventListener('dragleave', () => drop.classList.remove('dragover'))
  drop.addEventListener('drop', (e) => {
    e.preventDefault()
    drop.classList.remove('dragover')
    if (e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0])
  })
  fileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) processFile(e.target.files[0])
  })

  if (ctx.state.audio) renderResult()
}
