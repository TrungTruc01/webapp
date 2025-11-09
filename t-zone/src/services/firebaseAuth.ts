import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { collection, doc, serverTimestamp, setDoc, getDoc } from 'firebase/firestore'
import { getFirebase } from '../lib/firebase'
import { slugifyFullname, ensureUniqueUserId } from '../utils/userIdUtils'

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

  const userCred = await createUserWithEmailAndPassword(auth, payload.email, payload.password)
  const user = userCred.user

  await updateProfile(user, { displayName: payload.fullName })
  // Bỏ gửi email xác thực theo yêu cầu

  // Store basic profile in Firestore for later expansion
  // Generate user ID from fullname instead of username or uid
  const usersCol = collection(db, 'users')
  const baseUserId = slugifyFullname(payload.fullName)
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
    email: payload.email,
    phone: payload.phone || null,
    gender: payload.gender || 'other',
    acceptedTerms: Boolean(payload.acceptedTerms),
    createdAt: serverTimestamp(),
    provider: 'password',
    uid: user.uid,
    username: payload.username || userId, // Store username separately if provided
  }, { merge: true })

  return user
}

// resendVerificationEmail bị loại bỏ khi không còn yêu cầu xác thực
