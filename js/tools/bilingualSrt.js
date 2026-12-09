import {
  formatSrtTime,
  parseSubtitleFile,
  mergeBilingualSubtitles,
  exportSrt,
  exportVtt,
} from '../utils/srt.js'
import { downloadText } from '../utils/media.js'
import { translateWithByok } from '../utils/ai.js'

export function renderBilingualSrt(container, ctx) {
  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <div class="ws-grid-equal">
        <!-- Offline Free Merge -->
        <div class="panel">
          <div class="panel-head">
            <div class="panel-title">⇄ 免费离线双语合并（两份 SRT 对齐）</div>
            <span class="replace-badge">¥0 离线</span>
          </div>
          <div class="panel-body">
            <p style="font-size:12px;color:var(--text-2);margin-bottom:14px;line-height:1.6;">
              已有中文 SRT 和英文 SRT？直接分别导入，算法按时间轴重叠度自动合成为标准双语 SRT，拖回剪映即可使用。
            </p>
            <input type="file" id="biPrimaryFile" accept=".srt,.vtt" class="hidden" />
            <input type="file" id="biSecondaryFile" accept=".srt,.vtt" class="hidden" />
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-ghost" id="btnLoadPrimary" style="flex:1;">1. 导入主语言 SRT</button>
              <button class="btn btn-teal" id="btnLoadSecondary" style="flex:1;">2. 合并第二语言 SRT</button>
            </div>
          </div>
        </div>

        <!-- Optional BYOK Translate -->
        <div class="panel">
          <div class="panel-head">
            <div class="panel-title">✨ AI 一键双语翻译（可选 BYOK）</div>
          </div>
          <div class="panel-body">
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px;">
              <select class="select" id="biLang" style="max-width:160px;">
                <option value="英文">英文（中英双语）</option>
                <option value="日语">日语（中日双语）</option>
                <option value="韩语">韩语（中韩双语）</option>
                <option value="繁体中文">繁体中文</option>
              </select>
              <label style="font-size:12px;color:var(--text-2);display:flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="checkbox" id="biPolish" checked style="accent-color:var(--amber);" />
                同时修正错别字
              </label>
            </div>
            <button class="btn btn-primary" id="btnAiTranslate" style="width:100%;">
              🌐 使用已配置的 LLM Key 一键翻译
            </button>
          </div>
        </div>
      </div>

      <!-- Preview & Editor -->
      <div class="panel">
        <div class="panel-head">
          <div class="panel-title">双语字幕对照编辑</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="btnExportBiSrt">⬇ 导出双语 SRT</button>
            <button class="btn btn-ghost btn-sm" id="btnExportBiVtt">导出双语 VTT</button>
            <button class="btn btn-ghost btn-sm" id="btnExportOnlyTrans">仅导出译文 SRT</button>
          </div>
        </div>
        <div id="biRows" style="max-height:480px;overflow-y:auto;"></div>
      </div>
    </div>
  `

  const rowsEl = container.querySelector('#biRows')
  const renderRows = () => {
    const subs = ctx.state.subtitles
    if (!subs.length) {
      rowsEl.innerHTML = `<div class="empty-state">当前无字幕数据，请在上方导入主语言 SRT，或先在「智能字幕」生成字幕</div>`
      return
    }
    rowsEl.innerHTML = ''
    subs.forEach((it, idx) => {
      const row = document.createElement('div')
      row.className = 'bi-edit-row'
      row.innerHTML = `
        <div class="mono" style="font-size:11px;color:var(--text-3);padding-top:4px;">
          <div>#${idx + 1}</div>
          <div style="color:var(--amber);margin-top:2px;">${formatSrtTime(it.start).slice(3, 12)}</div>
        </div>
        <textarea rows="2" class="textarea orig" style="font-size:12px;padding:7px 10px;"></textarea>
        <textarea rows="2" class="textarea trans" style="font-size:12px;padding:7px 10px;color:#bae6fd;" placeholder="输入或合并第二语言译文..."></textarea>
      `
      const t1 = row.querySelector('.orig')
      const t2 = row.querySelector('.trans')
      t1.value = it.text
      t2.value = it.translated || ''
      t1.addEventListener('input', (e) => { it.text = e.target.value })
      t2.addEventListener('input', (e) => { it.translated = e.target.value })
      rowsEl.appendChild(row)
    })
  }

  const pInput = container.querySelector('#biPrimaryFile')
  const sInput = container.querySelector('#biSecondaryFile')
  container.querySelector('#btnLoadPrimary').addEventListener('click', () => pInput.click())
  container.querySelector('#btnLoadSecondary').addEventListener('click', () => sInput.click())

  pInput.addEventListener('change', async (e) => {
    const f = e.target.files[0]
    if (!f) return
    ctx.state.subtitles = parseSubtitleFile(await f.text())
    renderRows()
    ctx.toast(`已导入主语言字幕 ${ctx.state.subtitles.length} 条`)
  })

  sInput.addEventListener('change', async (e) => {
    const f = e.target.files[0]
    if (!f) return
    if (!ctx.state.subtitles.length) return ctx.toast('请先导入主语言 SRT')
    const sec = parseSubtitleFile(await f.text())
    ctx.state.subtitles = mergeBilingualSubtitles(ctx.state.subtitles, sec)
    renderRows()
    ctx.toast(`已成功合并 ${sec.length} 条第二语言字幕`)
  })

  container.querySelector('#btnAiTranslate').addEventListener('click', async () => {
    if (!ctx.state.subtitles.length) return ctx.toast('请先导入或生成字幕')
    const btn = container.querySelector('#btnAiTranslate')
    btn.disabled = true
    btn.textContent = '正在翻译...'
    try {
      const lang = container.querySelector('#biLang').value
      const polish = container.querySelector('#biPolish').checked
      ctx.state.subtitles = await translateWithByok(ctx.state.subtitles, lang, polish, ctx.state.byok)
      renderRows()
      ctx.toast(`已完成 ${lang} 双语翻译`)
    } catch (err) {
      ctx.toast(err.message)
    } finally {
      btn.disabled = false
      btn.textContent = '🌐 使用已配置的 LLM Key 一键翻译'
    }
  })

  container.querySelector('#btnExportBiSrt').addEventListener('click', () => {
    if (!ctx.state.subtitles.length) return ctx.toast('暂无字幕可导出')
    downloadText(exportSrt(ctx.state.subtitles, 'bilingual'), 'clipfree_bilingual.srt')
  })
  container.querySelector('#btnExportBiVtt').addEventListener('click', () => {
    if (!ctx.state.subtitles.length) return ctx.toast('暂无字幕可导出')
    downloadText(exportVtt(ctx.state.subtitles, 'bilingual'), 'clipfree_bilingual.vtt')
  })
  container.querySelector('#btnExportOnlyTrans').addEventListener('click', () => {
    if (!ctx.state.subtitles.length) return ctx.toast('暂无字幕可导出')
    const translatedCount = ctx.state.subtitles.filter((s) => (s.translated || '').trim()).length
    if (translatedCount === 0) {
      return ctx.toast('当前没有译文内容，请先合并第二语言 SRT 或点击 AI 翻译')
    }
    const content = exportSrt(ctx.state.subtitles, 'translated')
    downloadText(content, 'clipfree_translated.srt')
    if (translatedCount < ctx.state.subtitles.length) {
      ctx.toast(`已导出 ${translatedCount} 条有译文的字幕（跳过了 ${ctx.state.subtitles.length - translatedCount} 条空白译文）`)
    } else {
      ctx.toast('已导出纯译文 SRT')
    }
  })

  renderRows()
}
