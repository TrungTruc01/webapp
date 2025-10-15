import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getFirebase } from '../lib/firebase'
import { doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'

export type UserData = {
  fullName?: string
  email?: string
  phone?: string | null
  gender?: 'male' | 'female' | 'other'
  acceptedTerms?: boolean
  // place for app-specific data
  preferences?: Record<string, unknown>
  role?: 'user' | 'admin' | 'coach' | 'viewer'
}

export type UserDataContextValue = {
  uid: string | null
  username?: string | null
  data: UserData | null
  loading: boolean
  save: (partial: Partial<UserData>) => Promise<void>
}

const Ctx = createContext<UserDataContextValue>({ uid: null, data: null, loading: true, save: async () => {} })

export function UserDataProvider({ children }: { children: React.ReactNode }) {
  const { auth, db } = getFirebase()
  const [uid, setUid] = useState<string | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [data, setData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let docUnsub: undefined | (() => void)
    const unsub = onAuthStateChanged(auth, async (user) => {
      setLoading(true)
      setUid(user ? user.uid : null)
      if (docUnsub) { try { docUnsub() } catch {} ; docUnsub = undefined }
      if (!user) {
        setData(null)
        setUsername(null)
        setLoading(false)
        return
      }

      // Strict: resolve username from backend, then subscribe to Firestore users/{username}
      try {
        const token = await user.getIdToken()
        let res = await fetch('/api/users/me', { headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) {
          if (res.status === 404) {
            // Auto-register with Google if signed-in but user not found
            const reg = await fetch('/api/auth/register-google', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
            if (reg.ok) {
              res = await fetch('/api/users/me', { headers: { Authorization: `Bearer ${token}` } })
            }
          }
        }
        if (!res.ok) {
          const body = await res.text().catch(()=> '')
          console.warn('MySQL profile load failed', res.status, body)
          setLoading(false)
          return
        }
        const mysql = await res.json()
        const uname: string = String(mysql?.username || '').trim()
        if (!uname) {
          console.warn('Backend did not return username')
          setLoading(false)
          return
        }
        setUsername(uname)

        // Merge MySQL baseline immediately (without creating new fields)
        setData((prev) => ({
          fullName: prev?.fullName || mysql.fullName || '',
          email: prev?.email || mysql.email || '',
          phone: prev?.phone ?? (mysql.phone ?? null),
          gender: (prev?.gender as any) || (mysql.gender as any) || 'other',
          acceptedTerms: prev?.acceptedTerms ?? Boolean(mysql.acceptedTerms),
          preferences: prev?.preferences || undefined,
        }))

        // Subscribe to Firestore doc by username
        const ref = doc(db, 'users', uname)
        docUnsub = onSnapshot(ref, (d) => {
          const fs = d.exists() ? (d.data() as UserData) : null
          if (fs) setData((prev) => ({ ...(prev || {}), ...fs }))
        }, (err) => {
          console.warn('Firestore onSnapshot error', err)
        })
      } catch (e) {
        console.warn('Fetch /api/users/me failed', e)
      } finally {
        setLoading(false)
      }
    })
    return () => { if (docUnsub) try { docUnsub() } catch {}; unsub() }
  }, [auth, db])

  const value = useMemo<UserDataContextValue>(() => ({
    uid,
    username,
    data,
    loading,
    save: async (partial: Partial<UserData>) => {
      if (!uid) throw new Error('Not authenticated')
      const ref = doc(db, 'users', username || uid)
      await setDoc(ref, {}, { merge: true })
      await updateDoc(ref, partial as any)
    }
  }), [uid, username, data, loading, db])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useUserData() {
  return useContext(Ctx)
}


