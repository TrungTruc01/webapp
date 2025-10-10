import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { getFirebase } from '../lib/firebase'

type SignUpPayload = {
  fullName: string
  email: string
  password: string
  phone?: string
}

export async function signUpWithEmail(payload: SignUpPayload) {
  const { auth, db } = getFirebase()

  const userCred = await createUserWithEmailAndPassword(auth, payload.email, payload.password)
  const user = userCred.user

  await updateProfile(user, { displayName: payload.fullName })

  // Store basic profile in Firestore for later expansion
  const usersCol = collection(db, 'users')
  const userRef = doc(usersCol, user.uid)
  await setDoc(userRef, {
    fullName: payload.fullName,
    email: payload.email,
    phone: payload.phone || null,
    createdAt: serverTimestamp(),
    provider: 'password',
  })

  return user
}
