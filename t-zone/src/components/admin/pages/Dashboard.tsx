import { useState, useEffect, useCallback } from 'react'
import { StatCard } from '../components/StatCard'
import { LineArea, BarStack } from '../components/Chart'
import { NotificationPanel } from '../components/NotificationPanel'
import { db } from '../../../lib/firebase'
import { collection, getDocs, deleteDoc, doc, type DocumentData, type QuerySnapshot } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import { getFirebase } from '../../../lib/firebase'
import { useUserData } from '../../../services/userData'

type DashboardStats = {
  totalUsers: number
  activeUsers: number
  todayActivities: number
  totalCalories: number
  exercises: number
  challenges: number
  achievements: number
  supportTickets: number
  newUsersToday: number
  completedChallenges: number
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { uid, loading: authLoading } = useUserData()
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    activeUsers: 0,
    todayActivities: 0,
    totalCalories: 0,
    exercises: 0,
    challenges: 0,
    achievements: 0,
    supportTickets: 0,
    newUsersToday: 0,
    completedChallenges: 0
  })
  const [trends, setTrends] = useState({
    totalUsersTrend: 12.5,
    activeUsersTrend: 5.2,
    newUsersTrend: 15.3,
    supportRequestsTrend: -8.1
  })
  const [chartData, setChartData] = useState<{
    trends: { month?: string; totalMinutes: number }[]
    weekly: { date: string; minutes: number }[]
    activities: { userName: string; activityType: string; duration: number; timeAgo: string }[]
    topUsers: { name: string; badge: string; totalMinutes: number }[]
  }>({
    trends: [],
    weekly: [],
    activities: [],
    topUsers: []
  })
  const [activityStats, setActivityStats] = useState({
    running: { count: 0, trend: 0, label: 'hoạt động' },
    meditation: { count: 0, trend: 0, label: 'phiên thiền' },
    nutrition: { count: 0, trend: 0, label: 'bữa ăn ghi nhận' }
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)


  const loadDashboardData = useCallback(async () => {
    if (!uid) {
      setError('Bạn cần đăng nhập để xem dashboard')
      setStats({
        totalUsers: 0,
        activeUsers: 0,
        todayActivities: 0,
        totalCalories: 0,
        exercises: 0,
        challenges: 0,
        achievements: 0,
        supportTickets: 0,
        newUsersToday: 0,
        completedChallenges: 0
      })
      setActivityStats({
        running: { count: 0, trend: 0, label: 'hoạt động' },
        meditation: { count: 0, trend: 0, label: 'phiên thiền' },
        nutrition: { count: 0, trend: 0, label: 'bữa ăn' }
      })
      setChartData({
        trends: [],
        weekly: [],
        activities: [],
        topUsers: []
      })
      setTrends({
        totalUsersTrend: 0,
        activeUsersTrend: 0,
        newUsersTrend: 0,
        supportRequestsTrend: 0
      })
      setLoading(false)
      return
    }

    try {
      setError(null)
      setLoading(true)

      const { auth } = getFirebase()
      const currentUser = auth.currentUser
      if (!currentUser || currentUser.isAnonymous) {
        throw new Error('Không tìm thấy phiên đăng nhập hợp lệ')
      }

      const fetchCollection = async (path: string): Promise<QuerySnapshot<DocumentData> | null> => {
        try {
          return await getDocs(collection(db, path))
        } catch (err) {
          console.warn(`[Dashboard] Không thể tải collection ${path}:`, err)
          return null
        }
      }

      const toDate = (value: any): Date | null => {
        if (value === null || value === undefined) return null
        if (value instanceof Date) {
          return Number.isNaN(value.getTime()) ? null : value
        }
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

      const toNumber = (value: any, fallback = 0): number => {
        if (typeof value === 'number' && Number.isFinite(value)) return value
        if (typeof value === 'string') {
          const parsed = Number.parseFloat(value)
          if (Number.isFinite(parsed)) return parsed
        }
        return fallback
      }

      const percentChange = (current: number, previous: number): number => {
        if (!Number.isFinite(current)) current = 0
        if (!Number.isFinite(previous)) previous = 0
        if (previous === 0) {
          return current === 0 ? 0 : 100
        }
        return ((current - previous) / Math.abs(previous)) * 100
      }

      const formatRelativeTime = (date: Date | null): string => {
        if (!date) return '—'
        const diffMs = Date.now() - date.getTime()
        const minutes = Math.round(diffMs / 60000)
        if (minutes <= 0) return 'Vừa xong'
        if (minutes < 60) return `${minutes} phút trước`
        const hours = Math.round(minutes / 60)
        if (hours < 24) return `${hours} giờ trước`
        const days = Math.round(hours / 24)
        if (days < 7) return `${days} ngày trước`
        const weeks = Math.round(days / 7)
        if (weeks < 5) return `${weeks} tuần trước`
        return date.toLocaleDateString('vi-VN')
      }

      const [
        usersSnap,
        adminsSnap,
        runningSnap,
        meditationSnap,
        achievementsSnap,
        challengesSnap,
        exercisesSnap,
        supportsSnap,
        onlineSnap,
        nutritionSnap
      ] = await Promise.all([
        fetchCollection('users'),
        fetchCollection('admin'),
        fetchCollection('running_sessions'),
        fetchCollection('meditation_sessions'),
        fetchCollection('achievements'),
        fetchCollection('challenges'),
        fetchCollection('exercises'),
        fetchCollection('support_tickets'),
        fetchCollection('online_users'),
        fetchCollection('nutrition_logs')
      ])

      const DAY_MS = 24 * 60 * 60 * 1000
      const now = new Date()
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const startOfWeek = new Date(now.getTime() - 7 * DAY_MS)
      const prevWeekStart = new Date(startOfWeek.getTime() - 7 * DAY_MS)

      const getCreatedAt = (payload: any, docId: string): Date | null => {
        const candidates = [
          payload?.createdAt,
          payload?.created_at,
          payload?.createdOn,
          payload?.created_on,
          payload?.joinedAt,
          payload?.registeredAt,
          payload?.timestamp,
          payload?.created,
          payload?.dateCreated,
          docId
        ]
        for (const candidate of candidates) {
          const parsed = toDate(candidate)
          if (parsed) return parsed
        }
        return null
      }

      type ActivityRecord = {
        id: string
        type: 'running' | 'meditation' | 'nutrition'
        createdAt: Date
        userId: string
        username: string
        fullName?: string | null
        duration: number
        calories: number
        distance?: number
      }

      const userDocs = [
        ...(usersSnap?.docs ?? []),
        ...(adminsSnap?.docs ?? [])
      ]

      const totalUsers = (usersSnap?.size ?? 0) + (adminsSnap?.size ?? 0)

      const newUsersToday = userDocs.filter(docSnap => {
        const created = getCreatedAt(docSnap.data(), docSnap.id)
        return created ? created >= startOfDay : false
      }).length

      const newUsersThisWeek = userDocs.filter(docSnap => {
        const created = getCreatedAt(docSnap.data(), docSnap.id)
        return created ? created >= startOfWeek : false
      }).length

      const newUsersPrevWeek = userDocs.filter(docSnap => {
        const created = getCreatedAt(docSnap.data(), docSnap.id)
        return created ? created >= prevWeekStart && created < startOfWeek : false
      }).length

      const runningRecords: ActivityRecord[] = (runningSnap?.docs ?? []).map(docSnap => {
        const payload = docSnap.data() as any
        const createdAt = getCreatedAt(payload, docSnap.id) ?? startOfDay
        const userId = String(payload?.userId ?? payload?.uid ?? payload?.user_id ?? payload?.ownerId ?? docSnap.id)
        const username = String(payload?.userName ?? payload?.username ?? payload?.user ?? payload?.runnerName ?? userId)
        return {
          id: docSnap.id,
          type: 'running' as const,
          createdAt,
          userId,
          username,
          fullName: payload?.fullName ?? payload?.name ?? payload?.displayName ?? null,
          duration: toNumber(payload?.duration ?? payload?.totalDuration ?? payload?.summary?.duration ?? payload?.stats?.duration ?? 0),
          calories: toNumber(payload?.calories ?? payload?.summary?.calories ?? payload?.stats?.calories ?? 0),
          distance: toNumber(payload?.distance ?? payload?.totalDistance ?? payload?.summary?.distance ?? payload?.stats?.distance ?? 0)
        }
      }).filter(record => record.createdAt && !Number.isNaN(record.createdAt.getTime()))

      const meditationRecords: ActivityRecord[] = (meditationSnap?.docs ?? []).map(docSnap => {
        const payload = docSnap.data() as any
        const createdAt = getCreatedAt(payload, docSnap.id) ?? startOfDay
        const userId = String(payload?.userId ?? payload?.uid ?? payload?.user_id ?? docSnap.id)
        const username = String(payload?.userName ?? payload?.username ?? payload?.user ?? userId)
        return {
          id: docSnap.id,
          type: 'meditation' as const,
          createdAt,
          userId,
          username,
          fullName: payload?.fullName ?? payload?.name ?? payload?.displayName ?? null,
          duration: toNumber(payload?.duration ?? payload?.minutes ?? payload?.length ?? payload?.sessionDuration ?? 0),
          calories: toNumber(payload?.calories ?? payload?.burnedCalories ?? payload?.energy ?? 0)
        }
      }).filter(record => record.createdAt && !Number.isNaN(record.createdAt.getTime()))

      const nutritionRecords: ActivityRecord[] = (nutritionSnap?.docs ?? [])
        .map(docSnap => {
          const payload = docSnap.data() as any
          const createdAt = getCreatedAt(payload, docSnap.id)
          if (!createdAt) return null
          const userId = String(payload?.userId ?? payload?.uid ?? payload?.user_id ?? docSnap.id)
          const username = String(payload?.userName ?? payload?.username ?? payload?.user ?? userId)
          return {
            id: docSnap.id,
            type: 'nutrition' as const,
            createdAt,
            userId,
            username,
            fullName: payload?.fullName ?? payload?.name ?? null,
            duration: toNumber(payload?.duration ?? payload?.minutes ?? 0),
            calories: toNumber(payload?.calories ?? payload?.totalCalories ?? payload?.energy ?? 0)
          } as ActivityRecord
        })
        .filter((record): record is ActivityRecord => record !== null)

      const combinedActivities: ActivityRecord[] = [
        ...runningRecords,
        ...meditationRecords,
        ...nutritionRecords
      ]

      const todayActivities = combinedActivities.filter(record => record.createdAt >= startOfDay).length
      const totalCalories = Math.round(combinedActivities.reduce((sum, record) => sum + (Number.isFinite(record.calories) ? record.calories : 0), 0))

      const runningThisWeek = runningRecords.filter(record => record.createdAt >= startOfWeek)
      const runningPrevWeek = runningRecords.filter(record => record.createdAt >= prevWeekStart && record.createdAt < startOfWeek)

      const meditationThisWeek = meditationRecords.filter(record => record.createdAt >= startOfWeek)
      const meditationPrevWeek = meditationRecords.filter(record => record.createdAt >= prevWeekStart && record.createdAt < startOfWeek)

      const nutritionThisWeek = nutritionRecords.filter(record => record.createdAt >= startOfWeek)
      const nutritionPrevWeek = nutritionRecords.filter(record => record.createdAt >= prevWeekStart && record.createdAt < startOfWeek)

      const distinctActiveThisWeek = new Set<string>()
      const distinctActivePrevWeek = new Set<string>()
      combinedActivities.forEach(record => {
        if (record.createdAt >= startOfWeek) {
          distinctActiveThisWeek.add(record.userId)
        } else if (record.createdAt >= prevWeekStart && record.createdAt < startOfWeek) {
          distinctActivePrevWeek.add(record.userId)
        }
      })

      const weeklyBuckets: { date: string; minutes: number }[] = []
      for (let i = 6; i >= 0; i--) {
        const day = new Date(startOfDay.getTime() - i * DAY_MS)
        const key = day.toISOString().slice(0, 10)
        const minutes = combinedActivities
          .filter(record => record.createdAt.toISOString().slice(0, 10) === key)
          .reduce((sum, record) => sum + record.duration, 0)
        weeklyBuckets.push({ date: key, minutes })
      }

      const trendsBuckets: { month: string; totalMinutes: number }[] = []
      for (let i = 11; i >= 0; i--) {
        const pivot = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthKey = `${pivot.getFullYear()}-${String(pivot.getMonth() + 1).padStart(2, '0')}`
        const totalMinutes = combinedActivities
          .filter(record => record.createdAt.getFullYear() === pivot.getFullYear() && record.createdAt.getMonth() === pivot.getMonth())
          .reduce((sum, record) => sum + record.duration, 0)
        trendsBuckets.push({ month: monthKey, totalMinutes })
      }

      const activities = combinedActivities
        .slice()
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 10)
        .map(record => ({
          userName: record.fullName || record.username || record.userId,
          activityType: record.type,
          duration: Math.round(record.duration),
          timeAgo: formatRelativeTime(record.createdAt)
        }))

      const userAggregates = new Map<string, { name: string; totalMinutes: number; totalDistance: number; totalCalories: number; count: number }>()
      combinedActivities.forEach(record => {
        const key = record.userId
        const current = userAggregates.get(key) ?? {
          name: record.fullName || record.username || key,
          totalMinutes: 0,
          totalDistance: 0,
          totalCalories: 0,
          count: 0
        }
        current.name = record.fullName || record.username || current.name
        current.totalMinutes += Number.isFinite(record.duration) ? record.duration : 0
        current.totalCalories += Number.isFinite(record.calories) ? record.calories : 0
        if (record.type === 'running') {
          current.totalDistance += Number.isFinite(record.distance) ? record.distance ?? 0 : 0
        }
        current.count += 1
        userAggregates.set(key, current)
      })

      const topUsers = Array.from(userAggregates.values())
        .sort((a, b) => b.totalMinutes - a.totalMinutes)
        .slice(0, 10)
        .map(entry => ({
          name: entry.name,
          badge: entry.totalDistance >= 42 ? 'Chiến binh Marathon' : entry.count >= 5 ? 'Năng động' : 'Gắn bó',
          totalMinutes: Math.round(entry.totalMinutes)
        }))

      const supportDocs = supportsSnap?.docs ?? []
      const supportPending = supportDocs.filter(docSnap => {
        const status = String((docSnap.data() as any)?.status ?? 'new').toLowerCase()
        return !['resolved', 'closed', 'done', 'completed'].includes(status)
      }).length

      const supportThisWeek = supportDocs.filter(docSnap => {
        const created = getCreatedAt(docSnap.data(), docSnap.id)
        return created ? created >= startOfWeek : false
      }).length

      const supportPrevWeek = supportDocs.filter(docSnap => {
        const created = getCreatedAt(docSnap.data(), docSnap.id)
        return created ? created >= prevWeekStart && created < startOfWeek : false
      }).length

      const completedChallenges = (challengesSnap?.docs ?? []).reduce((sum, docSnap) => {
        const payload = docSnap.data() as any
        if (Number.isFinite(payload?.completedCount)) {
          return sum + toNumber(payload.completedCount, 0)
        }
        const participants = toNumber(payload?.participants ?? payload?.totalParticipants ?? payload?.joinedCount ?? 0, 0)
        const completionRate = Math.min(100, Math.max(0, toNumber(payload?.completionRate ?? payload?.progress ?? 0, 0)))
        if (participants > 0 && completionRate > 0) {
          return sum + Math.round((participants * completionRate) / 100)
        }
        return sum
      }, 0)

      const ONLINE_TIMEOUT_MS = 2 * 60 * 1000
      const onlineRecords: Array<{ uid: string; username?: string | null; fullName?: string | null; docId: string }> = []
      const staleOnlineIds: string[] = []

      for (const docSnap of onlineSnap?.docs ?? []) {
        const payload = docSnap.data() as any
        const lastSeen = toDate(payload?.lastSeen ?? payload?.updatedAt ?? payload?.timestamp ?? payload?.connectedAt)
        const status = String(payload?.status ?? 'online').toLowerCase()
        const uidValue = String(payload?.uid ?? payload?.userId ?? (docSnap.id.includes('__') ? docSnap.id.split('__')[0] : docSnap.id))
        if (status === 'offline' || !lastSeen || (now.getTime() - lastSeen.getTime()) > ONLINE_TIMEOUT_MS) {
          staleOnlineIds.push(docSnap.id)
          continue
        }
        onlineRecords.push({
          uid: uidValue,
          username: payload?.username ?? payload?.userName ?? null,
          fullName: payload?.fullName ?? null,
          docId: docSnap.id
        })
      }

      if (staleOnlineIds.length > 0) {
        void Promise.allSettled(staleOnlineIds.map(id => deleteDoc(doc(db, 'online_users', id)))).catch(err => {
          console.warn('[Dashboard] Cleanup online_users failed:', err)
        })
      }

      const uniqueOnlineUsers = new Set<string>()
      onlineRecords.forEach(entry => uniqueOnlineUsers.add(entry.uid))
      const activeUsersOnline = uniqueOnlineUsers.size

      const activeUsersDisplay = activeUsersOnline > 0 ? activeUsersOnline : distinctActiveThisWeek.size

      const totalUsersTrend = percentChange(newUsersThisWeek, newUsersPrevWeek)
      const activeUsersTrend = percentChange(distinctActiveThisWeek.size, distinctActivePrevWeek.size)
      const newUsersTrend = totalUsersTrend
      const supportRequestsTrend = percentChange(supportThisWeek, supportPrevWeek)

      setStats({
        totalUsers,
        activeUsers: activeUsersDisplay,
        todayActivities,
        totalCalories,
        exercises: exercisesSnap?.size ?? 0,
        challenges: challengesSnap?.size ?? 0,
        achievements: achievementsSnap?.size ?? 0,
        supportTickets: supportPending,
        newUsersToday,
        completedChallenges
      })

      setTrends({
        totalUsersTrend: Number.isFinite(totalUsersTrend) ? Number(totalUsersTrend.toFixed(1)) : 0,
        activeUsersTrend: Number.isFinite(activeUsersTrend) ? Number(activeUsersTrend.toFixed(1)) : 0,
        newUsersTrend: Number.isFinite(newUsersTrend) ? Number(newUsersTrend.toFixed(1)) : 0,
        supportRequestsTrend: Number.isFinite(supportRequestsTrend) ? Number(supportRequestsTrend.toFixed(1)) : 0
      })

      setChartData({
        trends: trendsBuckets,
        weekly: weeklyBuckets,
        activities,
        topUsers
      })

      const runningTrend = percentChange(runningThisWeek.length, runningPrevWeek.length)
      const meditationTrend = percentChange(meditationThisWeek.length, meditationPrevWeek.length)
      const nutritionTrend = percentChange(nutritionThisWeek.length, nutritionPrevWeek.length)

      setActivityStats({
        running: {
          count: runningRecords.length,
          trend: Number.isFinite(runningTrend) ? Number(runningTrend.toFixed(1)) : 0,
          label: 'hoạt động chạy'
        },
        meditation: {
          count: meditationRecords.length,
          trend: Number.isFinite(meditationTrend) ? Number(meditationTrend.toFixed(1)) : 0,
          label: 'phiên thiền'
        },
        nutrition: {
          count: nutritionRecords.length,
          trend: Number.isFinite(nutritionTrend) ? Number(nutritionTrend.toFixed(1)) : 0,
          label: 'bữa ăn ghi nhận'
        }
      })
    } catch (error) {
      console.error('Error loading dashboard:', error)
      setError('Có lỗi xảy ra khi tải dữ liệu dashboard từ Firebase')
    } finally {
      setLoading(false)
    }
  }, [uid])


  useEffect(() => {
    if (!authLoading) {
      loadDashboardData()
    }
  }, [authLoading, uid, loadDashboardData])

  // Transform API data for charts
  const lineData = chartData.trends.map((item: any, index: number) => ({
    name: `T${index + 1}`,
    value: parseInt(item.totalMinutes) || 0
  }))
  
  const barData = chartData.weekly.slice(0, 7).map((item: any) => {
    const date = new Date(item.date)
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
    const dayName = dayNames[date.getDay()]
    return {
      name: dayName,
      value: parseInt(item.minutes) || 0
    }
  })

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-tz-green mx-auto mb-4"></div>
          <p className="text-white/60">Đang tải dữ liệu...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Error Message */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 flex items-center gap-3">
          <span className="text-red-400">⚠️</span>
          <div>
            <div className="text-red-400 font-medium">Cảnh báo</div>
            <div className="text-red-300 text-sm">{error}</div>
          </div>
          <button 
            onClick={() => setError(null)}
            className="ml-auto text-red-400 hover:text-red-300"
          >
            ✕
          </button>
        </div>
      )}

      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-orange-500/20 to-blue-800/20 rounded-2xl border border-white/10 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">👋 Chào mừng quay trở lại!</h1>
            <p className="text-white/70">Xem tổng quan về hệ thống T-Zone của bạn</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={loadDashboardData}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? '⏳' : '🔄'} {loading ? 'Đang tải...' : 'Làm mới'}
            </button>
            <div className="hidden md:flex items-center gap-2 text-sm text-white/60">
              <span>🕐</span>
              <span>{new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Thêm người dùng', icon: '👥', path: '/admin/users', color: 'from-blue-500/20 to-cyan-500/20' },
          { label: 'Tạo thử thách', icon: '🎯', path: '/admin/challenges', color: 'from-purple-500/20 to-pink-500/20' },
          { label: 'Gửi thông báo', icon: '🔔', path: '/admin/notifications', color: 'from-orange-500/20 to-red-500/20' },
          { label: 'Xem báo cáo', icon: '📊', path: '/admin/reports', color: 'from-green-500/20 to-emerald-500/20' },
        ].map((action, i) => (
          <button
            key={i}
            onClick={() => navigate(action.path)}
            className={`bg-gradient-to-br ${action.color} backdrop-blur-sm rounded-xl border border-white/10 p-4 hover:border-white/30 transition-all text-left group`}
          >
            <div className="text-3xl mb-2 group-hover:scale-110 transition-transform">{action.icon}</div>
            <div className="text-sm font-semibold text-white">{action.label}</div>
          </button>
        ))}
      </div>

      {/* Main Stats */}
      <div>
        <h2 className="text-2xl font-bold mb-4">📊 Thống kê tổng quan</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            label="Tổng người dùng" 
            value={loading ? '...' : stats.totalUsers.toLocaleString()} 
            icon="👥"
            trend={trends.totalUsersTrend >= 0 ? "up" : "down"}
            trendValue={`${trends.totalUsersTrend >= 0 ? '+' : ''}${trends.totalUsersTrend.toFixed(1)}%`}
            color="blue"
          />
          <StatCard 
            label="Đang hoạt động" 
            value={loading ? '...' : stats.activeUsers.toLocaleString()} 
            icon="🔥"
            hint={`${stats.totalUsers > 0 ? Math.round((stats.activeUsers / stats.totalUsers) * 100) : 0}% tổng số`}
            color="green"
            trend={trends.activeUsersTrend >= 0 ? "up" : "down"}
            trendValue={`${trends.activeUsersTrend >= 0 ? '+' : ''}${trends.activeUsersTrend.toFixed(1)}%`}
          />
          <StatCard 
            label="Người dùng mới hôm nay" 
            value={loading ? '...' : `+${stats.newUsersToday}`}
            icon="✨"
            hint="người mới"
            color="purple"
            trend={trends.newUsersTrend >= 0 ? "up" : "down"}
            trendValue={`${trends.newUsersTrend >= 0 ? '+' : ''}${trends.newUsersTrend.toFixed(1)}%`}
          />
          <StatCard 
            label="Yêu cầu hỗ trợ" 
            value={loading ? '...' : stats.supportTickets}
            icon="💬"
            hint="chưa xử lý"
            color="orange"
            trend={trends.supportRequestsTrend >= 0 ? "up" : "down"}
            trendValue={`${trends.supportRequestsTrend >= 0 ? '+' : ''}${trends.supportRequestsTrend.toFixed(1)}%`}
          />
        </div>
      </div>

      {/* Content Stats */}
      <div>
        <h2 className="text-2xl font-bold mb-4">📚 Nội dung</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-white/10 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm mb-1">Bài tập</p>
                <p className="text-3xl font-bold text-white">{loading ? '...' : stats.exercises}</p>
                <p className="text-xs text-white/50 mt-1">bài tập có sẵn</p>
              </div>
              <span className="text-5xl opacity-50">🏋️</span>
            </div>
          </div>
          <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl border border-white/10 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm mb-1">Thử thách</p>
                <p className="text-3xl font-bold text-white">{loading ? '...' : stats.challenges}</p>
                <p className="text-xs text-white/50 mt-1">{stats.completedChallenges} đã hoàn thành</p>
              </div>
              <span className="text-5xl opacity-50">🎯</span>
            </div>
          </div>
          <div className="bg-gradient-to-br from-yellow-500/20 to-orange-500/20 rounded-xl border border-white/10 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm mb-1">Thành tích</p>
                <p className="text-3xl font-bold text-white">{loading ? '...' : stats.achievements}</p>
                <p className="text-xs text-white/50 mt-1">huy hiệu khả dụng</p>
              </div>
              <span className="text-5xl opacity-50">🏅</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="tz-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold">Xu hướng luyện tập</h3>
              <p className="text-xs text-white/50">12 tháng gần nhất</p>
            </div>
            <button className="text-xs px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10">
              Xem chi tiết →
            </button>
          </div>
          <LineArea data={lineData} color="#1e3a8a" />
        </div>
        
        <div className="tz-card p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold">Phút tập / tuần</h3>
            <p className="text-xs text-white/50">7 ngày qua</p>
          </div>
          <BarStack data={barData} color="#ff6a00" />
        </div>
      </div>

      {/* Activity Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="tz-card p-5 lg:col-span-2">
          <h3 className="text-base font-semibold mb-4">Thống kê hoạt động</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <StatCard 
              label="Chạy bộ" 
              value={activityStats.running.count.toString()} 
              hint={activityStats.running.label} 
              color="blue" 
              trend={activityStats.running.trend >= 0 ? "up" : "down"} 
              trendValue={`${activityStats.running.trend >= 0 ? '+' : ''}${activityStats.running.trend}%`} 
            />
            <StatCard 
              label="Dinh dưỡng" 
              value={activityStats.nutrition.count.toString()} 
              hint={activityStats.nutrition.label} 
              color="green" 
              trend={activityStats.nutrition.trend >= 0 ? "up" : "down"} 
              trendValue={`${activityStats.nutrition.trend >= 0 ? '+' : ''}${activityStats.nutrition.trend}%`} 
            />
            <StatCard 
              label="Thiền" 
              value={activityStats.meditation.count.toString()} 
              hint={activityStats.meditation.label} 
              color="purple" 
              trend={activityStats.meditation.trend >= 0 ? "up" : "down"} 
              trendValue={`${activityStats.meditation.trend >= 0 ? '+' : ''}${activityStats.meditation.trend}%`} 
            />
          </div>
          
          {/* Recent Activities */}
          <div className="mt-6">
            <h4 className="text-sm font-semibold text-white/70 mb-3">Hoạt động gần đây</h4>
            <div className="space-y-2">
              {chartData.activities && chartData.activities.length > 0 ? (
                chartData.activities.slice(0, 3).map((item: any, i: number) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition">
                    <span className="text-2xl">{item.activityType === 'running' ? '🏃' : item.activityType === 'meditation' ? '🧘' : '🍎'}</span>
                    <div className="flex-1 text-sm">
                      <span className="font-medium">{item.userName}</span>
                      <span className="text-white/60"> hoàn thành </span>
                      <span className="text-white/80">{item.activityType} {item.duration} phút</span>
                    </div>
                    <span className="text-xs text-white/40">{item.timeAgo}</span>
                  </div>
                ))
              ) : (
                <div className="text-center text-white/60 py-4">
                  <p>Không có hoạt động gần đây</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Top Users */}
        <div className="tz-card p-5">
          <h3 className="text-base font-semibold mb-4">Top người dùng</h3>
          <div className="space-y-3">
            {chartData.topUsers && chartData.topUsers.length > 0 ? (
              chartData.topUsers.slice(0, 5).map((u: any, i: number) => (
                <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-blue-800 flex items-center justify-center font-bold">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{u.name}</div>
                    <div className="text-xs text-white/50">{u.badge}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold">{u.totalMinutes}</div>
                    <div className="text-xs text-white/40">phút</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-white/60 py-4">
                <p>Không có dữ liệu người dùng</p>
              </div>
            )}
          </div>
          
          <button className="w-full mt-4 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm font-medium">
            Xem tất cả →
          </button>
        </div>
      </div>

      {/* System Notifications */}
      <NotificationPanel items={[ 
        '✅ Đồng bộ MySQL ↔ Firestore hoàn tất',
        '🔒 Có bản cập nhật bảo mật mới', 
        '⏰ Lịch bảo trì hệ thống: 23:00-23:30',
        '📊 Backup dữ liệu tự động: OK'
      ]} />
    </div>
  )
}


