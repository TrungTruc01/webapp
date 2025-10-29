import { getFirebase } from '../lib/firebase'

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
    // Avoid hitting backend with empty text; return no-op response
    const now = new Date().toISOString()
    return {
      message: { sender: 'user', text: '', type: 'text', timestamp: now },
      messages: [],
    }
  }
  const { auth } = getFirebase()
  const token = await auth.currentUser?.getIdToken()
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ message: trimmed }),
  })
  if (!res.ok) throw new Error('AI chat failed')
  const json = await res.json()
  return json.data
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


