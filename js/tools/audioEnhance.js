import {
  decodeMediaAudio,
  processAudioToWav,
  drawWaveform,
  formatDuration,
  formatBytes,
  downloadBlob,
} from '../utils/media.js'

export function renderAudioEnhance(container, ctx) {
  let rawBuffer = ctx.state.audio?.rawBuffer || null
  let fileName = ctx.state.audio?.fileName || ''
  let processedUrl = null
  let processedBlob = null

  container.innerHTML = `
    <div class="ws-grid-2">
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="dropzone" id="enhDrop" style="padding:24px 18px;">
          <input type="file" id="enhFile" accept="video/*,audio/*" class="hidden" />
          <div class="dropzone-icon" style="width:42px;height:42px;font-size:18px;">〰</div>
          <h3>${rawBuffer ? `当前已载入：${fileName}` : '拖入音频或视频文件'}</h3>
          <p>支持点击更换文件 · 全部音频滤波在本地 Web Audio 引擎运行</p>
        </div>

        <div class="panel">
          <div class="panel-head"><div class="panel-title">🎛 人声增强与裁剪参数</div></div>
          <div class="panel-body">
            <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
                <input type="checkbox" id="enhDenoise" checked style="accent-color:var(--teal);" />
                <span>人声降噪滤波（切掉 90Hz 低频嗡嗡声 + 高频嘶嘶底噪 + 人声清晰度增强）</span>
              </label>
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
                <input type="checkbox" id="enhNorm" checked style="accent-color:var(--teal);" />
                <span>智能音量标准化 &amp; 动态防爆音压缩</span>
              </label>
            </div>

            <div class="field">
              <label><span>音量增益</span><span class="mono" id="enhGainVal">0 dB</span></label>
              <input type="range" id="enhGain" min="-12" max="12" step="1" value="0" />
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="field">
                <label><span>起点裁剪 (秒)</span><span class="mono" id="enhStartVal">0.0s</span></label>
                <input type="range" id="enhStart" min="0" max="10" step="0.1" value="0" />
              </div>
              <div class="field">
                <label><span>终点裁剪 (秒)</span><span class="mono" id="enhEndVal">10.0s</span></label>
                <input type="range" id="enhEnd" min="0.1" max="10" step="0.1" value="10" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="field">
                <label><span>淡入 Fade In (秒)</span><span class="mono" id="enhFadeInVal">0.5s</span></label>
                <input type="range" id="enhFadeIn" min="0" max="5" step="0.1" value="0.5" />
              </div>
              <div class="field">
                <label><span>淡出 Fade Out (秒)</span><span class="mono" id="enhFadeOutVal">0.8s</span></label>
                <input type="range" id="enhFadeOut" min="0" max="5" step="0.1" value="0.8" />
              </div>
            </div>

            <button class="btn btn-primary" id="btnProcessAudio" style="width:100%;" ${rawBuffer ? '' : 'disabled'}>
              ⚡ 立即降噪渲染并试听
            </button>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div class="panel-title">波形区间预览 &amp; 处理结果</div>
          <span class="replace-badge">44.1kHz 无损导出</span>
        </div>
        <div class="panel-body" style="display:flex;flex-direction:column;gap:16px;">
          <canvas class="wave-canvas" id="enhWave" style="height:130px;"></canvas>
          <div id="enhOutputArea">
            <div class="empty-state">设置左侧降噪与裁剪参数后，点击「立即降噪渲染并试听」</div>
          </div>
        </div>
      </div>
    </div>
  `

  const drop = container.querySelector('#enhDrop')
  const fileInput = container.querySelector('#enhFile')
  const startSlider = container.querySelector('#enhStart')
  const endSlider = container.querySelector('#enhEnd')
  const gainSlider = container.querySelector('#enhGain')
  const fadeInSlider = container.querySelector('#enhFadeIn')
  const fadeOutSlider = container.querySelector('#enhFadeOut')
  const processBtn = container.querySelector('#btnProcessAudio')
  const waveCanvas = container.querySelector('#enhWave')
  const outputArea = container.querySelector('#enhOutputArea')

  const refreshSlidersForBuffer = () => {
    if (!rawBuffer) return
    const dur = Number(rawBuffer.duration.toFixed(1))
    startSlider.max = dur
    endSlider.max = dur
    startSlider.value = 0
    endSlider.value = dur
    container.querySelector('#enhStartVal').textContent = '0.0s'
    container.querySelector('#enhEndVal').textContent = `${dur}s`
    processBtn.disabled = false
    requestAnimationFrame(() => drawWaveform(waveCanvas, rawBuffer, { color: '#f5a623', startSec: 0, endSec: dur }))
  }

  const redrawSelection = (changed) => {
    let s = Number(startSlider.value)
    let e = Number(endSlider.value)
    const maxDur = Number(endSlider.max) || 10
    if (changed === 'start' && s >= e - 0.1) {
      e = Math.min(maxDur, Number((s + 0.1).toFixed(1)))
      if (e <= s) s = Math.max(0, Number((e - 0.1).toFixed(1)))
      startSlider.value = s
      endSlider.value = e
    } else if (changed === 'end' && e <= s + 0.1) {
      s = Math.max(0, Number((e - 0.1).toFixed(1)))
      if (e <= s) e = Math.min(maxDur, Number((s + 0.1).toFixed(1)))
      startSlider.value = s
      endSlider.value = e
    }
    container.querySelector('#enhStartVal').textContent = `${s.toFixed(1)}s`
    container.querySelector('#enhEndVal').textContent = `${e.toFixed(1)}s`
    if (rawBuffer) {
      drawWaveform(waveCanvas, rawBuffer, { color: '#f5a623', startSec: s, endSec: e })
    }
  }

  startSlider.addEventListener('input', () => redrawSelection('start'))
  endSlider.addEventListener('input', () => redrawSelection('end'))
  gainSlider.addEventListener('input', () => { container.querySelector('#enhGainVal').textContent = `${gainSlider.value} dB` })
  fadeInSlider.addEventListener('input', () => { container.querySelector('#enhFadeInVal').textContent = `${fadeInSlider.value}s` })
  fadeOutSlider.addEventListener('input', () => { container.querySelector('#enhFadeOutVal').textContent = `${fadeOutSlider.value}s` })

  const loadFile = async (file) => {
    try {
      rawBuffer = await decodeMediaAudio(file)
      fileName = file.name
      drop.querySelector('h3').textContent = `当前已载入：${fileName}`
      refreshSlidersForBuffer()
      ctx.toast('音频载入成功，可拖动滑块设置裁剪区间')
    } catch (err) {
      ctx.toast(err.message)
    }
  }

  drop.addEventListener('click', () => fileInput.click())
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover') })
  drop.addEventListener('dragleave', () => drop.classList.remove('dragover'))
  drop.addEventListener('drop', (e) => {
    e.preventDefault()
    drop.classList.remove('dragover')
    if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0])
  })
  fileInput.addEventListener('change', (e) => { if (e.target.files[0]) loadFile(e.target.files[0]) })

  processBtn.addEventListener('click', async () => {
    if (!rawBuffer) return
    processBtn.disabled = true
    processBtn.textContent = '正在本地滤波渲染...'
    try {
      const { wavBlob, duration } = await processAudioToWav(rawBuffer, {
        sampleRate: 44100,
        channels: Math.min(2, rawBuffer.numberOfChannels),
        startSec: Number(startSlider.value),
        endSec: Number(endSlider.value),
        denoise: container.querySelector('#enhDenoise').checked,
        normalize: container.querySelector('#enhNorm').checked,
        gainDb: Number(gainSlider.value),
        fadeInSec: Number(fadeInSlider.value),
        fadeOutSec: Number(fadeOutSlider.value),
      })
      if (processedUrl) URL.revokeObjectURL(processedUrl)
      processedBlob = wavBlob
      processedUrl = URL.createObjectURL(wavBlob)

      outputArea.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="stats-strip">
            <div><div class="k">输出时长</div><div class="v mono">${formatDuration(duration)}</div></div>
            <div><div class="k">文件体积</div><div class="v mono" style="color:var(--teal);">${formatBytes(wavBlob.size)}</div></div>
            <div><div class="k">输出规格</div><div class="v mono">44.1kHz WAV</div></div>
          </div>
          <audio controls src="${processedUrl}" style="width:100%;height:38px;"></audio>
          <button class="btn btn-teal" id="btnDownEnhanced" style="width:100%;">⬇ 下载降噪优化后的 WAV</button>
        </div>
      `
      outputArea.querySelector('#btnDownEnhanced').addEventListener('click', () => {
        downloadBlob(processedBlob, `${(fileName || 'audio').replace(/\.[^.]+$/, '')}_enhanced.wav`)
      })
      ctx.toast('人声降噪与优化渲染完成！')
    } catch (err) {
      ctx.toast(err.message)
    } finally {
      processBtn.disabled = false
      processBtn.textContent = '⚡ 立即降噪渲染并试听'
    }
  })

  if (rawBuffer) refreshSlidersForBuffer()
}
