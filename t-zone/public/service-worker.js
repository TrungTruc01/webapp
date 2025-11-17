// T-Zone Background Service Worker
// Chạy ngầm để xử lý reminders, notifications, và sync data

const SW_VERSION = 'v5'
const STATIC_CACHE = `t-zone-static-${SW_VERSION}`
const RUNTIME_CACHE = `t-zone-runtime-${SW_VERSION}`

// Import Firebase scripts
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js')

// Initialize Firebase
firebase.initializeApp({
  apiKey: "AIzaSyBy4Cq0dytQ9Q6KCk3PwHqDtp5Y7QlHy3k",
  authDomain: "tzone-0273.firebaseapp.com",
  projectId: "tzone-0273",
  storageBucket: "tzone-0273.firebasestorage.app",
  messagingSenderId: "678967777919",
  appId: "1:678967777919:web:b75c037ec03e0a5928fd4a",
  measurementId: "G-4P4LVRWZY6"
})

const messaging = firebase.messaging()
const db = firebase.firestore()

// ============================================
// INSTALL & ACTIVATE
// ============================================

const PRECACHE_URLS = [
  '/',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
]

self.addEventListener('install', (event) => {
  console.log('[SW] Installing...')
  self.skipWaiting()
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS))
  )
})

self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...')
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      )
      await self.clients.claim()
    })()
  )
})

// ============================================
// FCM BACKGROUND MESSAGES
// ============================================

messaging.onBackgroundMessage((payload) => {
  console.log('[SW] FCM background message:', payload)
  
  const notificationTitle = payload.notification?.title || 'T-Zone'
  const notificationOptions = {
    body: payload.notification?.body || '',
    icon: '/logo192.png',
    badge: '/logo192.png',
    tag: 't-zone-notification',
    data: payload.data || {},
    requireInteraction: false,
    silent: false,
  }

  return self.registration.showNotification(notificationTitle, notificationOptions)
})

self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked')
  event.notification.close()

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      const data = event.notification.data
      const targetUrl = data?.route || '/'

      // Focus existing window
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus().then(() => {
            // Navigate to specific page if needed
            if (data?.route && !client.url.includes(data.route)) {
              return client.navigate(targetUrl)
            }
          })
        }
      }

      // Open new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
    })
  )
})

// ============================================
// BACKGROUND REMINDER CHECKER
// ============================================

let reminderCheckInterval = null
let storedUserId = null
let storedReminders = null

// Detect iOS
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

async function checkReminders() {
  try {
    const currentTime = new Date()
    const currentHour = currentTime.getHours()
    const currentMinute = currentTime.getMinutes()
    const currentTimeStr = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`

    // On iOS, Service Worker may be suspended, so we need to check if we have stored data
    if (!storedUserId || !storedReminders) {
      // Try to get from active clients
      const clients = await self.clients.matchAll()
      if (clients.length > 0) {
        // Request data from active client
        clients[0].postMessage({ type: 'GET_REMINDER_DATA' })
        return
      }
      // No clients and no stored data - skip
      return
    }

    // Check reminders from stored data
    const reminders = storedReminders
    
    // Check workout reminder
    if (reminders.workout?.enabled && reminders.workout.time === currentTimeStr) {
      await showNotification('💪 Nhắc nhở tập luyện', 'Đã đến giờ tập luyện rồi! Hãy bắt đầu ngay nhé!')
    }
    
    // Check meditation reminder
    if (reminders.meditation?.enabled && reminders.meditation.time === currentTimeStr) {
      await showNotification('🧘 Nhắc nhở thiền', 'Đã đến giờ thiền định. Hãy tìm một nơi yên tĩnh và bắt đầu!')
    }

    console.log('[SW] Checking reminders at', currentTimeStr)
  } catch (error) {
    console.error('[SW] Reminder check error:', error)
  }
}

// Show notification helper
async function showNotification(title, body) {
  try {
    // Check permission
    if (Notification.permission === 'granted') {
      await self.registration.showNotification(title, {
        body,
        icon: '/logo192.png',
        badge: '/logo192.png',
        tag: 'reminder',
        requireInteraction: false,
      })
    }
  } catch (error) {
    console.error('[SW] Show notification error:', error)
  }
}

// Start reminder checker (check every minute)
// On iOS, use longer interval as Service Worker may be suspended
function startReminderChecker() {
  if (reminderCheckInterval) {
    clearInterval(reminderCheckInterval)
  }
  
  // Check immediately
  checkReminders()
  
  // On iOS, check every 2 minutes (more reliable)
  // On Android/Desktop, check every minute
  const interval = isIOS ? 2 * 60 * 1000 : 60 * 1000
  
  reminderCheckInterval = setInterval(() => {
    checkReminders()
  }, interval)
  
  console.log('[SW] Reminder checker started (interval:', interval / 1000, 's)')
}

// Start on activation
startReminderChecker()

// ============================================
// BACKGROUND SYNC
// ============================================

self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync:', event.tag)
  
  if (event.tag === 'sync-reminders') {
    event.waitUntil(syncReminders())
  } else if (event.tag === 'sync-data') {
    event.waitUntil(syncUserData())
  }
})

async function syncReminders() {
  try {
    console.log('[SW] Syncing reminders...')
    // Sync reminder settings from Firestore
    // This will be called when network is available
  } catch (error) {
    console.error('[SW] Sync reminders error:', error)
  }
}

async function syncUserData() {
  try {
    console.log('[SW] Syncing user data...')
    // Sync user activities, stats, etc.
  } catch (error) {
    console.error('[SW] Sync data error:', error)
  }
}

// ============================================
// PERIODIC BACKGROUND SYNC (if supported)
// ============================================

if ('periodicSync' in self.registration) {
  self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'check-reminders') {
      event.waitUntil(checkReminders())
    }
  })
}

// ============================================
// MESSAGE HANDLING (from main app)
// ============================================

self.addEventListener('message', (event) => {
  console.log('[SW] Message received:', event.data)
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  } else if (event.data && event.data.type === 'USER_ID') {
    // Store userId for reminder checking
    storedUserId = event.data.userId
    self.userId = event.data.userId
  } else if (event.data && event.data.type === 'REMINDER_DATA') {
    // Store reminder data (for iOS compatibility)
    storedReminders = event.data.reminders
    storedUserId = event.data.userId
    console.log('[SW] Reminder data stored:', storedReminders)
  } else if (event.data && event.data.type === 'START_REMINDERS') {
    startReminderChecker()
  } else if (event.data && event.data.type === 'STOP_REMINDERS') {
    if (reminderCheckInterval) {
      clearInterval(reminderCheckInterval)
      reminderCheckInterval = null
    }
    storedReminders = null
    storedUserId = null
  }
})

// ============================================
// CACHING STRATEGY
// ============================================

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Bypass Vite dev
  if (
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.includes('__vite_ping')
  ) {
    return
  }

  // HTML navigations: network-first
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req, { cache: 'no-store' })
          const cache = await caches.open(RUNTIME_CACHE)
          cache.put(req, fresh.clone())
          return fresh
        } catch (err) {
          const cached = await caches.match(req)
          return cached || caches.match('/')
        }
      })()
    )
    return
  }

  // Static assets: cache-first
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req)
        if (cached) return cached
        const res = await fetch(req)
        const cache = await caches.open(RUNTIME_CACHE)
        cache.put(req, res.clone())
        return res
      })()
    )
    return
  }

  // Default: network-first
  event.respondWith(
    (async () => {
      try {
        return await fetch(req)
      } catch {
        const cached = await caches.match(req)
        return cached || new Response('offline', { status: 503 })
      }
    })()
  )
})

console.log('[SW] Service Worker loaded v' + SW_VERSION)

