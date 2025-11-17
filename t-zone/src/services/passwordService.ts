/**
 * Password Service
 * Xử lý đổi mật khẩu với Firebase Authentication
 */

import { getFirebase } from '../lib/firebase'
import { 
  reauthenticateWithCredential, 
  EmailAuthProvider,
  updatePassword
} from 'firebase/auth'

export interface ChangePasswordResult {
  success: boolean
  error?: string
}

/**
 * Đổi mật khẩu
 * @param currentPassword - Mật khẩu hiện tại
 * @param newPassword - Mật khẩu mới
 * @param confirmPassword - Xác nhận mật khẩu mới
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string
): Promise<ChangePasswordResult> {
  try {
    const { auth } = getFirebase()
    const user = auth.currentUser

    // Kiểm tra user đã đăng nhập
    if (!user || !user.email) {
      return { success: false, error: 'Vui lòng đăng nhập' }
    }

    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      return { success: false, error: 'Vui lòng điền đầy đủ thông tin' }
    }

    if (newPassword.length < 6) {
      return { success: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự' }
    }

    if (newPassword !== confirmPassword) {
      return { success: false, error: 'Mật khẩu mới và xác nhận mật khẩu không khớp' }
    }

    if (currentPassword === newPassword) {
      return { success: false, error: 'Mật khẩu mới phải khác mật khẩu cũ' }
    }

    // Xác thực lại với mật khẩu cũ (re-authentication)
    const credential = EmailAuthProvider.credential(user.email, currentPassword)
    await reauthenticateWithCredential(user, credential)

    // Đổi mật khẩu mới
    await updatePassword(user, newPassword)

    return { success: true }
  } catch (error: any) {
    console.error('[Password] Change password error:', error)
    
    // Xử lý các lỗi cụ thể
    if (error.code === 'auth/wrong-password') {
      return { success: false, error: 'Mật khẩu hiện tại không đúng' }
    } else if (error.code === 'auth/weak-password') {
      return { success: false, error: 'Mật khẩu mới quá yếu. Vui lòng chọn mật khẩu mạnh hơn' }
    } else if (error.code === 'auth/requires-recent-login') {
      return { success: false, error: 'Vui lòng đăng nhập lại để đổi mật khẩu' }
    } else if (error.code === 'auth/invalid-credential') {
      return { success: false, error: 'Mật khẩu hiện tại không đúng' }
    }

    return { success: false, error: 'Không thể đổi mật khẩu. Vui lòng thử lại sau' }
  }
}

/**
 * Kiểm tra độ mạnh của mật khẩu
 */
export function validatePasswordStrength(password: string): {
  isValid: boolean
  strength: 'weak' | 'medium' | 'strong'
  message: string
} {
  if (password.length < 6) {
    return {
      isValid: false,
      strength: 'weak',
      message: 'Mật khẩu phải có ít nhất 6 ký tự'
    }
  }

  let strength: 'weak' | 'medium' | 'strong' = 'weak'
  let score = 0

  // Kiểm tra độ dài
  if (password.length >= 8) score++
  if (password.length >= 12) score++

  // Kiểm tra có chữ hoa
  if (/[A-Z]/.test(password)) score++

  // Kiểm tra có chữ thường
  if (/[a-z]/.test(password)) score++

  // Kiểm tra có số
  if (/[0-9]/.test(password)) score++

  // Kiểm tra có ký tự đặc biệt
  if (/[^A-Za-z0-9]/.test(password)) score++

  if (score >= 4) {
    strength = 'strong'
  } else if (score >= 2) {
    strength = 'medium'
  }

  const messages = {
    weak: 'Mật khẩu yếu. Nên có ít nhất 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt',
    medium: 'Mật khẩu trung bình. Nên thêm ký tự đặc biệt và tăng độ dài để mạnh hơn',
    strong: 'Mật khẩu mạnh'
  }

  return {
    isValid: true,
    strength,
    message: messages[strength]
  }
}

