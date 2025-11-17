/**
 * Hook để quản lý reminders
 */

import { useState, useEffect } from 'react'
import {
  getReminderSettings,
  saveReminderSettings,
  scheduleReminders,
  ensureNotificationPermission,
  type ReminderSettings,
} from '../services/reminderService'

export function useReminders(userId: string | null) {
  const [settings, setSettings] = useState<ReminderSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasPermission, setHasPermission] = useState(false)

  // Load settings
  useEffect(() => {
    async function load() {
      if (!userId) {
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        const data = await getReminderSettings(userId)
        setSettings(data)
        
        // Kiểm tra quyền notification
        const permission = await ensureNotificationPermission()
        setHasPermission(permission)
        
        // Lên lịch reminders nếu có permission
        if (permission) {
          // Khôi phục reminders từ localStorage trước
          const { restoreScheduledReminders } = await import('../services/reminderService')
          await restoreScheduledReminders(userId, data)
          // Sau đó lên lịch lại để đảm bảo đồng bộ
          await scheduleReminders(userId, data)
        }
      } catch (error) {
        console.error('[useReminders] Load error:', error)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [userId])

  // Lưu settings
  const save = async (partial: Partial<ReminderSettings>): Promise<{ success: boolean; error?: string }> => {
    if (!userId || !settings) {
      return { success: false, error: 'Chưa đăng nhập' }
    }

    setLoading(true)
    try {
      const result = await saveReminderSettings(userId, partial)
      if (result.success) {
        // Reload settings
        const updated = await getReminderSettings(userId)
        setSettings(updated)
        
        // Lên lịch lại reminders
        if (hasPermission) {
          await scheduleReminders(userId, updated)
        }
      }
      return result
    } catch (error) {
      console.error('[useReminders] Save error:', error)
      return { success: false, error: 'Không thể lưu cài đặt' }
    } finally {
      setLoading(false)
    }
  }

  // Yêu cầu quyền notification
  const requestPermission = async (): Promise<boolean> => {
    const permission = await ensureNotificationPermission()
    setHasPermission(permission)
    
    if (permission && settings) {
      // Lên lịch lại reminders
      await scheduleReminders(userId!, settings)
    }
    
    return permission
  }

  return {
    settings: settings || {
      workout: { enabled: true, time: '18:30', frequency: 'daily' },
      water: { enabled: false, interval: 2 },
      meditation: { enabled: true, time: '21:00' },
    },
    loading,
    hasPermission,
    save,
    requestPermission,
  }
}

