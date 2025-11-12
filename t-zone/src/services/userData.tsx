import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getFirebase } from '../lib/firebase'
import { doc, onSnapshot, setDoc, updateDoc, getDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { slugifyFullname, ensureUniqueUserId } from '../utils/userIdUtils'

// Extend XMLHttpRequest type to include _url property for error suppression
interface XMLHttpRequestWithUrl extends XMLHttpRequest {
  _url?: string
}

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
  // XP and progress
  xp?: number
  streak?: number
  totalMinutes?: number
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
  
  // Fields that should always prioritize Firestore (client-side updates)
  const firestorePriorityFields: (keyof UserData)[] = ['avatarUrl', 'coverUrl', 'preferences']
  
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
    // If this is Firestore data
    for (const [key, val] of Object.entries(incoming) as [keyof UserData, any][]) {
      if (isMeaningfulValue(val)) {
        // Always prioritize Firestore for client-side updated fields (avatarUrl, coverUrl, etc.)
        if (firestorePriorityFields.includes(key)) {
          ;(result as any)[key] = val
        } else {
          // For other fields, only overwrite if the current value is not meaningful
          const currentVal = (result as any)[key]
          if (!isMeaningfulValue(currentVal)) {
            ;(result as any)[key] = val
          }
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

  // Suppress harmless Firestore Write channel errors from console and network
  useEffect(() => {
    if (typeof window === 'undefined') return
    
    // Suppress console errors for harmless Firestore Write channel termination
    const originalError = console.error
    const originalWarn = console.warn
    
    const suppressHarmlessFirestoreErrors = (...args: any[]) => {
      // Convert all arguments to strings for pattern matching
      const allArgs = args.map(a => {
        if (typeof a === 'string') return a
        if (a && typeof a === 'object') {
          try {
            return JSON.stringify(a)
          } catch {
            return String(a)
          }
        }
        return String(a)
      })
      const fullMessage = allArgs.join(' ').toLowerCase()
      
      // Check if this is a harmless Firestore Write channel termination error
      // Pattern: POST .../Write/channel?...TYPE=terminate... 400 (Bad Request)
      const isHarmlessFirestoreError = 
        (fullMessage.includes('write/channel') && fullMessage.includes('type=terminate')) ||
        (fullMessage.includes('400') && fullMessage.includes('bad request') && 
         (fullMessage.includes('terminate') || fullMessage.includes('write/channel'))) ||
        (fullMessage.includes('post') && fullMessage.includes('write/channel') && 
         (fullMessage.includes('terminate') || fullMessage.includes('type=terminate'))) ||
        (fullMessage.includes('firestore.googleapis.com') && fullMessage.includes('write/channel') && 
         fullMessage.includes('terminate')) ||
        (fullMessage.includes('webchannel') && fullMessage.includes('terminate'))
      
      if (isHarmlessFirestoreError) {
        // Suppress this error - it's a harmless Firestore SDK internal error
        // that occurs when connections are closed and doesn't affect functionality
        return
      }
      
      // Call original console methods for other errors
      originalError.apply(console, args)
    }
    
    // Override console.error and console.warn to filter Firestore errors
    console.error = suppressHarmlessFirestoreErrors
    console.warn = suppressHarmlessFirestoreErrors
    
    // Intercept XMLHttpRequest to suppress network errors from Firestore
    const originalXHROpen = XMLHttpRequest.prototype.open
    const originalXHRSend = XMLHttpRequest.prototype.send
    
    XMLHttpRequest.prototype.open = function(method: string, url: string | URL, ...rest: any[]) {
      (this as XMLHttpRequestWithUrl)._url = String(url)
      return originalXHROpen.apply(this, [method, url, ...rest] as any)
    }
    
    XMLHttpRequest.prototype.send = function(body?: Document | XMLHttpRequestBodyInit | null) {
      const xhr = this as XMLHttpRequestWithUrl
      xhr.addEventListener('error', function(event) {
        const url = String(xhr._url || '')
        if (url.includes('Write/channel') && url.includes('TYPE=terminate')) {
          event.stopPropagation()
          event.preventDefault()
        }
      }, { once: true, capture: true })
      
      xhr.addEventListener('loadend', function() {
        if (xhr.status === 400) {
          const url = String(xhr._url || '')
          if (url.includes('Write/channel') && url.includes('TYPE=terminate')) {
            // Suppress this error - it's harmless
            return
          }
        }
      })
      
      return originalXHRSend.call(this, body)
    }
    
    // Also handle unhandled promise rejections that might be from Firestore
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = String(event.reason || '')
      const message = String(event.reason?.message || event.reason || '')
      const fullReason = (reason + ' ' + message).toLowerCase()
      
      if (
        (fullReason.includes('write/channel') && fullReason.includes('type=terminate')) ||
        (fullReason.includes('400') && fullReason.includes('terminate')) ||
        (fullReason.includes('firestore.googleapis.com') && fullReason.includes('terminate')) ||
        (fullReason.includes('webchannel') && fullReason.includes('terminate'))
      ) {
        // Suppress harmless Firestore connection termination errors
        event.preventDefault()
        return
      }
    }
    
    window.addEventListener('unhandledrejection', handleUnhandledRejection)
    
    return () => {
      // Restore original console methods and XMLHttpRequest on cleanup
      console.error = originalError
      console.warn = originalWarn
      XMLHttpRequest.prototype.open = originalXHROpen
      XMLHttpRequest.prototype.send = originalXHRSend
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
    }
  }, [])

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
          
          // If 404, retry once with small delay to avoid race conditions
          if (!res.ok && res.status === 404) {
            console.log('⚠️ User not found (404), retrying after delay to avoid race condition...')
            await new Promise(resolve => setTimeout(resolve, 500)) // 500ms delay
            res = await fetch(`${API_BASE}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } })
          }
          
          // Only register if still 404 after retry
          if (!res.ok && res.status === 404) {
            console.log('⚠️ User still not found after retry, checking if registration is needed...')
            
            // Double-check: try to find user by email in Firestore before registering
            // This helps avoid creating duplicate accounts
            try {
              const emailToCheck = user.email?.toLowerCase().trim()
              if (emailToCheck) {
                // Check if user exists in users collection by querying (if possible)
                // Note: We can't easily query by email in Firestore without index,
                // so we'll rely on backend check in register-google endpoint
                console.log('🔍 Proceeding with registration check (backend will verify duplicates)')
              }
            } catch (checkErr) {
              console.warn('Could not pre-check user existence:', checkErr)
            }
            
            // Call register-google (backend will check for duplicates)
            const reg = await fetch(`${API_BASE}/api/auth/register-google`, { 
              method: 'POST', 
              headers: { Authorization: `Bearer ${token}` } 
            })
            
            if (reg.ok) {
              const regData = await reg.json()
              console.log('✅ Registration response:', regData)
              
              // If registration returned existing user (status 200, not 201)
              // Backend returns: { userId, username, email, fullName }
              if (reg.status === 200 && regData.username) {
                // Normalize to match /api/users/me format
                mysql = {
                  id: regData.userId,
                  username: regData.username,
                  fullName: regData.fullName,
                  email: regData.email,
                  phone: null,
                  gender: 'other',
                  acceptedTerms: true
                }
                uname = String(regData.username || emailPrefix).trim()
                console.log('👤 Using existing user from registration response:', uname)
              } else if (reg.status === 201) {
                // New user created (201), fetch full data from /api/users/me
                console.log('🆕 New user created, fetching full profile...')
                res = await fetch(`${API_BASE}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } })
              } else {
                // Unexpected status, try to fetch anyway
                console.warn('⚠️ Unexpected registration status:', reg.status)
                res = await fetch(`${API_BASE}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } })
              }
            } else {
              const regError = await reg.json().catch(() => ({ message: 'Unknown error' }))
              console.warn('⚠️ Registration failed:', regError)
              // Don't create account if registration fails - user might already exist
              // Try one more time to fetch user data
              res = await fetch(`${API_BASE}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } })
            }
          }
          
          if (res.ok) {
            mysql = await res.json()
            uname = String(mysql?.username || emailPrefix).trim()
            console.log('🗄️ MySQL user data:', mysql)
            console.log('👤 Resolved username:', uname)
          } else if (!mysql) {
            // Only use fallback if we don't have data from registration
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

      // Check admin collection FIRST to determine role before applying MySQL data
      // Also check if user should be admin based on email pattern
      let isAdminUser = false
      const isAdminEmail = user.email?.toLowerCase().includes('admin@') || 
                          user.email?.toLowerCase().endsWith('@tzone.app') ||
                          user.email?.toLowerCase() === 'admin@tzone.app'
      
      try {
        const adminRef = doc(db, 'admin', uname)
        const adminDoc = await getDoc(adminRef)
        isAdminUser = adminDoc.exists()
        if (isAdminUser) {
          console.log('👑 Admin user detected early, will set role to admin')
        } else if (isAdminEmail) {
          // Admin email detected but document doesn't exist - will create admin document later
          console.log('👑 Admin email detected but document missing, will create admin document')
          isAdminUser = true // Mark as admin to create admin document instead of user document
        }
      } catch (adminCheckErr) {
        console.warn('Error checking admin status:', adminCheckErr)
        // If error but email suggests admin, still mark as admin
        if (isAdminEmail) {
          isAdminUser = true
        }
      }

      // Merge MySQL baseline if available - PRIORITIZE MySQL data
      // Use admin role if admin document exists, otherwise default to user
      const initialRole = isAdminUser ? 'admin' : 'user'
      if (mysql) {
        setData((prev) => mergeUserDataPreferExisting(prev, {
          fullName: mysql.fullName || user.displayName || '',
          name: mysql.fullName || user.displayName || '',
          email: mysql.email || user.email || '',
          phone: mysql.phone ?? null,
          gender: (mysql.gender as any) || 'other',
          acceptedTerms: Boolean(mysql.acceptedTerms),
        }, initialRole, 'mysql'))
        console.log('🗄️ Applied MySQL data with priority:', mysql, 'Role:', initialRole)
      } else {
        // Fallback: use Firebase Auth user info
        setData((prev) => mergeUserDataPreferExisting(prev, {
          fullName: user.displayName || '',
          name: user.displayName || '',
          email: user.email || '',
          phone: null,
          gender: 'other',
          acceptedTerms: false,
        }, initialRole, 'mysql'))
        console.log('🔐 Applied Firebase Auth fallback data, Role:', initialRole)
      }

      // Subscribe to Firestore doc by username
      // Check admin collection first, then users collection
      try {
        const adminRef = doc(db, 'admin', uname)
        const adminDoc = await getDoc(adminRef)
        
        if (adminDoc.exists()) {
          // User is admin - subscribe to admin collection
          console.log('👑 Admin user detected, subscribing to admin collection')
          
          // Prepare data to save (prioritize MySQL data if available)
          const adminDataToSave: any = {
            username: uname,
            email: mysql?.email || user.email || '',
            fullName: mysql?.fullName || user.displayName || '',
            name: mysql?.fullName || user.displayName || '',
            phone: mysql?.phone ?? user.phoneNumber ?? null,
            gender: mysql?.gender || 'other',
            acceptedTerms: mysql?.acceptedTerms !== undefined ? Boolean(mysql.acceptedTerms) : true,
            role: 'admin',
            ai_id: `admin:${uname}`,
            updatedAt: serverTimestamp()
          }
          
          // Update admin document with MySQL data if needed
          try {
            const existingAdminData = adminDoc.data() as UserData
            const needsUpdate = 
              (mysql && (
                existingAdminData.email !== mysql.email ||
                existingAdminData.fullName !== mysql.fullName ||
                existingAdminData.phone !== (mysql.phone ?? null) ||
                existingAdminData.gender !== (mysql.gender || 'other') ||
                existingAdminData.acceptedTerms !== Boolean(mysql.acceptedTerms)
              )) ||
              existingAdminData.email !== user.email ||
              !existingAdminData.ai_id || existingAdminData.ai_id !== `admin:${uname}`
            
            if (needsUpdate) {
              console.log('🔄 Updating admin Firestore with MySQL/current user data')
              await setDoc(adminRef, {
                ...adminDataToSave,
                // Preserve Firestore-specific fields that shouldn't be overwritten
                avatarUrl: existingAdminData.avatarUrl,
                coverUrl: existingAdminData.coverUrl,
                preferences: existingAdminData.preferences,
                xp: existingAdminData.xp,
                streak: existingAdminData.streak,
                totalMinutes: existingAdminData.totalMinutes
              }, { merge: true })
              console.log('✅ Updated admin Firestore document with MySQL/current user data')
            } else {
              // Just ensure ai_id exists
              const desiredId = `admin:${uname}`
              if (!existingAdminData.ai_id || existingAdminData.ai_id !== desiredId) {
                await setDoc(adminRef, { 
                  ai_id: desiredId, 
                  updatedAt: serverTimestamp(),
                  role: 'admin'
                }, { merge: true })
                console.log('🆔 Set deterministic ai_id for admin:', desiredId)
              }
            }
          } catch (ensureErr) {
            console.warn('Failed to update admin doc with MySQL data', ensureErr)
          }
          
          docUnsub = onSnapshot(adminRef, (d) => {
            try {
              const fs = d.exists() ? (d.data() as UserData) : null
              console.log('🔥 Firestore admin data loaded for', uname, ':', fs)
              if (fs) {
                setData((prev) => mergeUserDataPreferExisting(prev, fs, 'admin', 'firestore'))
                console.log('👑 Applied Firestore admin data (priority)')
              }
            } catch (snapshotErr) {
              console.error('Error processing admin snapshot:', snapshotErr)
            }
          }, (err) => {
            // Filter out harmless connection errors
            const isHarmless = err?.code === 'cancelled' || 
                              err?.code === 'unavailable' || 
                              err?.message?.includes('terminate') ||
                              err?.message?.includes('Write/channel')
            if (!isHarmless) {
              console.error('Firestore admin onSnapshot error:', err)
              // Try to reload data manually on error
              getDoc(adminRef).then((doc) => {
                if (doc.exists()) {
                  const fs = doc.data() as UserData
                  setData((prev) => mergeUserDataPreferExisting(prev, fs, 'admin', 'firestore'))
                  console.log('✅ Manually loaded admin data after error')
                }
              }).catch((getErr) => {
                console.warn('Failed to manually load admin data:', getErr)
              })
            }
          })
        } else {
          // Check if this should be an admin user based on email but document is missing
          const isAdminEmail = user.email?.toLowerCase().includes('admin@') || 
                              user.email?.toLowerCase().endsWith('@tzone.app') ||
                              user.email?.toLowerCase() === 'admin@tzone.app'
          
          if (isAdminEmail) {
            // Admin email detected but admin document doesn't exist - create it
            console.log('👑 Admin email detected but document missing, creating admin document')
            const adminRef = doc(db, 'admin', uname)
            const adminDataToSave: any = {
              username: uname,
              email: mysql?.email || user.email || '',
              fullName: mysql?.fullName || user.displayName || '',
              name: mysql?.fullName || user.displayName || '',
              phone: mysql?.phone ?? user.phoneNumber ?? null,
              gender: mysql?.gender || 'other',
              acceptedTerms: mysql?.acceptedTerms !== undefined ? Boolean(mysql.acceptedTerms) : true,
              role: 'admin',
              ai_id: `admin:${uname}`,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            }
            
            try {
              await setDoc(adminRef, adminDataToSave)
              console.log('✅ Created admin document for', uname)
              
              // Subscribe to admin collection
              docUnsub = onSnapshot(adminRef, (d) => {
                try {
                  const fs = d.exists() ? (d.data() as UserData) : null
                  console.log('🔥 Firestore admin data loaded for', uname, ':', fs)
                  if (fs) {
                    setData((prev) => mergeUserDataPreferExisting(prev, fs, 'admin', 'firestore'))
                    console.log('👑 Applied Firestore admin data (priority)')
                  }
                } catch (snapshotErr) {
                  console.error('Error processing admin snapshot:', snapshotErr)
                }
              }, (err) => {
                const isHarmless = err?.code === 'cancelled' || 
                                  err?.code === 'unavailable' || 
                                  err?.message?.includes('terminate') ||
                                  err?.message?.includes('Write/channel')
                if (!isHarmless) {
                  console.error('Firestore admin onSnapshot error:', err)
                }
              })
              
              // Skip user collection setup since we're using admin collection
              setLoading(false)
              isProcessing = false
              return
            } catch (createAdminErr) {
              console.warn('Failed to create admin document, falling back to user collection:', createAdminErr)
              // Fall through to regular user flow
            }
          }
          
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
          
          // Generate user ID from fullname (or fallback to username if no fullname)
          const fullName = user.displayName || uname
          const baseUserId = slugifyFullname(fullName)
          
          // Check if old document exists with username ID (for migration)
          const oldUserRef = doc(db, 'users', uname)
          const oldUserDoc = await getDoc(oldUserRef)
          let userId = baseUserId
          
          if (oldUserDoc.exists() && baseUserId !== uname) {
            // Migrate old document to new ID based on fullname
            const oldData = oldUserDoc.data()
            userId = await ensureUniqueUserId(
              baseUserId,
              async (id: string) => {
                const checkRef = doc(db, 'users', id)
                const checkSnap = await getDoc(checkRef)
                return checkSnap.exists()
              }
            )
            const newUserRef = doc(db, 'users', userId)
            await setDoc(newUserRef, { ...oldData, username: uname }, { merge: true })
            await deleteDoc(oldUserRef)
            console.log(`🔄 Migrated user from ${uname} to ${userId}`)
          } else {
            // Normal flow: check if new ID exists
            userId = await ensureUniqueUserId(
              baseUserId,
              async (id: string) => {
                const checkRef = doc(db, 'users', id)
                const checkSnap = await getDoc(checkRef)
                return checkSnap.exists()
              }
            )
          }
          
          const userRef = doc(db, 'users', userId)
          
          // Check if user document exists, if not create it
          const userDoc = await getDoc(userRef)
          console.log('📄 Firestore document exists:', userDoc.exists())
          
          // Prepare data to save (prioritize MySQL data if available)
          const dataToSave: any = {
            username: uname,
            email: mysql?.email || user.email || '',
            fullName: mysql?.fullName || user.displayName || '',
            name: mysql?.fullName || user.displayName || '',
            phone: mysql?.phone ?? user.phoneNumber ?? null,
            gender: mysql?.gender || 'other',
            acceptedTerms: mysql?.acceptedTerms !== undefined ? Boolean(mysql.acceptedTerms) : true,
            role: 'user',
            ai_id: `user:${uname}`,
            updatedAt: serverTimestamp()
          }
          
          if (userDoc.exists()) {
            const existingData = userDoc.data()
            console.log('📄 Existing Firestore data:', existingData)
            
            // Check if we need to update Firestore with MySQL data
            const needsUpdate = 
              (mysql && (
                existingData.email !== mysql.email ||
                existingData.fullName !== mysql.fullName ||
                existingData.phone !== (mysql.phone ?? null) ||
                existingData.gender !== (mysql.gender || 'other') ||
                existingData.acceptedTerms !== Boolean(mysql.acceptedTerms)
              )) ||
              existingData.email !== user.email ||
              existingData.ai_id !== `user:${uname}`
            
            if (needsUpdate) {
              console.log('🔄 Updating Firestore with MySQL/current user data')
              await setDoc(userRef, {
                ...dataToSave,
                // Preserve Firestore-specific fields that shouldn't be overwritten
                avatarUrl: existingData.avatarUrl,
                coverUrl: existingData.coverUrl,
                preferences: existingData.preferences,
                xp: existingData.xp,
                streak: existingData.streak,
                totalMinutes: existingData.totalMinutes
              }, { merge: true })
              console.log('✅ Updated Firestore document with MySQL/current user data')
            } else {
              // Just ensure ai_id exists
              const desiredId = `user:${uname}`
              if (existingData.ai_id !== desiredId) {
                await setDoc(userRef, { ai_id: desiredId, updatedAt: serverTimestamp(), role: 'user' }, { merge: true })
                console.log('🆔 Set deterministic ai_id for user:', desiredId)
              }
            }
          } else {
            console.log('📝 Creating new user document for', uname, 'with ID:', userId)
            // Create new document with MySQL data if available, otherwise use Firebase Auth data
            await setDoc(userRef, {
              ...dataToSave,
              createdAt: serverTimestamp()
            })
            console.log('✅ Created new Firestore document with MySQL/current user data')
          }
          
          docUnsub = onSnapshot(userRef, (d) => {
            try {
              const fs = d.exists() ? (d.data() as UserData) : null
              console.log('🔥 Firestore user data loaded for', uname, ':', fs)
              console.log('🔍 Document path:', d.ref.path)
              if (fs) {
                setData((prev) => mergeUserDataPreferExisting(prev, fs, ((fs.role || 'user') as UserData['role']), 'firestore'))
                console.log('👤 Applied Firestore user data (non-priority)')
              }
            } catch (snapshotErr) {
              console.error('Error processing user snapshot:', snapshotErr)
            }
          }, (err) => {
            // Filter out harmless connection errors
            const isHarmless = err?.code === 'cancelled' || 
                              err?.code === 'unavailable' || 
                              err?.message?.includes('terminate') ||
                              err?.message?.includes('Write/channel')
            if (!isHarmless) {
              console.error('Firestore user onSnapshot error:', err)
              // Try to reload data manually on error
              getDoc(userRef).then((doc) => {
                if (doc.exists()) {
                  const fs = doc.data() as UserData
                  setData((prev) => mergeUserDataPreferExisting(prev, fs, ((fs.role || 'user') as UserData['role']), 'firestore'))
                  console.log('✅ Manually loaded user data after error')
                }
              }).catch((getErr) => {
                console.warn('Failed to manually load user data:', getErr)
              })
            }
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
      const url = String(err?.url || '')
      
      // Filter out harmless connection cleanup errors
      // These are normal Firestore SDK internal errors when connections are closed
      if (code === 'cancelled' || code === 'aborted' || code === 'unavailable') return true
      if (name === 'FirebaseError' && (code === 'cancelled' || code === 'unavailable')) return true
      if (message.includes('terminate') || message.includes('Write/channel')) return true
      if (url.includes('Write/channel') && url.includes('TYPE=terminate')) return true
      if (message.includes('network') && (message.includes('failed') || message.includes('error'))) return true
      // Filter out 400 Bad Request errors on Write channel termination (harmless SDK internal error)
      if (message.includes('400') && (message.includes('Bad Request') || message.includes('terminate'))) return true
      // Filter out connection termination errors (these appear in console but are harmless)
      if (message.includes('TYPE=terminate') || message.includes('terminate&zx=')) return true
      return false
    }

    const writePresence = async (payload: Record<string, unknown>, retries = 2): Promise<void> => {
      try {
        // Ensure uid is always set correctly
        const finalPayload = { ...payload, uid }
        // IMPORTANT: You may see "400 Bad Request" errors for "Write/channel?TYPE=terminate" 
        // in the browser console or Network tab. This is a HARMLESS Firestore SDK internal error
        // that occurs when the SDK closes persistent connections. It does NOT affect functionality
        // and cannot be caught by try-catch because it happens at the network transport level.
        // These errors are automatically filtered and suppressed by our error handlers.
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
      console.log(`💾 Saving to ${collection}/${username || uid}`, partial)
      
      // Use setDoc with merge to ensure all fields are saved
      await setDoc(ref, {
        ...partial,
        updatedAt: serverTimestamp()
      }, { merge: true })
      
      // Verify the data was saved by reading it back
      const savedDoc = await getDoc(ref)
      if (savedDoc.exists()) {
        const savedData = savedDoc.data()
        // Check if the fields we tried to save are actually in the document
        for (const [key, value] of Object.entries(partial)) {
          if (savedData[key] !== value) {
            console.warn(`⚠️ Field ${key} may not have been saved correctly. Expected: ${value}, Got: ${savedData[key]}`)
          }
        }
        console.log(`✅ Successfully saved to ${collection}/${username || uid}`, savedData)
      } else {
        console.error(`❌ Document does not exist after save: ${collection}/${username || uid}`)
        throw new Error('Failed to save: document not found after save')
      }
    }
  }), [uid, username, data, loading, db])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useUserData() {
  return useContext(Ctx)
}


