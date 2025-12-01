import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, type DocumentData, type QuerySnapshot } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { getFirebase } from '../../../lib/firebase'
import { toast } from '../../../utils/toast'
import { useUserData } from '../../../services/userData'
import { getApiBase, isBackendAvailable } from '../../../utils/apiConfig'

type RunActivity = {
  id: string
  docId?: string
  source?:  'running_sessions' | 'api' | 'mock'
  userId: string
  username: string
  fullName?: string
  email?: string
  distance: number // km
  duration: number // minutes
  avgSpeed: number // km/h
  maxSpeed: number // km/h
  calories: number
  elevationGain: number // meters
  activityType?: string
  route?: {
    startPoint: { lat: number; lng: number }
    endPoint: { lat: number; lng: number }
    waypoints: { lat: number; lng: number; timestamp: Date }[]
  }
  weather?: string
  notes?: string
  createdAt: Date
}

export default function Activities() {
  const { uid, loading: authLoading } = useUserData()
  const [activities, setActivities] = useState<RunActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterPeriod, setFilterPeriod] = useState<string>('all')

  const loadActivities = useCallback(async () => {
    if (!uid) {
      console.log('No UID available, skipping loadActivities')
      return
    }
    
    try {
      setLoading(true)
      console.log('Loading activities...')
      
      const { auth } = getFirebase()
      if (!auth.currentUser || auth.currentUser.isAnonymous) {
        console.log('No authenticated admin user, skipping load')
        setActivities([])
        return
      }

      const toDate = (value: any): Date => {
        if (!value) return new Date()
        if (value instanceof Date) return value
        if (typeof value === 'number') return new Date(value)
        if (typeof value === 'string') {
          const parsed = new Date(value)
          return Number.isNaN(parsed.getTime()) ? new Date() : parsed
        }
        if (value?.toDate) {
          try {
            return value.toDate()
          } catch {
            return new Date()
          }
        }
        return new Date()
      }

      const toNumber = (value: any, fallback = 0): number => {
        if (typeof value === 'number' && Number.isFinite(value)) return value
        if (typeof value === 'string') {
          const parsed = Number.parseFloat(value)
          if (Number.isFinite(parsed)) return parsed
        }
        return fallback
      }

      const API_BASE = getApiBase()
      let loadedFromApi = false

      // Try backend API first (MySQL primary)
      if (API_BASE && await isBackendAvailable()) {
        try {
          const token = await auth.currentUser?.getIdToken()
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/activities`, {
            method: 'GET',
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          })
          if (resp.ok) {
            const payload = await resp.json()
            const apiActivities = Array.isArray(payload.activities) ? payload.activities : []
            const mapped: RunActivity[] = apiActivities.map((a: any) => ({
              id: String(a.id),
              docId: String(a.id),
              source: 'api',
              userId: String(a.userId || ''),
              username: a.username || 'Người dùng',
              fullName: a.userName || a.fullName || undefined,
              email: undefined,
              distance: Number(a.distance ?? 0),
              duration: Number(a.duration ?? 0),
              avgSpeed: Number(a.avgSpeed ?? 0),
              maxSpeed: Number(a.maxSpeed ?? 0),
              calories: Number(a.calories ?? 0),
              elevationGain: Number(a.elevationGain ?? 0),
              activityType: a.activityType || 'running',
              weather: a.weather || undefined,
              notes: a.notes || undefined,
              route: undefined,
              createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
            }))
            setActivities(mapped)
            loadedFromApi = true
          } else {
            console.warn('[Activities] Backend /activities returned error:', resp.status)
          }
        } catch (err) {
          console.warn('[Activities] Backend /activities failed, falling back to Firestore:', err)
        }
      }

      if (loadedFromApi) {
        return
      }

      // Fallback: original Firestore-based aggregation
      const sessionsSnap = await getDocs(collection(db, 'running_sessions'))

      const [usersSnap, adminsSnap, userStatsSnap, userProfilesSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'admin')),
        getDocs(collection(db, 'user_stats')).catch(() => null),
        getDocs(collection(db, 'user_profiles')).catch(() => null),
      ]) as [
        QuerySnapshot<DocumentData>,
        QuerySnapshot<DocumentData>,
        QuerySnapshot<DocumentData> | null,
        QuerySnapshot<DocumentData> | null
      ]

      type Profile = { username: string; fullName?: string; email?: string; role?: 'user' | 'admin' }
      const profileMap = new Map<string, Profile>()

      const registerProfile = (key: any, profile: Profile) => {
        if (!key) return
        const normalized = String(key).trim()
        if (!normalized) return
        profileMap.set(normalized, profile)
        profileMap.set(normalized.toLowerCase(), profile)
      }

      const collectKeys = (payload: any, docId: string) => {
        const keys = new Set<string>()
        const seen = new WeakSet<object>()

        const addCandidate = (candidate: unknown) => {
          if (!candidate && candidate !== 0) return
          const value = String(candidate).trim()
          if (!value) return
          keys.add(value)
          keys.add(value.toLowerCase())
        }

        const walker = (node: any) => {
          if (!node) return
          if (typeof node === 'string' || typeof node === 'number') {
            addCandidate(node)
            return
          }
          if (Array.isArray(node)) {
            node.forEach(walker)
            return
          }
          if (typeof node !== 'object') return
          if (seen.has(node)) return
          seen.add(node)

          Object.entries(node).forEach(([key, value]) => {
            const lowerKey = key.toLowerCase()
            const isIdLike = /uid|user|owner|profile|account|participant|member|customer|client|auth|firebase|reference|target/.test(lowerKey)
            if (isIdLike && (typeof value === 'string' || typeof value === 'number')) {
              addCandidate(value)
            }
            if (typeof value === 'string' && /^[A-Za-z0-9_-]{18,}$/.test(value.trim())) {
              addCandidate(value)
            }
            if (typeof value === 'object' && value !== null) {
              walker(value)
            }
          })
        }

        addCandidate(docId)
        walker(payload)

        return Array.from(keys)
      }

      const buildProfile = (payload: any, docId: string, role: 'user' | 'admin'): Profile => {
        const resolveString = (...candidates: unknown[]) => {
          for (const candidate of candidates) {
            if (!candidate) continue
            const value = String(candidate).trim()
            if (value) return value
          }
          return undefined
        }

        const username = resolveString(
          payload.username,
          payload.userName,
          payload.profile?.username,
          payload.profile?.userName,
          payload.handle,
          payload.slug,
          docId,
        ) || 'user'

        const fullName = resolveString(
          payload.fullName,
          payload.full_name,
          payload.displayName,
          payload.display_name,
          payload.name,
          payload.profile?.fullName,
          payload.profile?.full_name,
          payload.profile?.name,
        )

        const email = resolveString(
          payload.email,
          payload.contact?.email,
          payload.profile?.email,
          payload.profile?.contact?.email,
        )

        return {
          username,
          fullName,
          email,
          role,
        }
      }

      usersSnap.docs.forEach(docSnap => {
        const data = docSnap.data() as any
        const profile = buildProfile(data, docSnap.id, 'user')
        const keys = collectKeys(data, docSnap.id)
        keys.forEach(key => registerProfile(key, profile))
      })

      adminsSnap.docs.forEach(docSnap => {
        const data = docSnap.data() as any
        const profile = buildProfile(data, docSnap.id, 'admin')
        const keys = collectKeys(data, docSnap.id)
        keys.forEach(key => registerProfile(key, profile))
      })

      if (userStatsSnap) {
        userStatsSnap.docs.forEach(docSnap => {
          const data = docSnap.data() as any
          const profile: Profile = {
            username: data.username || docSnap.id,
            fullName: data.fullName || data.name || undefined,
            email: data.email || undefined,
            role: 'user'
          }
          registerProfile(docSnap.id, profile)
          const possibleEmail = data.email || data.userEmail
          registerProfile(possibleEmail, profile)
        })
      }

      if (userProfilesSnap) {
        userProfilesSnap.docs.forEach(docSnap => {
          const data = docSnap.data() as any
          const profile: Profile = {
            username: data.username || docSnap.id,
            fullName: data.fullName || data.name || undefined,
            email: data.email || data.userEmail || undefined,
            role: data.role || 'user'
          }
          registerProfile(docSnap.id, profile)
          const possibleEmail = data.email || data.userEmail
          registerProfile(possibleEmail, profile)
        })
      }

      const sessionActivities: RunActivity[] = sessionsSnap.docs.map(docSnap => {
        const data = docSnap.data() as any
        const distance = toNumber(data.distance ?? data.totalDistance ?? data.summary?.distance ?? data.stats?.distance ?? 0)
        const duration = toNumber(data.duration ?? data.totalDuration ?? data.summary?.duration ?? data.stats?.duration ?? 0)
        const avgSpeed = toNumber(
          data.avgSpeed ?? data.averageSpeed ?? data.summary?.avgSpeed ?? data.stats?.avgSpeed ?? (duration > 0 ? (distance / (duration / 60 || 1)) : 0),
          0
        )
        const maxSpeed = toNumber(data.maxSpeed ?? data.summary?.maxSpeed ?? data.stats?.maxSpeed ?? avgSpeed, avgSpeed)
        const calories = toNumber(data.calories ?? data.summary?.calories ?? data.stats?.calories ?? 0)
        const elevationGain = toNumber(data.elevationGain ?? data.summary?.elevation ?? data.stats?.elevationGain ?? 0)
        const createdAt = toDate(data.createdAt ?? data.startedAt ?? data.timestamp ?? data.date ?? docSnap.id)

        const rawUserId = String(data.userId ?? data.uid ?? data.user_id ?? data.ownerId ?? docSnap.id)
        const profile = profileMap.get(rawUserId) || profileMap.get(rawUserId.toLowerCase())

        return {
          id: `running_sessions:${docSnap.id}`,
          docId: docSnap.id,
          source: 'running_sessions',
          userId: rawUserId,
          username: profile?.username || data.userName || data.username || data.user || rawUserId || 'Người dùng',
          fullName: profile?.fullName,
          email: profile?.email,
          distance: Number(distance.toFixed(2)),
          duration: Number(duration.toFixed(2)),
          avgSpeed: Number(avgSpeed.toFixed(2)),
          maxSpeed: Number(maxSpeed.toFixed(2)),
          calories: Math.round(calories),
          elevationGain: Math.round(elevationGain),
          weather: data.weather || data.conditions || undefined,
          notes: data.notes || data.comment || data.description || undefined,
          createdAt,
          activityType: String(data.activityType || 'running'),
          route: data.route?.startPoint ? data.route : undefined
        }
      })

      const combined = [...sessionActivities]
        .filter(item => item.createdAt instanceof Date && !Number.isNaN(item.createdAt.getTime()))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

      setActivities(combined)
    } catch (error) {
      console.error('Error loading activities:', error)
      toast.error('Không thể tải hoạt động')
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadActivities()
    }
  }, [authLoading, uid, loadActivities])

  const periodFiltered = activities.filter(a => {
    if (filterPeriod === 'today') {
      return new Date(a.createdAt).toDateString() === new Date().toDateString()
    }
    if (filterPeriod === 'week') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      return a.createdAt >= weekAgo
    }
    if (filterPeriod === 'month') {
      const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      return a.createdAt >= monthAgo
    }
    return true
  })

  // Calculate stats
  const searchNormalized = searchTerm.trim().toLowerCase()
  const userSummaryMap = new Map<string, {
    userId: string
    username: string
    fullName?: string
    email?: string
    totalDistance: number
    totalDuration: number
    totalCalories: number
    totalSessions: number
    avgSpeedAccum: number
    lastActivity: Date
  }>()

  periodFiltered.forEach((activity) => {
    const existing = userSummaryMap.get(activity.userId) || {
      userId: activity.userId,
      username: activity.username,
      fullName: activity.fullName,
      email: activity.email,
      totalDistance: 0,
      totalDuration: 0,
      totalCalories: 0,
      totalSessions: 0,
      avgSpeedAccum: 0,
      lastActivity: activity.createdAt,
    }

    existing.username = existing.username || activity.username
    existing.fullName = existing.fullName || activity.fullName
    existing.email = existing.email || activity.email
    existing.totalDistance += Number(activity.distance) || 0
    existing.totalDuration += Number(activity.duration) || 0
    existing.totalCalories += Number(activity.calories) || 0
    existing.totalSessions += 1
    existing.avgSpeedAccum += Number(activity.avgSpeed) || 0
    if (!existing.lastActivity || existing.lastActivity < activity.createdAt) {
      existing.lastActivity = activity.createdAt
    }

    userSummaryMap.set(activity.userId, existing)
  })

  const userSummaries = Array.from(userSummaryMap.values())
    .map((summary) => ({
      ...summary,
      avgSpeed: summary.totalSessions > 0 ? summary.avgSpeedAccum / summary.totalSessions : 0,
    }))
    .sort((a, b) => b.totalDistance - a.totalDistance)

  const visibleSummaries = userSummaries.filter((summary) => {
    if (!searchNormalized) return true
    return (
      summary.username.toLowerCase().includes(searchNormalized) ||
      (summary.fullName && summary.fullName.toLowerCase().includes(searchNormalized)) ||
      (summary.email && summary.email.toLowerCase().includes(searchNormalized))
    )
  })

  const totals = visibleSummaries.reduce((acc, summary) => {
    acc.totalDistance += summary.totalDistance
    acc.totalDuration += summary.totalDuration
    acc.totalCalories += summary.totalCalories
    acc.totalSessions += summary.totalSessions
    acc.avgSpeedWeighted += summary.avgSpeed * summary.totalSessions
    return acc
  }, { totalDistance: 0, totalDuration: 0, totalCalories: 0, totalSessions: 0, avgSpeedWeighted: 0 })

  const stats = {
    totalDistance: totals.totalDistance,
    totalDuration: totals.totalDuration,
    totalCalories: totals.totalCalories,
    avgSpeed: totals.totalSessions > 0 ? totals.avgSpeedWeighted / totals.totalSessions : 0,
    totalSessions: totals.totalSessions,
    distinctUsers: visibleSummaries.length,
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = Math.floor(minutes % 60)
    if (hours === 0) return `${mins} phút`
    return `${hours}h ${mins}m`
  }

const isLikelyUid = (value: string | undefined | null) => {
  if (!value) return false
  const trimmed = value.trim()
  if (!trimmed || trimmed.includes('@')) return false
  return /^[A-Za-z0-9_-]{20,}$/.test(trimmed)
}

  const getDisplayName = (summary: (typeof visibleSummaries)[number]) => {
    if (summary.fullName && summary.fullName.trim()) return summary.fullName.trim()
    if (summary.username && !isLikelyUid(summary.username)) return summary.username
    if (summary.email && summary.email.trim()) return summary.email.trim()
    return summary.userId
  }

  const getHandle = (summary: (typeof visibleSummaries)[number]) => {
    if (summary.username && !isLikelyUid(summary.username)) return `@${summary.username}`
    if (summary.email && summary.email.trim()) return summary.email.trim()
    return `@${summary.userId.slice(0, 6)}…`
  }

  if (authLoading || loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-white/60 mt-4">Đang tải hoạt động...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            🏃 Hoạt động Chạy bộ
          </h1>
          <p className="text-white/60 mt-1">
            Theo dõi hoạt động: <span className="text-orange-400 font-semibold">{stats.totalSessions}</span> lần chạy
          </p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {[
          { label: 'Tổng quãng đường', value: `${stats.totalDistance.toFixed(1)} km`, icon: '📏', color: 'from-blue-500/20 to-cyan-500/20' },
          { label: 'Tổng thời gian', value: `${Math.floor(stats.totalDuration / 60)}h ${stats.totalDuration % 60}m`, icon: '⏱️', color: 'from-green-500/20 to-emerald-500/20' },
          { label: 'Tổng calo đốt', value: `${stats.totalCalories.toLocaleString()} kcal`, icon: '🔥', color: 'from-orange-500/20 to-red-500/20' },
          { label: 'Tốc độ trung bình', value: `${stats.avgSpeed.toFixed(1)} km/h`, icon: '⚡', color: 'from-purple-500/20 to-pink-500/20' },
          { label: 'Người tham gia', value: `${stats.distinctUsers} người`, icon: '👥', color: 'from-emerald-500/20 to-emerald-600/20' },
        ].map((stat, i) => (
          <div key={i} className={`bg-gradient-to-br ${stat.color} backdrop-blur-sm rounded-xl border border-white/10 p-5`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm mb-1">{stat.label}</p>
                <p className="text-2xl font-bold text-white">{stat.value}</p>
              </div>
              <span className="text-4xl opacity-50">{stat.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input
          type="text"
          placeholder="🔍 Tìm kiếm theo tên người dùng..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
        />
        <select
          value={filterPeriod}
          onChange={(e) => setFilterPeriod(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
        >
          <option value="all">📅 Tất cả thời gian</option>
          <option value="today">🌞 Hôm nay</option>
          <option value="week">📅 7 ngày qua</option>
          <option value="month">📅 30 ngày qua</option>
        </select>
      </div>

      {/* Aggregated User List */}
      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : visibleSummaries.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">🏃</p>
          <p className="text-white/60">Không tìm thấy người dùng phù hợp</p>
        </div>
      ) : (
        <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden">
          <div className="p-4 border-b border-white/10 bg-white/5 flex items-center justify-between">
                      <div>
              <h3 className="font-semibold text-white">📈 Tổng hợp theo người dùng</h3>
              <p className="text-xs text-white/50">Sắp xếp theo quãng đường chạy tích luỹ</p>
                      </div>
            <span className="text-sm text-white/60">{stats.distinctUsers} người tham gia</span>
                    </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/5 text-white/60">
                <tr>
                  <th className="px-4 py-3 text-left">Người dùng</th>
                  <th className="px-4 py-3 text-right">Tổng quãng đường</th>
                  <th className="px-4 py-3 text-right">Tổng thời gian</th>
                  <th className="px-4 py-3 text-right">Calo đốt</th>
                  <th className="px-4 py-3 text-right">Tốc độ TB</th>
                  <th className="px-4 py-3 text-center">Số lần chạy</th>
                  <th className="px-4 py-3 text-center">Lần chạy gần nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {visibleSummaries.map((summary) => (
                  <tr key={summary.userId} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-semibold">
                          {(summary.fullName || summary.username || 'U').charAt(0).toUpperCase()}
                      </div>
                        <div>
                          <div className="font-semibold text-white">{getDisplayName(summary)}</div>
                          <div className="text-xs text-white/40">
                            {getHandle(summary)}
                          </div>
                    </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-blue-300">{summary.totalDistance.toFixed(1)} km</td>
                    <td className="px-4 py-3 text-right text-green-300">{formatDuration(summary.totalDuration)}</td>
                    <td className="px-4 py-3 text-right text-orange-300">{summary.totalCalories.toLocaleString()} kcal</td>
                    <td className="px-4 py-3 text-right text-purple-300">{summary.avgSpeed.toFixed(1)} km/h</td>
                    <td className="px-4 py-3 text-center text-white/70">{summary.totalSessions}</td>
                    <td className="px-4 py-3 text-center text-white/60">{summary.lastActivity.toLocaleDateString('vi-VN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  )
}
