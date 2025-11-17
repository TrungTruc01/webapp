import { getFirebase } from '../lib/firebase'

const rawBase =
  import.meta.env?.VITE_API_URL?.replace(/\/$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'http://localhost:5175')

const API_BASE = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`

type NotificationPreviewType = 'settings' | 'challenge' | 'weekly' | 'goals' | 'custom'

export async function sendNotificationPreview(options: {
  type?: NotificationPreviewType
  title?: string
  body?: string
  data?: Record<string, string>
}) {
  try {
    const { auth } = getFirebase()
    const currentUser = auth.currentUser
    if (!currentUser) return

    const idToken = await currentUser.getIdToken()
    const payload = {
      type: options.type || 'custom',
      title: options.title,
      body: options.body,
      data: options.data,
    }

    await fetch(`${API_BASE}/notifications/push`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    })
  } catch (error) {
    console.warn('[Notifications] Unable to send preview notification:', error)
  }
}

