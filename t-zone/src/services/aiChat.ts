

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

export async function sendAIMessage(input: string): Promise<{ message: AIMessage; messages: AIMessage[] }> {
  const trimmed = (input || '').trim()
  if (!trimmed) {
    const now = new Date().toISOString()
    return { message: { sender: 'user', text: '', type: 'text', timestamp: now }, messages: [] }
  }

  // Direct client-side call to Google Generative Language API (exposes key in client)
  const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY as string
  const model = ((import.meta as any).env?.VITE_AI_MODEL as string) || 'gemini-2.5-flash'
  if (!apiKey) {
    const now = new Date().toISOString()
    const aiMsg: AIMessage = { sender: 'ai', text: 'Thiếu VITE_GEMINI_API_KEY trong môi trường.', type: 'text', timestamp: now }
    return { message: aiMsg, messages: [aiMsg] }
  }

  const system = 'Bạn là AI Huấn Luyện cá nhân của ứng dụng sức khỏe T-Zone. Trả lời ngắn gọn, hành động được, lịch sự, bằng tiếng Việt, với trọng tâm: luyện tập, dinh dưỡng, nghỉ ngơi, thiền. Nếu câu hỏi ngoài phạm vi, hãy hướng dẫn an toàn.'
  const body = {
    contents: [
      { role: 'user', parts: [{ text: `${system}\n\nCâu hỏi: ${trimmed}` }] }
    ],
    generationConfig: { temperature: 0.6, topK: 40, topP: 0.95, maxOutputTokens: 512 }
  } as any

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!r.ok) {
      const now = new Date().toISOString()
      const aiMsg: AIMessage = { sender: 'ai', text: 'Hiện không thể kết nối AI. Vui lòng thử lại sau.', type: 'text', timestamp: now }
      return { message: aiMsg, messages: [aiMsg] }
    }
    const j = await r.json() as any
    const text = j?.candidates?.[0]?.content?.parts?.[0]?.text || '...'
    const now = new Date().toISOString()
    const aiMsg: AIMessage = { sender: 'ai', text, type: 'text', timestamp: now }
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


