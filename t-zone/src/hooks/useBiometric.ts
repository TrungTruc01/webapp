/**
 * Hook để sử dụng xác thực sinh trắc học
 */

import { useState, useEffect } from 'react'
import {
  isBiometricSupported,
  isBiometricAvailable,
  registerBiometric,
  authenticateBiometric,
  disableBiometric,
  getBiometricStatus,
  type BiometricCredential,
} from '../services/biometricService'

export function useBiometric(userId: string | null) {
  const [isSupported, setIsSupported] = useState(false)
  const [isAvailable, setIsAvailable] = useState(false)
  const [isEnabled, setIsEnabled] = useState(false)
  const [credential, setCredential] = useState<BiometricCredential | undefined>()
  const [loading, setLoading] = useState(true)

  // Kiểm tra hỗ trợ và trạng thái
  useEffect(() => {
    async function checkBiometric() {
      if (!userId) {
        setLoading(false)
        return
      }

      try {
        const supported = isBiometricSupported()
        setIsSupported(supported)

        if (supported) {
          const available = await isBiometricAvailable()
          setIsAvailable(available)

          // Lấy trạng thái từ Firestore
          const status = await getBiometricStatus(userId)
          setIsEnabled(status.enabled)
          setCredential(status.credential)
        }
      } catch (error) {
        console.error('[useBiometric] Error checking biometric:', error)
      } finally {
        setLoading(false)
      }
    }

    checkBiometric()
  }, [userId])

  // Đăng ký sinh trắc học
  const register = async (userName: string, deviceName?: string) => {
    if (!userId) {
      return { success: false, error: 'Chưa đăng nhập' }
    }

    setLoading(true)
    try {
      const result = await registerBiometric(userId, userName, deviceName)
      if (result.success) {
        setIsEnabled(true)
        // Refresh status
        const status = await getBiometricStatus(userId)
        setCredential(status.credential)
      }
      return result
    } finally {
      setLoading(false)
    }
  }

  // Xác thực
  const authenticate = async () => {
    if (!userId) {
      return { success: false, error: 'Chưa đăng nhập' }
    }

    setLoading(true)
    try {
      return await authenticateBiometric(userId)
    } finally {
      setLoading(false)
    }
  }

  // Vô hiệu hóa
  const disable = async () => {
    if (!userId) {
      return { success: false, error: 'Chưa đăng nhập' }
    }

    setLoading(true)
    try {
      const result = await disableBiometric(userId)
      if (result.success) {
        setIsEnabled(false)
        setCredential(undefined)
      }
      return result
    } finally {
      setLoading(false)
    }
  }

  return {
    isSupported,
    isAvailable,
    isEnabled,
    credential,
    loading,
    register,
    authenticate,
    disable,
  }
}

