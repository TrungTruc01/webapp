import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getFirebase } from '../lib/firebase'
import { doc, onSnapshot, setDoc, updateDoc, getDoc } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'

export type UserData = {
  fullName?: string
  name?: string
  email?: string
  phone?: string | null
  gender?: 'male' | 'female' | 'other'
  acceptedTerms?: boolean
  // Health and fitness data
  height?: number
  weight?: number
  age?: number
  targetWeight?: number
  fitnessGoal?: string
  activityLevel?: string
  bmi?: number
  bmiCategory?: string
  // place for app-specific data
  preferences?: Record<string, unknown>
  role?: 'user' | 'admin'
}

export type UserDataContextValue = {
  uid: string | null
  username?: string | null
  data: UserData | null
  loading: boolean
  save: (partial: Partial<UserData>) => Promise<void>
}

const Ctx = createContext<UserDataContextValue>({ uid: null, data: null, loading: true, save: async () => {} })

function isMeaningfulValue(value: unknown): boolean {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') return value.trim().length > 0
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'boolean') return true
  // For objects/arrays, treat as meaningful if not null/undefined
  return true
}

function mergeUserDataPreferExisting(prev: UserData | null, incoming: UserData, role: UserData['role']): UserData {
  const result: UserData = { ...(prev || {}) }
  for (const [key, val] of Object.entries(incoming) as [keyof UserData, any][]) {
    if (isMeaningfulValue(val)) {
      // Only overwrite when the incoming value is meaningful
      ;(result as any)[key] = val
    }
  }
  // Always enforce role from argument
  result.role = role
  return result
}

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

      // Try to resolve username from backend, fallback to email-based username
      let uname: string = ''
      let mysql: any = null
      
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
        if (res.ok) {
          mysql = await res.json()
          uname = String(mysql?.username || '').trim()
        }
      } catch (e) {
        console.warn('Backend /api/users/me failed, using fallback:', e)
      }

      // Kiểm tra và đồng bộ dữ liệu nếu cần
      if (mysql && user.uid) {
        try {
          // Kiểm tra trạng thái đồng bộ
          const syncStatusRes = await fetch('/api/sync/status', { 
            headers: { Authorization: `Bearer ${await user.getIdToken()}` } 
          })
          if (syncStatusRes.ok) {
            const syncStatus = await syncStatusRes.json()
            if (!syncStatus.status.fullySynced) {
              console.log('🔄 User data not fully synced, attempting sync...')
              // Thử đồng bộ dữ liệu
              try {
                await fetch('/api/sync/user/me', { 
                  method: 'POST', 
                  headers: { Authorization: `Bearer ${await user.getIdToken()}` } 
                })
                console.log('✅ User data sync completed')
              } catch (syncError) {
                console.warn('⚠️ User data sync failed:', syncError)
              }
            }
          }
        } catch (syncCheckError) {
          console.warn('⚠️ Sync status check failed:', syncCheckError)
        }
      }
      
      // Fallback: use email prefix as username if backend unavailable
      if (!uname && user.email) {
        uname = user.email.split('@')[0]
        console.log('📧 Using email-based username:', uname)
      }
      
      if (!uname) {
        console.warn('Could not determine username')
        setLoading(false)
        return
      }
      
      setUsername(uname)

      // Merge MySQL baseline if available
      if (mysql) {
        setData((prev) => mergeUserDataPreferExisting(prev, {
          fullName: mysql.fullName || user.displayName || '',
          name: mysql.fullName || user.displayName || '',
          email: mysql.email || user.email || '',
          phone: mysql.phone ?? null,
          gender: (mysql.gender as any) || 'other',
          acceptedTerms: Boolean(mysql.acceptedTerms),
        }, (prev?.role || 'user') as any))
      } else {
        // Fallback: use Firebase Auth user info
        setData((prev) => mergeUserDataPreferExisting(prev, {
          fullName: user.displayName || '',
          name: user.displayName || '',
          email: user.email || '',
          phone: null,
          gender: 'other',
          acceptedTerms: false,
        }, (prev?.role || 'user') as any))
      }

      // Subscribe to Firestore doc by username
      // Try admin collection first, then users collection
      try {
        const adminRef = doc(db, 'admin', uname)
        const adminDoc = await getDoc(adminRef)
        
        if (adminDoc.exists()) {
          // User is admin - subscribe to admin collection
          console.log('👑 Admin user detected, subscribing to admin collection')
          docUnsub = onSnapshot(adminRef, (d) => {
            const fs = d.exists() ? (d.data() as UserData) : null
            console.log('🔥 Firestore admin data loaded for', uname, ':', fs)
            if (fs) {
              setData((prev) => mergeUserDataPreferExisting(prev, fs, 'admin'))
            }
          }, (err) => {
            console.warn('Firestore admin onSnapshot error', err)
          })
        } else {
          // Regular user - subscribe to users collection
          console.log('👤 Regular user detected, subscribing to users collection')
          const userRef = doc(db, 'users', uname)
          
          // Check if user document exists, if not create it
          const userDoc = await getDoc(userRef)
          if (!userDoc.exists()) {
            console.log('📝 Creating new user document for', uname)
            await setDoc(userRef, {
              username: uname,
              fullName: user.displayName || '',
              name: user.displayName || '',
              email: user.email || '',
              phone: user.phoneNumber || null,
              gender: 'other',
              role: 'user',
              acceptedTerms: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })
          }
          
          docUnsub = onSnapshot(userRef, (d) => {
            const fs = d.exists() ? (d.data() as UserData) : null
            console.log('🔥 Firestore user data loaded for', uname, ':', fs)
            if (fs) {
              setData((prev) => mergeUserDataPreferExisting(prev, fs, ((fs.role || 'user') as UserData['role'])))
            }
          }, (err) => {
            console.warn('Firestore user onSnapshot error', err)
          })
        }
      } catch (e) {
        console.warn('Firestore subscription error:', e)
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
      const isAdmin = data?.role === 'admin'
      const collection = isAdmin ? 'admin' : 'users'
      const ref = doc(db, collection, username || uid)
      console.log(`💾 Saving to ${collection}/${username}`, partial)
      await setDoc(ref, {}, { merge: true })
      await updateDoc(ref, partial as any)
    }
  }), [uid, username, data, loading, db])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useUserData() {
  return useContext(Ctx)
}


