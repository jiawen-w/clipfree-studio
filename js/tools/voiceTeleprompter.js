const DEFAULT_SCRIPT = `欢迎来到 ClipFree Studio。
这是一个完全免费、开源、在浏览器本地运行的剪映替代工作站。

拍摄口播视频时，把你的文案粘贴在这里：
1. 点击「启动全屏提词器」，支持调节滚动速度与超大字号；
2. 如果你使用物理提词器分光镜，一键开启「水平镜像模式」即可完美反射；
3. 录制过程中按空格键可以随时暂停或继续，再也不用花钱买提词器会员！`

export function renderVoiceTeleprompter(container, ctx) {
  let voices = []
  let rafId = null

  container.innerHTML = `
    <div class="ws-grid-2">
      <!-- Script Editor & Free TTS -->
      <div class="panel">
        <div class="panel-head">
          <div class="panel-title">📝 口播文案 &amp; 免费神经音色朗读</div>
          <button class="btn btn-ghost btn-sm" id="btnSyncFromSub">从字幕同步文案</button>
        </div>
        <div class="panel-body">
          <div class="field">
            <label><span>口播脚本（支持无限字数）</span><span class="mono" id="tpWordCount">0 字 · 预计 0 秒</span></label>
            <textarea class="textarea" id="tpScript" rows="11"></textarea>
          </div>

          <div style="padding:14px;border-radius:12px;background:var(--bg-0);border:1px solid var(--border);">
            <div style="font-size:12px;font-weight:600;color:var(--teal);margin-bottom:10px;">
              🔊 免费系统神经音色配音（Edge / macOS / Chrome 内置）
            </div>
            <div class="field">
              <label><span>选择朗读音色</span></label>
              <select class="select" id="ttsVoice"></select>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="field">
                <label><span>语速</span><span class="mono" id="ttsRateVal">1.0x</span></label>
                <input type="range" id="ttsRate" min="0.5" max="1.8" step="0.1" value="1.0" />
              </div>
              <div class="field">
                <label><span>音调</span><span class="mono" id="ttsPitchVal">1.0</span></label>
                <input type="range" id="ttsPitch" min="0.6" max="1.5" step="0.1" value="1.0" />
              </div>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-teal" id="btnSpeak" style="flex:1;">▶ 免费试听朗读</button>
              <button class="btn btn-ghost" id="btnStopSpeak">■ 停止</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Teleprompter Setup -->
      <div class="panel">
        <div class="panel-head">
          <div class="panel-title">📽 专业全屏提词器设置</div>
          <span class="replace-badge">支持镜像分光镜</span>
        </div>
        <div class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="field">
            <label><span>提词字体大小</span><span class="mono" id="tpFontVal">54 px</span></label>
            <input type="range" id="tpFontSize" min="28" max="96" step="2" value="54" />
          </div>
          <div class="field">
            <label><span>自动滚动速度</span><span class="mono" id="tpSpeedVal">42 px/s</span></label>
            <input type="range" id="tpSpeed" min="10" max="140" step="2" value="42" />
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--text-2);cursor:pointer;">
            <input type="checkbox" id="tpMirror" style="accent-color:var(--amber);" />
            开启水平镜像模式（适配实体提词器分光镜）
          </label>

          <div style="padding:14px;border-radius:12px;background:var(--bg-0);border:1px solid var(--border);font-size:12px;color:var(--text-2);line-height:1.7;">
            <strong style="color:var(--amber);">快捷键说明：</strong><br />
            • <span class="mono">Space</span> 空格键：随时暂停 / 继续滚动<br />
            • <span class="mono">↑ / ↓</span> 方向键：实时加快 / 减慢滚动速度<br />
            • <span class="mono">Esc</span> 键：退出全屏提词器
          </div>

          <button class="btn btn-primary btn-lg" id="btnLaunchTp" style="width:100%;">
            ⛶ 启动全屏沉浸提词器
          </button>
        </div>
      </div>
    </div>
  `

  const scriptEl = container.querySelector('#tpScript')
  const wordCountEl = container.querySelector('#tpWordCount')
  const voiceSelect = container.querySelector('#ttsVoice')
  const rateInput = container.querySelector('#ttsRate')
  const pitchInput = container.querySelector('#ttsPitch')
  const fontInput = container.querySelector('#tpFontSize')
  const speedInput = container.querySelector('#tpSpeed')
  const mirrorInput = container.querySelector('#tpMirror')

  scriptEl.value = ctx.state.scriptText || DEFAULT_SCRIPT

  const updateCount = () => {
    const len = scriptEl.value.replace(/\s+/g, '').length
    const sec = Math.ceil(len / 4.2)
    wordCountEl.textContent = `${len} 字 · 预计口播 ${sec} 秒`
    ctx.state.scriptText = scriptEl.value
  }
  scriptEl.addEventListener('input', updateCount)
  updateCount()

  container.querySelector('#btnSyncFromSub').addEventListener('click', () => {
    if (!ctx.state.subtitles.length) return ctx.toast('字幕工作台暂无内容')
    scriptEl.value = ctx.state.subtitles.map((s) => s.text).join('\n')
    updateCount()
    ctx.toast('已同步字幕逐字稿')
  })

  // Load TTS voices
  const populateVoices = () => {
    if (!window.speechSynthesis) return
    voices = window.speechSynthesis.getVoices()
    const sorted = [...voices].sort((a, b) => {
      const aZh = a.lang.startsWith('zh') ? 0 : 1
      const bZh = b.lang.startsWith('zh') ? 0 : 1
      return aZh - bZh
    })
    voiceSelect.innerHTML = sorted.length
      ? sorted.map((v, idx) => `<option value="${idx}">${v.name} (${v.lang})</option>`).join('')
      : '<option value="-1">默认系统语音</option>'
    voices = sorted
  }
  populateVoices()
  if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = populateVoices
  }

  rateInput.addEventListener('input', () => { container.querySelector('#ttsRateVal').textContent = `${rateInput.value}x` })
  pitchInput.addEventListener('input', () => { container.querySelector('#ttsPitchVal').textContent = pitchInput.value })
  fontInput.addEventListener('input', () => { container.querySelector('#tpFontVal').textContent = `${fontInput.value} px` })
  speedInput.addEventListener('input', () => { container.querySelector('#tpSpeedVal').textContent = `${speedInput.value} px/s` })

  container.querySelector('#btnSpeak').addEventListener('click', () => {
    if (!window.speechSynthesis) return ctx.toast('当前浏览器不支持语音合成')
    const txt = scriptEl.value.trim()
    if (!txt) return ctx.toast('请先输入文案')
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(txt)
    const v = voices[Number(voiceSelect.value)]
    if (v) u.voice = v
    u.rate = Number(rateInput.value)
    u.pitch = Number(pitchInput.value)
    window.speechSynthesis.speak(u)
    ctx.toast('开始免费朗读配音')
  })

  container.querySelector('#btnStopSpeak').addEventListener('click', () => {
    if (window.speechSynthesis) window.speechSynthesis.cancel()
  })

  // Fullscreen Teleprompter
  const launchTeleprompter = () => {
    if (!scriptEl.value.trim()) {
      ctx.toast('请先输入口播文案再启动提词器')
      return
    }
    const root = document.getElementById('teleprompterRoot')
    let playing = true
    let speed = Number(speedInput.value)
    let fontSize = Number(fontInput.value)
    let mirrored = mirrorInput.checked
    let lastTs = 0

    const syncMainControls = () => {
      speedInput.value = speed
      container.querySelector('#tpSpeedVal').textContent = `${speed} px/s`
      fontInput.value = fontSize
      container.querySelector('#tpFontVal').textContent = `${fontSize} px`
      mirrorInput.checked = mirrored
    }

    root.innerHTML = `
      <div class="teleprompter-fullscreen">
        <div class="tp-controls">
          <div style="display:flex;gap:8px;align-items:center;">
            <button class="btn btn-primary btn-sm" id="tpPlayPause">⏸ 暂停 (Space)</button>
            <button class="btn btn-ghost btn-sm" id="tpReset">↺ 回到顶部</button>
            <button class="btn btn-ghost btn-sm" id="tpMirrorToggle">${mirrored ? '✓ 已镜像' : '⇄ 镜像'}</button>
          </div>
          <div style="display:flex;gap:14px;align-items:center;font-size:12px;">
            <span>速度 <strong class="mono" id="tpLiveSpd">${speed}</strong></span>
            <input type="range" id="tpLiveSpeedRange" min="10" max="140" value="${speed}" style="width:110px;" />
            <span>字号 <strong class="mono" id="tpLiveFnt">${fontSize}</strong></span>
            <input type="range" id="tpLiveFontRange" min="28" max="96" value="${fontSize}" style="width:100px;" />
            <button class="btn btn-danger btn-sm" id="tpExit">✕ 退出 (Esc)</button>
          </div>
        </div>
        <div class="tp-guide-line"></div>
        <div class="tp-stage" id="tpStage">
          <div class="tp-text ${mirrored ? 'mirrored' : ''}" id="tpText" style="font-size:${fontSize}px;"></div>
        </div>
      </div>
    `

    const stage = root.querySelector('#tpStage')
    const textEl = root.querySelector('#tpText')
    const playBtn = root.querySelector('#tpPlayPause')
    textEl.textContent = scriptEl.value

    const tick = (ts) => {
      if (!lastTs) lastTs = ts
      const dt = (ts - lastTs) / 1000
      lastTs = ts
      if (playing) {
        stage.scrollTop += speed * dt
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)

    const togglePlay = () => {
      playing = !playing
      playBtn.textContent = playing ? '⏸ 暂停 (Space)' : '▶ 继续 (Space)'
    }

    const close = () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKey)
      syncMainControls()
      root.innerHTML = ''
    }

    const onKey = (e) => {
      if (e.code === 'Space') { e.preventDefault(); togglePlay() }
      else if (e.code === 'Escape') close()
      else if (e.code === 'ArrowUp') { speed = Math.min(140, speed + 8); root.querySelector('#tpLiveSpd').textContent = speed; root.querySelector('#tpLiveSpeedRange').value = speed; syncMainControls() }
      else if (e.code === 'ArrowDown') { speed = Math.max(10, speed - 8); root.querySelector('#tpLiveSpd').textContent = speed; root.querySelector('#tpLiveSpeedRange').value = speed; syncMainControls() }
    }
    window.addEventListener('keydown', onKey)

    playBtn.addEventListener('click', togglePlay)
    root.querySelector('#tpReset').addEventListener('click', () => { stage.scrollTop = 0 })
    root.querySelector('#tpMirrorToggle').addEventListener('click', (e) => {
      mirrored = !mirrored
      textEl.classList.toggle('mirrored', mirrored)
      e.target.textContent = mirrored ? '✓ 已镜像' : '⇄ 镜像'
      syncMainControls()
    })
    root.querySelector('#tpLiveSpeedRange').addEventListener('input', (e) => {
      speed = Number(e.target.value)
      root.querySelector('#tpLiveSpd').textContent = speed
      syncMainControls()
    })
    root.querySelector('#tpLiveFontRange').addEventListener('input', (e) => {
      fontSize = Number(e.target.value)
      textEl.style.fontSize = `${fontSize}px`
      root.querySelector('#tpLiveFnt').textContent = fontSize
      syncMainControls()
    })
    root.querySelector('#tpExit').addEventListener('click', close)
  }

  container.querySelector('#btnLaunchTp').addEventListener('click', launchTeleprompter)

  return () => {
    if (window.speechSynthesis) window.speechSynthesis.cancel()
    if (rafId) cancelAnimationFrame(rafId)
  }
}
