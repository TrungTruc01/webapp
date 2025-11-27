import { useState, useEffect, useCallback } from 'react'
import { toast } from '../../../utils/toast'
import { useUserData } from '../../../services/userData'
import { getFirebase } from '../../../lib/firebase'
import { collection, getDocs, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { getFCMTokens, sendPushNotification } from '../../../services/messagingService'

type Notification = {
  id: string
  docId?: string
  source?: 'api' | 'firestore' | 'mock'
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'announcement' | 'update'
  target: 'all' | 'active' | 'inactive' | 'specific'
  targetUsers?: string[]
  link?: string
  icon: string
  sentAt: Date
  sentBy: string
  readCount: number
  totalSent: number
}

const typeLabels = {
  info: '💡 Thông tin',
  success: '✅ Thành công',
  warning: '⚠️ Cảnh báo',
  announcement: '📢 Thông báo',
  update: '🔔 Cập nhật'
}

const typeColors = {
  info: 'from-blue-500/20 to-cyan-500/20',
  success: 'from-green-500/20 to-emerald-500/20',
  warning: 'from-yellow-500/20 to-orange-500/20',
  announcement: 'from-purple-500/20 to-pink-500/20',
  update: 'from-indigo-500/20 to-blue-500/20'
}

const env = (import.meta as any)?.env ?? {}
const resolveDefaultApiBase = () => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:5175'
    }
    // On hosting, return empty to force using VITE_API_BASE env var
    return ''
  }
  return ''
}
const API_BASE_URL = env?.VITE_API_BASE || resolveDefaultApiBase()
const ENABLE_ADMIN_API = String(env?.VITE_ENABLE_ADMIN_API ?? 'false').toLowerCase() === 'true'

// Helper to check if API is available
const isApiAvailable = async (): Promise<boolean> => {
  if (!API_BASE_URL || !ENABLE_ADMIN_API) return false
  try {
    const { auth } = getFirebase()
    const token = await auth.currentUser?.getIdToken()
    // Use existing endpoint to check API availability
    const response = await fetch(`${API_BASE_URL}/api/admin-dashboard/overview`, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      mode: 'cors',
      signal: AbortSignal.timeout(3000) // 3 second timeout
    })
    // 200, 401 = API is available (401 means auth issue, but API works)
    // 500, 502, 503, 504 = Server error, API might be down or having issues
    // Other errors = Network/connection issues
    if (response.ok || response.status === 401) {
      return true
    }
    if (response.status >= 500) {
      console.warn(`[Notifications] API returned ${response.status}, server may be having issues`)
      return false
    }
    return false
  } catch (error) {
    console.warn('[Notifications] API health check failed:', error)
    return false
  }
}
const FALLBACK_INAPP_CHUNK_SIZE = 20

const normalizeTargetUsers = (targetUsers?: string[]) =>
  Array.isArray(targetUsers) ? targetUsers.filter((id) => typeof id === 'string' && id.trim().length > 0) : []

const resolveRecipientUserIds = async (
  target: Notification['target'],
  targetUsers?: string[]
): Promise<string[]> => {
  if (target === 'specific') {
    const uniqueSpecific = Array.from(new Set(normalizeTargetUsers(targetUsers)))
    if (uniqueSpecific.length > 0) {
      return uniqueSpecific
    }
  }

  try {
    const usersSnap = await getDocs(collection(db, 'users'))
    console.log(`[Notifications] Found ${usersSnap.docs.length} total users in collection`)
    let recipients = usersSnap.docs
      .map((doc) => {
        const data = doc.data() as { role?: string; uid?: string; email?: string }
        const role = String(data?.role || 'user').toLowerCase()
        if (role === 'admin') {
          console.log(`[Notifications] Skipping admin user: docId=${doc.id}, uid=${data?.uid || 'N/A'}, email=${data?.email || 'N/A'}`)
          return null
        }
        
        // CRITICAL: Always use Firebase Auth UID (data.uid), not document ID
        // Document ID might be username, but notifications query uses user.uid (Firebase Auth UID)
        const uid = typeof data?.uid === 'string' && data.uid.trim().length > 0 
          ? data.uid.trim() 
          : null // Don't fallback to doc.id - it might be username, not UID
        
        if (!uid) {
          console.warn(`[Notifications] User docId=${doc.id}, email=${data?.email || 'N/A'} has no uid field, skipping`)
          return null
        }
        
        return uid
      })
      .filter((uid): uid is string => !!uid && uid.trim().length > 0)

    console.log(`[Notifications] Filtered to ${recipients.length} non-admin users with valid UID`)
    if (recipients.length > 0) {
      console.log(`[Notifications] Sample recipient UIDs:`, recipients.slice(0, 3))
      console.log(`[Notifications] All recipient UIDs:`, recipients)
    } else {
      console.warn(`[Notifications] ⚠️ No recipients found! This might mean:`)
      console.warn(`[Notifications] 1. No users in collection, or`)
      console.warn(`[Notifications] 2. All users are admins, or`)
      console.warn(`[Notifications] 3. Users don't have 'uid' field`)
    }

    if (target === 'active' || target === 'inactive') {
      try {
        const onlineSnap = await getDocs(collection(db, 'online_users'))
        const onlineSet = new Set(
          onlineSnap.docs
            .map((doc) => {
              const data = doc.data() as { uid?: string }
              return typeof data?.uid === 'string' ? data.uid.trim() : null
            })
            .filter((uid): uid is string => !!uid && uid.length > 0)
        )
        console.log(`[Notifications] Found ${onlineSet.size} online users`)
        recipients =
          target === 'active'
            ? recipients.filter((id) => onlineSet.has(id))
            : recipients.filter((id) => !onlineSet.has(id))
        console.log(`[Notifications] After ${target} filter: ${recipients.length} recipients`)
      } catch (onlineError) {
        console.warn('[Notifications] Unable to load online_users for targeting:', onlineError)
      }
    }

    console.log(`[Notifications] Final recipient count: ${recipients.length}`)
    if (recipients.length > 0) {
      console.log(`[Notifications] Recipient UIDs:`, recipients)
    } else {
      console.warn(`[Notifications] ⚠️ No recipients found! This might mean:`)
      console.warn(`  - No users in 'users' collection`)
      console.warn(`  - All users are admins`)
      console.warn(`  - Users don't have 'uid' field set`)
      console.warn(`  - Target filter excluded all users`)
    }
    return recipients
  } catch (error) {
    console.error('[Notifications] Error resolving recipient user IDs:', error)
    return []
  }
}

const fanoutInAppNotifications = async (
  userIds: string[],
  payload: {
    title: string
    message: string
    type: Notification['type']
    target: Notification['target']
    icon?: string
    link?: string
  }
) => {
  if (userIds.length === 0) {
    console.log('[Notifications] No resolved user IDs for in-app notifications, skipping')
    return
  }

  console.log(`[Notifications] Starting fanout for ${userIds.length} users`)
  const notificationsRef = collection(db, 'notifications')
  const chunks: Promise<unknown>[] = []
  let successCount = 0
  let errorCount = 0

  for (let i = 0; i < userIds.length; i += FALLBACK_INAPP_CHUNK_SIZE) {
    const slice = userIds.slice(i, i + FALLBACK_INAPP_CHUNK_SIZE)
    chunks.push(
      Promise.allSettled(
        slice.map((userId) => {
          const notificationData = {
            userId,
            type: 'system',
            title: payload.title,
            body: payload.message,
            priority: payload.type === 'warning' ? 'high' : 'normal',
            read: false,
            source: 'admin_dashboard',
            target: payload.target,
            icon: payload.icon || '🔔',
            link: payload.link || '/',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }
          console.log(`[Notifications] Creating notification for userId: ${userId}`, notificationData)
          return addDoc(notificationsRef, notificationData)
        })
      ).then((results) => {
        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            successCount++
            console.log(`[Notifications] ✅ Created notification for user ${slice[index]}, docId: ${result.value.id}`)
          } else {
            errorCount++
            console.error(`[Notifications] ❌ Failed to create notification for user ${slice[index]}:`, result.reason)
          }
        })
      })
    )
  }

  await Promise.all(chunks)
  console.log(`[Notifications] Fanout completed: ${successCount} succeeded, ${errorCount} failed out of ${userIds.length} total`)
  
  if (errorCount > 0) {
    throw new Error(`Failed to create ${errorCount} out of ${userIds.length} notifications`)
  }
}

export default function Notifications() {
  const { uid, loading: authLoading } = useUserData()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState<{
    title: string
    message: string
    type: Notification['type']
    target: Notification['target']
    link: string
    icon: string
    targetUsers?: string[]
  }>({
    title: '',
    message: '',
    type: 'info',
    target: 'all',
    link: '',
    icon: '🔔'
  })

  const loadNotifications = useCallback(async () => {
    if (!uid) return

    try {
      setLoading(true)
      // Try backend API first (MySQL primary for notifications)
      try {
        let response: Response | undefined
        if (API_BASE_URL && ENABLE_ADMIN_API) {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          response = await fetch(`${API_BASE_URL}/api/admin-dashboard/notifications`, {
            method: 'GET',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          })
        } else if (!ENABLE_ADMIN_API) {
          console.log('[Notifications] Admin API disabled via env flag, skipping API fetch')
        } else {
          console.log('[Notifications] No API base configured, skipping API fetch')
        }
        if (response && response.ok) {
          const data = await response.json()
          const apiNotifications = data.notifications || []
          console.log('[Notifications] Backend API returned', apiNotifications.length, 'items')

          if (Array.isArray(apiNotifications) && apiNotifications.length > 0) {
            const formatted: Notification[] = apiNotifications.map((n: any) => ({
              id: `api:${n.id ?? crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`,
              docId: String(n.id ?? ''),
              source: 'api',
              title: n.title || '',
              message: n.message || '',
              type: (n.type as Notification['type']) || 'info',
              target: (n.target as Notification['target']) || 'all',
              targetUsers: Array.isArray(n.targetUsers) ? n.targetUsers : undefined,
              link: n.link || undefined,
              icon: n.icon || '🔔',
              sentAt: n.sentAt ? new Date(n.sentAt) : new Date(),
              sentBy: n.sentBy || 'admin',
              readCount: typeof n.readCount === 'number' ? n.readCount : 0,
              totalSent: typeof n.totalSent === 'number' ? n.totalSent : 0,
            }))
            setNotifications(formatted.sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime()))
            setLoading(false)
            return
          }
          console.log('[Notifications] API empty, falling back to Firestore')
        }
      } catch (apiError) {
        console.log('Backend API not available, falling back to mock data', apiError)
      }

      // Fallback to Firebase admin_notifications collection
      const { auth } = getFirebase()
      if (!auth.currentUser || auth.currentUser.isAnonymous) {
        console.log('No authenticated admin user, returning empty notifications list')
        setNotifications([])
        setLoading(false)
        return
      }

      const toDate = (value: any): Date => {
        if (!value) return new Date()
        if (value instanceof Date) {
          return Number.isNaN(value.getTime()) ? new Date() : value
        }
        if (typeof value === 'number') {
          const date = new Date(value)
          return Number.isNaN(date.getTime()) ? new Date() : date
        }
        if (typeof value === 'string') {
          const parsed = new Date(value)
          return Number.isNaN(parsed.getTime()) ? new Date() : parsed
        }
        if (value?.toDate) {
          try {
            const date = value.toDate()
            return Number.isNaN(date.getTime()) ? new Date() : date
          } catch {
            return new Date()
          }
        }
        return new Date()
      }

      const collectionNames = ['admin_notifications', 'system_notifications', 'broadcasts']
      const allDocs: Array<{ id: string; data: any }> = []

      const isUserSpecificNotification = (payload: Record<string, any>): boolean => {
        const personalFlags = [
          payload?.userId,
          payload?.userID,
          payload?.uid,
          payload?.user_uid,
          payload?.ownerId,
          payload?.recipientId,
          payload?.recipient,
          payload?.targetUser,
          payload?.target_uid,
          payload?.profileId,
          payload?.personal,
          payload?.isPersonal,
          payload?.userPreferenceId
        ]
        if (personalFlags.some(value => value !== undefined && value !== null && value !== '')) {
          return true
        }

        if (Array.isArray(payload?.recipients) && payload.recipients.length === 1) {
          return true
        }

        if (typeof payload?.target === 'string' && payload.target.toLowerCase() === 'self') {
          return true
        }

        return false
      }

      for (const collName of collectionNames) {
        try {
          const notifSnap = await getDocs(collection(db, collName))
          notifSnap.docs.forEach(docSnap => {
            allDocs.push({ id: docSnap.id, data: docSnap.data() })
          })
          if (notifSnap.size > 0) {
            console.log(`[Notifications] Found ${notifSnap.size} documents in '${collName}'`)
          }
        } catch (err: any) {
          if (err?.code !== 'permission-denied') {
            console.warn(`[Notifications] Could not read collection '${collName}':`, err?.message || err)
          }
        }
      }

      if (allDocs.length === 0) {
        console.log('[Notifications] No notifications found in Firestore collections')
        setNotifications([])
        setLoading(false)
        return
      }

      const firestoreNotifications: Notification[] = allDocs
        .map(({ id, data }) => {
          try {
            if (isUserSpecificNotification(data)) {
              console.log(`[Notifications] Skipping user-specific notification ${id}`)
              return null
            }

            const notification: Notification = {
              id: `firestore:${id}`,
              docId: id,
              source: 'firestore' as const,
              title: String(data.title || data.subject || 'Thông báo'),
              message: String(data.message || data.body || data.text || ''),
              type: (data.type || data.kind || 'info') as Notification['type'],
              target: (data.target || data.segment || 'all') as Notification['target'],
              targetUsers: Array.isArray(data.targetUsers || data.recipients) ? (data.targetUsers || data.recipients) : undefined,
              link: data.link || data.url || undefined,
              icon: String(data.icon || '🔔'),
              sentAt: toDate(data.sentAt || data.createdAt || data.timestamp),
              sentBy: String(data.sentBy || data.createdBy || auth.currentUser?.email || 'admin'),
              readCount: typeof data.readCount === 'number' ? data.readCount : (typeof data.readCount === 'string' ? parseInt(data.readCount, 10) || 0 : 0),
              totalSent: typeof data.totalSent === 'number' ? data.totalSent : (typeof data.totalSent === 'string' ? parseInt(data.totalSent, 10) || 0 : 0),
            }
            return notification
          } catch (err) {
            console.warn(`[Notifications] Failed to normalize notification ${id}:`, err)
            return null
          }
        })
        .filter((n): n is Notification => n !== null && n.docId !== undefined)
        .sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime())

      console.log('[Notifications] Loaded', firestoreNotifications.length, 'notifications from Firestore')
      setNotifications(firestoreNotifications)
    } catch (error) {
      console.error('Error loading notifications:', error)
      toast.error('Không thể tải thông báo')
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadNotifications()
    }
  }, [authLoading, uid, loadNotifications])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!confirm(`Bạn có chắc muốn gửi thông báo đến ${formData.target === 'all' ? 'TẤT CẢ người dùng' : 'nhóm người dùng'}?`)) {
      return
    }

    try {
      let sentViaApi = false

      // Try API first if enabled and available
      if (API_BASE_URL && ENABLE_ADMIN_API) {
        try {
          const apiAvailable = await isApiAvailable()
          if (apiAvailable) {
            const { auth } = getFirebase()
            const token = await auth.currentUser?.getIdToken()
            const res = await fetch(`${API_BASE_URL}/api/admin-dashboard/notifications`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              mode: 'cors',
              body: JSON.stringify({
                title: formData.title,
                message: formData.message,
                type: formData.type,
                target: formData.target,
                link: formData.link,
                icon: formData.icon
              })
            })
            if (res.ok) {
              sentViaApi = true
              console.log('[Notifications] Sent via backend API')
            } else {
              console.warn('[Notifications] API returned error:', res.status, res.statusText)
            }
          } else {
            console.info('[Notifications] API not available, using Firestore fallback')
          }
        } catch (apiError) {
          console.warn('[Notifications] API notification send failed, falling back to Firestore', apiError)
        }
      } else {
        console.info('[Notifications] API disabled or not configured, using Firestore')
      }

      if (!sentViaApi) {
        const { auth } = getFirebase()
        if (!auth.currentUser || auth.currentUser.isAnonymous) {
          throw new Error('Bạn cần đăng nhập tài khoản admin để gửi thông báo')
        }
        const collectionRef = collection(db, 'admin_notifications')
        const notificationDoc = await addDoc(collectionRef, {
          title: formData.title,
          message: formData.message,
          type: formData.type,
          target: formData.target,
          link: formData.link || null,
          icon: formData.icon || '🔔',
          targetUsers: formData.target === 'specific' ? [] : null,
          sentAt: serverTimestamp(),
          sentBy: auth.currentUser.email || auth.currentUser.uid,
          readCount: 0,
          totalSent: 0,
          createdBy: auth.currentUser.email || auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })

        // Create in-app notifications for users
        console.log('[Notifications] Starting to create in-app notifications...')
        try {
          const recipients = await resolveRecipientUserIds(formData.target, formData.targetUsers)
          console.log(`[Notifications] Resolved ${recipients.length} recipient user IDs for target: ${formData.target}`)
          
          if (recipients.length === 0) {
            console.warn('[Notifications] ⚠️ No recipients found! This means users will NOT receive in-app notifications.')
            console.warn('[Notifications] Check if users collection has non-admin users and if targeting is correct.')
          } else {
            console.log(`[Notifications] Creating in-app notifications for ${recipients.length} users...`)
            try {
              await fanoutInAppNotifications(recipients, {
                title: formData.title,
                message: formData.message,
                type: formData.type,
                target: formData.target,
                icon: formData.icon,
                link: formData.link,
              })
              console.log(`[Notifications] ✅ Successfully created in-app notifications for ${recipients.length} users`)
            } catch (fanoutError) {
              console.error('[Notifications] ❌ Error in fanoutInAppNotifications:', fanoutError)
              throw fanoutError // Re-throw to be caught by outer catch
            }
          }
        } catch (inAppError) {
          console.error('[Notifications] ❌ Failed to create in-app notification feed entries:', inAppError)
          console.error('[Notifications] Stack trace:', inAppError instanceof Error ? inAppError.stack : 'No stack trace')
          // Don't fail the whole operation, but log the error clearly
        }

        // Send push notifications via FCM
        try {
          let tokens: string[] = []
          if (formData.target === 'all') {
            tokens = await getFCMTokens()
          } else if (formData.target === 'specific' && formData.targetUsers) {
            tokens = await getFCMTokens(formData.targetUsers)
          } else {
            // For 'active' or 'inactive', get all tokens (can be filtered later)
            tokens = await getFCMTokens()
          }

          if (tokens.length > 0) {
            await sendPushNotification(tokens, {
              title: formData.title,
              body: formData.message,
              icon: formData.icon || '🔔',
              link: formData.link || '/',
              data: {
                id: notificationDoc.id,
                type: formData.type,
              },
            })
            console.log(`[Notifications] Push notification sent to ${tokens.length} devices`)
          } else {
            console.log('[Notifications] No FCM tokens found, skipping push notification')
          }
        } catch (fcmError) {
          console.warn('[Notifications] Failed to send push notification:', fcmError)
          // Don't fail the whole operation if FCM fails
        }
      }

      toast.success('✅ Đã gửi thông báo thành công!')
      setShowModal(false)
      resetForm()
      loadNotifications()
    } catch (error) {
      console.error('Error sending notification:', error)
      toast.error('❌ Không thể gửi thông báo')
    }
  }

  const handleDelete = async (notification: Notification) => {
    if (!confirm('Bạn có chắc muốn xóa thông báo này?')) return
    
    try {
      let deletedViaApi = false

      if (API_BASE_URL && ENABLE_ADMIN_API && notification.source === 'api') {
        try {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          const res = await fetch(`${API_BASE_URL}/api/admin-dashboard/notifications/${notification.docId || notification.id}`, {
            method: 'DELETE',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            mode: 'cors'
          })
          if (res.ok) {
            deletedViaApi = true
          }
        } catch (apiError) {
          console.warn('API notification delete failed, falling back to Firestore', apiError)
        }
      }

      if (!deletedViaApi) {
        if (!notification.docId) {
          throw new Error('Không thể xác định thông báo để xóa')
        }
        await deleteDoc(doc(db, 'admin_notifications', notification.docId))
      }

      toast.success('✅ Đã xóa thông báo')
      loadNotifications()
    } catch (error) {
      console.error('Error deleting notification:', error)
      toast.error('❌ Không thể xóa thông báo')
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      message: '',
      type: 'info',
      target: 'all',
      link: '',
      icon: '🔔'
    })
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            🔔 Gửi Thông báo
          </h1>
          <p className="text-white/60 mt-1">
            Đã gửi: <span className="text-orange-400 font-semibold">{notifications.length}</span> thông báo
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true) }}
          className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg font-semibold text-white shadow-lg transition-all flex items-center gap-2"
        >
          <span className="text-xl">📨</span>
          Gửi thông báo mới
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {Object.entries(typeLabels).map(([type, label]) => (
          <div key={type} className={`bg-gradient-to-br ${typeColors[type as Notification['type']]} backdrop-blur-sm rounded-xl border border-white/10 p-4`}>
            <div className="text-center">
              <p className="text-white/60 text-xs">{label}</p>
              <p className="text-2xl font-bold text-white mt-1">
                {notifications.filter(n => n.type === type).length}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">📭</p>
          <p className="text-white/60">Chưa có thông báo nào được gửi</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map(notif => (
            <div
              key={notif.id}
              className={`bg-gradient-to-br ${typeColors[notif.type]} backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden hover:border-purple-500/30 transition-all`}
            >
              <div className="p-5">
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className="shrink-0 w-14 h-14 rounded-lg bg-white/10 flex items-center justify-center border border-white/20">
                    <span className="text-3xl">{notif.icon}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-lg text-white">{notif.title}</h3>
                          <span className="px-2 py-0.5 bg-white/10 rounded text-xs text-white/70">
                            {typeLabels[notif.type]}
                          </span>
                        </div>
                        <p className="text-white/80">{notif.message}</p>
                      </div>
                    </div>

                    {/* Stats & Actions */}
                    <div className="flex items-center justify-between gap-4 pt-2">
                      <div className="flex items-center gap-4 text-sm text-white/60">
                        <span>📅 {notif.sentAt.toLocaleString('vi-VN')}</span>
                        <span>👤 {notif.sentBy}</span>
                        <span>📊 {notif.readCount}/{notif.totalSent} đã đọc</span>
                        {notif.link && <span>🔗 Có link</span>}
                      </div>
                      <button
                        onClick={() => handleDelete(notif)}
                        className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg transition-colors text-sm"
                      >
                        🗑️ Xóa
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Send Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 max-w-2xl w-full">
            <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-b border-white/10 p-6">
              <h2 className="text-2xl font-bold text-white">📨 Gửi thông báo mới</h2>
            </div>

            <form onSubmit={handleSend} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Tiêu đề *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                  placeholder="VD: Cập nhật tính năng mới"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Nội dung *</label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({...formData, message: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50 resize-none"
                  placeholder="Nội dung thông báo chi tiết..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Loại thông báo *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                  >
                    {Object.entries(typeLabels).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Đối tượng *</label>
                  <select
                    value={formData.target}
                    onChange={(e) => setFormData({...formData, target: e.target.value as any})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                  >
                    <option value="all">👥 Tất cả người dùng</option>
                    <option value="active">✅ Người dùng hoạt động</option>
                    <option value="inactive">⏸️ Người dùng không hoạt động</option>
                    <option value="specific">🎯 Người dùng cụ thể</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Icon/Emoji *</label>
                  <input
                    type="text"
                    required
                    value={formData.icon}
                    onChange={(e) => setFormData({...formData, icon: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                    placeholder="🔔"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Link (tùy chọn)</label>
                  <input
                    type="url"
                    value={formData.link}
                    onChange={(e) => setFormData({...formData, link: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <span className="text-xl">⚠️</span>
                  <div className="text-sm text-yellow-300">
                    <strong>Lưu ý:</strong> Thông báo sẽ được gửi đến{' '}
                    <strong>
                      {formData.target === 'all' ? 'TẤT CẢ người dùng' :
                       formData.target === 'active' ? 'người dùng ĐANG HOẠT ĐỘNG' :
                       formData.target === 'inactive' ? 'người dùng KHÔNG HOẠT ĐỘNG' :
                       'người dùng CỤ THỂ'}
                    </strong>. Vui lòng kiểm tra kỹ trước khi gửi.
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm() }}
                  className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold text-white transition-colors"
                >
                  ❌ Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg font-semibold text-white shadow-lg transition-all"
                >
                  📨 Gửi ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

