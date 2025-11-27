/**
 * Notification Service  
 * Quản lý thông báo với Firebase Cloud Messaging (FCM) cho Android/iOS
 */

import { getFirebase } from '../lib/firebase'
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  updateDoc, 
  doc, 
  serverTimestamp,
  orderBy,
  limit,
  Timestamp
} from 'firebase/firestore'
import { getMessaging, getToken, onMessage, type MessagePayload } from 'firebase/messaging'

export type NotificationType = 'workout' | 'water' | 'meditation' | 'achievement' | 'challenge' | 'system'
export type NotificationPriority = 'low' | 'normal' | 'high'

export interface AppNotification {
  id?: string
  userId: string
  type: NotificationType
  title: string
  body: string
  priority: NotificationPriority
  read: boolean
  scheduledFor?: number | Timestamp // Unix timestamp hoặc Firestore Timestamp
  sentAt?: number | Timestamp
  data?: Record<string, any> // Custom data
  createdAt?: number | Timestamp
  updatedAt?: number | Timestamp
}

/**
 * Lấy FCM token cho device hiện tại
 */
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

export async function getFCMToken(): Promise<string | null> {
  try {
    const messaging = getMessaging()
    
    // Request permission
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      console.warn('[FCM] Notification permission denied')
      return null
    }

    // Get token with VAPID key validation
    const vapidKey = (import.meta.env?.VITE_FIREBASE_VAPID_KEY as string) || 
                     (import.meta.env?.VITE_FCM_VAPID_KEY as string) ||
                     'BJt3FFrnNFqzXM6DEdUepu_qE541Q6RQ6dKN_mlytAim2LI_GuqW5twun0shcI-OCDqJp1yLgdw8iBCDhfoXL0s'
    
    if (!isValidVAPIDKey(vapidKey)) {
      console.error('[FCM] Invalid VAPID key format. Please check your VAPID key in Firebase Console.')
      console.error('[FCM] VAPID key should be a base64 URL-safe string, typically 87 characters long')
      return null
    }
    
    console.log('[FCM] Requesting FCM token with VAPID key (length:', vapidKey.length, ')')
    
    const token = await getToken(messaging, {
      vapidKey
    })

    if (token) {
      console.log('[FCM] ✅ FCM token obtained successfully')
    } else {
      console.warn('[FCM] No FCM token available')
    }

    return token
  } catch (error: any) {
    const errorMessage = error?.message || String(error)
    console.error('[FCM] ❌ Error getting token:', error)
    
    // Provide helpful error messages
    if (errorMessage.includes('401') || errorMessage.includes('Unauthorized') || errorMessage.includes('authentication credential')) {
      console.error('[FCM] ❌ VAPID key authentication failed. This usually means:')
      console.error('  1. VAPID key is incorrect or invalid')
      console.error('  2. VAPID key was not generated from Firebase Console')
      console.error('  3. VAPID key does not match the Firebase project')
      console.error('')
      console.error('💡 To fix:')
      console.error('  1. Go to Firebase Console > Project Settings > Cloud Messaging')
      console.error('  2. Scroll to "Web Push certificates"')
      console.error('  3. Generate a new key pair if needed')
      console.error('  4. Copy the key and set it as VITE_FCM_VAPID_KEY or VITE_FIREBASE_VAPID_KEY in .env file')
    } else if (errorMessage.includes('messaging/token-subscribe-failed')) {
      console.error('[FCM] ❌ Token subscription failed. Check VAPID key configuration.')
    }
    
    return null
  }
}

/**
 * Lưu FCM token vào Firestore
 */
export async function saveFCMToken(userId: string, token: string, deviceInfo?: any): Promise<void> {
  try {
    const { db } = getFirebase()
    const tokensRef = collection(db, 'fcm_tokens')
    
    // Check if token already exists
    const q = query(tokensRef, where('token', '==', token))
    const snapshot = await getDocs(q)
    
    if (snapshot.empty) {
      // Create new token document
      await addDoc(tokensRef, {
        userId,
        token,
        platform: getPlatform(),
        deviceInfo: deviceInfo || {
          userAgent: navigator.userAgent,
          language: navigator.language,
        },
        createdAt: serverTimestamp(),
        lastUsed: serverTimestamp(),
        active: true
      })
    } else {
      // Update existing token
      const tokenDoc = snapshot.docs[0]
      await updateDoc(doc(db, 'fcm_tokens', tokenDoc.id), {
        userId,
        lastUsed: serverTimestamp(),
        active: true
      })
    }
    
    console.log('[FCM] Token saved successfully')
  } catch (error) {
    console.error('[FCM] Error saving token:', error)
  }
}

/**
 * Tạo thông báo mới
 */
export async function createNotification(notification: Omit<AppNotification, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  try {
    const { db } = getFirebase()
    const notificationsRef = collection(db, 'notifications')
    
    const docRef = await addDoc(notificationsRef, {
      ...notification,
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    console.log('[Notification] Created:', docRef.id)
    return docRef.id
  } catch (error) {
    console.error('[Notification] Error creating:', error)
    throw error
  }
}

/**
 * Lấy danh sách thông báo của user
 */
export async function getUserNotifications(
  userId: string, 
  limitCount: number = 50,
  unreadOnly: boolean = false
): Promise<AppNotification[]> {
  try {
    const { db } = getFirebase()
    const notificationsRef = collection(db, 'notifications')
    
    let q = query(
      notificationsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    )

    if (unreadOnly) {
      q = query(
        notificationsRef,
        where('userId', '==', userId),
        where('read', '==', false),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      )
    }

    const snapshot = await getDocs(q)
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as AppNotification))
  } catch (error) {
    console.error('[Notification] Error getting notifications:', error)
    return []
  }
}

/**
 * Đánh dấu thông báo đã đọc
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
  try {
    const { db } = getFirebase()
    const notificationRef = doc(db, 'notifications', notificationId)
    
    await updateDoc(notificationRef, {
      read: true,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('[Notification] Error marking as read:', error)
  }
}

/**
 * Đánh dấu tất cả thông báo đã đọc
 */
export async function markAllAsRead(userId: string): Promise<void> {
  try {
    const { db } = getFirebase()
    const notificationsRef = collection(db, 'notifications')
    
    const q = query(
      notificationsRef,
      where('userId', '==', userId),
      where('read', '==', false)
    )

    const snapshot = await getDocs(q)
    const updates = snapshot.docs.map(doc => 
      updateDoc(doc.ref, {
        read: true,
        updatedAt: serverTimestamp()
      })
    )

    await Promise.all(updates)
  } catch (error) {
    console.error('[Notification] Error marking all as read:', error)
  }
}

/**
 * Lên lịch thông báo
 */
export async function scheduleNotification(
  userId: string,
  type: NotificationType,
  title: string,
  body: string,
  scheduledFor: Date,
  data?: Record<string, any>
): Promise<string> {
  return createNotification({
    userId,
    type,
    title,
    body,
    priority: 'normal',
    read: false,
    scheduledFor: scheduledFor.getTime(),
    data
  })
}

/**
 * Setup FCM message listener
 */
export function setupFCMListener(onNotification: (payload: MessagePayload) => void): () => void {
  try {
    const messaging = getMessaging()
    
    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('[FCM] Message received:', payload)
      
      // Show notification
      if (payload.notification) {
        showLocalNotification(
          payload.notification.title || 'T-Zone',
          payload.notification.body || '',
          payload.data
        )
      }
      
      // Call callback
      onNotification(payload)
    })

    return unsubscribe
  } catch (error) {
    console.error('[FCM] Error setting up listener:', error)
    return () => {}
  }
}

/**
 * Hiển thị notification local
 */
function showLocalNotification(title: string, body: string, data?: any): void {
  if ('Notification' in window && Notification.permission === 'granted') {
    const notification = new Notification(title, {
      body,
      icon: '/logo192.png',
      badge: '/logo192.png',
      tag: 't-zone-notification',
      data,
    })

    notification.onclick = () => {
      window.focus()
      notification.close()
      
      // Navigate to relevant page if data contains route
      if (data?.route) {
        window.location.href = data.route
      }
    }
  }
}

/**
 * Get platform info
 */
function getPlatform(): 'web' | 'ios' | 'android' {
  const userAgent = navigator.userAgent.toLowerCase()
  
  if (/iphone|ipad|ipod/.test(userAgent)) {
    return 'ios'
  } else if (/android/.test(userAgent)) {
    return 'android'
  } else {
    return 'web'
  }
}

