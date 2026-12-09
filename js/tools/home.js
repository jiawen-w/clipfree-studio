export const TOOLS_CATALOG = [
  {
    id: 'audio-extract',
    icon: '♫',
    name: '视频本地抽音频',
    replaces: '替 VIP 提取音频',
    desc: '浏览器本地将 MP4/MOV 秒级提取为 16kHz/44.1kHz WAV，省下 95% 体积并实时绘制专业波形。',
    cta: '立即提取 →',
  },
  {
    id: 'subtitle-studio',
    icon: '💬',
    name: '智能字幕 & SRT',
    replaces: '替 VIP 识别字幕',
    desc: '免费实时语音听写 + 时间轴毫秒平移 + 竖屏智能断行 + 离线去口癖，导出 SRT 直接拖回剪映。',
    cta: '打开字幕台 →',
  },
  {
    id: 'bilingual-srt',
    icon: '⇄',
    name: '双语合成 & 转换',
    replaces: '替 VIP 双语字幕',
    desc: '两份单语 SRT 按时间轴自动合并成双语字幕，支持 SRT / VTT / LRC / TXT 互转与 BYOK 翻译。',
    cta: '合成双语 →',
  },
  {
    id: 'voice-teleprompter',
    icon: '🎙',
    name: '免费配音 & 提词器',
    replaces: '替 VIP 配音/提词',
    desc: '调用系统全套神经音色免费朗读试听，内置全屏镜像提词器（控速/字号/焦点线/空格暂停）。',
    cta: '启动提词器 →',
  },
  {
    id: 'audio-enhance',
    icon: '〰',
    name: '音频降噪 & 裁剪',
    replaces: '替 VIP 音频降噪',
    desc: '人声滤波降噪消除底噪嗡嗡声、防爆音音量标准化、精准裁剪区间与首尾淡入淡出。',
    cta: '优化人声 →',
  },
  {
    id: 'cover-frames',
    icon: '🎞',
    name: '高清抽帧 & 转 GIF',
    replaces: '替 截封面/转GIF',
    desc: '逐帧精准定位截取无损 PNG 封面、按间隔批量抽帧，内置纯 JS 编码器离线导出循环 GIF 动图。',
    cta: '抽帧/做动图 →',
  },
  {
    id: 'cover-designer',
    icon: '✦',
    name: '爆款封面工坊',
    replaces: '替 VIP 封面模板',
    desc: '支持抖音 9:16、小红书 3:4、B站 16:9，内置 6 套电影与杂志级排版预设，实时渲染导出 PNG。',
    cta: '设计封面 →',
  },
  {
    id: 'video-processor',
    icon: '🎬',
    name: '视频裁剪调色导出',
    replaces: '替 基础剪辑/滤镜',
    desc: '浏览器内完成起止点裁剪、0.5x~2x 调速、一键静音、电影调色滤镜与比例裁切，无水印导出。',
    cta: '处理视频 →',
  },
]

const COMPARE_ROWS = [
  { fn: '识别字幕 / 导出 SRT', capcut: 'VIP 收费 / 限次', free: '100% 免费 · 本地听写 & BYOK' },
  { fn: '双语字幕合并与校对', capcut: 'SVIP 专属', free: '100% 免费 · 双文件对齐 & 去口癖' },
  { fn: '人声降噪 / 音频标准化', capcut: 'VIP 收费', free: '100% 免费 · Web Audio 实时滤波' },
  { fn: '全屏镜像提词器 & 配音', capcut: '部分收费 / 限时长', free: '100% 免费 · 无限字数全屏镜像' },
  { fn: '高清封面排版 & 逐帧截取', capcut: '热门模板均需 VIP', free: '100% 免费 · 6 套高级预设无水印' },
  { fn: '视频转 GIF / 调色滤镜导出', capcut: '水印 / 会员限制', free: '100% 免费 · 零水印本地直接导出' },
]

export function renderHome(container, ctx) {
  container.innerHTML = `
    <section class="hero-box">
      <div class="hero-eyebrow">
        <span class="pulse-dot"></span>
        <span><strong>100% 免费开源</strong> · 无需登录 · 零水印 · 全部功能浏览器本地运行</span>
      </div>
      <h1 class="hero-title">
        告别越来越贵的剪映 VIP，<br />
        <span class="accent">打开浏览器就能用的全能创作暗房</span>
      </h1>
      <p class="hero-desc">
        ClipFree Studio 将自媒体创作者最高频、剪映最爱收费的 8 大核心能力全部搬进浏览器本地引擎。
        原视频永不上传任何服务器，零带宽等待、零订阅套路、开源代码完全透明。
      </p>
      <div class="hero-actions">
        <button class="btn btn-primary btn-lg" data-go="audio-extract">♫ 立即拖入视频抽音频</button>
        <button class="btn btn-ghost btn-lg" data-go="cover-designer">✦ 设计爆款视频封面</button>
        <button class="btn btn-ghost btn-lg" data-go="voice-teleprompter">🎙 打开全屏提词器</button>
      </div>
      <div class="hero-metrics">
        <div>
          <div class="metric-val mono">¥0</div>
          <div class="metric-lbl">永久免费 · 无会员墙</div>
        </div>
        <div>
          <div class="metric-val mono">8 Tools</div>
          <div class="metric-lbl">覆盖字幕/声音/封面/剪辑</div>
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
        <button class="tool-card" data-go="${t.id}">
          <div>
            <div class="tool-card-top">
              <div class="tool-icon-box">${t.icon}</div>
              <span class="replace-badge">${t.replaces}</span>
            </div>
            <h3>${t.name}</h3>
            <p>${t.desc}</p>
          </div>
          <div class="tool-card-foot">${t.cta}</div>
        </button>
      `
      ).join('')}
    </section>

    <div class="section-head">
      <div>
        <h2 class="section-title">为什么用 ClipFree 搭配或替代剪映？</h2>
        <p class="section-sub">把剪映最贵的功能剥离出来免费做完，导出标准 SRT / WAV / PNG / MP4 无缝衔接</p>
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
  `

  container.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.go))
  })
}
