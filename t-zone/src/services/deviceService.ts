/**
 * Device Service
 * Lấy thông tin thiết bị thật và quản lý thiết bị đăng nhập
 */

import { getFirebase } from '../lib/firebase'
import { collection, doc, setDoc, getDoc, getDocs, query, where, deleteDoc, limit } from 'firebase/firestore'

export interface DeviceInfo {
  id?: string
  deviceId: string // Unique device identifier
  name: string // Device name (e.g., "iPhone 13", "Chrome on Windows")
  platform: string // Platform (iOS, Android, Windows, macOS, Linux)
  browser: string // Browser name
  userAgent: string // Full user agent string
  lastActive: number // Timestamp
  isCurrentDevice?: boolean // Is this the current device
  ipAddress?: string // IP address (if available)
}

/**
 * Tạo device ID duy nhất từ các thông tin thiết bị
 */
function generateDeviceId(): string {
  // Sử dụng các thông tin có sẵn để tạo device ID
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.textBaseline = 'top'
    ctx.font = '14px Arial'
    ctx.fillText('Device fingerprint', 2, 2)
  }
  
  // Lấy fingerprint từ canvas (một phần của device fingerprinting)
  const canvasFingerprint = canvas.toDataURL()
  
  // Kết hợp với các thông tin khác
  const screenInfo = `${screen.width}x${screen.height}x${screen.colorDepth}`
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const language = navigator.language
  
  // Tạo hash đơn giản
  const combined = `${canvasFingerprint}-${screenInfo}-${timezone}-${language}`
  let hash = 0
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  
  return `device_${Math.abs(hash).toString(36)}`
}

/**
 * Lấy thông tin thiết bị hiện tại
 */
export function getCurrentDeviceInfo(): DeviceInfo {
  const userAgent = navigator.userAgent
  
  // Detect platform
  let platform = 'Unknown'
  if (/iPhone|iPad|iPod/.test(userAgent)) {
    platform = 'iOS'
  } else if (/Android/.test(userAgent)) {
    platform = 'Android'
  } else if (/Windows/.test(userAgent)) {
    platform = 'Windows'
  } else if (/Mac/.test(userAgent)) {
    platform = 'macOS'
  } else if (/Linux/.test(userAgent)) {
    platform = 'Linux'
  }
  
  // Detect browser
  let browser = 'Unknown'
  if (/Chrome/.test(userAgent) && !/Edge|OPR/.test(userAgent)) {
    browser = 'Chrome'
  } else if (/Firefox/.test(userAgent)) {
    browser = 'Firefox'
  } else if (/Safari/.test(userAgent) && !/Chrome/.test(userAgent)) {
    browser = 'Safari'
  } else if (/Edge/.test(userAgent)) {
    browser = 'Edge'
  } else if (/OPR/.test(userAgent)) {
    browser = 'Opera'
  }
  
  // Tạo device name
  let deviceName = `${browser} on ${platform}`
  
  // Thêm thông tin chi tiết hơn nếu có
  if (platform === 'iOS') {
    const match = userAgent.match(/iPhone|iPad|iPod/)
    if (match) {
      deviceName = `${match[0]} (${browser})`
    }
  } else if (platform === 'Android') {
    const match = userAgent.match(/Android\s([\d.]+)/)
    if (match) {
      deviceName = `Android ${match[1]} (${browser})`
    }
  } else if (platform === 'Windows') {
    const match = userAgent.match(/Windows NT ([\d.]+)/)
    if (match) {
      deviceName = `Windows ${match[1]} (${browser})`
    }
  } else if (platform === 'macOS') {
    const match = userAgent.match(/Mac OS X ([\d_]+)/)
    if (match) {
      deviceName = `macOS ${match[1].replace(/_/g, '.')} (${browser})`
    }
  }
  
  const deviceId = generateDeviceId()
  
  return {
    deviceId,
    name: deviceName,
    platform,
    browser,
    userAgent,
    lastActive: Date.now(),
    isCurrentDevice: true,
  }
}

/**
 * Lưu thiết bị vào Firestore
 */
export async function saveDevice(userId: string): Promise<{ success: boolean; error?: string; deviceId?: string }> {
  try {
    const { db } = getFirebase()
    const deviceInfo = getCurrentDeviceInfo()
    
    const deviceDocId = `${userId}_${deviceInfo.deviceId}`
    const deviceRef = doc(db, 'user_devices', deviceDocId)
    const existing = await getDoc(deviceRef)

    const baseData = {
      userId,
      deviceId: deviceInfo.deviceId,
      name: deviceInfo.name,
      platform: deviceInfo.platform,
      browser: deviceInfo.browser,
      userAgent: deviceInfo.userAgent,
      lastActive: Date.now(),
      updatedAt: Date.now(),
    }

    if (existing.exists()) {
      await setDoc(deviceRef, baseData, { merge: true })
    } else {
      await setDoc(deviceRef, {
        ...baseData,
        isCurrentDevice: deviceInfo.isCurrentDevice,
        createdAt: Date.now(),
      })
    }

    return { success: true, deviceId: deviceInfo.deviceId }
  } catch (error) {
    console.error('[Device] Save error:', error)
    return { success: false, error: 'Không thể lưu thông tin thiết bị' }
  }
}

/**
 * Lấy danh sách thiết bị đã đăng nhập
 */
export async function getDevices(userId: string): Promise<DeviceInfo[]> {
  try {
    const { db } = getFirebase()
    const devicesRef = collection(db, 'user_devices')
    const q = query(devicesRef, where('userId', '==', userId), limit(20))
    const snapshot = await getDocs(q)
    
    const currentDeviceInfo = getCurrentDeviceInfo()
    const devices: DeviceInfo[] = []
    
    snapshot.forEach((doc) => {
      const data = doc.data()
      const device: DeviceInfo = {
        id: doc.id,
        deviceId: data.deviceId,
        name: data.name || 'Unknown Device',
        platform: data.platform || 'Unknown',
        browser: data.browser || 'Unknown',
        userAgent: data.userAgent || '',
        lastActive: typeof data.lastActive === 'number'
          ? data.lastActive
          : data.lastActive?.toMillis?.() || Date.now(),
        isCurrentDevice: data.deviceId === currentDeviceInfo.deviceId,
      }
      devices.push(device)
    })
    
    if (devices.length === 0) {
      // Fallback: lấy từ subcollection cũ
      const legacyRef = collection(db, 'users', userId, 'devices')
      const legacySnapshot = await getDocs(legacyRef)
      legacySnapshot.forEach((doc) => {
        const data = doc.data()
        const device: DeviceInfo = {
          id: doc.id,
          deviceId: data.deviceId,
          name: data.name || 'Unknown Device',
          platform: data.platform || 'Unknown',
          browser: data.browser || 'Unknown',
          userAgent: data.userAgent || '',
          lastActive: data.lastActive?.toMillis?.() || data.lastActive || Date.now(),
          isCurrentDevice: data.deviceId === currentDeviceInfo.deviceId,
        }
        devices.push(device)
      })
    }
    
    devices.sort((a, b) => b.lastActive - a.lastActive)
    return devices
  } catch (error) {
    console.error('[Device] Get devices error:', error)
    return []
  }
}

/**
 * Xóa thiết bị
 */
export async function removeDevice(userId: string, deviceId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { db } = getFirebase()
    const deviceDocId = `${userId}_${deviceId}`
    const deviceRef = doc(db, 'user_devices', deviceDocId)
    const snapshot = await getDoc(deviceRef)

    if (snapshot.exists()) {
      await deleteDoc(deviceRef)
      return { success: true }
    }

    // Fallback: xóa thiết bị trong subcollection cũ (users/{userId}/devices)
    const legacyDevicesRef = collection(db, 'users', userId, 'devices')
    const legacyQuery = query(legacyDevicesRef, where('deviceId', '==', deviceId), limit(1))
    const legacySnapshot = await getDocs(legacyQuery)

    if (legacySnapshot.empty) {
      return { success: false, error: 'Không tìm thấy thiết bị' }
    }

    await deleteDoc(legacySnapshot.docs[0].ref)
    return { success: true }
  } catch (error) {
    console.error('[Device] Remove device error:', error)
    return { success: false, error: 'Không thể xóa thiết bị' }
  }
}

/**
 * Xóa tất cả thiết bị trừ thiết bị hiện tại
 */
export async function removeAllOtherDevices(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { db } = getFirebase()
    const currentDeviceInfo = getCurrentDeviceInfo()
    const devicesRef = collection(db, 'user_devices')
    const q = query(devicesRef, where('userId', '==', userId))
    const snapshot = await getDocs(q)
    
    const deletePromises: Promise<void>[] = []
    
    snapshot.forEach((doc) => {
      const data = doc.data()
      if (data.deviceId !== currentDeviceInfo.deviceId) {
        deletePromises.push(deleteDoc(doc.ref))
      }
    })
    
    await Promise.all(deletePromises)

    // Fallback: xóa trong subcollection cũ
    if (deletePromises.length === 0) {
      const legacyRef = collection(db, 'users', userId, 'devices')
      const legacySnapshot = await getDocs(legacyRef)
      const legacyDeletes: Promise<void>[] = []
      legacySnapshot.forEach((doc) => {
        const data = doc.data()
        if (data.deviceId !== currentDeviceInfo.deviceId) {
          legacyDeletes.push(deleteDoc(doc.ref))
        }
      })
      if (legacyDeletes.length > 0) {
        await Promise.all(legacyDeletes)
      }
    }

    return { success: true }
  } catch (error) {
    console.error('[Device] Remove all devices error:', error)
    return { success: false, error: 'Không thể xóa thiết bị' }
  }
}

/**
 * Format thời gian lastActive thành chuỗi dễ đọc
 */
export function formatLastActive(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp
  
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  
  if (days > 0) {
    if (days === 1) return 'Hôm qua'
    if (days === 2) return 'Hôm kia'
    return `${days} ngày trước`
  }
  
  if (hours > 0) {
    if (hours === 1) return '1 giờ trước'
    return `${hours} giờ trước`
  }
  
  if (minutes > 0) {
    if (minutes === 1) return '1 phút trước'
    return `${minutes} phút trước`
  }
  
  return 'Vừa xong'
}

