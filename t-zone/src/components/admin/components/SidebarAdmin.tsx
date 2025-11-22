import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { collection, getDocs } from 'firebase/firestore'
import { getFirebase } from '../../../lib/firebase'

const MENU_SECTIONS = [
  {
    title: 'Tổng quan',
    items: [
      { label: 'Trang chủ', path: '/admin', icon: '🏠' },
      { label: 'Thống kê', path: '/admin/reports', icon: '📊' },
    ]
  },
  {
    title: 'Quản lý Nội dung',
    items: [
      { label: 'Người dùng', path: '/admin/users', icon: '👥' },
      { label: 'Bài tập', path: '/admin/exercises', icon: '🏋️' },
      { label: 'Hoạt động', path: '/admin/activities', icon: '🏃' },
      { label: 'Dinh dưỡng', path: '/admin/nutrition', icon: '🥗' },
      { label: 'Thiền', path: '/admin/meditation', icon: '🧘' },
    ]
  },
  {
    title: 'Tương tác',
    items: [
      { label: 'Thử thách', path: '/admin/challenges', icon: '🎯' },
      { label: 'Thành tích', path: '/admin/achievements', icon: '🏅' },
      { label: 'Xếp hạng', path: '/admin/ranking', icon: '🏆' },
    ]
  },
  {
    title: 'Hỗ trợ',
    items: [
      { label: 'Hướng dẫn', path: '/admin/guide', icon: '🧭' },
      { label: 'Thông báo', path: '/admin/notifications', icon: '🔔' },
      { label: 'Hỗ trợ', path: '/admin/support', icon: '💬' },
    ]
  },
  {
    title: 'Hệ thống',
    items: [
      { label: 'Cài đặt', path: '/admin/settings', icon: '⚙️' },
    ]
  }
]

export function SidebarAdmin() {
  const env = (import.meta as any)?.env ?? {}
  const API_BASE = env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
  const ENABLE_ADMIN_API = String(env?.VITE_ENABLE_ADMIN_API ?? 'false').toLowerCase() === 'true'

  const [quickStats, setQuickStats] = useState({
    newUsers: 0,
    activities: 0,
    online: 0
  })
  const [statsLoading, setStatsLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const toDate = (value: any): Date | null => {
      if (value === null || value === undefined) return null
      if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
      if (typeof value === 'number') {
        const date = new Date(value)
        return Number.isNaN(date.getTime()) ? null : date
      }
      if (typeof value === 'string') {
        const date = new Date(value)
        return Number.isNaN(date.getTime()) ? null : date
      }
      if (typeof value === 'object' && typeof value?.toDate === 'function') {
        try {
          const date = value.toDate()
          return Number.isNaN(date.getTime()) ? null : date
        } catch {
          return null
        }
      }
      return null
    }

    const loadStats = async () => {
      const { auth, db } = getFirebase()
      if (!auth.currentUser) {
        setStatsLoading(false)
        return
      }

      const now = new Date()
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const ONLINE_TIMEOUT_MS = 2 * 60 * 1000

      let newUsersTodayValue = 0
      let todayActivitiesValue = 0
      let usersSnapshot: Awaited<ReturnType<typeof getDocs>> | null = null
      const userRoleMap = new Map<string, { role: string; email?: string }>()

      const ensureUsersSnapshot = async () => {
        if (usersSnapshot) return usersSnapshot
        try {
          usersSnapshot = await getDocs(collection(db, 'users'))
          usersSnapshot.docs.forEach(docSnap => {
            const data = docSnap.data() as any
            const docId = docSnap.id
            const uidValue = String(data?.uid ?? docId)
            const role = String(data?.role ?? data?.userRole ?? '').toLowerCase()
            const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : ''
            if (docId) {
              userRoleMap.set(docId, { role, email })
            }
            if (uidValue && uidValue !== docId) {
              userRoleMap.set(uidValue, { role, email })
            }
          })
        } catch (err) {
          console.warn('[Sidebar] Unable to load users snapshot:', err)
          usersSnapshot = null
        }
        return usersSnapshot
      }

      const adminUid = auth.currentUser.uid

      const isAdminUser = (userId?: string | null) => {
        if (!userId) return false
        const normalized = String(userId).trim()
        if (!normalized) return false
        if (normalized === adminUid) return true
        const entry = userRoleMap.get(normalized)
        if (!entry) return false
        const role = entry.role || ''
        if (role.includes('admin')) return true
        if (entry.email && (entry.email.includes('admin@') || entry.email.endsWith('@tzone.app'))) {
          return true
        }
        return false
      }

      if (API_BASE && ENABLE_ADMIN_API) {
        try {
          const token = await auth.currentUser.getIdToken()
          const response = await fetch(`${API_BASE}/api/admin-dashboard/overview`, {
            method: 'GET',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
          })
          if (response.ok) {
            const data = await response.json()
            newUsersTodayValue = Number(data?.newUsersToday ?? data?.overview?.newUsersToday ?? 0)
            todayActivitiesValue = Number(data?.activeUsers ?? data?.overview?.activeUsers ?? 0)
          } else {
            console.warn('[Sidebar] Overview API returned status', response.status)
          }
        } catch (apiError) {
          console.warn('[Sidebar] Unable to load overview stats from API:', apiError)
        }
      }

      if (!newUsersTodayValue || newUsersTodayValue < 0) {
        const usersSnap = await ensureUsersSnapshot()
        newUsersTodayValue = usersSnap
          ? usersSnap.docs.filter(docSnap => {
              const data = docSnap.data() as any
              const created = toDate(data?.createdAt ?? docSnap.id)
              if (!created || created < startOfDay) return false
              return !isAdminUser(docSnap.id)
            }).length
          : 0
      }

      if (!todayActivitiesValue || todayActivitiesValue < 0) {
        await ensureUsersSnapshot()
        const [runningSnap, meditationSnap, nutritionSnap] = await Promise.all([
          getDocs(collection(db, 'running_sessions')),
          getDocs(collection(db, 'meditation_sessions')),
          getDocs(collection(db, 'nutrition_logs'))
        ])

        const countToday = (snap: typeof runningSnap) =>
          snap.docs.filter(docSnap => {
            const data = docSnap.data()
            const created = toDate(
              data?.createdAt ??
              data?.startTime ??
              data?.endTime ??
              data?.date ??
              docSnap.id
            )
            if (!created || created < startOfDay) return false
            const userId = String(
              data?.userId ??
              data?.uid ??
              data?.user_id ??
              data?.ownerId ??
              data?.runnerId ??
              docSnap.id
            )
            return !isAdminUser(userId)
          }).length

        todayActivitiesValue = countToday(runningSnap) + countToday(meditationSnap) + countToday(nutritionSnap)
      }

      let onlineCount = 0
      try {
        await ensureUsersSnapshot()
        const onlineSnap = await getDocs(collection(db, 'online_users'))
        onlineCount = onlineSnap.docs.reduce((acc, docSnap) => {
          const data = docSnap.data()
          const lastSeen = toDate(
            data?.lastSeen ??
            data?.updatedAt ??
            data?.timestamp ??
            data?.connectedAt
          )
          const status = String(data?.status ?? 'online').toLowerCase()
          if (!lastSeen || status === 'offline') return acc
          if ((now.getTime() - lastSeen.getTime()) > ONLINE_TIMEOUT_MS) return acc
          const uidValue = String(
            data?.uid ??
            data?.userId ??
            data?.user_id ??
            (docSnap.id.includes('__') ? docSnap.id.split('__')[0] : docSnap.id)
          )
          if (isAdminUser(uidValue)) return acc
          return acc + 1
        }, 0)
      } catch (err) {
        console.warn('[Sidebar] Unable to read online_users collection:', err)
      }

      if (mounted) {
        setQuickStats({
          newUsers: newUsersTodayValue,
          activities: todayActivitiesValue,
          online: onlineCount
        })
        setStatsLoading(false)
      }
    }

    void loadStats()

    return () => {
      mounted = false
    }
  }, [API_BASE, ENABLE_ADMIN_API])

  return (
    <aside className="hidden lg:block w-64 shrink-0">
      <div className="sticky top-4 space-y-3">
        {/* Logo */}
        <div className="tz-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-blue-800 flex items-center justify-center text-xl font-bold">
              T
            </div>
            <div>
              <div className="text-lg font-extrabold bg-gradient-to-r from-[#ff6a00] to-[#1e3a8a] bg-clip-text text-transparent">
                T-Zone
              </div>
              <div className="text-xs text-white/50">Admin Panel</div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="tz-card p-3">
          <nav className="space-y-4">
            {MENU_SECTIONS.map((section) => (
              <div key={section.title}>
                <div className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 px-3">
                  {section.title}
                </div>
                <ul className="space-y-1">
                  {section.items.map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition group ${
                            isActive ? 'bg-gradient-to-r from-orange-500/20 to-blue-800/20 text-white border-l-2 border-orange-500' : 'text-white/70'
                          }`
                        }
                        end={item.path === '/admin'}
                      >
                        <span className="text-lg group-hover:scale-110 transition">{item.icon}</span>
                        <span className="text-sm font-medium">{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Quick Stats */}
        <div className="tz-card p-3">
          <div className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">
            Hôm nay
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-white/60">Người dùng mới</span>
              <span className="font-semibold text-green-400">
                {statsLoading ? '...' : `+${quickStats.newUsers.toLocaleString()}`}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-white/60">Hoạt động</span>
              <span className="font-semibold text-blue-400">
                {statsLoading ? '...' : quickStats.activities.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-white/60">Đang online</span>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                <span className="font-semibold">
                  {statsLoading ? '...' : quickStats.online.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}


