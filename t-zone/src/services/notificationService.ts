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
export async function getFCMToken(): Promise<string | null> {
  try {
    const messaging = getMessaging()
    
    // Request permission
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      console.warn('[FCM] Notification permission denied')
      return null
    }

    // Get token
    const token = await getToken(messaging, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY
    })

    return token
  } catch (error) {
    console.error('[FCM] Error getting token:', error)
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

