import { getFirebase } from '../lib/firebase'
import { getToken, onMessage, type MessagePayload } from 'firebase/messaging'
import { doc, setDoc, collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'

// VAPID Key - Get this from Firebase Console > Project Settings > Cloud Messaging > Web Push certificates
// You can also set it via environment variable: VITE_FCM_VAPID_KEY
// VAPID key should be a base64 URL-safe string, typically 87 characters long
const VAPID_KEY = 
  (import.meta.env?.VITE_FCM_VAPID_KEY as string) || 
  'BHpGKr-q-vG6WfXihzI9zG2e8UDySJg9plsee9Sd8ncDUNMpCIJi1YfpsxYNuwZDd7DcZhTOjTGFCJeUDHDDF_s'

// Validate VAPID key format
function isValidVAPIDKey(key: string): boolean {
  if (!key || key.length < 80) return false
  // VAPID keys are base64 URL-safe strings, typically start with B or A
  try {
    // Basic validation: should be base64 URL-safe
    return /^[A-Za-z0-9_-]+$/.test(key) && key.length >= 80
  } catch {
    return false
  }
}

export interface FCMToken {
  token: string
  userId: string
  deviceInfo?: {
    userAgent: string
    platform: string
  }
  createdAt: Date
  updatedAt: Date
}

/**
 * Request notification permission and get FCM token
 */
export async function requestNotificationPermission(): Promise<string | null> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    console.warn('[Messaging] Notifications not supported in this environment')
    return null
  }

  const { messaging } = getFirebase()
  if (!messaging) {
    console.warn('[Messaging] Firebase Messaging not initialized')
    return null
  }

  // Check if VAPID key is configured
  if (!VAPID_KEY || !isValidVAPIDKey(VAPID_KEY)) {
    console.warn(
      '[Messaging] VAPID key is not configured or invalid. ' +
      'Please set VITE_FCM_VAPID_KEY in .env file or get it from Firebase Console > Project Settings > Cloud Messaging > Web Push certificates'
    )
    return null
  }

  try {
    // Request permission
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      console.warn('[Messaging] Notification permission denied')
      return null
    }

    // Register service worker
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/',
    })
    console.log('[Messaging] Service worker registered:', registration)

    // Get FCM token
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    })

    if (token) {
      console.log('[Messaging] FCM token obtained:', token.substring(0, 20) + '...')
      return token
    } else {
      console.warn('[Messaging] No FCM token available')
      return null
    }
  } catch (error: any) {
    const errorMessage = error?.message || String(error)
    if (errorMessage.includes('applicationServerKey') || errorMessage.includes('vapidKey')) {
      console.error(
        '[Messaging] Invalid VAPID key. Please check your VAPID key in Firebase Console:\n' +
        '1. Go to Firebase Console > Project Settings > Cloud Messaging\n' +
        '2. Scroll to "Web Push certificates"\n' +
        '3. Generate a key pair if needed\n' +
        '4. Copy the key and set it as VITE_FCM_VAPID_KEY in .env file'
      )
    } else {
      console.error('[Messaging] Error getting FCM token:', error)
    }
    return null
  }
}

/**
 * Save FCM token to Firestore
 */
export async function saveFCMToken(userId: string, token: string): Promise<void> {
  try {
    const tokenDoc = {
      token,
      userId,
      deviceInfo: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await setDoc(doc(db, 'fcm_tokens', token), tokenDoc, { merge: true })
    console.log('[Messaging] FCM token saved to Firestore')
  } catch (error) {
    console.error('[Messaging] Error saving FCM token:', error)
    throw error
  }
}

/**
 * Get FCM tokens for a user or all users
 */
export async function getFCMTokens(userIds?: string[]): Promise<string[]> {
  try {
    if (userIds && userIds.length > 0) {
      // Get tokens for specific users
      const tokens: string[] = []
      for (const userId of userIds) {
        const q = query(collection(db, 'fcm_tokens'), where('userId', '==', userId))
        const snapshot = await getDocs(q)
        snapshot.docs.forEach((doc) => {
          const data = doc.data()
          if (data.token) tokens.push(data.token)
        })
      }
      return tokens
    } else {
      // Get all tokens
      const snapshot = await getDocs(collection(db, 'fcm_tokens'))
      const tokens: string[] = []
      snapshot.docs.forEach((doc) => {
        const data = doc.data()
        if (data.token) tokens.push(data.token)
      })
      return tokens
    }
  } catch (error) {
    console.error('[Messaging] Error getting FCM tokens:', error)
    return []
  }
}

/**
 * Listen for foreground messages
 */
export function onForegroundMessage(callback: (payload: MessagePayload) => void): (() => void) | null {
  const { messaging } = getFirebase()
  if (!messaging) {
    console.warn('[Messaging] Firebase Messaging not initialized')
    return null
  }

  try {
    return onMessage(messaging, callback)
  } catch (error) {
    console.error('[Messaging] Error setting up foreground message listener:', error)
    return null
  }
}

/**
 * Send push notification via FCM (requires Cloud Functions or backend)
 * This is a client-side helper that stores the notification request in Firestore
 * The actual sending should be done via Cloud Functions or backend
 */
export async function sendPushNotification(
  tokens: string[],
  notification: {
    title: string
    body: string
    icon?: string
    link?: string
    data?: Record<string, string>
  }
): Promise<void> {
  // Store notification request in Firestore
  // A Cloud Function or backend should listen to this and send via FCM Admin SDK
  try {
    const { auth } = getFirebase()
    const notificationRequest = {
      tokens,
      notification: {
        title: notification.title,
        body: notification.body,
        icon: notification.icon || '/icon-192.png',
      },
      data: {
        url: notification.link || '/',
        ...notification.data,
      },
      sentBy: auth.currentUser?.uid || 'system',
      sentAt: new Date(),
      status: 'pending',
    }

    await setDoc(doc(db, 'fcm_notification_requests', Date.now().toString()), notificationRequest)
    console.log('[Messaging] Push notification request stored in Firestore')
  } catch (error) {
    console.error('[Messaging] Error storing push notification request:', error)
    throw error
  }
}

