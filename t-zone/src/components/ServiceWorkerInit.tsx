/**
 * Service Worker Initialization Component
 * Đăng ký và quản lý Service Worker cho background tasks
 */

import { useEffect } from 'react'
import { useUserData } from '../services/userData'
import {
  registerServiceWorker,
  sendUserIdToSW,
  startReminderCheckerInSW,
  registerBackgroundSync,
  sendReminderDataToSW,
} from '../utils/serviceWorker'
import { getReminderSettings } from '../services/reminderService'

export function ServiceWorkerInit() {
  const { uid } = useUserData()

  useEffect(() => {
    // Register Service Worker
    registerServiceWorker().then((registration) => {
      if (registration) {
        console.log('[SW Init] Service Worker registered successfully')

        // Register background sync
        registerBackgroundSync('sync-reminders')
        registerBackgroundSync('sync-data')

        // Listen for messages from Service Worker
        navigator.serviceWorker.addEventListener('message', async (event) => {
          console.log('[SW Init] Message from SW:', event.data)
          
          if (event.data && event.data.type === 'GET_USER_ID') {
            // Service Worker is asking for userId
            if (uid) {
              sendUserIdToSW(uid)
            }
          } else if (event.data && event.data.type === 'GET_REMINDER_DATA') {
            // Service Worker is asking for reminder data (iOS compatibility)
            if (uid) {
              try {
                const reminders = await getReminderSettings(uid)
                sendReminderDataToSW(uid, reminders)
              } catch (error) {
                console.error('[SW Init] Error getting reminder data:', error)
              }
            }
          }
        })
      }
    })

    // Cleanup
    return () => {
      // Service Worker will continue running in background
    }
  }, [])

  useEffect(() => {
    // Send userId and reminder data to Service Worker when user logs in/out
    if (uid) {
      sendUserIdToSW(uid)
      startReminderCheckerInSW()
      
      // Load and send reminder data (important for iOS)
      getReminderSettings(uid)
        .then((reminders) => {
          sendReminderDataToSW(uid, reminders)
        })
        .catch((error) => {
          console.error('[SW Init] Error loading reminders:', error)
        })
    } else {
      // Stop reminders when user logs out
      // stopReminderCheckerInSW() // Uncomment if needed
    }
  }, [uid])

  return null // This component doesn't render anything
}

