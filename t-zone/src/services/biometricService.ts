/**
 * Biometric Authentication Service
 * Sử dụng Web Authentication API (WebAuthn) để xác thực sinh trắc học
 * Hỗ trợ Face ID, Touch ID, Fingerprint, và các phương thức sinh trắc học khác
 */

import { getFirebase } from '../lib/firebase'
import { doc, updateDoc, getDoc, setDoc } from 'firebase/firestore'

export interface BiometricCredential {
  id: string
  publicKey: string
  createdAt: number
  lastUsed?: number
  deviceName?: string
}

/**
 * Kiểm tra xem trình duyệt có hỗ trợ WebAuthn không
 */
export function isBiometricSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.PublicKeyCredential !== undefined &&
    typeof window.PublicKeyCredential === 'function'
  )
}

/**
 * Kiểm tra xem thiết bị có hỗ trợ xác thực sinh trắc học không
 */
export async function isBiometricAvailable(): Promise<boolean> {
  if (!isBiometricSupported()) {
    return false
  }

  try {
    // Kiểm tra xem có platform authenticator (Face ID, Touch ID, Windows Hello, etc.)
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
    return available
  } catch (error) {
    console.error('[Biometric] Error checking availability:', error)
    return false
  }
}

/**
 * Đăng ký credential sinh trắc học mới
 */
export async function registerBiometric(
  userId: string,
  userName: string,
  deviceName?: string
): Promise<{ success: boolean; error?: string }> {
  if (!isBiometricSupported()) {
    return { success: false, error: 'Trình duyệt không hỗ trợ xác thực sinh trắc học' }
  }

  try {
    const available = await isBiometricAvailable()
    if (!available) {
      return { success: false, error: 'Thiết bị không có xác thực sinh trắc học' }
    }

    // Tạo challenge ngẫu nhiên
    const challenge = new Uint8Array(32)
    crypto.getRandomValues(challenge)

    // Tạo publicKey options
    const publicKeyOptions: PublicKeyCredentialCreationOptions = {
      challenge,
      rp: {
        name: 'T-Zone Fitness',
        id: window.location.hostname,
      },
      user: {
        id: new TextEncoder().encode(userId),
        name: userName,
        displayName: userName,
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 }, // ES256
        { type: 'public-key', alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform', // Face ID, Touch ID, Windows Hello
        userVerification: 'required',
        requireResidentKey: false,
      },
      timeout: 60000,
      attestation: 'none',
    }

    // Tạo credential
    const credential = await navigator.credentials.create({
      publicKey: publicKeyOptions,
    }) as PublicKeyCredential

    if (!credential) {
      return { success: false, error: 'Không thể tạo credential' }
    }

    // Lưu credential vào Firestore
    const { db } = getFirebase()
    const userRef = doc(db, 'users', userId)

    const biometricData: BiometricCredential = {
      id: credential.id,
      publicKey: arrayBufferToBase64(credential.rawId),
      createdAt: Date.now(),
      deviceName: deviceName || navigator.userAgent,
    }

    // Kiểm tra document có tồn tại không
    const userDoc = await getDoc(userRef)
    
    if (userDoc.exists()) {
      // Document tồn tại, dùng updateDoc
      await updateDoc(userRef, {
        'security.biometric.enabled': true,
        'security.biometric.credential': biometricData,
        'security.biometric.updatedAt': Date.now(),
      })
    } else {
      // Document chưa tồn tại, dùng setDoc với merge
      await setDoc(userRef, {
        security: {
          biometric: {
            enabled: true,
            credential: biometricData,
            updatedAt: Date.now(),
          },
        },
      }, { merge: true })
    }

    return { success: true }
  } catch (error: any) {
    console.error('[Biometric] Registration error:', error)
    
    // Xử lý các lỗi phổ biến
    if (error.name === 'NotAllowedError') {
      return { success: false, error: 'Người dùng từ chối xác thực' }
    } else if (error.name === 'InvalidStateError') {
      return { success: false, error: 'Credential đã tồn tại' }
    } else if (error.name === 'NotSupportedError') {
      return { success: false, error: 'Phương thức xác thực không được hỗ trợ' }
    }

    return { success: false, error: 'Không thể đăng ký xác thực sinh trắc học' }
  }
}

/**
 * Xác thực bằng sinh trắc học
 */
export async function authenticateBiometric(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isBiometricSupported()) {
    return { success: false, error: 'Trình duyệt không hỗ trợ xác thực sinh trắc học' }
  }

  try {
    // Lấy credential từ Firestore
    const { db } = getFirebase()
    const userRef = doc(db, 'users', userId)
    const userDoc = await getDoc(userRef)

    if (!userDoc.exists()) {
      return { success: false, error: 'Không tìm thấy người dùng' }
    }

    const userData = userDoc.data()
    const biometricData = userData?.security?.biometric

    if (!biometricData?.enabled || !biometricData?.credential) {
      return { success: false, error: 'Chưa đăng ký xác thực sinh trắc học' }
    }

    // Tạo challenge ngẫu nhiên
    const challenge = new Uint8Array(32)
    crypto.getRandomValues(challenge)

    // Tạo publicKey options cho authentication
    const publicKeyOptions: PublicKeyCredentialRequestOptions = {
      challenge,
      rpId: window.location.hostname,
      allowCredentials: [
        {
          type: 'public-key',
          id: base64ToArrayBuffer(biometricData.credential.publicKey),
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    }

    // Xác thực
    const credential = await navigator.credentials.get({
      publicKey: publicKeyOptions,
    }) as PublicKeyCredential

    if (!credential) {
      return { success: false, error: 'Xác thực thất bại' }
    }

    // Cập nhật lastUsed
    await updateDoc(userRef, {
      'security.biometric.credential.lastUsed': Date.now(),
    })

    return { success: true }
  } catch (error: any) {
    console.error('[Biometric] Authentication error:', error)

    if (error.name === 'NotAllowedError') {
      return { success: false, error: 'Người dùng từ chối xác thực' }
    }

    return { success: false, error: 'Xác thực thất bại' }
  }
}

/**
 * Vô hiệu hóa xác thực sinh trắc học
 */
export async function disableBiometric(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { db } = getFirebase()
    const userRef = doc(db, 'users', userId)

    // Kiểm tra document có tồn tại không
    const userDoc = await getDoc(userRef)
    
    if (userDoc.exists()) {
      // Document tồn tại, dùng updateDoc
      await updateDoc(userRef, {
        'security.biometric.enabled': false,
        'security.biometric.updatedAt': Date.now(),
      })
    } else {
      // Document chưa tồn tại, không cần làm gì (đã disabled)
      // Hoặc có thể tạo document với disabled state
      await setDoc(userRef, {
        security: {
          biometric: {
            enabled: false,
            updatedAt: Date.now(),
          },
        },
      }, { merge: true })
    }

    return { success: true }
  } catch (error) {
    console.error('[Biometric] Disable error:', error)
    return { success: false, error: 'Không thể vô hiệu hóa' }
  }
}

/**
 * Kiểm tra trạng thái xác thực sinh trắc học
 */
export async function getBiometricStatus(userId: string): Promise<{
  enabled: boolean
  credential?: BiometricCredential
}> {
  try {
    const { db } = getFirebase()
    const userRef = doc(db, 'users', userId)
    const userDoc = await getDoc(userRef)

    if (!userDoc.exists()) {
      return { enabled: false }
    }

    const userData = userDoc.data()
    const biometricData = userData?.security?.biometric

    return {
      enabled: biometricData?.enabled || false,
      credential: biometricData?.credential,
    }
  } catch (error) {
    console.error('[Biometric] Get status error:', error)
    return { enabled: false }
  }
}

// Helper functions
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

