import { loadByokConfig, saveByokConfig, DEFAULT_BYOK } from './utils/ai.js'
import { icon } from './utils/icons.js'
import { renderHome } from './tools/home.js'
import { renderAudioExtract } from './tools/audioExtract.js'
import { renderSubtitleStudio } from './tools/subtitleStudio.js'
import { renderBilingualSrt } from './tools/bilingualSrt.js'
import { renderVoiceTeleprompter } from './tools/voiceTeleprompter.js'
import { renderAudioEnhance } from './tools/audioEnhance.js'
import { renderCoverFrames } from './tools/coverFrames.js'
import { renderCoverDesigner } from './tools/coverDesigner.js'
import { renderVideoProcessor } from './tools/videoProcessor.js'

const ROUTES = {
  home: { title: '全部工具概览', sub: '彻底告别剪映 VIP，全功能免费本地运行', render: renderHome },
  'audio-extract': { title: '视频本地抽音频', sub: '替代剪映提取音频 · 省 95% 体积', render: renderAudioExtract },
  'subtitle-studio': { title: '智能字幕 & SRT', sub: '免费语音听写 · 时间轴偏移 · 竖屏断行', render: renderSubtitleStudio },
  'bilingual-srt': { title: '双语字幕合成 & 转换', sub: '双 SRT 自动对齐 · 格式互转', render: renderBilingualSrt },
  'voice-teleprompter': { title: '免费配音 & 提词器', sub: '神经音色朗读 · 全屏镜像提词器', render: renderVoiceTeleprompter },
  'audio-enhance': { title: '音频降噪 & 裁剪', sub: '人声滤波 · 音量标准化 · 淡入淡出', render: renderAudioEnhance },
  'cover-frames': { title: '高清抽帧 & 转 GIF', sub: '逐帧无损截取 · 纯 JS 离线 GIF', render: renderCoverFrames },
  'cover-designer': { title: '爆款封面工坊', sub: '9:16 / 3:4 / 16:9 · 6 套高级排版预设', render: renderCoverDesigner },
  'video-processor': { title: '视频裁剪调色导出', sub: '调色滤镜 · 倍速静音 · 无水印导出', render: renderVideoProcessor },
}

const state = {
  audio: null,
  subtitles: [],
  scriptText: '',
  coverImageDataUrl: null,
  byok: loadByokConfig(),
}

let currentCleanup = null

const stage = document.getElementById('stage')
const sidebar = document.getElementById('sidebar')
const sidebarBackdrop = document.getElementById('sidebarBackdrop')
const topbarTitle = document.getElementById('topbarTitle')
const topbarSub = document.getElementById('topbarSub')
const toastEl = document.getElementById('toast')
const byokDot = document.getElementById('byokDot')

let toastTimer = null
function toast(msg) {
  toastEl.textContent = msg
  toastEl.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800)
}

function updateByokIndicator() {
  const active = Boolean(state.byok.asrApiKey?.trim() || state.byok.llmApiKey?.trim())
  byokDot.style.background = active ? '#2dd4bf' : '#52525b'
  byokDot.style.boxShadow = active ? '0 0 8px #2dd4bf' : 'none'
}

const ctx = {
  state,
  toast,
  navigate,
}

function navigate(routeKey) {
  const key = ROUTES[routeKey] ? routeKey : 'home'
  if (currentCleanup) {
    try { currentCleanup() } catch {}
    currentCleanup = null
  }

  document.querySelectorAll('[data-nav]').forEach((el) => {
    if (el.classList.contains('nav-item')) {
      el.classList.toggle('active', el.dataset.nav === key)
    }
  })

  const route = ROUTES[key]
  topbarTitle.textContent = route.title
  topbarSub.textContent = `· ${route.sub}`
  stage.innerHTML = ''
  window.scrollTo({ top: 0, behavior: 'instant' })
  sidebar.classList.remove('open')
  sidebarBackdrop.classList.remove('open')

  const cleanup = route.render(stage, ctx)
  if (typeof cleanup === 'function') currentCleanup = cleanup

  if (window.location.hash !== `#${key}`) {
    history.replaceState(null, '', `#${key}`)
  }
}

// Sidebar & Mobile Menu bindings
document.querySelectorAll('[data-nav]').forEach((el) => {
  el.addEventListener('click', () => navigate(el.dataset.nav))
})

const toggleDrawer = (forceClose = false) => {
  const next = forceClose ? false : !sidebar.classList.contains('open')
  sidebar.classList.toggle('open', next)
  sidebarBackdrop.classList.toggle('open', next)
}

document.getElementById('menuToggle').addEventListener('click', () => toggleDrawer())
sidebarBackdrop.addEventListener('click', () => toggleDrawer(true))

// BYOK Modal bindings
const byokModal = document.getElementById('byokModal')
const openByok = () => {
  document.getElementById('byokAsrUrl').value = state.byok.asrBaseUrl
  document.getElementById('byokAsrModel').value = state.byok.asrModel
  document.getElementById('byokAsrKey').value = state.byok.asrApiKey
  document.getElementById('byokLlmUrl').value = state.byok.llmBaseUrl
  document.getElementById('byokLlmModel').value = state.byok.llmModel
  document.getElementById('byokLlmKey').value = state.byok.llmApiKey
  byokModal.classList.add('open')
}
document.getElementById('btnOpenByok').addEventListener('click', openByok)
document.getElementById('closeByok').addEventListener('click', () => byokModal.classList.remove('open'))
byokModal.addEventListener('click', (e) => {
  if (e.target === byokModal) byokModal.classList.remove('open')
})
const qrModal = document.getElementById('qrModal')
document.getElementById('btnOpenQr').addEventListener('click', () => {
  toggleDrawer(true)
  qrModal.classList.add('open')
})
document.getElementById('closeQr').addEventListener('click', () => qrModal.classList.remove('open'))
qrModal.addEventListener('click', (e) => {
  if (e.target === qrModal) qrModal.classList.remove('open')
})

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (byokModal.classList.contains('open')) byokModal.classList.remove('open')
    if (qrModal.classList.contains('open')) qrModal.classList.remove('open')
  }
})

document.querySelectorAll('.preset-asr').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById('byokAsrUrl').value = btn.dataset.url
    document.getElementById('byokAsrModel').value = btn.dataset.model
  })
})
document.querySelectorAll('.preset-llm').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById('byokLlmUrl').value = btn.dataset.url
    document.getElementById('byokLlmModel').value = btn.dataset.model
  })
})

document.getElementById('saveByok').addEventListener('click', () => {
  state.byok = {
    asrBaseUrl: document.getElementById('byokAsrUrl').value.trim(),
    asrModel: document.getElementById('byokAsrModel').value.trim(),
    asrApiKey: document.getElementById('byokAsrKey').value.trim(),
    llmBaseUrl: document.getElementById('byokLlmUrl').value.trim(),
    llmModel: document.getElementById('byokLlmModel').value.trim(),
    llmApiKey: document.getElementById('byokLlmKey').value.trim(),
  }
  saveByokConfig(state.byok)
  updateByokIndicator()
  byokModal.classList.remove('open')
  toast('可选 AI 引擎配置已保存在本地浏览器')
})

document.getElementById('clearByok').addEventListener('click', () => {
  state.byok = { ...DEFAULT_BYOK }
  saveByokConfig(state.byok)
  updateByokIndicator()
  byokModal.classList.remove('open')
  toast('已清空 API Key，所有本地功能继续免费可用')
})

// Hydrate all static precision SVG icons in shell
document.querySelectorAll('[data-ico]').forEach((el) => {
  const size = Number(el.dataset.icoSize) || 16
  el.innerHTML = icon(el.dataset.ico, size)
})

updateByokIndicator()
const initialHash = window.location.hash.replace('#', '')
navigate(ROUTES[initialHash] ? initialHash : 'home')
