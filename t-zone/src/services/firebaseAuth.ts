import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { collection, doc, serverTimestamp, setDoc, getDoc, query, where, getDocs } from 'firebase/firestore'
import { getFirebase } from '../lib/firebase'
import { ensureUniqueUserId } from '../utils/userIdUtils'
import { getApiBase, isBackendAvailable } from '../utils/apiConfig'

type SignUpPayload = {
  fullName: string
  email: string
  password: string
  phone?: string
  gender?: 'male' | 'female' | 'other'
  acceptedTerms?: boolean
  username?: string
}

export async function signUpWithEmail(payload: SignUpPayload) {
  const { auth, db } = getFirebase()

  // Check if email already exists in Firestore before creating Firebase Auth user
  const emailLower = payload.email.toLowerCase().trim()
  try {
    const usersCol = collection(db, 'users')
    const emailQuery = query(usersCol, where('email', '==', emailLower))
    const emailSnapshot = await getDocs(emailQuery)
    
    if (!emailSnapshot.empty) {
      // Email already exists in Firestore
      throw new Error(`Email ${payload.email} đã được sử dụng bởi tài khoản khác`)
    }
  } catch (err: any) {
    // If query fails (e.g., missing index), Firebase Auth will catch duplicate email anyway
    if (err?.message?.includes('đã được sử dụng')) {
      throw err
    }
    // Continue if it's just a query/index error - Firebase Auth will handle duplicate emails
  }

  // Create user in Firebase Authentication (this will throw if email already exists)
  const userCred = await createUserWithEmailAndPassword(auth, payload.email, payload.password)
  const user = userCred.user

  await updateProfile(user, { displayName: payload.fullName })
  // Bỏ gửi email xác thực theo yêu cầu

  // Store basic profile in Firestore for later expansion
  // Generate user ID from username with "user_" prefix
  const usersCol = collection(db, 'users')
  
  // Use username if provided, otherwise use email prefix
  const baseUsername = payload.username || payload.email.split('@')[0]
  const baseUserId = `user_${baseUsername.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
  
  const userId = await ensureUniqueUserId(
    baseUserId,
    async (id: string) => {
      const checkRef = doc(usersCol, id)
      const checkSnap = await getDoc(checkRef)
      return checkSnap.exists()
    }
  )
  const userRef = doc(usersCol, userId)
  await setDoc(userRef, {
    fullName: payload.fullName,
    email: emailLower, // Store lowercase email for consistency
    phone: payload.phone || null,
    gender: payload.gender || 'other',
    acceptedTerms: Boolean(payload.acceptedTerms),
    createdAt: serverTimestamp(),
    provider: 'password',
    uid: user.uid,
    username: baseUsername, // Store the actual username without prefix
  }, { merge: true })

  // Optional: sync hồ sơ cơ bản sang backend MySQL (Railway) qua API auth.register
  try {
    const API_BASE = getApiBase()
    if (API_BASE && await isBackendAvailable()) {
      await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        mode: 'cors',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: payload.fullName,
          email: payload.email,
          password: payload.password,
          gender: payload.gender || 'other',
          phone: payload.phone || null,
          accept: Boolean(payload.acceptedTerms),
          username: baseUsername,
        }),
      }).catch((err) => {
        console.warn('[signUpWithEmail] Backend /api/auth/register failed, Firebase sign-up still OK:', err)
      })
    }
  } catch (err) {
    console.warn('[signUpWithEmail] Error syncing to backend MySQL, ignoring:', err)
  }

  return user
}

// resendVerificationEmail bị loại bỏ khi không còn yêu cầu xác thực
