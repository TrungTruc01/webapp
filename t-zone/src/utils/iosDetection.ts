/**
 * iOS Detection and Capabilities
 * Phát hiện iOS và các tính năng được hỗ trợ
 */

/**
 * Kiểm tra có phải iOS không
 */
export function isIOS(): boolean {
  if (typeof window === 'undefined') return false
  
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

/**
 * Kiểm tra có phải iOS Safari không
 */
export function isIOSSafari(): boolean {
  if (typeof window === 'undefined') return false
  
  const isIOSDevice = isIOS()
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
  
  return isIOSDevice && isSafari
}

/**
 * Kiểm tra Service Worker có được hỗ trợ không
 */
export function isServiceWorkerSupported(): boolean {
  return 'serviceWorker' in navigator
}

/**
 * Kiểm tra Background Sync có được hỗ trợ không
 */
export function isBackgroundSyncSupported(): boolean {
  return 'serviceWorker' in navigator && 'sync' in ServiceWorkerRegistration.prototype
}

/**
 * Kiểm tra Periodic Background Sync có được hỗ trợ không
 */
export function isPeriodicSyncSupported(): boolean {
  return 'serviceWorker' in navigator && 'periodicSync' in ServiceWorkerRegistration.prototype
}

/**
 * Kiểm tra Notifications có được hỗ trợ không
 */
export function isNotificationSupported(): boolean {
  return 'Notification' in window
}

/**
 * Kiểm tra Wake Lock API có được hỗ trợ không (giữ màn hình không tắt)
 */
export function isWakeLockSupported(): boolean {
  return 'wakeLock' in navigator
}

/**
 * Lấy thông tin platform
 */
export function getPlatformInfo() {
  return {
    isIOS: isIOS(),
    isIOSSafari: isIOSSafari(),
    isAndroid: /Android/.test(navigator.userAgent),
    isMobile: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent),
    serviceWorkerSupported: isServiceWorkerSupported(),
    backgroundSyncSupported: isBackgroundSyncSupported(),
    periodicSyncSupported: isPeriodicSyncSupported(),
    notificationSupported: isNotificationSupported(),
    wakeLockSupported: isWakeLockSupported(),
    userAgent: navigator.userAgent,
  }
}

