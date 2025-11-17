/**
 * Hook để quản lý thiết bị đăng nhập
 */

import { useState, useEffect } from 'react'
import {
  getDevices,
  saveDevice,
  removeDevice,
  removeAllOtherDevices,
  type DeviceInfo,
} from '../services/deviceService'

export function useDevices(userId: string | null) {
  const [devices, setDevices] = useState<DeviceInfo[]>([])
  const [loading, setLoading] = useState(true)

  // Load danh sách thiết bị
  const loadDevices = async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const deviceList = await getDevices(userId)
      setDevices(deviceList)
    } catch (error) {
      console.error('[useDevices] Load error:', error)
    } finally {
      setLoading(false)
    }
  }

  // Lưu thiết bị hiện tại
  const saveCurrentDevice = async () => {
    if (!userId) {
      return { success: false, error: 'Chưa đăng nhập' }
    }

    try {
      const result = await saveDevice(userId)
      if (result.success) {
        // Reload danh sách thiết bị
        await loadDevices()
      }
      return result
    } catch (error) {
      console.error('[useDevices] Save error:', error)
      return { success: false, error: 'Không thể lưu thiết bị' }
    }
  }

  // Xóa thiết bị
  const remove = async (deviceId: string) => {
    if (!userId) {
      return { success: false, error: 'Chưa đăng nhập' }
    }

    setLoading(true)
    try {
      const result = await removeDevice(userId, deviceId)
      if (result.success) {
        // Reload danh sách thiết bị
        await loadDevices()
      }
      return result
    } catch (error) {
      console.error('[useDevices] Remove error:', error)
      return { success: false, error: 'Không thể xóa thiết bị' }
    } finally {
      setLoading(false)
    }
  }

  // Xóa tất cả thiết bị khác
  const removeAllOthers = async () => {
    if (!userId) {
      return { success: false, error: 'Chưa đăng nhập' }
    }

    setLoading(true)
    try {
      const result = await removeAllOtherDevices(userId)
      if (result.success) {
        // Reload danh sách thiết bị
        await loadDevices()
      }
      return result
    } catch (error) {
      console.error('[useDevices] Remove all error:', error)
      return { success: false, error: 'Không thể xóa thiết bị' }
    } finally {
      setLoading(false)
    }
  }

  // Load devices khi userId thay đổi
  useEffect(() => {
    loadDevices()
  }, [userId])

  return {
    devices,
    loading,
    loadDevices,
    saveCurrentDevice,
    remove,
    removeAllOthers,
  }
}

