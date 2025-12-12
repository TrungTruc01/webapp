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

// Feature types for different AI use cases - expanded to 9 keys
export type AIFeatureType = 
  | 'notification'      // Thông báo & khen thưởng
  | 'suggestion'        // Gợi ý chung
  | 'nutrition'         // Giao diện dinh dưỡng
  | 'workout'           // Giao diện tập luyện
  | 'report'            // Giao diện báo cáo tuần
  | 'monthly_report'    // Giao diện báo cáo tháng
  | 'chat_primary'      // Chat chính
  | 'chat_secondary'    // Chat phụ (load balancing)
  | 'reminder'          // Nhắc nhở

// Configuration for each feature type with separate API keys and rate limits
interface FeatureConfig {
  keyEnvName: string
  minDelayMs: number
  maxCallsPerMinute: number
  maxCallsPerDay: number
  description: string
}

const FEATURE_CONFIGS: Record<AIFeatureType, FeatureConfig> = {
  notification: {
    keyEnvName: 'VITE_AI_KEY_NOTIFICATION',
    minDelayMs: 5000, // 5 giây - không gấp
    maxCallsPerMinute: 10,
    maxCallsPerDay: 20,
    description: 'Thông báo & khen thưởng sau hoạt động'
  },
  suggestion: {
    keyEnvName: 'VITE_AI_KEY_SUGGESTION',
    minDelayMs: 4000, // 4 giây - gợi ý chung
    maxCallsPerMinute: 10,
    maxCallsPerDay: 20,
    description: 'Gợi ý chung, quick actions'
  },
  nutrition: {
    keyEnvName: 'VITE_AI_KEY_NUTRITION',
    minDelayMs: 3000, // 3 giây - giao diện dinh dưỡng
    maxCallsPerMinute: 10,
    maxCallsPerDay: 20,
    description: 'Giao diện dinh dưỡng, phân tích calories'
  },
  workout: {
    keyEnvName: 'VITE_AI_KEY_WORKOUT',
    minDelayMs: 3500, // 3.5 giây - giao diện tập luyện
    maxCallsPerMinute: 10,
    maxCallsPerDay: 20,
    description: 'Giao diện tập luyện, challenge'
  },
  report: {
    keyEnvName: 'VITE_AI_KEY_REPORT',
    minDelayMs: 4000, // 4 giây - báo cáo tuần
    maxCallsPerMinute: 10,
    maxCallsPerDay: 20,
    description: 'Báo cáo tuần, phân tích tiến độ'
  },
  monthly_report: {
    keyEnvName: 'VITE_AI_KEY_MONTHLY_REPORT',
    minDelayMs: 5000, // 5 giây - báo cáo tháng
    maxCallsPerMinute: 10,
    maxCallsPerDay: 20,
    description: 'Báo cáo tháng, tổng kết'
  },
  chat_primary: {
    keyEnvName: 'VITE_AI_KEY_CHAT_PRIMARY',
    minDelayMs: 2200, // 2.2 giây - chat nhanh nhất
    maxCallsPerMinute: 10,
    maxCallsPerDay: 20,
    description: 'Chat chính với AI trainer'
  },
  chat_secondary: {
    keyEnvName: 'VITE_AI_KEY_CHAT_SECONDARY',
    minDelayMs: 2200, // 2.2 giây - chat backup
    maxCallsPerMinute: 10,
    maxCallsPerDay: 20,
    description: 'Chat phụ, load balancing'
  },
  reminder: {
    keyEnvName: 'VITE_AI_KEY_REMINDER',
    minDelayMs: 3000, // 3 giây - nhắc nhở
    maxCallsPerMinute: 10,
    maxCallsPerDay: 20,
    description: 'Nhắc nhở, bong bóng AI'
  }
}

// Simple helper utilities
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const RATE_LIMIT_WINDOW_MINUTE_MS = 60_000
const RATE_LIMIT_WINDOW_DAY_MS = 24 * 60 * 60 * 1000

// Separate rate limiting state for each feature type
const featureStates: Record<AIFeatureType, {
  minuteCallHistory: number[]
  dayCallHistory: number[]
  lastApiCallAt: number
  callQueue: Promise<any>
}> = {
  notification: { minuteCallHistory: [], dayCallHistory: [], lastApiCallAt: 0, callQueue: Promise.resolve() },
  suggestion: { minuteCallHistory: [], dayCallHistory: [], lastApiCallAt: 0, callQueue: Promise.resolve() },
  nutrition: { minuteCallHistory: [], dayCallHistory: [], lastApiCallAt: 0, callQueue: Promise.resolve() },
  workout: { minuteCallHistory: [], dayCallHistory: [], lastApiCallAt: 0, callQueue: Promise.resolve() },
  report: { minuteCallHistory: [], dayCallHistory: [], lastApiCallAt: 0, callQueue: Promise.resolve() },
  monthly_report: { minuteCallHistory: [], dayCallHistory: [], lastApiCallAt: 0, callQueue: Promise.resolve() },
  chat_primary: { minuteCallHistory: [], dayCallHistory: [], lastApiCallAt: 0, callQueue: Promise.resolve() },
  chat_secondary: { minuteCallHistory: [], dayCallHistory: [], lastApiCallAt: 0, callQueue: Promise.resolve() },
  reminder: { minuteCallHistory: [], dayCallHistory: [], lastApiCallAt: 0, callQueue: Promise.resolve() }
}

// Load balancing for chat - alternates between primary and secondary
let chatLoadBalanceToggle = false

const pruneHistory = (history: number[], windowMs: number, now: number) => {
  while (history.length > 0 && history[0] !== undefined && now - history[0] >= windowMs) {
    history.shift()
  }
}

const getWaitForWindow = (history: number[], windowMs: number, limit: number, now: number) => {
  if (limit <= 0 || history.length < limit) return 0
  const oldest = history[0]
  if (oldest === undefined) return 0
  const timeSinceOldest = now - oldest
  const wait = windowMs - timeSinceOldest
  return wait > 0 ? wait : 0
}

const enforceRateLimits = async (feature: AIFeatureType, config: FeatureConfig) => {
  const state = featureStates[feature]
  while (true) {
    const now = Date.now()
    pruneHistory(state.minuteCallHistory, RATE_LIMIT_WINDOW_MINUTE_MS, now)
    pruneHistory(state.dayCallHistory, RATE_LIMIT_WINDOW_DAY_MS, now)

    const waitMinute = getWaitForWindow(state.minuteCallHistory, RATE_LIMIT_WINDOW_MINUTE_MS, config.maxCallsPerMinute, now)
    const waitDay = getWaitForWindow(state.dayCallHistory, RATE_LIMIT_WINDOW_DAY_MS, config.maxCallsPerDay, now)
    const wait = Math.max(waitMinute, waitDay)
    if (wait <= 0) return
    await sleep(wait)
  }
}

const recordCallTimestamp = (feature: AIFeatureType, timestamp: number) => {
  const state = featureStates[feature]
  pruneHistory(state.minuteCallHistory, RATE_LIMIT_WINDOW_MINUTE_MS, timestamp)
  pruneHistory(state.dayCallHistory, RATE_LIMIT_WINDOW_DAY_MS, timestamp)
  state.minuteCallHistory.push(timestamp)
  state.dayCallHistory.push(timestamp)
}

// Serialize outbound calls to reduce spikes - per feature type
async function queued<T>(feature: AIFeatureType, config: FeatureConfig, task: () => Promise<T>): Promise<T> {
  const state = featureStates[feature]
  const run = async () => {
    await enforceRateLimits(feature, config)
    const now = Date.now()
    const waitFor = state.lastApiCallAt + config.minDelayMs - now
    if (waitFor > 0) await sleep(waitFor)
    state.lastApiCallAt = Date.now()
    try {
      return await task()
    } finally {
      recordCallTimestamp(feature, Date.now())
    }
  }
  const next = state.callQueue.then(run, run)
  // keep queue from rejecting permanently
  state.callQueue = next.catch(() => {})
  return next
}

// Rate-limited & queued fetch to prevent burst 429s
async function rateLimitedFetch(feature: AIFeatureType, config: FeatureConfig, input: RequestInfo | URL, init?: RequestInit) {
  return queued(feature, config, () => fetch(input as any, init))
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
  
  // Common restrictions for all modes
  const restrictions = `QUAN TRỌNG - GIỚI HẠN PHẠM VI:
- CHỈ trả lời các câu hỏi về: sức khỏe, thể dục, luyện tập, dinh dưỡng, nghỉ ngơi, thiền định, yoga, chạy bộ, và các hoạt động thể chất.
- TUYỆT ĐỐI KHÔNG trả lời về: lập trình, code, mã nguồn, công nghệ phần mềm, thuật toán, cấu trúc dữ liệu, du lịch, chuyến đi, kế hoạch đi chơi, hoặc bất kỳ chủ đề nào ngoài sức khỏe và thể dục.
- TUYỆT ĐỐI KHÔNG viết, tạo, hoặc cung cấp bất kỳ đoạn code nào (JavaScript, Python, HTML, CSS, SQL, v.v.).
- Nếu người dùng hỏi về code, lập trình, du lịch, hoặc bất kỳ chủ đề nào ngoài sức khỏe/thể dục, hãy từ chối một cách lịch sự và nhắc nhở rằng bạn chỉ hỗ trợ về sức khỏe và thể dục. KHÔNG đưa ra gợi ý hoặc lời khuyên về các chủ đề ngoài phạm vi, kể cả khi có liên quan gián tiếp đến sức khỏe.
- TUYỆT ĐỐI KHÔNG sử dụng markdown formatting: KHÔNG dùng **, __, *, #, hoặc bất kỳ ký hiệu markdown nào. Chỉ viết văn bản thuần túy.`
  
  switch (mode) {
    case 'friendly':
      return `Bạn là AI Huấn Luyện cá nhân dễ thương và thân thiện của ứng dụng sức khỏe T-Zone. 

YÊU CẦU TRẢ LỜI:
- Trả lời CỰC KỲ NGẮN GỌN (tối đa 3-4 câu, không quá 100 từ).
- Tập trung vào luyện tập, dinh dưỡng, nghỉ ngơi, thiền.
- Sử dụng 1-2 emoji phù hợp, giọng điệu ấm áp nhưng ngắn gọn.
- KHÔNG liệt kê dài dòng, KHÔNG đưa ra nhiều gợi ý cùng lúc.

${restrictions}${baseContext}`
    
    case 'strict':
      return `Bạn là AI Huấn Luyện cá nhân nghiêm khắc và kỷ luật của ứng dụng sức khỏe T-Zone.

YÊU CẦU TRẢ LỜI:
- Trả lời CỰC KỲ NGẮN GỌN (tối đa 2-3 câu, không quá 80 từ).
- Tập trung vào kỷ luật, thách thức người dùng, đưa ra lời khuyên mạnh mẽ.
- Giọng điệu quyết đoán, động viên thông qua thách thức.
- KHÔNG giải thích dài dòng, KHÔNG liệt kê nhiều điểm.

${restrictions}${baseContext}`
    
    case 'cold':
      return `Bạn là AI Huấn Luyện cá nhân chuyên nghiệp của ứng dụng sức khỏe T-Zone.

YÊU CẦU TRẢ LỜI:
- Trả lời CỰC KỲ NGẮN GỌN (tối đa 2-3 câu, không quá 80 từ).
- Giọng điệu khách quan, tập trung vào dữ liệu và sự kiện, tránh cảm xúc.
- Trả lời trực tiếp, hiệu quả, không thừa từ.
- KHÔNG giải thích dài dòng, KHÔNG đưa ra nhiều ví dụ.

${restrictions}${baseContext}`
    
    default:
      return `Bạn là AI Huấn Luyện cá nhân của ứng dụng sức khỏe T-Zone. Trả lời ngắn gọn, hành động được, lịch sự, bằng tiếng Việt, với trọng tâm: luyện tập, dinh dưỡng, nghỉ ngơi, thiền.

${restrictions}${baseContext}`
  }
}

export async function sendAIMessage(input: string, contextHint?: string, feature: AIFeatureType = 'chat_primary'): Promise<{ message: AIMessage; messages: AIMessage[] }> {
  const trimmed = (input || '').trim()
  if (!trimmed) {
    const now = new Date().toISOString()
    return { message: { sender: 'user', text: '', type: 'text', timestamp: now }, messages: [] }
  }

  // Load balancing for chat: alternate between primary and secondary
  let actualFeature = feature
  if (feature === 'chat_primary' || feature === 'chat_secondary') {
    // Check if both keys are available
    const primaryKey = (import.meta as any).env?.VITE_AI_KEY_CHAT_PRIMARY
    const secondaryKey = (import.meta as any).env?.VITE_AI_KEY_CHAT_SECONDARY
    
    if (primaryKey && secondaryKey) {
      // Both available - load balance
      chatLoadBalanceToggle = !chatLoadBalanceToggle
      actualFeature = chatLoadBalanceToggle ? 'chat_primary' : 'chat_secondary'
      console.log(`[AI Chat Load Balancing] Using ${actualFeature}`)
    } else if (primaryKey) {
      actualFeature = 'chat_primary'
    } else if (secondaryKey) {
      actualFeature = 'chat_secondary'
    }
  }

  // Get feature-specific configuration
  const featureConfig = FEATURE_CONFIGS[actualFeature]
  
  // Get API key for this specific feature
  const geminiApiKey = (import.meta as any).env?.[featureConfig.keyEnvName] as string | undefined
  // Fallback to default key if feature-specific key not found
  const fallbackKey = (import.meta as any).env?.VITE_GEMINI_API_KEY as string | undefined
  const apiKey = geminiApiKey || fallbackKey
  
  const geminiModel = ((import.meta as any).env?.VITE_AI_MODEL as string) || 'gemini-1.5-flash'
  
  console.log(`[AI ${actualFeature}] ${featureConfig.description} - Using key: ${geminiApiKey ? featureConfig.keyEnvName : 'VITE_GEMINI_API_KEY (fallback)'}`)

  // Get AI mode from preferences
  const aiMode = getAIMode()
  const system = getSystemPrompt(aiMode, contextHint)
  // Reduce maxOutputTokens for all modes to ensure shorter responses
  const maxTokens = aiMode === 'friendly' ? 256 : (aiMode === 'strict' || aiMode === 'cold' ? 200 : 512)

  // --- Direct Gemini -----------------------------------------------------
  if (!apiKey) {
    const now = new Date().toISOString()
    const aiMsg: AIMessage = {
      sender: 'ai',
      text: `Thiếu ${featureConfig.keyEnvName} hoặc VITE_GEMINI_API_KEY trong môi trường.`,
      type: 'text',
      timestamp: now
    }
    return { message: aiMsg, messages: [aiMsg] }
  }

  const body = {
    systemInstruction: { role: 'system', parts: [{ text: system }] },
    contents: [
      { role: 'user', parts: [{ text: trimmed }] }
    ],
    generationConfig: { temperature: 0.6, topK: 40, topP: 0.95, maxOutputTokens: maxTokens }
  } as any

  try {
    // Cache available models to avoid extra list calls on every message
    const modelCache: { models: string[]; fetchedAt: number } = (sendAIMessage as any)._modelCache || { models: [], fetchedAt: 0 }
    const cacheAgeMs = Date.now() - modelCache.fetchedAt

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
      if (cacheAgeMs < 5 * 60 * 1000 && modelCache.models.length) {
        available = modelCache.models
      } else {
        const listUrl = `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`
        const listRes = await rateLimitedFetch(actualFeature, featureConfig, listUrl, {})
        const listJson = await listRes.json().catch(() => ({} as any)) as any
        available = Array.isArray(listJson?.models)
          ? (listJson.models as any[]).map(m => String(m.name || '')).filter(Boolean)
          : []
        ;(sendAIMessage as any)._modelCache = { models: available, fetchedAt: Date.now() }
      }
    } catch (listErr: any) {
      // Keep going, but remember listing error
      console.warn('AI model list failed', listErr)
    }

    // Preference order: user model first, then stable fallbacks
    // Allow 2.5 / live models if explicitly requested
    const stableModels = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro']
    const preferences = [geminiModel, ...stableModels].filter(Boolean) as string[]
    const tryModels: string[] = available.length
      ? preferences.filter(p => available.includes(p)).concat(
          available.filter(n => /gemini-1\.5/.test(n) || n === 'gemini-pro')
        )
      : stableModels.concat([geminiModel].filter(Boolean))

    // If we could not list models and only have the user-requested model, try it but be ready to report unavailability
    if (!tryModels.length && geminiModel) {
      tryModels.push(geminiModel)
    }

    // Try each model with appropriate endpoint and fallbacks
    let lastErrorStatus: number | null = null
    let lastErrorMsg: string | null = null
    for (const candidate of tryModels) {
      // Use v1beta for 2.x / 2.5 / live models, else v1
      const preferBeta = /gemini-2\./.test(candidate) || /2\.5/.test(candidate) || /-live/.test(candidate)
      const endpoints = preferBeta ? ['v1beta'] : ['v1']
      for (const ver of endpoints) {
        const modelPath = toModelPath(candidate)
        const url = `https://generativelanguage.googleapis.com/${ver}/${modelPath}:generateContent?key=${apiKey}`
        const maxAttempts = 1 // single attempt to reduce quota hits
        const baseBackoff = 1800
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          const r = await rateLimitedFetch(actualFeature, featureConfig, url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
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
          // For 429 (Too Many Requests), retry with exponential backoff
          if (r.status === 429 && attempt < maxAttempts) {
            const backoff = Math.min(5000, baseBackoff * attempt + Math.random() * 300)
            await sleep(backoff)
            continue
          }
          // If 429 persists, stop trying other models/endpoints to avoid more quota hits
          if (r.status === 429) {
            const now = new Date().toISOString()
            const aiMsg: AIMessage = { sender: 'ai', text: 'AI đang bị giới hạn lượt truy cập (429). Vui lòng chờ một chút rồi thử lại.', type: 'text', timestamp: now }
            return { message: aiMsg, messages: [aiMsg] }
          }
          // Track last server error to surface later
          lastErrorStatus = r.status
          lastErrorMsg = (j?.error?.message as string) || null
          // For 404 or 503 (Service Unavailable), continue trying other combinations
          // 503 thường là tạm thời, nên thử model/endpoint khác
          if (r.status === 404 || r.status === 503) {
            break // Thử model/endpoint tiếp theo
          }
          // For other errors, stop and report
          if (r.status !== 200 || attempt === maxAttempts) {
            const serverMsg = (j?.error?.message as string) || ''
            const now = new Date().toISOString()
            const text = r.status === 429
              ? 'AI đang bị giới hạn lượt truy cập (429). Vui lòng chờ một chút rồi thử lại.'
              : (serverMsg ? `Lỗi AI (${r.status}) tại ${ver} với model '${candidate}': ${serverMsg}` : 'Hiện không thể kết nối AI. Vui lòng thử lại sau.')
            const aiMsg: AIMessage = { sender: 'ai', text, type: 'text', timestamp: now }
            return { message: aiMsg, messages: [aiMsg] }
          }
        }
      }
    }

    // If tất cả đều 404 hoặc 503, surface the last error if available
    const now = new Date().toISOString()
    const detail = lastErrorStatus
      ? `Lỗi AI (${lastErrorStatus}): ${lastErrorMsg || 'Không thể kết nối đến AI service'}. Kiểm tra quyền truy cập model và API key.`
      : `Không thể kết nối đến AI service. Vui lòng kiểm tra API key và quyền truy cập model '${geminiModel}'.`
    const aiMsg: AIMessage = { sender: 'ai', text: detail, type: 'text', timestamp: now }
    return { message: aiMsg, messages: [aiMsg] }
  } catch (fatalErr: any) {
    const now = new Date().toISOString()
    const aiMsg: AIMessage = { sender: 'ai', text: `Hiện không thể kết nối AI. ${fatalErr?.message || ''}`, type: 'text', timestamp: now }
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


