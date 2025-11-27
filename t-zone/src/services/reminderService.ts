/**
 * Reminder Service
 * Quản lý nhắc nhở và gửi thông báo thật trên thiết bị
 */

import { getFirebase } from '../lib/firebase'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { scheduleNotification, getFCMToken, saveFCMToken } from './notificationService'

// Get AI mode from user preferences
function getAIMode(): 'friendly' | 'strict' | 'cold' {
  try {
    const prefs = localStorage.getItem('tz-preferences')
    if (prefs) {
      const parsed = JSON.parse(prefs)
      return parsed.aiMode || 'friendly'
    }
  } catch {}
  return 'friendly'
}

// Generate reminder message based on AI mode
function getReminderMessage(type: 'workout' | 'meditation' | 'water', aiMode: 'friendly' | 'strict' | 'cold'): string {
  switch (type) {
    case 'workout':
      switch (aiMode) {
        case 'friendly':
          return 'Đã đến giờ tập luyện rồi! Hãy bắt đầu ngay nhé 💪'
        case 'strict':
          return 'Đã đến giờ tập luyện! Không có lý do để trì hoãn, hãy bắt đầu ngay! 💪'
        case 'cold':
          return 'Nhắc nhở: Đã đến giờ tập luyện theo lịch.'
        default:
          return 'Đã đến giờ tập luyện rồi! Hãy bắt đầu ngay nhé 💪'
      }
    case 'meditation':
      switch (aiMode) {
        case 'friendly':
          return 'Đã đến giờ thiền và giãn cơ rồi! Hãy dành vài phút để thư giãn 🧘'
        case 'strict':
          return 'Đã đến giờ thiền! Duy trì kỷ luật, hãy bắt đầu ngay! 🧘'
        case 'cold':
          return 'Nhắc nhở: Đã đến giờ thiền và giãn cơ theo lịch.'
        default:
          return 'Đã đến giờ thiền và giãn cơ rồi! Hãy dành vài phút để thư giãn 🧘'
      }
    case 'water':
      switch (aiMode) {
        case 'friendly':
          return 'Đã đến lúc uống nước rồi! Hãy uống một ly nước để giữ cơ thể khỏe mạnh 💧'
        case 'strict':
          return 'Uống nước ngay! Đây là thói quen quan trọng, không được bỏ qua! 💧'
        case 'cold':
          return 'Nhắc nhở: Đã đến lúc uống nước theo lịch.'
        default:
          return 'Đã đến lúc uống nước rồi! Hãy uống một ly nước để giữ cơ thể khỏe mạnh 💧'
      }
  }
}

export type ReminderFrequency = 'daily' | 'weekdays' | 'custom'

export interface WorkoutReminder {
  enabled: boolean
  time: string // Format: "HH:mm"
  frequency: ReminderFrequency
}

export interface WaterReminder {
  enabled: boolean
  interval: number // Số giờ
}

export interface MeditationReminder {
  enabled: boolean
  time: string // Format: "HH:mm"
}

export interface ReminderSettings {
  workout: WorkoutReminder
  water: WaterReminder
  meditation: MeditationReminder
  updatedAt?: number
}

const DEFAULT_SETTINGS: ReminderSettings = {
  workout: {
    enabled: true,
    time: '18:30',
    frequency: 'daily',
  },
  water: {
    enabled: false,
    interval: 2,
  },
  meditation: {
    enabled: true,
    time: '21:00',
  },
}

function reminderStorageKey(userId: string, suffix: string): string {
  return `reminder_${userId}_${suffix}`
}

/**
 * Kiểm tra và yêu cầu quyền notification
 */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    console.warn('[Reminder] Notifications not supported')
    return false
  }

  if (Notification.permission === 'granted') {
    return true
  }

  if (Notification.permission === 'denied') {
    console.warn('[Reminder] Notification permission denied')
    return false
  }

  // Request permission
  const permission = await Notification.requestPermission()
  return permission === 'granted'
}

/**
 * Lấy cài đặt reminders từ Firestore user_reminders collection
 */
export async function getReminderSettings(userId: string): Promise<ReminderSettings> {
  try {
    const { db } = getFirebase()
    // Đọc từ user_reminders collection thay vì users document
    const remindersRef = doc(db, 'user_reminders', userId)
    const remindersDoc = await getDoc(remindersRef)

    if (!remindersDoc.exists()) {
      return DEFAULT_SETTINGS
    }

    const reminders = remindersDoc.data()

    if (!reminders) {
      return DEFAULT_SETTINGS
    }

    // Merge với default để đảm bảo có đầy đủ fields
    return {
      workout: {
        ...DEFAULT_SETTINGS.workout,
        ...reminders.workout,
      },
      water: {
        ...DEFAULT_SETTINGS.water,
        ...reminders.water,
      },
      meditation: {
        ...DEFAULT_SETTINGS.meditation,
        ...reminders.meditation,
      },
      updatedAt: reminders.updatedAt,
    }
  } catch (error) {
    console.error('[Reminder] Get settings error:', error)
    return DEFAULT_SETTINGS
  }
}

/**
 * Lưu cài đặt reminders vào Firestore user_reminders collection
 */
export async function saveReminderSettings(
  userId: string,
  settings: Partial<ReminderSettings>
): Promise<{ success: boolean; error?: string }> {
  try {
    const { db } = getFirebase()
    const remindersRef = doc(db, 'user_reminders', userId)

    // Lấy settings hiện tại
    const currentSettings = await getReminderSettings(userId)

    // Merge với settings mới
    const newSettings: ReminderSettings = {
      workout: {
        ...currentSettings.workout,
        ...settings.workout,
      },
      water: {
        ...currentSettings.water,
        ...settings.water,
      },
      meditation: {
        ...currentSettings.meditation,
        ...settings.meditation,
      },
      updatedAt: Date.now(),
    }

    // Lưu vào user_reminders collection thay vì users document
    await setDoc(remindersRef, newSettings, { merge: true })

    // Đăng ký FCM token nếu chưa có
    const fcmToken = await getFCMToken()
    if (fcmToken) {
      await saveFCMToken(userId, fcmToken)
    }

    // Cập nhật scheduled notifications
    await scheduleReminders(userId, newSettings)

    return { success: true }
  } catch (error) {
    console.error('[Reminder] Save settings error:', error)
    return { success: false, error: 'Không thể lưu cài đặt nhắc nhở' }
  }
}

/**
 * Lên lịch thông báo reminders
 */
export async function scheduleReminders(
  userId: string,
  settings: ReminderSettings
): Promise<void> {
  // Kiểm tra quyền notification
  const hasPermission = await ensureNotificationPermission()
  if (!hasPermission) {
    console.warn('[Reminder] No notification permission, skipping schedule')
    return
  }

  try {
    if (userId) {
      localStorage.setItem('tz-reminders-last-user', userId)
    }
  } catch (err) {
    console.warn('[Reminder] Unable to persist last scheduled user:', err)
  }

  // Xóa tất cả notifications cũ
  await clearAllReminders(userId)

  // Lên lịch workout reminder
  if (settings.workout.enabled) {
    await scheduleWorkoutReminder(userId, settings.workout)
  }

  // Lên lịch water reminder
  if (settings.water.enabled) {
    await scheduleWaterReminder(userId, settings.water)
  }

  // Lên lịch meditation reminder
  if (settings.meditation.enabled) {
    await scheduleMeditationReminder(userId, settings.meditation)
  }

  // Start reminder checker (frontend-only, check mỗi phút)
  startReminderChecker(userId)
}

/**
 * Khôi phục và lên lịch lại reminders từ localStorage
 * Gọi hàm này khi trang được load để đảm bảo reminders vẫn hoạt động
 */
export async function restoreScheduledReminders(userId: string, settings: ReminderSettings): Promise<void> {
  const hasPermission = await ensureNotificationPermission()
  if (!hasPermission) {
    return
  }

  const now = Date.now()

  // Kiểm tra và lên lịch lại workout reminder
  if (settings.workout.enabled) {
    const reminderId = reminderStorageKey(userId, `workout_${settings.workout.time}_${settings.workout.frequency}`)
    const stored = localStorage.getItem(reminderId)
    
    if (stored) {
      const reminderData = JSON.parse(stored)
      // Nếu reminder đã qua, lên lịch lại
      if (reminderData.time <= now) {
        await scheduleWorkoutReminder(userId, settings.workout)
      }
    } else {
      // Nếu chưa có, lên lịch mới
      await scheduleWorkoutReminder(userId, settings.workout)
    }
  }

  // Kiểm tra và lên lịch lại water reminder
  if (settings.water.enabled) {
    const reminderId = reminderStorageKey(userId, `water_${settings.water.interval}`)
    const stored = localStorage.getItem(reminderId)
    
    if (stored) {
      const reminderData = JSON.parse(stored)
      // Nếu reminder đã qua, lên lịch lại
      if (reminderData.time <= now) {
        await scheduleWaterReminder(userId, settings.water)
      }
    } else {
      // Nếu chưa có, lên lịch mới
      await scheduleWaterReminder(userId, settings.water)
    }
  }

  // Kiểm tra và lên lịch lại meditation reminder
  if (settings.meditation.enabled) {
    const reminderId = reminderStorageKey(userId, `meditation_${settings.meditation.time}`)
    const stored = localStorage.getItem(reminderId)
    
    if (stored) {
      const reminderData = JSON.parse(stored)
      // Nếu reminder đã qua, lên lịch lại
      if (reminderData.time <= now) {
        await scheduleMeditationReminder(userId, settings.meditation)
      }
    } else {
      // Nếu chưa có, lên lịch mới
      await scheduleMeditationReminder(userId, settings.meditation)
    }
  }
}

/**
 * Lên lịch workout reminder
 */
async function scheduleWorkoutReminder(userId: string, workout: WorkoutReminder): Promise<void> {
  const [hours, minutes] = workout.time.split(':').map(Number)
  
  // Tính toán thời gian hôm nay
  const now = new Date()
  const reminderTime = new Date()
  reminderTime.setHours(hours, minutes, 0, 0)

  // Nếu thời gian đã qua hôm nay, lên lịch cho ngày mai
  if (reminderTime <= now) {
    reminderTime.setDate(reminderTime.getDate() + 1)
  }

  // Kiểm tra frequency
  if (workout.frequency === 'weekdays') {
    // Chỉ lên lịch vào ngày làm việc (Thứ 2 - Thứ 6)
    const dayOfWeek = reminderTime.getDay()
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      // Nếu là cuối tuần, tìm ngày làm việc tiếp theo
      const daysToAdd = dayOfWeek === 0 ? 1 : 2 // Chủ nhật -> Thứ 2, Thứ 7 -> Thứ 2
      reminderTime.setDate(reminderTime.getDate() + daysToAdd)
    }
  }

  // Lưu vào localStorage để có thể restore
  const reminderId = reminderStorageKey(userId, `workout_${workout.time}_${workout.frequency}`)
  const reminderData = {
    id: reminderId,
    type: 'workout',
    time: reminderTime.getTime(),
    title: '⏰ Nhắc nhở tập luyện',
    body: 'Đã đến giờ tập luyện rồi! Hãy bắt đầu ngay nhé 💪',
    frequency: workout.frequency,
    settings: workout,
  }

  localStorage.setItem(reminderId, JSON.stringify(reminderData))
  localStorage.setItem(reminderStorageKey(userId, 'last_water_reminder'), Date.now().toString())

  // Lên lịch thông báo trong Firestore (FCM sẽ gửi khi đến giờ)
  try {
    await scheduleNotification(
      userId,
      'workout',
      reminderData.title,
      reminderData.body,
      reminderTime,
      {
        frequency: workout.frequency,
        reminderType: 'workout',
      }
    )
  } catch (error) {
    console.error('[Workout Reminder] Error scheduling:', error)
  }
}

/**
 * Lên lịch water reminder
 */
async function scheduleWaterReminder(userId: string, water: WaterReminder): Promise<void> {
  const intervalMs = water.interval * 60 * 60 * 1000 // Convert hours to milliseconds
  const now = Date.now()
  const nextReminder = now + intervalMs

  const reminderId = reminderStorageKey(userId, `water_${water.interval}`)
  const reminderData = {
    id: reminderId,
    type: 'water',
    time: nextReminder,
    title: '💧 Nhắc nhở uống nước',
    body: 'Đã đến lúc uống nước rồi! Hãy uống một ly nước để giữ cơ thể khỏe mạnh 💧',
    interval: water.interval,
    settings: water,
  }

  localStorage.setItem(reminderId, JSON.stringify(reminderData))

  // Lên lịch thông báo trong Firestore (FCM sẽ gửi khi đến giờ)
  const reminderTime = new Date(nextReminder)
  try {
    await scheduleNotification(
      userId,
      'water',
      reminderData.title,
      reminderData.body,
      reminderTime,
      {
        interval: water.interval,
        reminderType: 'water',
      }
    )
  } catch (error) {
    console.error('[Water Reminder] Error scheduling:', error)
  }
}

/**
 * Lên lịch meditation reminder
 */
async function scheduleMeditationReminder(userId: string, meditation: MeditationReminder): Promise<void> {
  const [hours, minutes] = meditation.time.split(':').map(Number)
  
  const now = new Date()
  const reminderTime = new Date()
  reminderTime.setHours(hours, minutes, 0, 0)

  // Nếu thời gian đã qua hôm nay, lên lịch cho ngày mai
  if (reminderTime <= now) {
    reminderTime.setDate(reminderTime.getDate() + 1)
  }

  const reminderId = reminderStorageKey(userId, `meditation_${meditation.time}`)
  const reminderData = {
    id: reminderId,
    type: 'meditation',
    time: reminderTime.getTime(),
    title: '🧘 Nhắc nhở thiền/giãn cơ',
    body: 'Đã đến giờ thiền và giãn cơ rồi! Hãy dành vài phút để thư giãn 🧘',
    settings: meditation,
  }

  localStorage.setItem(reminderId, JSON.stringify(reminderData))

  // Lên lịch thông báo trong Firestore (FCM sẽ gửi khi đến giờ)
  try {
    await scheduleNotification(
      userId,
      'meditation',
      reminderData.title,
      reminderData.body,
      reminderTime,
      {
        reminderType: 'meditation',
      }
    )
  } catch (error) {
    console.error('[Meditation Reminder] Error scheduling:', error)
  }
}

/**
 * Hiển thị thông báo
 */
function showNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    console.warn('[Reminder] Notifications not supported in this environment')
    return
  }

  if (Notification.permission !== 'granted') {
    console.warn('[Reminder] Cannot show notification: Permission not granted')
    return
  }

  try {
    const notification = new Notification(title, {
      body,
      icon: '/logo192.png', // Use app logo
      badge: '/logo192.png',
      tag: 'reminder',
      requireInteraction: false,
    })
    
    console.log('[Reminder] ✅ Notification shown:', { title, body })
    
    // Auto close after 5 seconds
    setTimeout(() => {
      notification.close()
    }, 5000)
  } catch (error) {
    console.error('[Reminder] ❌ Error showing notification:', error)
  }
}

/**
 * Xóa tất cả reminders đã lên lịch
 * CHỈ xóa reminder notifications (workout, water, meditation), KHÔNG xóa admin notifications
 */
export async function clearAllReminders(userId: string): Promise<void> {
  // Xóa localStorage
  const keysToRemove: string[] = []
  const prefix = `reminder_${userId}_`

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key) continue

    if (key.startsWith(prefix)) {
      keysToRemove.push(key)
      continue
    }

    // Backward compatibility: remove old keys without user prefix
    if (key.startsWith('workout_') || key.startsWith('water_') || key.startsWith('meditation_') ||
        key.startsWith('last_workout_') || key.startsWith('last_meditation_') || key === 'last_water_reminder') {
      keysToRemove.push(key)
    }
  }

  keysToRemove.forEach(key => localStorage.removeItem(key))

  // Xóa reminder notifications trong Firestore (CHỈ xóa reminder types, KHÔNG xóa admin notifications)
  try {
    const { db } = getFirebase()
    const { collection, query, where, getDocs, deleteDoc } = await import('firebase/firestore')
    
    const notificationsRef = collection(db, 'notifications')
    
    // CHỈ query notifications có type là reminder (workout, water, meditation) và có scheduledFor
    // KHÔNG xóa admin notifications (type: 'system', không có scheduledFor)
    const reminderTypes = ['workout', 'water', 'meditation']
    const deletePromises: Promise<void>[] = []
    
    for (const reminderType of reminderTypes) {
      const q = query(
        notificationsRef,
        where('userId', '==', userId),
        where('type', '==', reminderType)
      )
      
      const snapshot = await getDocs(q)
      snapshot.docs.forEach((doc) => {
        const data = doc.data()
        // CHỈ xóa nếu có scheduledFor (reminder notifications)
        // KHÔNG xóa nếu không có scheduledFor (có thể là admin notifications)
        if (data.scheduledFor) {
          deletePromises.push(deleteDoc(doc.ref))
        }
      })
    }
    
    if (deletePromises.length > 0) {
      await Promise.all(deletePromises)
      console.log(`[Reminder] Deleted ${deletePromises.length} old reminder notifications from Firestore`)
    }
  } catch (error) {
    console.error('[Reminder] Error clearing reminder notifications from Firestore:', error)
    // Không throw error, chỉ log để không ảnh hưởng đến việc lưu settings
  }
}

/**
 * Kiểm tra xem có reminders nào đang active không
 */
export function hasActiveReminders(settings: ReminderSettings): boolean {
  return settings.workout.enabled || settings.water.enabled || settings.meditation.enabled
}

// Global interval ID for reminder checker
let reminderCheckInterval: number | null = null

/**
 * Start checking reminders mỗi phút (chỉ khi app mở)
 * Dùng cho frontend-only notifications (không cần Cloud Functions)
 */
export function startReminderChecker(userId: string): void {
  if (!userId) {
    console.warn('[Reminder] Cannot start reminder checker: userId is empty')
    return
  }

  // Kiểm tra quyền notification
  if (Notification.permission !== 'granted') {
    console.warn('[Reminder] Cannot start reminder checker: Notification permission not granted')
    return
  }

  // Clear existing interval
  if (reminderCheckInterval !== null) {
    window.clearInterval(reminderCheckInterval)
    console.log('[Reminder] Cleared existing reminder checker')
  }

  console.log(`[Reminder] 🚀 Starting reminder checker for userId: ${userId}`)

  // Check immediately
  checkAndTriggerReminders(userId)

  // Check mỗi phút
  reminderCheckInterval = window.setInterval(() => {
    checkAndTriggerReminders(userId)
  }, 60 * 1000) // 60 seconds

  console.log('[Reminder] ✅ Reminder checker started (checking every 60 seconds)')
}

/**
 * Stop reminder checker
 */
export function stopReminderChecker(): void {
  if (reminderCheckInterval !== null) {
    window.clearInterval(reminderCheckInterval)
    reminderCheckInterval = null
    console.log('[Reminder] Stopped reminder checker')
  }
}

/**
 * Check và trigger reminders đến giờ (frontend-only)
 */
async function checkAndTriggerReminders(userId: string): Promise<void> {
  try {
    // Kiểm tra quyền notification trước
    if (Notification.permission !== 'granted') {
      console.warn('[Reminder] Notification permission not granted, skipping check')
      return
    }

    const currentTime = new Date()
    const currentHour = currentTime.getHours()
    const currentMinute = currentTime.getMinutes()
    const currentTimeStr = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`

    // Load reminder settings
    const settings = await getReminderSettings(userId)
    console.log(`[Reminder] Checking reminders at ${currentTimeStr}`, {
      workout: { enabled: settings.workout.enabled, time: settings.workout.time },
      meditation: { enabled: settings.meditation.enabled, time: settings.meditation.time },
      water: { enabled: settings.water.enabled, interval: settings.water.interval }
    })

    // Check workout reminder
    if (settings.workout.enabled && settings.workout.time === currentTimeStr) {
      const workoutKey = reminderStorageKey(userId, `last_workout_${currentTimeStr}`)
      const lastTriggered = localStorage.getItem(workoutKey)
      const today = currentTime.toDateString()

      // Only trigger once per day
      if (lastTriggered !== today) {
        const aiMode = getAIMode()
        const message = getReminderMessage('workout', aiMode)
        console.log('[Reminder] ✅ Triggering workout reminder:', message)
        showNotification('⏰ Nhắc nhở tập luyện', message)
        
        // Tạo notification trong Firestore để hiển thị trong notifications panel
        try {
          const { db } = getFirebase()
          const { collection, addDoc, serverTimestamp } = await import('firebase/firestore')
          const notificationsRef = collection(db, 'notifications')
          
          await addDoc(notificationsRef, {
            userId,
            type: 'workout',
            title: '⏰ Nhắc nhở tập luyện',
            body: message,
            priority: 'normal',
            read: false,
            sentAt: serverTimestamp(), // Đánh dấu đã gửi để hiển thị trong panel
            source: 'reminder',
            data: { reminderType: 'workout', triggeredAt: Date.now() },
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
          console.log('[Reminder] ✅ Workout reminder notification saved to Firestore')
        } catch (error) {
          console.error('[Reminder] ❌ Error saving workout reminder to Firestore:', error)
        }
        
        localStorage.setItem(workoutKey, today)
        console.log('[Reminder] ✅ Workout reminder triggered and saved')
      } else {
        console.log('[Reminder] ⏭️ Workout reminder already triggered today')
      }
    }

    // Check meditation reminder
    if (settings.meditation.enabled && settings.meditation.time === currentTimeStr) {
      const meditationKey = reminderStorageKey(userId, `last_meditation_${currentTimeStr}`)
      const lastTriggered = localStorage.getItem(meditationKey)
      const today = currentTime.toDateString()

      if (lastTriggered !== today) {
        const aiMode = getAIMode()
        const message = getReminderMessage('meditation', aiMode)
        console.log('[Reminder] ✅ Triggering meditation reminder:', message)
        showNotification('🧘 Nhắc nhở thiền/giãn cơ', message)
        
        // Tạo notification trong Firestore để hiển thị trong notifications panel
        try {
          const { db } = getFirebase()
          const { collection, addDoc, serverTimestamp } = await import('firebase/firestore')
          const notificationsRef = collection(db, 'notifications')
          
          await addDoc(notificationsRef, {
            userId,
            type: 'meditation',
            title: '🧘 Nhắc nhở thiền/giãn cơ',
            body: message,
            priority: 'normal',
            read: false,
            sentAt: serverTimestamp(), // Đánh dấu đã gửi để hiển thị trong panel
            source: 'reminder',
            data: { reminderType: 'meditation', triggeredAt: Date.now() },
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
          console.log('[Reminder] ✅ Meditation reminder notification saved to Firestore')
        } catch (error) {
          console.error('[Reminder] ❌ Error saving meditation reminder to Firestore:', error)
        }
        
        localStorage.setItem(meditationKey, today)
        console.log('[Reminder] ✅ Meditation reminder triggered and saved')
      } else {
        console.log('[Reminder] ⏭️ Meditation reminder already triggered today')
      }
    }

    // Check water reminder (every X hours)
    if (settings.water.enabled) {
      const waterKey = reminderStorageKey(userId, 'last_water_reminder')
      const storedWater = localStorage.getItem(waterKey)
      const lastWaterReminder = storedWater ? parseInt(storedWater, 10) : 0
      const timeSinceLastReminder = Date.now() - lastWaterReminder
      const intervalMs = settings.water.interval * 60 * 60 * 1000

      console.log('[Reminder] Water reminder check:', {
        timeSinceLast: Math.floor(timeSinceLastReminder / 1000 / 60),
        intervalMinutes: Math.floor(intervalMs / 1000 / 60),
        shouldTrigger: timeSinceLastReminder >= intervalMs
      })

      if (timeSinceLastReminder >= intervalMs) {
        const aiMode = getAIMode()
        const message = getReminderMessage('water', aiMode)
        console.log('[Reminder] ✅ Triggering water reminder:', message)
        showNotification('💧 Nhắc nhở uống nước', message)
        
        // Tạo notification trong Firestore để hiển thị trong notifications panel
        try {
          const { db } = getFirebase()
          const { collection, addDoc, serverTimestamp } = await import('firebase/firestore')
          const notificationsRef = collection(db, 'notifications')
          
          await addDoc(notificationsRef, {
            userId,
            type: 'water',
            title: '💧 Nhắc nhở uống nước',
            body: message,
            priority: 'normal',
            read: false,
            sentAt: serverTimestamp(), // Đánh dấu đã gửi để hiển thị trong panel
            source: 'reminder',
            data: { reminderType: 'water', triggeredAt: Date.now() },
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
          console.log('[Reminder] ✅ Water reminder notification saved to Firestore')
        } catch (error) {
          console.error('[Reminder] ❌ Error saving water reminder to Firestore:', error)
        }
        
        localStorage.setItem(waterKey, Date.now().toString())
        console.log('[Reminder] ✅ Water reminder triggered and saved')
      }
    }
  } catch (error) {
    console.error('[Reminder] ❌ Error checking reminders:', error)
  }
}

