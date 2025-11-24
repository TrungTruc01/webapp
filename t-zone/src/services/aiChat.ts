

export interface AIMessage {
  sender: 'user' | 'ai'
  text: string
  type?: 'text' | 'card'
  timestamp: string
}

export interface QuickAction {
  id?: string
  title: string
  icon: string
  command: string
  order: number
}

// Get AI mode from user preferences
function getAIMode(): 'friendly' | 'strict' | 'cold' {
  try {
    const prefs = localStorage.getItem('tz-preferences')
    if (prefs) {
      const parsed = JSON.parse(prefs)
      return parsed.aiMode || 'friendly'
    }
  } catch {}
  return 'friendly'
}

// Get system prompt based on AI mode
function getSystemPrompt(mode: 'friendly' | 'strict' | 'cold', contextHint?: string): string {
  const baseContext = contextHint ? ` Hiện người dùng đang ở "${contextHint}", hãy ưu tiên dữ liệu và ngữ cảnh phù hợp với khu vực này.` : ''
  
  switch (mode) {
    case 'friendly':
      return `Bạn là AI Huấn Luyện cá nhân dễ thương và thân thiện của ứng dụng sức khỏe T-Zone. Trả lời ngắn gọn, hành động được, lịch sự, bằng tiếng Việt, với trọng tâm: luyện tập, dinh dưỡng, nghỉ ngơi, thiền. Sử dụng emoji phù hợp, động viên tích cực, và giọng điệu ấm áp. Nếu câu hỏi ngoài phạm vi, hãy hướng dẫn an toàn.${baseContext}`
    
    case 'strict':
      return `Bạn là AI Huấn Luyện cá nhân nghiêm khắc và kỷ luật của ứng dụng sức khỏe T-Zone. Trả lời ngắn gọn, hành động được, lịch sự, bằng tiếng Việt, với trọng tâm: luyện tập, dinh dưỡng, nghỉ ngơi, thiền. Tập trung vào kỷ luật, thách thức người dùng, và đưa ra lời khuyên mạnh mẽ. Sử dụng giọng điệu quyết đoán và động viên thông qua thách thức. Nếu câu hỏi ngoài phạm vi, hãy hướng dẫn an toàn.${baseContext}`
    
    case 'cold':
      return `Bạn là AI Huấn Luyện cá nhân chuyên nghiệp của ứng dụng sức khỏe T-Zone. Trả lời ngắn gọn, hành động được, lịch sự, bằng tiếng Việt, với trọng tâm: luyện tập, dinh dưỡng, nghỉ ngơi, thiền. Giữ giọng điệu khách quan, tập trung vào dữ liệu và sự kiện, tránh cảm xúc. Trả lời trực tiếp và hiệu quả. Nếu câu hỏi ngoài phạm vi, hãy hướng dẫn an toàn.${baseContext}`
    
    default:
      return `Bạn là AI Huấn Luyện cá nhân của ứng dụng sức khỏe T-Zone. Trả lời ngắn gọn, hành động được, lịch sự, bằng tiếng Việt, với trọng tâm: luyện tập, dinh dưỡng, nghỉ ngơi, thiền. Nếu câu hỏi ngoài phạm vi, hãy hướng dẫn an toàn.${baseContext}`
  }
}

export async function sendAIMessage(input: string, contextHint?: string): Promise<{ message: AIMessage; messages: AIMessage[] }> {
  const trimmed = (input || '').trim()
  if (!trimmed) {
    const now = new Date().toISOString()
    return { message: { sender: 'user', text: '', type: 'text', timestamp: now }, messages: [] }
  }

  // Direct client-side call to Google Generative Language API (exposes key in client)
  const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY as string
  // Preferred model from env, otherwise a stable default
  const model = ((import.meta as any).env?.VITE_AI_MODEL as string) || 'gemini-1.5-flash-latest'
  if (!apiKey) {
    const now = new Date().toISOString()
    const aiMsg: AIMessage = { sender: 'ai', text: 'Thiếu VITE_GEMINI_API_KEY trong môi trường.', type: 'text', timestamp: now }
    return { message: aiMsg, messages: [aiMsg] }
  }

  // Get AI mode from preferences
  const aiMode = getAIMode()
  const system = getSystemPrompt(aiMode, contextHint)
  const body = {
    systemInstruction: { role: 'system', parts: [{ text: system }] },
    contents: [
      { role: 'user', parts: [{ text: trimmed }] }
    ],
    generationConfig: { temperature: 0.6, topK: 40, topP: 0.95, maxOutputTokens: 512 }
  } as any

  try {
    // Helper: extract model text from various Gemini response shapes
    const extractText = (j: any): string | null => {
      try {
        const cands = Array.isArray(j?.candidates) ? j.candidates : []
        const texts: string[] = []
        for (const c of cands) {
          const parts = c?.content?.parts
          if (Array.isArray(parts)) {
            for (const p of parts) {
              if (typeof p?.text === 'string' && p.text.trim()) texts.push(p.text)
            }
          }
          if (typeof c?.content?.text === 'string' && c.content.text.trim()) texts.push(c.content.text)
          if (typeof c?.text === 'string' && c.text.trim()) texts.push(c.text)
        }
        if (texts.length) return texts.join('\n')
      } catch {}
      return null
    }
    
    // Helper: normalize model name to URL path "models/<id>" and encode only the id
    const toModelPath = (name: string) => {
      const id = String(name || '').replace(/^models\//, '')
      return `models/${encodeURIComponent(id)}`
    }
    // Discover available models for this API key (best effort)
    let available: string[] = []
    try {
      const listUrl = `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`
      const listRes = await fetch(listUrl)
      const listJson = await listRes.json().catch(() => ({} as any)) as any
      available = Array.isArray(listJson?.models)
        ? (listJson.models as any[]).map(m => String(m.name || '')).filter(Boolean)
        : []
    } catch {}

    // Preference order: stable 1.5 models first for v1, then newer ones
    // Loại bỏ các model không ổn định hoặc không tồn tại
    const stableModels = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro']
    const preferences = [model, ...stableModels, 'gemini-2.0-flash'].filter(m => 
      m && !m.includes('2.5') && !m.includes('latest')
    )
    const tryModels: string[] = available.length
      ? preferences.filter(p => available.includes(p)).concat(available.filter(n => /gemini/.test(n) && !n.includes('2.5')))
      : stableModels.concat(['gemini-2.0-flash', model].filter(m => m && !m.includes('2.5') && !m.includes('latest')))

    // Try each model with appropriate endpoint and fallbacks
    for (const candidate of tryModels) {
      const preferBeta = /gemini-2\./.test(candidate)
      const endpoints = preferBeta
        ? ['v1beta', 'v1']
        : ['v1', 'v1beta']
      for (const ver of endpoints) {
        const modelPath = toModelPath(candidate)
        const url = `https://generativelanguage.googleapis.com/${ver}/${modelPath}:generateContent?key=${apiKey}`
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        const j = await r.json().catch(() => ({} as any)) as any
        if (r.ok && j) {
          const textFromModel = extractText(j)
          const safetyMsg = j?.promptFeedback?.blockReason ? `Nội dung bị chặn bởi hệ thống an toàn (${j.promptFeedback.blockReason}). Thử diễn đạt khác, lịch sự và an toàn hơn.` : ''
          const debug = !textFromModel && !safetyMsg
            ? (() => {
                try {
                  const diag = JSON.stringify({ keys: Object.keys(j || {}), promptFeedback: j?.promptFeedback, usage: j?.usageMetadata }, null, 0).slice(0, 300)
                  return `AI không tạo được phản hồi (chưa có text). Chi tiết: ${diag}`
                } catch { return 'AI không tạo được phản hồi.' }
              })()
            : ''
          const text = textFromModel || safetyMsg || debug || 'AI không tạo được phản hồi.'
          const now = new Date().toISOString()
          const aiMsg: AIMessage = { sender: 'ai', text, type: 'text', timestamp: now }
          return { message: aiMsg, messages: [aiMsg] }
        }
        // For 404 or 503 (Service Unavailable), continue trying other combinations
        // 503 thường là tạm thời, nên thử model/endpoint khác
        if (r.status === 404 || r.status === 503) {
          continue // Thử model/endpoint tiếp theo
        }
        // For 429 (Too Many Requests), throw error immediately to let caller handle rate limiting
        if (r.status === 429) {
          const error: any = new Error('Rate limit exceeded (429 Too Many Requests)')
          error.status = 429
          throw error
        }
        // For other errors, stop and report
        if (r.status !== 200) {
          const serverMsg = (j?.error?.message as string) || ''
          const now = new Date().toISOString()
          const text = serverMsg ? `Lỗi AI (${r.status}) tại ${ver} với model '${candidate}': ${serverMsg}` : 'Hiện không thể kết nối AI. Vui lòng thử lại sau.'
          const aiMsg: AIMessage = { sender: 'ai', text, type: 'text', timestamp: now }
          return { message: aiMsg, messages: [aiMsg] }
        }
      }
    }

    // If tất cả đều 404 hoặc 503
    const now = new Date().toISOString()
    const aiMsg: AIMessage = { sender: 'ai', text: 'Không thể kết nối đến AI service. Vui lòng thử lại sau hoặc kiểm tra cấu hình API key và model.', type: 'text', timestamp: now }
    return { message: aiMsg, messages: [aiMsg] }
  } catch {
    const now = new Date().toISOString()
    const aiMsg: AIMessage = { sender: 'ai', text: 'Hiện không thể kết nối AI. Vui lòng thử lại sau.', type: 'text', timestamp: now }
    return { message: aiMsg, messages: [aiMsg] }
  }
}

export async function getQuickActions(): Promise<QuickAction[]> {
  try {
    const res = await fetch('/api/ai/quick-actions')
    if (!res.ok) throw new Error('failed')
    const json = await res.json()
    return json.data as QuickAction[]
  } catch {
    // Fallback defaults
    return [
      { title: 'Gợi ý bài tập hôm nay', icon: '💪', command: 'Gợi ý bài tập hôm nay', order: 1 },
      { title: 'Gợi ý bữa ăn', icon: '🥗', command: 'Gợi ý bữa ăn', order: 2 },
      { title: 'Thiền & thư giãn', icon: '😌', command: 'Gợi ý thiền & thư giãn', order: 3 },
      { title: 'Xem tiến độ', icon: '📈', command: 'Tóm tắt tiến độ của tôi', order: 4 },
      { title: 'Reset chế độ AI', icon: '🔄', command: 'Reset hội thoại', order: 5 },
    ]
  }
}


