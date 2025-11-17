/**
 * Hook để sử dụng xác thực 2 bước
 */

import { useState, useEffect } from 'react'
import {
  enable2FA,
  disable2FA,
  get2FASettings,
  sendSMSOTP,
  verifySMSOTP,
  generateEmailOTP,
  verifyEmailOTP,
  type TwoFactorSettings,
} from '../services/twoFactorService'
import { ConfirmationResult } from 'firebase/auth'

export function useTwoFactor(userId: string | null, username: string | null) {
  const [settings, setSettings] = useState<TwoFactorSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [smsConfirmation, setSmsConfirmation] = useState<ConfirmationResult | null>(null)

  // Tải cài đặt 2FA
  useEffect(() => {
    async function loadSettings() {
      if (!userId || !username) {
        setSettings(null)
        setLoading(false)
        return
      }

      try {
        const data = await get2FASettings(userId, username)
        setSettings(data)
      } catch (error) {
        console.error('[useTwoFactor] Error loading settings:', error)
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
  }, [userId, username])

  // Bật 2FA
  const enable = async (
    methods: { sms: boolean; email: boolean },
    phoneNumber?: string,
    email?: string
  ) => {
    if (!userId || !username) {
      return { success: false, error: 'Chưa xác định được người dùng' }
    }

    setLoading(true)
    try {
      const result = await enable2FA(userId, username, methods, phoneNumber, email)
      if (result.success) {
        // Refresh settings ngay lập tức
        const data = await get2FASettings(userId, username)
        setSettings(data)
      }
      return result
    } catch (error) {
      console.error('[useTwoFactor] Enable error:', error)
      return { success: false, error: 'Không thể bật 2FA' }
    } finally {
      setLoading(false)
    }
  }

  // Tắt 2FA
  const disable = async () => {
    if (!userId || !username) {
      return { success: false, error: 'Chưa xác định được người dùng' }
    }

    setLoading(true)
    try {
      const result = await disable2FA(userId, username)
      if (result.success) {
        // Refresh settings ngay lập tức
        const data = await get2FASettings(userId, username)
        setSettings(data)
      }
      return result
    } catch (error) {
      console.error('[useTwoFactor] Disable error:', error)
      return { success: false, error: 'Không thể tắt 2FA' }
    } finally {
      setLoading(false)
    }
  }

  // Gửi mã OTP qua SMS
  const sendSMS = async (phoneNumber: string) => {
    setLoading(true)
    try {
      const result = await sendSMSOTP(phoneNumber)
      if (result.success && result.confirmation) {
        setSmsConfirmation(result.confirmation)
      }
      return result
    } finally {
      setLoading(false)
    }
  }

  // Xác thực mã SMS
  const verifySMS = async (code: string) => {
    if (!smsConfirmation) {
      return { success: false, error: 'Chưa gửi mã OTP' }
    }

    setLoading(true)
    try {
      const result = await verifySMSOTP(smsConfirmation, code)
      if (result.success) {
        setSmsConfirmation(null)
      }
      return result
    } finally {
      setLoading(false)
    }
  }

  // Gửi mã OTP qua Email
  const sendEmail = async (email: string) => {
    if (!userId || !username) {
      return { success: false, error: 'Chưa xác định được người dùng' }
    }

    setLoading(true)
    try {
      return await generateEmailOTP(userId, username, email)
    } finally {
      setLoading(false)
    }
  }

  // Xác thực mã Email
  const verifyEmail = async (code: string) => {
    if (!userId || !username) {
      return { success: false, error: 'Chưa xác định được người dùng' }
    }

    setLoading(true)
    try {
      return await verifyEmailOTP(userId, username, code)
    } finally {
      setLoading(false)
    }
  }

  return {
    settings,
    loading,
    isEnabled: settings?.enabled || false,
    methods: settings?.methods || { sms: false, email: false },
    enable,
    disable,
    sendSMS,
    verifySMS,
    sendEmail,
    verifyEmail,
  }
}

