// Firebase Cloud Messaging Service Worker
// Nhận push notifications khi app không mở

importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js')

// Khởi tạo Firebase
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

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload)
  
  const notificationTitle = payload.notification?.title || 'T-Zone'
  const notificationOptions = {
    body: payload.notification?.body || '',
    icon: '/logo192.png',
    badge: '/logo192.png',
    tag: 't-zone-notification',
    data: payload.data || {},
  }

  return self.registration.showNotification(notificationTitle, notificationOptions)
})

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification click received.')

  event.notification.close()

  // Open app or navigate to specific page
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      const data = event.notification.data

      // Try to focus existing window
      for (const client of clientList) {
        if (client.url === '/' && 'focus' in client) {
          return client.focus()
        }
      }

      // Open new window
      if (clients.openWindow) {
        const targetUrl = data?.route || '/'
        return clients.openWindow(targetUrl)
      }
    })
  )
})
