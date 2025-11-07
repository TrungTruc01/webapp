import { useEffect, useState } from 'react'
import { useUserData } from '../services/userData'
import { requestNotificationPermission, saveFCMToken, onForegroundMessage } from '../services/messagingService'
import { toast } from '../utils/toast'

/**
 * Hook to initialize Firebase Cloud Messaging
 * Requests permission, gets token, saves it, and listens for foreground messages
 */
export function useMessaging() {
  const { uid, loading: authLoading } = useUserData()
  const [token, setToken] = useState<string | null>(null)
  const [permission, setPermission] = useState<NotificationPermission>('default')

  useEffect(() => {
    if (authLoading || !uid) return

    // Check current permission status
    if ('Notification' in window) {
      setPermission(Notification.permission)
    }

    // Initialize messaging
    const initMessaging = async () => {
      try {
        // Request permission and get token
        const fcmToken = await requestNotificationPermission()
        if (fcmToken) {
          setToken(fcmToken)
          // Save token to Firestore
          await saveFCMToken(uid, fcmToken)
          console.log('[useMessaging] FCM token saved for user:', uid)
        } else {
          console.log('[useMessaging] No FCM token obtained')
        }
      } catch (error) {
        console.error('[useMessaging] Error initializing messaging:', error)
      }
    }

    void initMessaging()

    // Listen for foreground messages
    const unsubscribe = onForegroundMessage((payload) => {
      console.log('[useMessaging] Foreground message received:', payload)
      
      // Show notification manually (since foreground messages don't auto-show)
      if ('Notification' in window && Notification.permission === 'granted') {
        const notificationTitle = payload.notification?.title || (payload.data as any)?.title || 'Thông báo mới'
        const notificationBody = payload.notification?.body || (payload.data as any)?.message || ''
        const notificationIcon = payload.notification?.icon || (payload.data as any)?.icon || '/icon-192.png'
        const notificationUrl = (payload.data as any)?.url || (payload.data as any)?.link || '/'

        const notification = new Notification(notificationTitle, {
          body: notificationBody,
          icon: notificationIcon,
          badge: '/icon-192.png',
          tag: (payload.data as any)?.id || 'notification',
          data: {
            url: notificationUrl,
          },
        })

        notification.onclick = () => {
          window.focus()
          if (notificationUrl) {
            window.location.href = notificationUrl
          }
          notification.close()
        }

        // Show toast as well
        toast.info(`${notificationTitle}: ${notificationBody}`)
      }
    })

    return () => {
      if (unsubscribe) unsubscribe()
    }
  }, [uid, authLoading])

  return { token, permission }
}

