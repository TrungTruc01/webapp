/**
 * Two-Factor Authentication (2FA) Service
 * Hỗ trợ xác thực 2 bước qua SMS và Email
 */

import { getFirebase } from '../lib/firebase'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { 
  signInWithPhoneNumber, 
  ConfirmationResult,
  sendEmailVerification,
  User
} from 'firebase/auth'
import { getRecaptchaVerifier, resetRecaptcha } from './recaptcha'
import { normalizePhoneVN } from './phone'

export type TwoFactorMethod = 'sms' | 'email' | 'both'

export interface TwoFactorSettings {
  enabled: boolean
  methods: {
    sms: boolean
    email: boolean
  }
  phoneNumber?: string
  email?: string
  updatedAt?: number
}

const getSecurityDocRef = (username: string) => {
  const { db } = getFirebase()
  return doc(db, 'security', `se_${username}`)
}

/**
 * Bật xác thực 2 bước
 */
export async function enable2FA(
  userId: string,
  username: string,
  methods: { sms: boolean; email: boolean },
  phoneNumber?: string,
  email?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!username) {
      return { success: false, error: 'Không tìm thấy username' }
    }

    const securityRef = getSecurityDocRef(username)

    // Kiểm tra ít nhất một phương thức được chọn
    if (!methods.sms && !methods.email) {
      return { success: false, error: 'Vui lòng chọn ít nhất một phương thức xác thực' }
    }

    // Kiểm tra số điện thoại nếu chọn SMS
    if (methods.sms && !phoneNumber) {
      return { success: false, error: 'Vui lòng cung cấp số điện thoại' }
    }

    // Kiểm tra email nếu chọn Email
    if (methods.email && !email) {
      return { success: false, error: 'Vui lòng cung cấp địa chỉ email' }
    }

    // Tạo settings object, loại bỏ các field undefined
    const settings: TwoFactorSettings = {
      enabled: true,
      methods,
      updatedAt: Date.now(),
    }
    
    // Chỉ thêm phoneNumber và email nếu có giá trị (không phải undefined)
    if (methods.sms && phoneNumber) {
      settings.phoneNumber = phoneNumber
    }
    
    if (methods.email && email) {
      settings.email = email
    }

    await setDoc(securityRef, {
      userId,
      username,
      twoFactor: settings,
    }, { merge: true })

    return { success: true }
  } catch (error) {
    console.error('[2FA] Enable error:', error)
    return { success: false, error: 'Không thể bật xác thực 2 bước' }
  }
}

/**
 * Tắt xác thực 2 bước
 */
export async function disable2FA(userId: string, username: string): Promise<{ success: boolean; error?: string }> {
  try {
    if (!username) {
      return { success: false, error: 'Không tìm thấy username' }
    }

    const securityRef = getSecurityDocRef(username)

    await setDoc(securityRef, {
      userId,
      username,
    }, { merge: true })

    await updateDoc(securityRef, {
      'twoFactor.enabled': false,
      'twoFactor.updatedAt': Date.now(),
    })

    return { success: true }
  } catch (error) {
    console.error('[2FA] Disable error:', error)
    return { success: false, error: 'Không thể tắt xác thực 2 bước' }
  }
}

/**
 * Lấy cài đặt xác thực 2 bước
 */
export async function get2FASettings(userId: string, username: string): Promise<TwoFactorSettings | null> {
  try {
    if (!userId || !username) {
      return null
    }

    const securityRef = getSecurityDocRef(username)
    const securityDoc = await getDoc(securityRef)

    if (!securityDoc.exists()) {
      return null
    }

    const securityData = securityDoc.data()
    return securityData?.twoFactor || null
  } catch (error) {
    console.error('[2FA] Get settings error:', error)
    return null
  }
}

/**
 * Gửi mã OTP qua SMS
 */
export async function sendSMSOTP(
  phoneNumber: string
): Promise<{ success: boolean; confirmation?: ConfirmationResult; error?: string }> {
  try {
    const { auth } = getFirebase()

    // Chuẩn hóa số điện thoại
    const { e164 } = normalizePhoneVN(phoneNumber)

    // Lấy RecaptchaVerifier
    resetRecaptcha() // Reset trước khi gửi
    const verifier = await getRecaptchaVerifier(auth)

    // Gửi OTP qua SMS
    const confirmation = await signInWithPhoneNumber(auth, e164, verifier)

    return { success: true, confirmation }
  } catch (error: any) {
    console.error('[2FA] Send SMS OTP error:', error)

    // Xử lý các lỗi phổ biến
    if (error.code === 'auth/invalid-phone-number') {
      return { success: false, error: 'Số điện thoại không hợp lệ' }
    } else if (error.code === 'auth/too-many-requests') {
      return { success: false, error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau' }
    } else if (error.code === 'auth/quota-exceeded') {
      return { success: false, error: 'Đã vượt quá giới hạn gửi SMS' }
    }

    return { success: false, error: 'Không thể gửi mã OTP qua SMS' }
  }
}

/**
 * Xác thực mã OTP từ SMS
 */
export async function verifySMSOTP(
  confirmation: ConfirmationResult,
  code: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await confirmation.confirm(code)
    return { success: true }
  } catch (error: any) {
    console.error('[2FA] Verify SMS OTP error:', error)

    if (error.code === 'auth/invalid-verification-code') {
      return { success: false, error: 'Mã xác thực không đúng' }
    } else if (error.code === 'auth/code-expired') {
      return { success: false, error: 'Mã xác thực đã hết hạn' }
    }

    return { success: false, error: 'Không thể xác thực mã OTP' }
  }
}

/**
 * Gửi mã OTP qua Email (sử dụng Firebase Email Verification)
 */
export async function sendEmailOTP(
  user: User
): Promise<{ success: boolean; error?: string }> {
  try {
    // Gửi email xác thực
    await sendEmailVerification(user, {
      url: window.location.origin + '/settings/security',
      handleCodeInApp: false,
    })

    return { success: true }
  } catch (error: any) {
    console.error('[2FA] Send Email OTP error:', error)

    if (error.code === 'auth/too-many-requests') {
      return { success: false, error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau' }
    }

    return { success: false, error: 'Không thể gửi mã OTP qua email' }
  }
}

/**
 * Tạo và lưu mã OTP tùy chỉnh cho Email (alternative method)
 * Phương thức này tạo mã OTP 6 số và lưu vào Firestore
 */
export async function generateEmailOTP(
  userId: string,
  username: string,
  email: string
): Promise<{ success: boolean; code?: string; error?: string }> {
  try {
    // Tạo mã OTP 6 số
    const code = Math.floor(100000 + Math.random() * 900000).toString()

    if (!username) {
      return { success: false, error: 'Không tìm thấy username' }
    }

    const securityRef = getSecurityDocRef(username)

    await setDoc(securityRef, {
      userId,
      username,
    }, { merge: true })

    await updateDoc(securityRef, {
      'twoFactor.emailOTP': {
        code,
        email,
        expiresAt: Date.now() + 5 * 60 * 1000, // 5 phút
        createdAt: Date.now(),
      },
    })

    // Trong production, bạn cần gửi email thông qua backend service
    // Ví dụ: gọi API của bạn để gửi email với mã OTP
    console.log('[2FA] Email OTP generated:', code, 'for', email)
    
    // TODO: Implement email sending service
    // await sendEmailWithOTP(email, code)

    return { success: true, code }
  } catch (error) {
    console.error('[2FA] Generate Email OTP error:', error)
    return { success: false, error: 'Không thể tạo mã OTP' }
  }
}

/**
 * Xác thực mã OTP từ Email
 */
export async function verifyEmailOTP(
  userId: string,
  username: string,
  code: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!username) {
      return { success: false, error: 'Không tìm thấy username' }
    }

    const securityRef = getSecurityDocRef(username)
    const securityDoc = await getDoc(securityRef)

    if (!securityDoc.exists()) {
      return { success: false, error: 'Không tìm thấy người dùng' }
    }

    const securityData = securityDoc.data()

    if (securityData?.userId && securityData.userId !== userId) {
      return { success: false, error: 'Không thể xác thực mã OTP' }
    }
    const emailOTP = securityData?.twoFactor?.emailOTP

    if (!emailOTP) {
      return { success: false, error: 'Không tìm thấy mã OTP' }
    }

    // Kiểm tra mã OTP
    if (emailOTP.code !== code) {
      return { success: false, error: 'Mã xác thực không đúng' }
    }

    // Kiểm tra thời gian hết hạn
    if (Date.now() > emailOTP.expiresAt) {
      return { success: false, error: 'Mã xác thực đã hết hạn' }
    }

    // Xóa mã OTP sau khi xác thực thành công
    await updateDoc(securityRef, {
      'twoFactor.emailOTP': null,
    })

    return { success: true }
  } catch (error) {
    console.error('[2FA] Verify Email OTP error:', error)
    return { success: false, error: 'Không thể xác thực mã OTP' }
  }
}

/**
 * Kiểm tra xem user có bật 2FA không
 */
export async function is2FAEnabled(userId: string, username: string): Promise<boolean> {
  const settings = await get2FASettings(userId, username)
  return settings?.enabled || false
}

/**
 * Kiểm tra xem phương thức nào được bật
 */
export async function get2FAMethods(userId: string, username: string): Promise<{ sms: boolean; email: boolean }> {
  const settings = await get2FASettings(userId, username)
  return settings?.methods || { sms: false, email: false }
}

