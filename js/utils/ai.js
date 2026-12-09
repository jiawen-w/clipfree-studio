/**
 * Optional BYOK (Bring Your Own Key) cloud AI helpers.
 * All core ClipFree Studio features work 100% free locally without any API key.
 */

const STORAGE_KEY = 'clipfree_byok_v1'

export const DEFAULT_BYOK = {
  asrBaseUrl: 'https://api.groq.com/openai/v1',
  asrModel: 'whisper-large-v3-turbo',
  asrApiKey: '',
  llmBaseUrl: 'https://api.deepseek.com/v1',
  llmModel: 'deepseek-chat',
  llmApiKey: '',
}

export function loadByokConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...DEFAULT_BYOK, ...JSON.parse(raw) } : { ...DEFAULT_BYOK }
  } catch {
    return { ...DEFAULT_BYOK }
  }
}

export function saveByokConfig(cfg) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg))
}

export async function transcribeWithByok(wavBlob, duration, cfg) {
  if (!cfg.asrApiKey.trim()) {
    throw new Error('请先点击右上角「可选 AI 引擎」填入免费或自备的 ASR API Key（如 Groq 免费层）。')
  }
  const fd = new FormData()
  fd.append('file', wavBlob, 'audio.wav')
  fd.append('model', cfg.asrModel)
  if (cfg.asrModel.includes('whisper')) {
    fd.append('response_format', 'verbose_json')
  }

  const res = await fetch(`${cfg.asrBaseUrl.replace(/\/+$/, '')}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.asrApiKey.trim()}` },
    body: fd,
  })

  if (!res.ok) {
    throw new Error(`ASR 接口返回错误 (${res.status}): ${(await res.text()).slice(0, 180)}`)
  }

  const data = await res.json()
  if (Array.isArray(data.segments) && data.segments.length) {
    return data.segments.map((s, idx) => ({
      id: idx + 1,
      start: Number(s.start || 0),
      end: Number(s.end || 0),
      text: String(s.text || '').trim(),
      translated: '',
    }))
  }

  const text = String(data.text || '').trim()
  const parts = text.split(/(?<=[。！？!?\.])\s*/).filter(Boolean)
  const totalDur = Math.max(duration || 10, parts.length * 1.6)
  const step = totalDur / Math.max(1, parts.length)
  return parts.map((t, i) => ({
    id: i + 1,
    start: Number((i * step).toFixed(2)),
    end: Number(((i + 1) * step).toFixed(2)),
    text: t,
    translated: '',
  }))
}

export async function translateWithByok(items, targetLang, polish, cfg) {
  if (!cfg.llmApiKey.trim()) {
    throw new Error('请先点击右上角「可选 AI 引擎」填入 LLM API Key，或使用左侧「双文件合并」免费离线合成双语字幕。')
  }

  const res = await fetch(`${cfg.llmBaseUrl.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.llmApiKey.trim()}`,
    },
    body: JSON.stringify({
      model: cfg.llmModel,
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content: `你是专业短视频字幕翻译专家。请将输入的字幕 JSON 数组翻译成地道自然的${targetLang}。${
            polish ? '同时顺手修正原文明显的语音错别字和多余口癖。' : ''
          }仅返回 JSON 数组：[{"id":1,"text":"原文","translated":"译文"}]，不要 markdown 代码块。`,
        },
        {
          role: 'user',
          content: JSON.stringify(items.map((i) => ({ id: i.id, text: i.text }))),
        },
      ],
    }),
  })

  if (!res.ok) {
    throw new Error(`LLM 翻译失败 (${res.status}): ${(await res.text()).slice(0, 180)}`)
  }

  const data = await res.json()
  const raw = (data.choices?.[0]?.message?.content || '[]')
    .replace(/^```json\s*/i, '')
    .replace(/```$/i, '')
    .trim()
  const parsed = JSON.parse(raw)
  const map = new Map(parsed.map((p) => [p.id, p]))
  return items.map((it) => {
    const hit = map.get(it.id)
    return {
      ...it,
      text: polish && hit?.text ? hit.text : it.text,
      translated: hit?.translated || it.translated || '',
    }
  })
}
