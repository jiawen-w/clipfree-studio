import {
  formatSrtTime,
  parseSubtitleFile,
  exportSrt,
  exportVtt,
  exportLrc,
  exportTxt,
  shiftSubtitles,
  cleanFillerWords,
  splitLongSubtitles,
} from '../utils/srt.js'
import { downloadText } from '../utils/media.js'
import { transcribeWithByok } from '../utils/ai.js'

const SAMPLE_SUBS = [
  { id: 1, start: 0.2, end: 3.1, text: '剪映现在识别个字幕都要开会员，其实完全不用花这个冤枉钱。', translated: '' },
  { id: 2, start: 3.3, end: 6.9, text: '嗯，今天分享一个开源免费的浏览器暗房工具，原视频根本不用上传。', translated: '' },
  { id: 3, start: 7.1, end: 11.2, text: '你可以直接实时语音听写，或者把导出的标准 SRT 字幕拖回剪映里免费用。', translated: '' },
  { id: 4, start: 11.5, end: 15.0, text: '还支持毫秒级时间轴整体平移、竖屏自动断行，以及一键去除口播口癖。', translated: '' },
]

export function renderSubtitleStudio(container, ctx) {
  let recognition = null
  let listening = false
  let listenStartTime = 0

  container.innerHTML = `
    <div class="ws-grid-2">
      <div style="display:flex;flex-direction:column;gap:16px;">
        <!-- Free Browser Speech Recognition -->
        <div class="panel">
          <div class="panel-head">
            <div class="panel-title">🎙 免费语音实时听写（浏览器原生）</div>
            <span class="replace-badge">¥0 免费</span>
          </div>
          <div class="panel-body">
            <p style="font-size:12px;color:var(--text-2);line-height:1.6;margin-bottom:14px;">
              无需任何 API Key：点击下方开始听写，对着麦克风朗读或外放视频声音，系统自动按说话时间记录标准时间轴字幕。
            </p>
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;">
              <select class="select" id="srLang" style="max-width:160px;">
                <option value="zh-CN">中文（普通话）</option>
                <option value="en-US">English (US)</option>
                <option value="ja-JP">日本語</option>
                <option value="zh-HK">粤语（香港）</option>
              </select>
              <button class="btn btn-primary" id="btnToggleListen" style="flex:1;">● 开始免费听写</button>
            </div>
            <div id="liveInterim" style="min-height:36px;padding:8px 10px;border-radius:8px;background:var(--bg-0);border:1px solid var(--border);font-size:12px;color:var(--text-3);">
              实时识别预览区（支持 Chrome / Edge / Safari）...
            </div>
          </div>
        </div>

        <!-- Audio to Subtitle (BYOK) & File Import -->
        <div class="panel">
          <div class="panel-head">
            <div class="panel-title">⚡ 导入字幕 / 可选云端音频转写</div>
          </div>
          <div class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
            <input type="file" id="subFileInput" accept=".srt,.vtt,.lrc,.txt" class="hidden" />
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-ghost" id="btnImportSub" style="flex:1;">📂 导入 SRT/VTT/LRC</button>
              <button class="btn btn-ghost" id="btnLoadSample" style="flex:1;color:var(--teal);">✨ 载入示例字幕</button>
            </div>
            <button class="btn btn-ghost" id="btnByokAsr" style="width:100%;">
              ☁ 用已提取的音频调用 BYOK Whisper 转写
            </button>
          </div>
        </div>

        <!-- Batch Utility Tools -->
        <div class="panel">
          <div class="panel-head"><div class="panel-title">🛠 字幕精修工具箱（离线免费）</div></div>
          <div class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;gap:8px;align-items:center;">
              <input type="number" class="input mono" id="shiftMs" value="500" step="100" style="width:110px;" />
              <button class="btn btn-ghost btn-sm" id="btnShiftPlus">+ 延后(ms)</button>
              <button class="btn btn-ghost btn-sm" id="btnShiftMinus">- 提前(ms)</button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-ghost btn-sm" id="btnCleanFillers">🧹 一键去口癖（嗯/啊/那个）</button>
              <button class="btn btn-ghost btn-sm" id="btnSplitShort">✂ 竖屏智能断行（≤16字）</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Subtitle Timeline Editor -->
      <div class="panel">
        <div class="panel-head">
          <div class="panel-title">
            <span>时间轴字幕编辑器</span>
            <span class="brand-pill" id="subTotal">0 条</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-ghost btn-sm" id="btnAddSub">+ 新增一条</button>
            <button class="btn btn-primary btn-sm" id="btnDownSrt" disabled>⬇ 导出 SRT（拖入剪映）</button>
          </div>
        </div>

        <div class="sub-scroll" id="subEditorList"></div>

        <div class="panel-head" style="border-top:1px solid var(--border);border-bottom:none;">
          <div style="display:flex;gap:12px;font-size:12px;">
            <button class="btn btn-ghost btn-sm" id="btnDownVtt">导出 VTT</button>
            <button class="btn btn-ghost btn-sm" id="btnDownLrc">导出 LRC</button>
            <button class="btn btn-ghost btn-sm" id="btnDownTxt">导出纯文字</button>
          </div>
          <button class="btn btn-teal btn-sm" id="btnSendToBi">送到双语字幕 →</button>
        </div>
      </div>
    </div>
  `

  const listEl = container.querySelector('#subEditorList')
  const totalEl = container.querySelector('#subTotal')
  const downSrtBtn = container.querySelector('#btnDownSrt')
  const downVttBtn = container.querySelector('#btnDownVtt')
  const downLrcBtn = container.querySelector('#btnDownLrc')
  const downTxtBtn = container.querySelector('#btnDownTxt')
  const sendToBiBtn = container.querySelector('#btnSendToBi')
  const liveInterim = container.querySelector('#liveInterim')
  const listenBtn = container.querySelector('#btnToggleListen')

  const renderList = () => {
    const subs = ctx.state.subtitles
    const empty = subs.length === 0
    totalEl.textContent = `${subs.length} 条`
    downSrtBtn.disabled = empty
    downVttBtn.disabled = empty
    downLrcBtn.disabled = empty
    downTxtBtn.disabled = empty
    sendToBiBtn.disabled = empty

    if (!subs.length) {
      listEl.innerHTML = `<div class="empty-state">暂无字幕<br /><span style="font-size:12px;">点击左侧「开始免费听写」「导入 SRT」或「载入示例字幕」</span></div>`
      return
    }

    listEl.innerHTML = ''
    subs.forEach((it, idx) => {
      const row = document.createElement('div')
      row.className = 'sub-row'
      row.innerHTML = `
        <div class="sub-tc mono">
          <div>#${idx + 1}</div>
          <div class="s">${formatSrtTime(it.start).slice(3, 12)}</div>
          <div>${formatSrtTime(it.end).slice(3, 12)}</div>
        </div>
        <textarea rows="2" class="textarea" style="padding:6px 9px;font-size:13px;background:transparent;border-color:transparent;"></textarea>
        <button class="btn btn-ghost btn-sm" style="color:var(--rose);padding:4px 8px;">✕</button>
      `
      const ta = row.querySelector('textarea')
      ta.value = it.text
      ta.addEventListener('focus', () => { ta.style.borderColor = 'var(--amber)'; ta.style.background = 'var(--bg-0)' })
      ta.addEventListener('blur', () => { ta.style.borderColor = 'transparent'; ta.style.background = 'transparent' })
      ta.addEventListener('input', (e) => { it.text = e.target.value })
      row.querySelector('button').addEventListener('click', () => {
        ctx.state.subtitles = ctx.state.subtitles.filter((x) => x.id !== it.id)
        renderList()
      })
      listEl.appendChild(row)
    })
  }

  // Browser native Web Speech API
  listenBtn.addEventListener('click', () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      ctx.toast('当前浏览器不支持原生语音听写，请使用 Chrome / Edge，或通过 BYOK 接口转写')
      return
    }
    if (listening && recognition) {
      recognition.stop()
      listening = false
      listenBtn.textContent = '● 开始免费听写'
      listenBtn.className = 'btn btn-primary'
      liveInterim.textContent = '已停止听写。'
      return
    }

    recognition = new SpeechRecognition()
    recognition.lang = container.querySelector('#srLang').value
    recognition.continuous = true
    recognition.interimResults = true

    const lastEnd = ctx.state.subtitles.length ? ctx.state.subtitles[ctx.state.subtitles.length - 1].end : 0
    listenStartTime = performance.now() - lastEnd * 1000
    let segmentStart = lastEnd

    recognition.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i]
        const text = res[0].transcript.trim()
        if (res.isFinal && text) {
          const nowSec = Number(((performance.now() - listenStartTime) / 1000).toFixed(2))
          ctx.state.subtitles.push({
            id: Date.now() + i,
            start: Number(segmentStart.toFixed(2)),
            end: Math.max(segmentStart + 0.8, nowSec),
            text,
            translated: '',
          })
          segmentStart = nowSec + 0.1
          renderList()
        } else {
          interim += text
        }
      }
      liveInterim.textContent = interim || '正在倾听人声...'
    }

    recognition.onerror = (e) => {
      ctx.toast(`听写提示：${e.error === 'not-allowed' ? '请允许麦克风权限' : e.error}`)
      listening = false
      listenBtn.textContent = '● 开始免费听写'
      listenBtn.className = 'btn btn-primary'
    }

    recognition.onend = () => {
      if (listening) {
        try { recognition.start() } catch {}
      }
    }

    recognition.start()
    listening = true
    listenBtn.textContent = '■ 停止听写'
    listenBtn.className = 'btn btn-danger'
    liveInterim.textContent = '正在倾听人声，请开始说话或播放视频...'
  })

  // Import file
  const subFileInput = container.querySelector('#subFileInput')
  container.querySelector('#btnImportSub').addEventListener('click', () => subFileInput.click())
  subFileInput.addEventListener('change', async (e) => {
    const f = e.target.files[0]
    if (!f) return
    const parsed = parseSubtitleFile(await f.text())
    if (!parsed.length) return ctx.toast('未解析到有效字幕，请检查文件格式')
    ctx.state.subtitles = parsed
    renderList()
    ctx.toast(`成功导入 ${parsed.length} 条字幕`)
  })

  container.querySelector('#btnLoadSample').addEventListener('click', () => {
    ctx.state.subtitles = SAMPLE_SUBS.map((x) => ({ ...x }))
    renderList()
    ctx.toast('已载入示例字幕')
  })

  container.querySelector('#btnByokAsr').addEventListener('click', async () => {
    if (!ctx.state.audio?.wavBlob) {
      ctx.toast('请先在「视频抽音频」中拖入视频提取 WAV 音频')
      return
    }
    const btn = container.querySelector('#btnByokAsr')
    btn.disabled = true
    btn.textContent = '正在云端识别...'
    try {
      const items = await transcribeWithByok(ctx.state.audio.wavBlob, ctx.state.audio.duration, ctx.state.byok)
      ctx.state.subtitles = items
      renderList()
      ctx.toast(`云端识别完成，共 ${items.length} 条字幕`)
    } catch (err) {
      ctx.toast(err.message)
    } finally {
      btn.disabled = false
      btn.textContent = '☁ 用已提取的音频调用 BYOK Whisper 转写'
    }
  })

  // Batch utils
  const shiftInput = container.querySelector('#shiftMs')
  container.querySelector('#btnShiftPlus').addEventListener('click', () => {
    const ms = Number(shiftInput.value) || 0
    ctx.state.subtitles = shiftSubtitles(ctx.state.subtitles, Math.abs(ms))
    renderList()
    ctx.toast(`全部时间轴已延后 ${Math.abs(ms)}ms`)
  })
  container.querySelector('#btnShiftMinus').addEventListener('click', () => {
    const ms = Number(shiftInput.value) || 0
    ctx.state.subtitles = shiftSubtitles(ctx.state.subtitles, -Math.abs(ms))
    renderList()
    ctx.toast(`全部时间轴已提前 ${Math.abs(ms)}ms`)
  })
  container.querySelector('#btnCleanFillers').addEventListener('click', () => {
    ctx.state.subtitles = cleanFillerWords(ctx.state.subtitles)
    renderList()
    ctx.toast('已离线清理常见口癖与多余空格')
  })
  container.querySelector('#btnSplitShort').addEventListener('click', () => {
    ctx.state.subtitles = splitLongSubtitles(ctx.state.subtitles, 16)
    renderList()
    ctx.toast('已按竖屏阅读习惯自动断行')
  })

  container.querySelector('#btnAddSub').addEventListener('click', () => {
    const last = ctx.state.subtitles[ctx.state.subtitles.length - 1]
    const st = last ? Number((last.end + 0.2).toFixed(2)) : 0
    ctx.state.subtitles.push({ id: Date.now(), start: st, end: Number((st + 2.8).toFixed(2)), text: '输入新字幕...', translated: '' })
    renderList()
  })

  downSrtBtn.addEventListener('click', () => downloadText(exportSrt(ctx.state.subtitles, 'original'), 'clipfree_subtitles.srt'))
  container.querySelector('#btnDownVtt').addEventListener('click', () => {
    if (ctx.state.subtitles.length) downloadText(exportVtt(ctx.state.subtitles, 'original'), 'clipfree_subtitles.vtt')
  })
  container.querySelector('#btnDownLrc').addEventListener('click', () => {
    if (ctx.state.subtitles.length) downloadText(exportLrc(ctx.state.subtitles), 'clipfree_lyrics.lrc')
  })
  container.querySelector('#btnDownTxt').addEventListener('click', () => {
    if (ctx.state.subtitles.length) downloadText(exportTxt(ctx.state.subtitles), 'clipfree_transcript.txt')
  })
  container.querySelector('#btnSendToBi').addEventListener('click', () => ctx.navigate('bilingual-srt'))

  renderList()

  return () => {
    if (recognition) {
      listening = false
      try { recognition.stop() } catch {}
    }
  }
}
