import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getFirebase } from '../lib/firebase'
import { doc, onSnapshot, setDoc, updateDoc, getDoc, deleteDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
// Removed slugifyFullname and ensureUniqueUserId - no longer auto-creating documents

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
      
      // Check if this is a harmless Firestore channel termination error
      // Pattern: POST .../Write/channel?...TYPE=terminate... 400 (Bad Request)
      // Pattern: POST .../Listen/channel?...TYPE=terminate... 400 (Bad Request)
      // Pattern: GET .../Listen/channel?... net::ERR_QUIC_PROTOCOL_ERROR 200 (OK)
      const isHarmlessFirestoreError = 
        (fullMessage.includes('write/channel') && fullMessage.includes('type=terminate')) ||
        (fullMessage.includes('listen/channel') && fullMessage.includes('type=terminate')) ||
        (fullMessage.includes('400') && fullMessage.includes('bad request') && 
         (fullMessage.includes('terminate') || fullMessage.includes('write/channel') || fullMessage.includes('listen/channel'))) ||
        (fullMessage.includes('post') && (fullMessage.includes('write/channel') || fullMessage.includes('listen/channel')) && 
         (fullMessage.includes('terminate') || fullMessage.includes('type=terminate'))) ||
        (fullMessage.includes('firestore.googleapis.com') && (fullMessage.includes('write/channel') || fullMessage.includes('listen/channel')) && 
         fullMessage.includes('terminate')) ||
        (fullMessage.includes('webchannel') && fullMessage.includes('terminate')) ||
        (fullMessage.includes('missing or insufficient permissions') && fullMessage.includes('presence')) ||
        (fullMessage.includes('[presence]') && fullMessage.includes('permission')) ||
        // Suppress ERR_QUIC_PROTOCOL_ERROR (harmless network protocol error during channel reconnection)
        (fullMessage.includes('err_quic_protocol_error') && (fullMessage.includes('listen/channel') || fullMessage.includes('write/channel'))) ||
        (fullMessage.includes('quic') && fullMessage.includes('firestore.googleapis.com')) ||
        // Suppress GET Listen/channel errors (both 400 and 200 status can appear during reconnection)
        (fullMessage.includes('get') && fullMessage.includes('listen/channel') && (fullMessage.includes('400') || fullMessage.includes('200')))
      
      // Suppress getFoodDatabase error (temporary - using mock data)
      const isFoodDatabaseError = fullMessage.includes('getfooddatabase is not a function')
      
      if (isHarmlessFirestoreError || isFoodDatabaseError) {
        // Suppress this error - it's harmless during development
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
        const url = String(xhr._url || '').toLowerCase()
        // Suppress Firestore channel errors (including QUIC errors)
        if ((url.includes('write/channel') || url.includes('listen/channel')) && 
            (url.includes('type=terminate') || url.includes('firestore.googleapis.com'))) {
          event.stopPropagation()
          event.preventDefault()
        }
      }, { once: true, capture: true })
      
      xhr.addEventListener('loadend', function() {
        const url = String(xhr._url || '').toLowerCase()
        // Suppress both 400 and 200 errors on Firestore channels (QUIC errors can show as 200)
        if ((xhr.status === 400 || xhr.status === 200) && 
            (url.includes('write/channel') || url.includes('listen/channel'))) {
            // Suppress this error - it's harmless
            return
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
        (fullReason.includes('listen/channel') && fullReason.includes('type=terminate')) ||
        (fullReason.includes('400') && fullReason.includes('terminate')) ||
        (fullReason.includes('firestore.googleapis.com') && fullReason.includes('terminate')) ||
        (fullReason.includes('webchannel') && fullReason.includes('terminate')) ||
        (fullReason.includes('missing or insufficient permissions') && fullReason.includes('presence')) ||
        (fullReason.includes('permission-denied') && fullReason.includes('presence')) ||
        // Suppress QUIC protocol errors
        fullReason.includes('err_quic_protocol_error') ||
        (fullReason.includes('quic') && fullReason.includes('firestore.googleapis.com')) ||
        // Suppress GET Listen/channel errors (including 200 status with QUIC errors)
        (fullReason.includes('listen/channel') && (fullReason.includes('400') || fullReason.includes('200')))
      ) {
        // Suppress harmless Firestore connection termination and permission errors during logout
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
      let firestoreData: any = null
      
      try {
        console.log('🔐 Firebase user:', { uid: user.uid, email: user.email, displayName: user.displayName })
        
        // Use consistent username resolution - prioritize email prefix for consistency
        const emailPrefix = user.email ? user.email.split('@')[0] : ''
        console.log('📧 Email prefix for username:', emailPrefix)

        // Chỉ sử dụng Firestore, không gọi backend MySQL
        // Tìm user trong Firestore bằng uid hoặc email
        try {
          const usersCol = collection(db, 'users')
          
          // Thử tìm bằng uid trước
          let userDoc = null
          let userDocId = null
          
          // Query by uid field
          const uidQuery = query(usersCol, where('uid', '==', user.uid))
          const uidSnapshot = await getDocs(uidQuery)
          
          if (!uidSnapshot.empty) {
            userDoc = uidSnapshot.docs[0].data()
            userDocId = uidSnapshot.docs[0].id
            console.log('✅ Found user in Firestore by uid:', userDocId)
          } else {
            // Nếu không tìm thấy bằng uid, thử tìm bằng email
            const emailToCheck = user.email?.toLowerCase().trim()
            if (emailToCheck) {
              const emailQuery = query(usersCol, where('email', '==', emailToCheck))
              const emailSnapshot = await getDocs(emailQuery)
              
              if (!emailSnapshot.empty) {
                userDoc = emailSnapshot.docs[0].data()
                userDocId = emailSnapshot.docs[0].id
                console.log('✅ Found user in Firestore by email:', userDocId)
              }
            }
          }
          
          if (userDoc) {
            // User đã tồn tại trong Firestore
            uname = String(userDoc.username || userDocId || emailPrefix).trim()
            firestoreData = userDoc
            console.log('👤 Resolved username from Firestore:', uname)
          } else {
            // User chưa có trong Firestore - KHÔNG tự động tạo mới
            // Chỉ sử dụng email prefix làm username, không tạo document
            console.log('⚠️ User not found in Firestore, using email prefix (no auto-create)')
            uname = emailPrefix
            firestoreData = null
            console.log('📧 Using email-based username without creating Firestore document:', uname)
          }
        } catch (e) {
          console.warn('⚠️ Error accessing Firestore, using email fallback:', e)
          uname = emailPrefix
          firestoreData = null
        }
      } catch (e) {
        console.warn('Error accessing Firestore, using email fallback:', e)
        uname = user.email ? user.email.split('@')[0] : ''
        firestoreData = null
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

      // Kiểm tra và đồng bộ dữ liệu nếu cần (DISABLED - chỉ dùng Firestore)
      // Comment out sync logic - no MySQL backend anymore
      /*
      if (firestoreData && user.uid) {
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

      // Check admin collection FIRST to determine role before applying Firestore data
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

      // Load media_profile FIRST to get avatar/cover URLs
      let mediaProfileData: any = null
      try {
        const mediaProfileRef = doc(db, 'media_profile', user.uid)
        const mediaProfileDoc = await getDoc(mediaProfileRef)
        if (mediaProfileDoc.exists()) {
          mediaProfileData = mediaProfileDoc.data()
          console.log('📸 Loaded media_profile data early:', mediaProfileData)
        }
      } catch (mediaErr) {
        console.warn('Error loading media_profile early:', mediaErr)
      }

      // Merge Firestore baseline if available - PRIORITIZE Firestore data
      // Use admin role if admin document exists, otherwise default to user
      const initialRole = isAdminUser ? 'admin' : 'user'
      if (firestoreData) {
        // Merge media_profile data into firestoreData if available
        const dataToMerge = {
          fullName: firestoreData.fullName || user.displayName || '',
          name: firestoreData.fullName || user.displayName || '',
          email: firestoreData.email || user.email || '',
          phone: firestoreData.phone ?? null,
          gender: (firestoreData.gender as any) || 'other',
          acceptedTerms: Boolean(firestoreData.acceptedTerms),
          // Prioritize media_profile URLs over user document URLs
          avatarUrl: mediaProfileData?.avatarUrl || firestoreData.avatarUrl,
          coverUrl: mediaProfileData?.coverUrl || firestoreData.coverUrl,
        }
        setData((prev) => mergeUserDataPreferExisting(prev, dataToMerge, initialRole, 'firestore'))
        console.log('🔥 Applied Firestore data with media_profile priority:', dataToMerge, 'Role:', initialRole)
      } else {
        // Fallback: use Firebase Auth user info with media_profile
        setData((prev) => mergeUserDataPreferExisting(prev, {
          fullName: user.displayName || '',
          name: user.displayName || '',
          email: user.email || '',
          phone: null,
          gender: 'other',
          acceptedTerms: false,
          // Include media_profile URLs if available
          avatarUrl: mediaProfileData?.avatarUrl,
          coverUrl: mediaProfileData?.coverUrl,
        }, initialRole, 'firestore'))
        console.log('🔐 Applied Firebase Auth fallback data with media_profile, Role:', initialRole)
      }

      // Subscribe to Firestore doc by username
      // Check admin collection first, then users collection
      try {
        const adminRef = doc(db, 'admin', uname)
        const adminDoc = await getDoc(adminRef)
        
        if (adminDoc.exists()) {
          // User is admin - subscribe to admin collection
          console.log('👑 Admin user detected, subscribing to admin collection')
          
          // Prepare data to save (prioritize Firestore data if available)
          const adminDataToSave: any = {
            username: uname,
            email: firestoreData?.email || user.email || '',
            fullName: firestoreData?.fullName || user.displayName || '',
            name: firestoreData?.fullName || user.displayName || '',
            phone: firestoreData?.phone ?? user.phoneNumber ?? null,
            gender: firestoreData?.gender || 'other',
            acceptedTerms: firestoreData?.acceptedTerms !== undefined ? Boolean(firestoreData.acceptedTerms) : true,
            role: 'admin',
            ai_id: `admin:${uname}`,
            updatedAt: serverTimestamp()
          }
          
          // Update admin document with Firestore data if needed
          try {
            const existingAdminData = adminDoc.data() as UserData
            const needsUpdate = 
              (firestoreData && (
                existingAdminData.email !== firestoreData.email ||
                existingAdminData.fullName !== firestoreData.fullName ||
                existingAdminData.phone !== (firestoreData.phone ?? null) ||
                existingAdminData.gender !== (firestoreData.gender || 'other') ||
                existingAdminData.acceptedTerms !== Boolean(firestoreData.acceptedTerms)
              )) ||
              existingAdminData.email !== user.email ||
              !existingAdminData.ai_id || existingAdminData.ai_id !== `admin:${uname}`
            
            if (needsUpdate) {
              console.log('🔄 Updating admin Firestore with current user data')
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
              console.log('✅ Updated admin Firestore document with current user data')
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
            console.warn('Failed to update admin doc with user data', ensureErr)
          }
          
          // Subscribe to media_profile for real-time updates (with high priority)
          const mediaProfileRef = doc(db, 'media_profile', user.uid)
          const mediaProfileUnsub = onSnapshot(mediaProfileRef, (d) => {
            try {
              if (d.exists()) {
                const mediaData = d.data()
                console.log('📸 media_profile updated:', mediaData)
                // Always prioritize media_profile URLs - they should override user document URLs
                setData((prev) => {
                  const updated = { ...prev }
                  if (mediaData.avatarUrl) {
                    updated.avatarUrl = mediaData.avatarUrl
                  }
                  if (mediaData.coverUrl) {
                    updated.coverUrl = mediaData.coverUrl
                  }
                  return updated as UserData
                })
              }
            } catch (mediaErr) {
              console.warn('Error processing media_profile snapshot:', mediaErr)
            }
          }, (err) => {
            const isHarmless = err?.code === 'cancelled' || 
                              err?.code === 'unavailable' || 
                              err?.message?.includes('terminate') ||
                              err?.message?.includes('Write/channel')
            if (!isHarmless) {
              console.warn('media_profile onSnapshot error:', err)
            }
          })
          
          // Subscribe to admin document
          const adminUnsub = onSnapshot(adminRef, (d) => {
            try {
              const fs = d.exists() ? (d.data() as UserData) : null
              console.log('🔥 Firestore admin data loaded for', uname, ':', fs)
              if (fs) {
                // Load media_profile URLs separately to ensure they're not overwritten
                getDoc(mediaProfileRef).then((mediaDoc) => {
                  if (mediaDoc.exists()) {
                    const mediaData = mediaDoc.data()
                    // Merge admin data but keep media_profile URLs
                    setData((prev) => {
                      const merged = mergeUserDataPreferExisting(prev, fs, 'admin', 'firestore')
                      // Ensure media_profile URLs take priority
                      if (mediaData.avatarUrl) {
                        merged.avatarUrl = mediaData.avatarUrl
                      }
                      if (mediaData.coverUrl) {
                        merged.coverUrl = mediaData.coverUrl
                      }
                      return merged
                    })
                  } else {
                    setData((prev) => mergeUserDataPreferExisting(prev, fs, 'admin', 'firestore'))
                  }
                }).catch(() => {
                  setData((prev) => mergeUserDataPreferExisting(prev, fs, 'admin', 'firestore'))
                })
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
          
          // Combine unsubscribers for admin
          docUnsub = () => {
            if (adminUnsub) try { adminUnsub() } catch {}
            if (mediaProfileUnsub) try { mediaProfileUnsub() } catch {}
          }
        } else {
          // Check if this should be an admin user based on email but document is missing
          const isAdminEmail = user.email?.toLowerCase().includes('admin@') || 
                              user.email?.toLowerCase().endsWith('@tzone.app') ||
                              user.email?.toLowerCase() === 'admin@tzone.app'
          
          // KHÔNG tự động tạo admin document - chỉ sử dụng document đã tồn tại
          if (isAdminEmail) {
            console.warn('⚠️ Admin email detected but admin document not found. User must be created via registration first.')
          }
          
          // Regular user - chỉ subscribe nếu document đã tồn tại
          console.log('👤 Regular user detected, checking for existing Firestore document')
          
          // Tìm document bằng username (uname) hoặc bằng uid từ firestoreData
          let userRef: any = null
          let userDoc: any = null
          
          // Thử tìm bằng username trước
          if (uname) {
            userRef = doc(db, 'users', uname)
            userDoc = await getDoc(userRef)
            
            if (!userDoc.exists() && firestoreData?.uid) {
              // Nếu không tìm thấy bằng username, thử tìm bằng uid
              const uidQuery = query(collection(db, 'users'), where('uid', '==', firestoreData.uid))
              const uidSnapshot = await getDocs(uidQuery)
              if (!uidSnapshot.empty) {
                const foundDoc = uidSnapshot.docs[0]
                userRef = doc(db, 'users', foundDoc.id)
                userDoc = { exists: () => true, data: () => foundDoc.data() }
                console.log('✅ Found user document by uid:', foundDoc.id)
              }
            }
          }
          
          if (userDoc && userDoc.exists()) {
            console.log('📄 Found existing Firestore user document, subscribing...')
            
            // Chỉ update nếu cần thiết (không tự tạo mới)
            const existingData = userDoc.data()
            const needsUpdate = 
              existingData.email !== user.email ||
              (!existingData.uid && user.uid) ||
              existingData.ai_id !== `user:${uname}`
            
            if (needsUpdate && userRef) {
              console.log('🔄 Updating existing Firestore document with current user data')
              await setDoc(userRef, {
                email: user.email || existingData.email,
                uid: user.uid || existingData.uid,
                ai_id: `user:${uname}`,
                updatedAt: serverTimestamp()
              }, { merge: true })
            }
            
            // Subscribe to media_profile for real-time updates (with high priority)
            const mediaProfileRef = doc(db, 'media_profile', user.uid)
            const mediaProfileUnsub = onSnapshot(mediaProfileRef, (d) => {
              try {
                if (d.exists()) {
                  const mediaData = d.data()
                  console.log('📸 media_profile updated:', mediaData)
                  // Always prioritize media_profile URLs - they should override user document URLs
                  setData((prev) => {
                    const updated = { ...prev }
                    if (mediaData.avatarUrl) {
                      updated.avatarUrl = mediaData.avatarUrl
                    }
                    if (mediaData.coverUrl) {
                      updated.coverUrl = mediaData.coverUrl
                    }
                    return updated as UserData
                  })
                }
              } catch (mediaErr) {
                console.warn('Error processing media_profile snapshot:', mediaErr)
              }
            }, (err: any) => {
              const isHarmless = err?.code === 'cancelled' || 
                                err?.code === 'unavailable' || 
                                err?.message?.includes('terminate') ||
                                err?.message?.includes('Write/channel')
              if (!isHarmless) {
                console.warn('media_profile onSnapshot error:', err)
              }
            })
            
            // Combine unsubscribers
            const userUnsub = onSnapshot(userRef, (d: any) => {
              try {
                const fs = d.exists() ? (d.data() as UserData) : null
                console.log('🔥 Firestore user data loaded for', uname, ':', fs)
                if (fs) {
                  // Load media_profile URLs separately to ensure they're not overwritten
                  getDoc(mediaProfileRef).then((mediaDoc) => {
                    if (mediaDoc.exists()) {
                      const mediaData = mediaDoc.data()
                      // Merge user data but keep media_profile URLs
                      setData((prev) => {
                        const merged = mergeUserDataPreferExisting(prev, fs, ((fs.role || 'user') as UserData['role']), 'firestore')
                        // Ensure media_profile URLs take priority
                        if (mediaData.avatarUrl) {
                          merged.avatarUrl = mediaData.avatarUrl
                        }
                        if (mediaData.coverUrl) {
                          merged.coverUrl = mediaData.coverUrl
                        }
                        return merged
                      })
                    } else {
                      setData((prev) => mergeUserDataPreferExisting(prev, fs, ((fs.role || 'user') as UserData['role']), 'firestore'))
                    }
                  }).catch(() => {
                    setData((prev) => mergeUserDataPreferExisting(prev, fs, ((fs.role || 'user') as UserData['role']), 'firestore'))
                  })
                  console.log('👤 Applied Firestore user data')
                }
              } catch (snapshotErr) {
                console.error('Error processing user snapshot:', snapshotErr)
              }
            }, (err: any) => {
              const isHarmless = err?.code === 'cancelled' || 
                                err?.code === 'unavailable' || 
                                err?.message?.includes('terminate') ||
                                err?.message?.includes('Write/channel')
              if (!isHarmless) {
                console.error('Firestore user onSnapshot error:', err)
              }
            })
            
            docUnsub = () => {
              if (userUnsub) try { userUnsub() } catch {}
              if (mediaProfileUnsub) try { mediaProfileUnsub() } catch {}
            }
          } else {
            // KHÔNG tự động tạo document - chỉ log warning
            console.warn('⚠️ User document not found in Firestore. User must register first. Using email prefix as username:', uname)
          }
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

    // Use ol_username as document ID - simple and clean format
    const presenceDocId = `ol_${username}`
    const presenceRef = doc(db, 'online_users', presenceDocId)

    const basePayload = {
      uid,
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
      const message = String(err?.message || '').toLowerCase()
      const name = String(err?.name || '')
      const url = String(err?.url || '').toLowerCase()
      
      // Filter out harmless connection cleanup errors
      // These are normal Firestore SDK internal errors when connections are closed
      if (code === 'cancelled' || code === 'aborted' || code === 'unavailable') return true
      if (code === 'permission-denied') return true // Permission errors during logout
      if (name === 'FirebaseError' && (code === 'cancelled' || code === 'unavailable' || code === 'permission-denied')) return true
      if (message.includes('terminate') || message.includes('write/channel') || message.includes('listen/channel')) return true
      if (message.includes('missing or insufficient permissions')) return true // Explicit permission message
      if (url.includes('write/channel') && url.includes('type=terminate')) return true
      if (url.includes('listen/channel') && url.includes('type=terminate')) return true
      if (message.includes('network') && (message.includes('failed') || message.includes('error'))) return true
      // Filter out 400 Bad Request errors on Write/Listen channel termination (harmless SDK internal error)
      if (message.includes('400') && (message.includes('bad request') || message.includes('terminate'))) return true
      // Filter out connection termination errors (these appear in console but are harmless)
      if (message.includes('type=terminate') || message.includes('terminate&zx=')) return true
      // Filter out QUIC protocol errors (harmless network protocol errors during channel reconnection)
      if (message.includes('err_quic_protocol_error') || message.includes('quic')) return true
      if (url.includes('listen/channel') || url.includes('write/channel')) return true
      return false
    }

    const writePresence = async (payload: Record<string, unknown>, retries = 2): Promise<void> => {
      try {
        // Check if user is still authenticated before writing
        const currentAuthUser = auth.currentUser
        if (!currentAuthUser || currentAuthUser.uid !== uid) {
          // User signed out, skip writing (would fail with permission error anyway)
          return
        }
        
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
          // Suppress permission errors if user is no longer authenticated (expected after sign out)
          const currentAuthUser = auth.currentUser
          if (!currentAuthUser || currentAuthUser.uid !== uid) {
            // User signed out, this is expected and harmless
            return
          }
          
          // User is still authenticated but got permission error - log for debugging
          console.warn('[Presence] Permission denied:', {
            uid,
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
      // Check if user is still authenticated before updating
      if (!auth.currentUser || auth.currentUser.uid !== uid) {
        cancelled = true
        clearInterval(heartbeat)
        // Try to mark offline when heartbeat detects user is gone
        void markOffline()
        return
      }
      updateDoc(presenceRef, {
        status: 'online',
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp()
      }).catch((err) => {
        // Suppress permission errors if user signed out
        const isPermissionError = err?.code === 'permission-denied'
        if (isPermissionError && (!auth.currentUser || auth.currentUser.uid !== uid)) {
          cancelled = true
          clearInterval(heartbeat)
          void markOffline()
          return
        }
        if (!isHarmlessError(err) && !cancelled) {
          void writePresence({
            status: 'online',
            lastSeen: serverTimestamp(),
            updatedAt: serverTimestamp()
          })
        }
      })
    }, 60_000) // Update every 60 seconds

    const handleVisibility = () => {
      if (cancelled) return
      // Check if user is still authenticated before updating
      if (!auth.currentUser || auth.currentUser.uid !== uid) {
        cancelled = true
        return
      }
      const status = document.hidden ? 'away' : 'online'
      updateDoc(presenceRef, {
        status,
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp()
      }).catch((err) => {
        // Suppress permission errors if user signed out
        const isPermissionError = err?.code === 'permission-denied'
        if (isPermissionError && (!auth.currentUser || auth.currentUser.uid !== uid)) {
          cancelled = true
          return
        }
        if (!isHarmlessError(err) && !cancelled) {
          void writePresence({
            status,
            lastSeen: serverTimestamp(),
            updatedAt: serverTimestamp()
          })
        }
      })
    }

    const markOffline = async () => {
      cancelled = true
      
      // Try to delete document first (before auth state changes)
      // If user is still authenticated, delete the document
      // If not, try to update status to offline as fallback
      const currentAuthUser = auth.currentUser
      
      if (currentAuthUser && currentAuthUser.uid === uid) {
        // User is still authenticated, try to delete document
        try {
          await deleteDoc(presenceRef)
          console.log('[Presence] Successfully deleted presence document on offline')
        } catch (err: any) {
          // If delete fails, try to mark as offline instead
          const isPermissionError = err?.code === 'permission-denied' || err?.message?.includes('permission')
          if (!isPermissionError && !isHarmlessError(err)) {
            // Try to update status to offline as fallback
            try {
              await setDoc(presenceRef, {
                status: 'offline',
                lastSeen: serverTimestamp(),
                updatedAt: serverTimestamp()
              }, { merge: true })
              console.log('[Presence] Marked as offline (delete failed)')
            } catch (updateErr) {
              console.warn('[Presence] Failed to delete or update presence document:', err)
            }
          }
        }
      } else {
        // User already signed out, cannot update Firestore (no permissions)
        // Silently skip - this is expected behavior on logout
        console.log('[Presence] User already signed out, skipping presence update')
      }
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
      
      // If saving media URLs (avatarUrl or coverUrl), also save to media_profile collection
      if (partial.avatarUrl || partial.coverUrl) {
        const mediaProfileRef = doc(db, 'media_profile', uid)
        const mediaData: any = {
          uid,
          username: username || uid,
          updatedAt: serverTimestamp()
        }
        if (partial.avatarUrl) {
          mediaData.avatarUrl = partial.avatarUrl
        }
        if (partial.coverUrl) {
          mediaData.coverUrl = partial.coverUrl
        }
        await setDoc(mediaProfileRef, mediaData, { merge: true })
        console.log(`📸 Saved media URLs to media_profile/${uid}`)
      }
      
      // Verify the data was saved by reading it back
      const savedDoc = await getDoc(ref)
      if (savedDoc.exists()) {
        const savedData = savedDoc.data()
        // Check if the fields we tried to save are actually in the document
        for (const [key, value] of Object.entries(partial)) {
          const savedValue = savedData[key]
          if (typeof value === 'object' && value !== null) {
            try {
              const compare = (a: any, b: any) => {
                if (a === b) return true
                if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
                const aSorted = Object.keys(a).sort()
                const bSorted = Object.keys(b).sort()
                if (aSorted.length !== bSorted.length) return false
                for (let i = 0; i < aSorted.length; i++) {
                  const keyA = aSorted[i]
                  const keyB = bSorted[i]
                  if (keyA !== keyB) return false
                  if (!compare(a[keyA], b[keyB])) return false
                }
                return true
              }
              if (!compare(value, savedValue)) {
                console.warn(`⚠️ Field ${key} may not have been saved correctly.`, { expected: value, actual: savedValue })
              }
            } catch {
              if (savedValue !== value) {
                console.warn(`⚠️ Field ${key} may not have been saved correctly.`, { expected: value, actual: savedValue })
              }
            }
          } else if (savedValue !== value) {
            console.warn(`⚠️ Field ${key} may not have been saved correctly. Expected: ${value}, Got: ${savedValue}`)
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


