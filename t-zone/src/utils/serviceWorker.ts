/**
 * Service Worker Helper
 * Đăng ký và quản lý Service Worker cho background tasks
 */

/**
 * Đăng ký Service Worker
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/service-worker.js', {
        scope: '/',
      })

      console.log('[SW] Service Worker registered:', registration.scope)

      // Wait for service worker to be ready
      await navigator.serviceWorker.ready
      console.log('[SW] Service Worker ready')

      // Listen for updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('[SW] New service worker available')
              // Optionally show update notification to user
            }
          })
        }
      })

      return registration
    } catch (error) {
      console.error('[SW] Registration failed:', error)
      return null
    }
  }
  return null
}

/**
 * Gửi message đến Service Worker
 */
export function postMessageToSW(message: any): void {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage(message)
  }
}

/**
 * Gửi userId đến Service Worker
 */
export function sendUserIdToSW(userId: string): void {
  postMessageToSW({ type: 'USER_ID', userId })
}

/**
 * Bắt đầu reminder checker trong Service Worker
 */
export function startReminderCheckerInSW(): void {
  postMessageToSW({ type: 'START_REMINDERS' })
}

/**
 * Dừng reminder checker trong Service Worker
 */
export function stopReminderCheckerInSW(): void {
  postMessageToSW({ type: 'STOP_REMINDERS' })
}

/**
 * Gửi reminder data đến Service Worker (cho iOS compatibility)
 */
export function sendReminderDataToSW(userId: string, reminders: any): void {
  postMessageToSW({ 
    type: 'REMINDER_DATA', 
    userId, 
    reminders 
  })
}

/**
 * Đăng ký Background Sync
 */
export async function registerBackgroundSync(tag: string): Promise<boolean> {
  if ('serviceWorker' in navigator && 'sync' in ServiceWorkerRegistration.prototype) {
    try {
      const registration = await navigator.serviceWorker.ready
      if ('sync' in registration) {
        await (registration as ServiceWorkerRegistration & { sync: { register: (tag: string) => Promise<void> } }).sync.register(tag)
        console.log('[SW] Background sync registered:', tag)
        return true
      }
      console.warn('[SW] Background sync not supported on this registration')
      return false
    } catch (error) {
      console.error('[SW] Background sync registration failed:', error)
      return false
    }
  }
  return false
}

/**
 * Đăng ký Periodic Background Sync (nếu được hỗ trợ)
 */
export async function registerPeriodicSync(tag: string, minInterval: number = 60): Promise<boolean> {
  if ('serviceWorker' in navigator && 'periodicSync' in ServiceWorkerRegistration.prototype) {
    try {
      const registration = await navigator.serviceWorker.ready
      // @ts-ignore - periodicSync is experimental
      const status = await navigator.permissions.query({ name: 'periodic-background-sync' as PermissionName })
      
      if (status.state === 'granted') {
        // @ts-ignore
        await registration.periodicSync.register(tag, { minInterval })
        console.log('[SW] Periodic sync registered:', tag)
        return true
      } else {
        console.warn('[SW] Periodic sync permission not granted')
        return false
      }
    } catch (error) {
      console.error('[SW] Periodic sync registration failed:', error)
      return false
    }
  }
  return false
}

/**
 * Kiểm tra Service Worker có đang chạy không
 */
export async function isServiceWorkerActive(): Promise<boolean> {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.ready
      return registration.active !== null
    } catch {
      return false
    }
  }
  return false
}

