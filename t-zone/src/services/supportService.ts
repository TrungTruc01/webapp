import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../lib/firebase'

export type SupportCategory = 'bug' | 'feature' | 'account' | 'payment' | 'other'
export type SupportPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface SupportTicketInput {
  userId: string
  username?: string | null
  email?: string | null
  subject: string
  message: string
  category?: SupportCategory
  priority?: SupportPriority
  metadata?: Record<string, unknown>
}

export interface SupportTicketResult {
  id: string
}

export async function submitSupportTicket(input: SupportTicketInput): Promise<SupportTicketResult> {
  if (!input.userId) {
    throw new Error('Missing userId for support ticket')
  }
  if (!input.message || !input.message.trim()) {
    throw new Error('Support ticket message is required')
  }

  const payload = {
    userId: input.userId,
    username: input.username || '',
    userEmail: input.email || '',
    subject: input.subject?.trim() || 'YÃªu cáº§u há»— trá»£',
    message: input.message.trim(),
    category: input.category || 'other',
    priority: input.priority || 'medium',
    status: 'new',
    source: 'mobile_app',
    metadata: input.metadata || {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  const docRef = await addDoc(collection(db, 'support_tickets'), payload)
  return { id: docRef.id }
}
