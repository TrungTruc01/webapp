// Firebase Cloud Messaging Service Worker
// This file must be in the public folder and registered as a service worker

importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-messaging-compat.js')

// Firebase configuration
const firebaseConfig = {
  apiKey: 'AIzaSyBy4Cq0dytQ9Q6KCk3PwHqDtp5Y7QlHy3k',
  authDomain: 'tzone-0273.firebaseapp.com',
  projectId: 'tzone-0273',
  storageBucket: 'tzone-0273.firebasestorage.app',
  messagingSenderId: '678967777919',
  appId: '1:678967777919:web:b75c037ec03e0a5928fd4a',
  measurementId: 'G-4P4LVRWZY6',
}

// Initialize Firebase
firebase.initializeApp(firebaseConfig)

// Retrieve an instance of Firebase Messaging
const messaging = firebase.messaging()

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message:', payload)

  const notificationTitle = payload.notification?.title || payload.data?.title || 'Thông báo mới'
  const notificationOptions = {
    body: payload.notification?.body || payload.data?.message || '',
    icon: payload.notification?.icon || payload.data?.icon || '/icon-192.png',
    badge: '/icon-192.png',
    tag: payload.data?.id || 'notification',
    data: {
      url: payload.data?.link || payload.data?.url || '/',
      ...payload.data,
    },
    requireInteraction: false,
    silent: false,
  }

  // Show notification
  return self.registration.showNotification(notificationTitle, notificationOptions)
})

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification clicked:', event)
  
  event.notification.close()

  const urlToOpen = event.notification.data?.url || '/'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Check if there's already a window/tab open with the target URL
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i]
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus()
        }
      }
      // If not, open a new window/tab
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen)
      }
    })
  )
})

