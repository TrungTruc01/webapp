import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getFirebase } from '../lib/firebase'
import { doc, onSnapshot, setDoc, updateDoc, getDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'

export type UserData = {
  fullName?: string
  name?: string
  email?: string
  phone?: string | null
  gender?: 'male' | 'female' | 'other'
  acceptedTerms?: boolean
  ai_id?: string
  // Health and fitness data
  height?: number
  weight?: number
  age?: number
  targetWeight?: number
  fitnessGoal?: string
  activityLevel?: string
  bmi?: number
  bmiCategory?: string
  // Profile images
  avatarUrl?: string
  coverUrl?: string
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

function mergeUserDataPreferExisting(prev: UserData | null, incoming: UserData, role: UserData['role'], source: 'mysql' | 'firestore' = 'firestore'): UserData {
  const result: UserData = { ...(prev || {}) }
  
  // If this is admin Firestore data, prioritize it over MySQL data
  if (role === 'admin' && source === 'mysql') {
    // Admin Firestore data takes priority
    for (const [key, val] of Object.entries(incoming) as [keyof UserData, any][]) {
      if (isMeaningfulValue(val)) {
        ;(result as any)[key] = val
      }
    }
  } else if (source === 'mysql') {
    // Regular MySQL data, prioritize it over existing data
    for (const [key, val] of Object.entries(incoming) as [keyof UserData, any][]) {
      if (isMeaningfulValue(val)) {
        ;(result as any)[key] = val
      }
    }
  } else {
    // If this is Firestore data, only merge if MySQL data doesn't exist for that field
    for (const [key, val] of Object.entries(incoming) as [keyof UserData, any][]) {
      if (isMeaningfulValue(val)) {
        // Only overwrite if the current value is not meaningful or is from Firestore
        const currentVal = (result as any)[key]
        if (!isMeaningfulValue(currentVal)) {
          ;(result as any)[key] = val
        }
      }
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
  
  // Cache username per UID to prevent switching
  const usernameCache = useMemo(() => new Map<string, string>(), [])

  useEffect(() => {
    let docUnsub: undefined | (() => void)
    let isProcessing = false // Prevent multiple simultaneous processing
    
    const unsub = onAuthStateChanged(auth, async (user) => {
      // Prevent multiple simultaneous auth state changes
      if (isProcessing) {
        console.log('⏳ Auth state change already processing, skipping...')
        return
      }
      
      isProcessing = true
      setLoading(true)
      setUid(user ? user.uid : null)
      if (docUnsub) { try { docUnsub() } catch {} ; docUnsub = undefined }
      
      if (!user) {
        setData(null)
        setUsername(null)
        setLoading(false)
        isProcessing = false
        return
      }

      // Always resolve username fresh to avoid cache issues
      let uname: string = ''
      let mysql: any = null
      
      try {
        const token = await user.getIdToken()
        console.log('🔐 Firebase user:', { uid: user.uid, email: user.email, displayName: user.displayName })
        
        // Use consistent username resolution - prioritize email prefix for consistency
        const emailPrefix = user.email ? user.email.split('@')[0] : ''
        console.log('📧 Email prefix for username:', emailPrefix)

        // Only call backend if explicitly configured to avoid proxy errors in dev
        const API_BASE = (import.meta as any)?.env?.VITE_API_BASE as string | undefined
        if (API_BASE) {
          let res = await fetch(`${API_BASE}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } })
          if (!res.ok) {
            if (res.status === 404) {
              const reg = await fetch(`${API_BASE}/api/auth/register-google`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
              if (reg.ok) {
                res = await fetch(`${API_BASE}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } })
              }
            }
          }
          if (res.ok) {
            mysql = await res.json()
            uname = String(mysql?.username || emailPrefix).trim()
            console.log('🗄️ MySQL user data:', mysql)
            console.log('👤 Resolved username:', uname)
          } else {
            uname = emailPrefix
            console.log('📧 Using email-based username as fallback:', uname)
          }
        } else {
          // No API_BASE set: skip backend, use email prefix
          uname = emailPrefix
          console.log('⏭️ Skipping backend /api/users/me (no VITE_API_BASE), using email:', uname)
        }
      } catch (e) {
        console.warn('Backend /api/users/me failed, using email fallback:', e)
        uname = user.email ? user.email.split('@')[0] : ''
        console.log('📧 Using email-based username after error:', uname)
      }
      
      // Update cache with fresh username
      if (uname) {
        usernameCache.set(user.uid, uname)
        console.log('💾 Updated cached username for UID:', user.uid, '->', uname)
      }

      // Ensure we have a username
      if (!uname) {
        console.warn('Could not determine username, skipping user setup')
        setLoading(false)
        isProcessing = false
        return
      }

      // Kiểm tra và đồng bộ dữ liệu nếu cần (DISABLED để tránh lỗi 500)
      // Comment out sync logic to prevent 500 errors and data conflicts
      /*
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
      */
      console.log('ℹ️ Sync API calls disabled to prevent data conflicts')
      
      if (!uname) {
        console.warn('Could not determine username')
        setLoading(false)
        return
      }
      
      setUsername(uname)

      // Merge MySQL baseline if available - PRIORITIZE MySQL data
      if (mysql) {
        setData((prev) => mergeUserDataPreferExisting(prev, {
          fullName: mysql.fullName || user.displayName || '',
          name: mysql.fullName || user.displayName || '',
          email: mysql.email || user.email || '',
          phone: mysql.phone ?? null,
          gender: (mysql.gender as any) || 'other',
          acceptedTerms: Boolean(mysql.acceptedTerms),
        }, (prev?.role || 'user') as any, 'mysql'))
        console.log('🗄️ Applied MySQL data with priority:', mysql)
      } else {
        // Fallback: use Firebase Auth user info
        setData((prev) => mergeUserDataPreferExisting(prev, {
          fullName: user.displayName || '',
          name: user.displayName || '',
          email: user.email || '',
          phone: null,
          gender: 'other',
          acceptedTerms: false,
        }, (prev?.role || 'user') as any, 'mysql'))
        console.log('🔐 Applied Firebase Auth fallback data')
      }

      // Subscribe to Firestore doc by username
      // Check admin collection first, then users collection
      try {
        const adminRef = doc(db, 'admin', uname)
        const adminDoc = await getDoc(adminRef)
        
        if (adminDoc.exists()) {
          // User is admin - subscribe to admin collection
          console.log('👑 Admin user detected, subscribing to admin collection')
          
          // Ensure ai_id exists (deterministic: admin:{username})
          try {
            const data = adminDoc.data() as UserData
            const desiredId = `admin:${uname}`
            if (!data?.ai_id || data.ai_id !== desiredId) {
              await setDoc(adminRef, { 
                ai_id: desiredId, 
                updatedAt: new Date().toISOString(),
                role: 'admin'
              }, { merge: true })
              console.log('🆔 Set deterministic ai_id for admin:', desiredId)
            }
          } catch (ensureErr) {
            console.warn('Failed to ensure ai_id for admin doc', ensureErr)
          }
          
          docUnsub = onSnapshot(adminRef, (d) => {
            const fs = d.exists() ? (d.data() as UserData) : null
            console.log('🔥 Firestore admin data loaded for', uname, ':', fs)
            if (fs) {
              setData((prev) => mergeUserDataPreferExisting(prev, fs, 'admin', 'mysql'))
              console.log('👑 Applied Firestore admin data (priority)')
            }
          }, (err) => {
            console.warn('Firestore admin onSnapshot error', err)
          })
        } else {
          // Regular user - subscribe to users collection
          console.log('👤 Regular user detected, subscribing to users collection')
          console.log('🔍 Looking for Firestore document:', `users/${uname}`)
          
          // Check if user has old admin documents; if present, log and skip client-side delete
          // Cleanup should be handled by a privileged backend task or admin user
          try {
            const adminRef = doc(db, 'admin', uname)
            const adminDoc = await getDoc(adminRef)
            if (adminDoc.exists()) {
              console.info('⚠️ Old admin document detected for regular user. Skipping client-side cleanup (requires elevated permissions).')
            }
            const oldAiChatRef = doc(db, 'ai_chat', `admin:${uname}`)
            const oldAiChatDoc = await getDoc(oldAiChatRef)
            if (oldAiChatDoc.exists()) {
              console.info('⚠️ Old admin AI chat document detected. Skipping client-side cleanup (requires elevated permissions).')
            }
          } catch {
            // Silently ignore; lack of read/metadata shouldn't block regular flow
          }
          
          const userRef = doc(db, 'users', uname)
          
          // Check if user document exists, if not create it
          const userDoc = await getDoc(userRef)
          console.log('📄 Firestore document exists:', userDoc.exists())
          
          if (userDoc.exists()) {
            const existingData = userDoc.data()
            console.log('📄 Existing Firestore data:', existingData)
            
            // Check if Firestore email matches current user email
            if (existingData.email && existingData.email !== user.email) {
              console.log('⚠️ Firestore email mismatch! Firestore:', existingData.email, 'Current:', user.email)
              console.log('🗑️ Deleting outdated Firestore document')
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
              console.log('✅ Updated Firestore document with current user data')
            }
            // Ensure ai_id exists (deterministic: user:{username})
            const desiredId = `user:${uname}`
            if (existingData.ai_id !== desiredId) {
              await setDoc(userRef, { ai_id: desiredId, updatedAt: new Date().toISOString(), role: 'user' }, { merge: true })
              console.log('🆔 Set deterministic ai_id for user:', desiredId)
            }
          } else {
            console.log('📝 Creating new user document for', uname)
            const aiDocId = `user:${uname}`
            await setDoc(userRef, {
              username: uname,
              fullName: user.displayName || '',
              name: user.displayName || '',
              email: user.email || '',
              phone: user.phoneNumber || null,
              gender: 'other',
              role: 'user',
              acceptedTerms: true,
              ai_id: aiDocId,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })
            console.log('🆔 Created ai_id for new user:', aiDocId)
          }
          
          docUnsub = onSnapshot(userRef, (d) => {
            const fs = d.exists() ? (d.data() as UserData) : null
            console.log('🔥 Firestore user data loaded for', uname, ':', fs)
            console.log('🔍 Document path:', d.ref.path)
            if (fs) {
              setData((prev) => mergeUserDataPreferExisting(prev, fs, ((fs.role || 'user') as UserData['role']), 'firestore'))
              console.log('👤 Applied Firestore user data (non-priority)')
            }
          }, (err) => {
            console.warn('Firestore user onSnapshot error', err)
          })
        }
      } catch (e) {
        console.warn('Firestore subscription error:', e)
      } finally {
        setLoading(false)
        isProcessing = false // Reset processing flag
      }
    })
    return () => { if (docUnsub) try { docUnsub() } catch {}; unsub() }
  }, [auth, db])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    if (!uid || !username) return

    const currentUser = auth.currentUser
    if (!currentUser || currentUser.isAnonymous) return

    const generateSessionId = () => {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        try { return crypto.randomUUID() } catch { /* ignore */ }
      }
      return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    }

    const sessionKey = `tz-online-session-${uid}`
    let sessionId: string
    try {
      sessionId = window.sessionStorage?.getItem(sessionKey) || generateSessionId()
      window.sessionStorage?.setItem(sessionKey, sessionId)
    } catch {
      sessionId = generateSessionId()
    }

    const presenceDocId = `${uid}__${sessionId}`
    const presenceRef = doc(db, 'online_users', presenceDocId)

    const basePayload = {
      uid,
      sessionId,
      username,
      fullName: data?.fullName || data?.name || currentUser.displayName || null,
      email: data?.email || currentUser.email || null,
      role: data?.role || 'user',
      status: 'online' as const,
      connectedAt: serverTimestamp(),
      lastSeen: serverTimestamp(),
      updatedAt: serverTimestamp(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined
    }

    const isHarmlessError = (err: any): boolean => {
      if (!err) return true
      const code = String(err?.code || '')
      const message = String(err?.message || '')
      const name = String(err?.name || '')
      // Filter out harmless connection cleanup errors
      // These are normal Firestore SDK internal errors when connections are closed
      if (code === 'cancelled' || code === 'aborted' || code === 'unavailable') return true
      if (name === 'FirebaseError' && (code === 'cancelled' || code === 'unavailable')) return true
      if (message.includes('terminate') || message.includes('Write/channel')) return true
      if (message.includes('network') && (message.includes('failed') || message.includes('error'))) return true
      if (message.includes('400') && message.includes('Bad Request')) return true
      // Filter out connection termination errors (these appear in console but are harmless)
      if (message.includes('TYPE=terminate') || message.includes('terminate&zx=')) return true
      return false
    }

    const writePresence = async (payload: Record<string, unknown>, retries = 2): Promise<void> => {
      try {
        // Ensure uid is always set correctly
        const finalPayload = { ...payload, uid }
        // Note: You may see "400 Bad Request" with "TYPE=terminate" in console.
        // This is a normal Firestore SDK internal error when connections are closed
        // and does not affect functionality. It cannot be caught by try-catch.
        await setDoc(presenceRef, finalPayload, { merge: true })
      } catch (err: any) {
        if (isHarmlessError(err)) {
          // Silently ignore harmless errors (connection cleanup, etc.)
          return
        }
        
        const isPermissionError = err?.code === 'permission-denied' || err?.message?.includes('permission')
        if (isPermissionError) {
          console.warn('[Presence] Permission denied:', {
            uid,
            presenceDocId,
            payloadUid: payload.uid,
            error: err
          })
          console.warn('[Presence] Ensure Firestore rules are deployed and uid matches auth.uid')
          return
        }
        
        // Retry on transient errors
        if (retries > 0 && (err?.code === 'unavailable' || err?.code === 'deadline-exceeded')) {
          await new Promise(resolve => setTimeout(resolve, 1000))
          return writePresence(payload, retries - 1)
        }
        
        // Only log non-harmless errors
        console.warn('[Presence] Failed to write presence record:', err)
      }
    }

    void writePresence(basePayload)

    let cancelled = false

    const heartbeat = window.setInterval(() => {
      if (cancelled) return
      updateDoc(presenceRef, {
        status: 'online',
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp()
      }).catch((err) => {
        if (!isHarmlessError(err) && !cancelled) {
          void writePresence({
            status: 'online',
            lastSeen: serverTimestamp(),
            updatedAt: serverTimestamp()
          })
        }
      })
    }, 60_000)

    const handleVisibility = () => {
      if (cancelled) return
      const status = document.hidden ? 'away' : 'online'
      updateDoc(presenceRef, {
        status,
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp()
      }).catch((err) => {
        if (!isHarmlessError(err) && !cancelled) {
          void writePresence({
            status,
            lastSeen: serverTimestamp(),
            updatedAt: serverTimestamp()
          })
        }
      })
    }

    const markOffline = () => {
      cancelled = true
      void deleteDoc(presenceRef).catch((err) => {
        if (!isHarmlessError(err)) {
          void writePresence({
            status: 'offline',
            lastSeen: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          })
        }
      })
    }

    const handleBeforeUnload = () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      markOffline()
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      cancelled = true
      clearInterval(heartbeat)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      try {
        window.sessionStorage?.removeItem(sessionKey)
      } catch {}
      markOffline()
    }
  }, [auth, db, uid, username, data?.fullName, data?.name, data?.email, data?.role])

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


