import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { getFirebase } from '../lib/firebase'

function isValidDocId(id: string) {
  // Firestore doc ID cannot contain '/' and should be non-empty
  return !!id && !id.includes('/') && id.length <= 120
}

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
  const usersCol = collection(db, 'users')
  const preferredId = payload.username && isValidDocId(payload.username) ? payload.username : user.uid
  const userRef = doc(usersCol, preferredId)
  await setDoc(userRef, {
    fullName: payload.fullName,
    email: payload.email,
    phone: payload.phone || null,
    gender: payload.gender || 'other',
    acceptedTerms: Boolean(payload.acceptedTerms),
    createdAt: serverTimestamp(),
    provider: 'password',
    uid: user.uid,
  }, { merge: true })

  return user
}

// resendVerificationEmail bị loại bỏ khi không còn yêu cầu xác thực
