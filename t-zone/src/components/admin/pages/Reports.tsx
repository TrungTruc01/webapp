import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, type QueryDocumentSnapshot, type DocumentData } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { getFirebase } from '../../../lib/firebase'
import { LineArea, BarStack } from '../components/Chart'
import { StatCard } from '../components/StatCard'
import { exportToCSV, exportToExcel, exportToPDF } from '../../../utils/exportUtils'
import { useUserData } from '../../../services/userData'

const DAY_MS = 24 * 60 * 60 * 1000

type ActivityMeta = {
  key: string
  label: string
  icon: string
  keywords?: string[]
}

type ActivityRecord = {
  key: string
  label: string
  icon: string
  duration: number
  calories: number
  date: Date
}

type DetailAggregate = {
  key: string
  label: string
  icon: string
  quantity: number
  duration: number
  calories: number
  currentWeek: number
  previousWeek: number
}

const ACTIVITY_META: ActivityMeta[] = [
  { key: 'running', label: 'Chạy bộ', icon: '🏃', keywords: ['run', 'chạy', 'cardio', 'walk', 'jog'] },
  { key: 'gym', label: 'Gym', icon: '💪', keywords: ['gym', 'weight', 'strength', 'workout', 'hiit'] },
  { key: 'yoga', label: 'Yoga', icon: '🧘', keywords: ['yoga', 'stretch', 'pilates'] },
  { key: 'cycling', label: 'Đạp xe', icon: '🚴', keywords: ['cycle', 'bike', 'đạp', 'bicycle', 'spin'] },
  { key: 'swim', label: 'Bơi lội', icon: '🏊', keywords: ['swim', 'bơi'] }
]

const DEFAULT_ACTIVITY_META: ActivityMeta = { key: 'activity', label: 'Hoạt động', icon: '⚡' }

const normalizeUserId = (value?: string | null) => {
  if (value === null || value === undefined) return ''
  const str = String(value).trim()
  if (!str) return ''
  return str.includes('__') ? str.split('__')[0] : str
}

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

const resolveActivityMeta = (payload: Record<string, any>): ActivityMeta => {
  const raw = String(
    payload?.activityType ??
    payload?.type ??
    payload?.category ??
    payload?.sport ??
    payload?.workout ??
    ''
  ).toLowerCase()

  if (!raw) return DEFAULT_ACTIVITY_META

  const matched = ACTIVITY_META.find(meta =>
    meta.keywords?.some(keyword => raw.includes(keyword))
  )

  return matched ?? DEFAULT_ACTIVITY_META
}

const getCreatedAt = (docSnap: QueryDocumentSnapshot<DocumentData>): Date | null => {
  const data = docSnap.data()
  const candidates = [
    data?.createdAt,
    data?.created_at,
    data?.timestamp,
    data?.date,
    data?.sentAt,
    data?.joinedAt,
    data?.registeredAt,
    docSnap.id
  ]
  for (const value of candidates) {
    const parsed = toDate(value)
    if (parsed) return parsed
  }
  return null
}

export default function Reports() {
  const { uid, loading: authLoading } = useUserData()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalActivities: 0,
    totalCalories: 0,
    totalMeditations: 0
  })
  const [chartData, setChartData] = useState<{
    weeklyActivity: Array<{ name: string; value: number }>
    dailyCalories: Array<{ name: string; value: number }>
    detailedStats: Array<any>
    userGrowth: Array<{ name: string; value: number }>
  }>({
    weeklyActivity: [],
    dailyCalories: [],
    detailedStats: [],
    userGrowth: []
  })
  const [dateRange, setDateRange] = useState<'week' | 'month' | 'year'>('month')
  const [statTrends, setStatTrends] = useState({
    users: 0,
    activities: 0,
    calories: 0,
    meditations: 0
  })

  const loadStats = useCallback(async () => {
    if (!uid) return

    try {
      setLoading(true)
      
      // Load stats directly from Firebase Firestore
      console.log('🔥 Loading stats from Firestore...')
      const { auth } = getFirebase()
      if (!auth.currentUser || auth.currentUser.isAnonymous) {
        console.warn('⚠️ No authenticated user, setting empty stats')
        setStats({ totalUsers: 0, totalActivities: 0, totalCalories: 0, totalMeditations: 0 })
        setChartData({ weeklyActivity: [], dailyCalories: [], detailedStats: [], userGrowth: [] })
        return
      }
      
      console.log('👤 Current user:', { uid: auth.currentUser.uid, email: auth.currentUser.email })
      const adminUid = normalizeUserId(auth.currentUser.uid)
      const adminEmail = auth.currentUser.email?.trim().toLowerCase() ?? ''
      const adminIds = new Set<string>()
      const adminEmails = new Set<string>()
      const adminUsernames = new Set<string>()
      if (adminUid) adminIds.add(adminUid)
      if (adminEmail) adminEmails.add(adminEmail)

      const isAdminUserId = (id?: string | null) => {
        if (!id) return false
        return adminIds.has(normalizeUserId(id))
      }
      const isAdminEmail = (email?: string | null) => {
        if (!email) return false
        return adminEmails.has(email.trim().toLowerCase())
      }
      const isAdminUsername = (username?: string | null) => {
        if (!username) return false
        const normalized = username.trim().toLowerCase()
        return adminUsernames.has(normalized) || normalized.includes('admin')
      }

      const env = (import.meta as any)?.env ?? {}
      const API_BASE = env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
      const ENABLE_REPORTS_API = String(env?.VITE_ENABLE_REPORTS_API ?? 'false').toLowerCase() === 'true'
      let reportsApiData: any = null

      if (API_BASE && ENABLE_REPORTS_API) {
        try {
          const token = await auth.currentUser.getIdToken()
          const response = await fetch(`${API_BASE}/api/admin-dashboard/reports-stats`, {
            method: 'GET',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
          })

          if (response.ok) {
            reportsApiData = await response.json()
            console.log('📊 Loaded reports stats from API')
          } else {
            console.warn('⚠️ Reports stats API returned status', response.status)
          }
        } catch (apiError) {
          console.warn('⚠️ Unable to load reports stats from API:', apiError)
        }
      } else {
        if (!ENABLE_REPORTS_API) {
          console.info('ℹ️ Reports stats API disabled (VITE_ENABLE_REPORTS_API != true); using Firestore-only data')
        } else {
          console.warn('⚠️ API base URL not configured, skipping reports stats API fetch')
        }
      }
      
      // Load users (including admin)
      const usersSnap = await getDocs(collection(db, 'users'))
      console.log('✅ Loaded users collection:', usersSnap.size)
      usersSnap.docs.forEach(docSnap => {
        const data = docSnap.data() as any
        const docId = normalizeUserId(docSnap.id)
        const uidValue = normalizeUserId(data?.uid ?? docSnap.id)
        const roleValue = String(data?.role ?? data?.userRole ?? 'user').toLowerCase()
        const emailValue = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : ''
        const usernameValue = typeof data?.username === 'string' ? data.username.trim().toLowerCase() : ''
        const isAdminRole = roleValue.includes('admin')
        const isAdminEmail = emailValue.includes('admin@') || emailValue.endsWith('@tzone.app')
        const isAdminName = usernameValue.includes('admin')
        if (isAdminRole || isAdminEmail || isAdminName) {
          if (docId) adminIds.add(docId)
          if (uidValue) adminIds.add(uidValue)
          if (emailValue) adminEmails.add(emailValue)
          if (usernameValue) adminUsernames.add(usernameValue)
        }
      })
      if (adminEmail) adminEmails.add(adminEmail)

      const regularUserDocs = usersSnap.docs.filter(doc => !adminIds.has(normalizeUserId(doc.id)))
      console.log('👥 Regular users counted for reports:', regularUserDocs.length)
      
      // Try to load activities from multiple possible collections
      let activitiesSnap: any = { docs: [], size: 0 }
      let activityLogsSnap: any = { docs: [], size: 0 }
      
      try {
        activitiesSnap = await getDocs(collection(db, 'run_activities'))
        console.log('✅ Loaded run_activities:', activitiesSnap.size)
      } catch (runActivitiesError: any) {
        console.warn('⚠️ run_activities collection not accessible, trying running_sessions:', runActivitiesError)
        try {
          activitiesSnap = await getDocs(collection(db, 'running_sessions'))
          console.log('✅ Loaded running_sessions:', activitiesSnap.size)
        } catch (runningSessionsError) {
          console.warn('⚠️ running_sessions not accessible, trying activity_logs:', runningSessionsError)
          try {
            activityLogsSnap = await getDocs(collection(db, 'activity_logs'))
            console.log('✅ Loaded activity_logs:', activityLogsSnap.size)
          } catch (activityLogsError) {
            console.warn('⚠️ activity_logs not accessible:', activityLogsError)
          }
        }
      }
      
      // Load meditation sessions
      let meditationsSnap: any = { docs: [], size: 0 }
      try {
        meditationsSnap = await getDocs(collection(db, 'meditation_sessions'))
        console.log('✅ Loaded meditation_sessions:', meditationsSnap.size)
      } catch (meditationError) {
        console.warn('⚠️ meditation_sessions not accessible:', meditationError)
      }
      
      // Load nutrition entries for calories
      let nutritionSnap: any = { docs: [], size: 0 }
      try {
        nutritionSnap = await getDocs(collection(db, 'nutrition_entries'))
        console.log('✅ Loaded nutrition_entries:', nutritionSnap.size)
      } catch (nutritionError) {
        console.warn('⚠️ nutrition_entries not accessible:', nutritionError)
      }

      const now = new Date()
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const startOfWeek = new Date(startOfDay.getTime() - 7 * DAY_MS)
      const prevWeekStart = new Date(startOfWeek.getTime() - 7 * DAY_MS)

      const activityDocs = [...(activitiesSnap?.docs ?? []), ...(activityLogsSnap?.docs ?? [])]
      const activityRecords: ActivityRecord[] = activityDocs
        .map((docSnap: QueryDocumentSnapshot<DocumentData>) => {
          const payload = docSnap.data() as any
          const date = getCreatedAt(docSnap)
          if (!date) return null
          const meta = resolveActivityMeta(payload)
          const duration = toNumber(
            payload?.duration ??
            payload?.minutes ??
            payload?.time ??
            payload?.totalMinutes ??
            payload?.summary?.duration ??
            payload?.stats?.duration,
            0
          )
          const calories = toNumber(
            payload?.calories ??
            payload?.calories_burned ??
            payload?.burnedCalories ??
            payload?.summary?.calories ??
            payload?.stats?.calories,
            0
          )
          return {
            key: meta.key,
            label: meta.label,
            icon: meta.icon,
            duration,
            calories,
            date
          }
        })
        .filter((record: ActivityRecord | null): record is ActivityRecord => record !== null)

      const meditationRecords: ActivityRecord[] = (meditationsSnap?.docs ?? [])
        .map((docSnap: QueryDocumentSnapshot<DocumentData>) => {
          const payload = docSnap.data() as any
          const date = getCreatedAt(docSnap)
          if (!date) return null
          return {
            key: 'meditation',
            label: 'Thiền',
            icon: '🧘',
            duration: toNumber(payload?.duration ?? payload?.minutes ?? payload?.length ?? 0, 0),
            calories: toNumber(payload?.calories ?? payload?.burnedCalories ?? 0, 0),
            date
          }
        })
        .filter((record: ActivityRecord | null): record is ActivityRecord => record !== null)

      const nutritionRecords: ActivityRecord[] = (nutritionSnap?.docs ?? [])
        .map((docSnap: QueryDocumentSnapshot<DocumentData>) => {
          const payload = docSnap.data() as any
          const date = getCreatedAt(docSnap)
          if (!date) return null
          return {
            key: 'nutrition',
            label: 'Dinh dưỡng',
            icon: '🍎',
            duration: toNumber(payload?.duration ?? payload?.minutes ?? 0, 0),
            calories: toNumber(payload?.calories ?? payload?.totalCalories ?? 0, 0),
            date
          }
        })
        .filter((record: ActivityRecord | null): record is ActivityRecord => record !== null)

      const allActivityRecords = [...activityRecords, ...meditationRecords, ...nutritionRecords]

      const activitiesCountFromRecords = allActivityRecords.length
      const caloriesFromRecords = Math.round(allActivityRecords.reduce((sum, record) => sum + record.calories, 0))
      const meditationCountFromRecords = meditationRecords.length

      let weeklyActivity: Array<{ name: string; value: number }> = []
      const weekLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
      for (let i = 6; i >= 0; i--) {
        const dayStart = new Date(startOfDay.getTime() - i * DAY_MS)
        const dayEnd = new Date(dayStart.getTime() + DAY_MS - 1)
        const count = allActivityRecords.filter(record => record.date >= dayStart && record.date <= dayEnd).length
        weeklyActivity.push({
          name: weekLabels[6 - i],
          value: count
        })
      }

      let dailyCalories: Array<{ name: string; value: number }> = []
      for (let i = 29; i >= 0; i--) {
        const dayStart = new Date(startOfDay.getTime() - i * DAY_MS)
        const dayEnd = new Date(dayStart.getTime() + DAY_MS - 1)
        const calories = allActivityRecords
          .filter(record => record.date >= dayStart && record.date <= dayEnd)
          .reduce((sum, record) => sum + record.calories, 0)
        dailyCalories.push({
          name: `${dayStart.getDate()}`,
          value: Math.round(calories)
        })
      }

      const userCreatedDates = regularUserDocs
        .map(docSnap => getCreatedAt(docSnap))
        .filter((date): date is Date => date !== null)

      const userGrowth: Array<{ name: string; value: number }> = []
      for (let i = 11; i >= 0; i--) {
        const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999)
        const count = userCreatedDates.filter(date => date >= monthStart && date <= monthEnd).length
        userGrowth.push({
          name: `T${monthStart.getMonth() + 1}`,
          value: count
        })
      }

      const userThisWeek = userCreatedDates.filter(date => date >= startOfWeek).length
      const userPrevWeek = userCreatedDates.filter(date => date >= prevWeekStart && date < startOfWeek).length

      const activitiesThisWeek = allActivityRecords.filter(record => record.date >= startOfWeek).length
      const activitiesPrevWeek = allActivityRecords.filter(record => record.date >= prevWeekStart && record.date < startOfWeek).length

      const caloriesThisWeek = allActivityRecords
        .filter(record => record.date >= startOfWeek)
        .reduce((sum, record) => sum + record.calories, 0)
      const caloriesPrevWeek = allActivityRecords
        .filter(record => record.date >= prevWeekStart && record.date < startOfWeek)
        .reduce((sum, record) => sum + record.calories, 0)

      const meditationsThisWeek = meditationRecords.filter(record => record.date >= startOfWeek).length
      const meditationsPrevWeek = meditationRecords.filter(record => record.date >= prevWeekStart && record.date < startOfWeek).length

      const detailMap = new Map<string, DetailAggregate>()
      const registerDetail = (record: ActivityRecord) => {
        const entry = detailMap.get(record.key) ?? {
          key: record.key,
          label: record.label,
          icon: record.icon,
          quantity: 0,
          duration: 0,
          calories: 0,
          currentWeek: 0,
          previousWeek: 0
        }
        entry.quantity += 1
        entry.duration += record.duration
        entry.calories += record.calories
        if (record.date >= startOfWeek) {
          entry.currentWeek += 1
        } else if (record.date >= prevWeekStart && record.date < startOfWeek) {
          entry.previousWeek += 1
        }
        detailMap.set(record.key, entry)
      }

      allActivityRecords.forEach(registerDetail)

      let detailedStats = Array.from(detailMap.values())
        .map(entry => {
          const growthValue = percentChange(entry.currentWeek, entry.previousWeek)
          return {
            activityType: `${entry.icon} ${entry.label}`,
            quantity: entry.quantity,
            duration: Math.round(entry.duration),
            calories: Math.round(entry.calories),
            growth: `${growthValue >= 0 ? '+' : ''}${growthValue.toFixed(1)}%`
          }
        })
        .sort((a, b) => b.quantity - a.quantity)

      const ONLINE_TIMEOUT_MS = 2 * 60 * 1000
      let totalActivitiesFromOnline: number | null = null
      let onlineWeekCount = 0
      let onlinePrevWeekCount = 0

      try {
        const onlineSnap = await getDocs(collection(db, 'online_users'))
        if (!onlineSnap.empty) {
          const activeSet = new Set<string>()
          const weekSet = new Set<string>()
          const prevWeekSet = new Set<string>()

          onlineSnap.docs.forEach(docSnap => {
            const data = docSnap.data() as any
            const lastSeen = toDate(
              data?.lastSeen ??
              data?.updatedAt ??
              data?.timestamp ??
              data?.connectedAt
            )
            if (!lastSeen) return
            const uidValue = normalizeUserId(data?.uid ?? data?.userId ?? docSnap.id)
            const status = String(data?.status ?? 'online').toLowerCase()
            const emailValue = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : ''
            const usernameValue = typeof data?.username === 'string' ? data.username.trim().toLowerCase() : ''

            if (isAdminUserId(uidValue) || (emailValue && isAdminEmail(emailValue)) || (usernameValue && isAdminUsername(usernameValue))) {
              return
            }

            if (status !== 'offline' && (now.getTime() - lastSeen.getTime()) <= ONLINE_TIMEOUT_MS) {
              activeSet.add(uidValue)
            }

            if (lastSeen >= startOfWeek) {
              weekSet.add(uidValue)
            } else if (lastSeen >= prevWeekStart && lastSeen < startOfWeek) {
              prevWeekSet.add(uidValue)
            }
          })

          totalActivitiesFromOnline = activeSet.size
          onlineWeekCount = weekSet.size
          onlinePrevWeekCount = prevWeekSet.size
        }
      } catch (onlineError) {
        console.warn('⚠️ Could not read online_users collection:', onlineError)
      }

      let totalCaloriesForStats = caloriesFromRecords
      let totalMeditationsForStats = meditationCountFromRecords

      if (reportsApiData?.weeklyActivity?.length) {
        weeklyActivity = reportsApiData.weeklyActivity.map((item: any, index: number) => ({
          name: item.name ?? `T${index + 1}`,
          value: Number(item.value ?? item.min ?? 0)
        }))
      }

      if (reportsApiData?.dailyCalories?.length) {
        dailyCalories = reportsApiData.dailyCalories.map((item: any) => ({
          name: String(item.name ?? ''),
          value: Number(item.value ?? 0)
        }))
      }

      if (reportsApiData?.detailedStats?.length) {
        detailedStats = reportsApiData.detailedStats.map((item: any) => ({
          activityType: item.activityType ?? item.label ?? '',
          quantity: Number(item.quantity ?? 0),
          duration: Math.round(Number(item.duration ?? item.total_duration ?? 0)),
          calories: Math.round(Number(item.calories ?? item.total_calories ?? 0)),
          growth: item.growth ?? '+0%'
        }))
      }

      if (typeof reportsApiData?.totalCalories === 'number') {
        totalCaloriesForStats = reportsApiData.totalCalories
      }

      if (typeof reportsApiData?.totalMeditations === 'number') {
        totalMeditationsForStats = reportsApiData.totalMeditations
      }

      const totalActivitiesForStats = totalActivitiesFromOnline ?? activitiesCountFromRecords

      let activitiesTrendValue = percentChange(activitiesThisWeek, activitiesPrevWeek)
      if (totalActivitiesFromOnline !== null) {
        activitiesTrendValue = percentChange(onlineWeekCount, onlinePrevWeekCount)
      }

      let caloriesTrendValue = percentChange(caloriesThisWeek, caloriesPrevWeek)
      if (Array.isArray(reportsApiData?.dailyCalories) && reportsApiData.dailyCalories.length > 0) {
        const values = reportsApiData.dailyCalories.map((item: any) => Number(item.value ?? 0))
        const currentSlice = values.slice(-7)
        const prevSlice = values.slice(-14, -7)
        const currentSum = currentSlice.reduce((sum: number, val: number) => sum + val, 0)
        const prevSum = prevSlice.reduce((sum: number, val: number) => sum + val, 0)
        caloriesTrendValue = percentChange(currentSum, prevSum)
      }

      console.log('✅ Stats loaded:', {
        totalUsers: regularUserDocs.length,
        totalActivities: totalActivitiesForStats,
        totalCalories: totalCaloriesForStats,
        totalMeditations: totalMeditationsForStats
      })

      setStats({
        totalUsers: regularUserDocs.length,
        totalActivities: totalActivitiesForStats,
        totalCalories: totalCaloriesForStats,
        totalMeditations: totalMeditationsForStats
      })

      setChartData({
        weeklyActivity,
        dailyCalories,
        detailedStats,
        userGrowth
      })

      setStatTrends({
        users: percentChange(userThisWeek, userPrevWeek),
        activities: activitiesTrendValue,
        calories: caloriesTrendValue,
        meditations: percentChange(meditationsThisWeek, meditationsPrevWeek)
      })
    } catch (firebaseError: any) {
      console.error('❌ Firestore error loading stats:', firebaseError)
      const errorCode = firebaseError?.code || 'unknown'
      const errorMessage = firebaseError?.message || 'Lỗi không xác định'
      
      if (errorCode === 'permission-denied') {
        console.error('❌ Permission denied - check Firestore rules')
      } else {
        console.error(`❌ Error: ${errorMessage}`)
      }
      
      setStats({ totalUsers: 0, totalActivities: 0, totalCalories: 0, totalMeditations: 0 })
      setChartData({ weeklyActivity: [], dailyCalories: [], detailedStats: [], userGrowth: [] })
      setStatTrends({ users: 0, activities: 0, calories: 0, meditations: 0 })
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadStats()
  }
  }, [authLoading, uid, loadStats])


  // Use real data from Firestore or fallback mock when empty
  const userGrowthData = chartData.userGrowth.length > 0 ? chartData.userGrowth :
    Array.from({ length: 12 }).map((_, i) => ({
      name: `T${i + 1}`,
      value: Math.round(50 + i * 10 + Math.random() * 20)
    }))

  const activityData = chartData.weeklyActivity.length > 0 ? chartData.weeklyActivity : 
    Array.from({ length: 7 }).map((_, i) => ({
    name: ['T2','T3','T4','T5','T6','T7','CN'][i],
    value: Math.round(500 + Math.random() * 300)
  }))

  const caloriesData = chartData.dailyCalories.length > 0 ? chartData.dailyCalories :
    Array.from({ length: 30 }).map((_, i) => ({
    name: `${i+1}`,
    value: Math.round(8000 + Math.random() * 2000)
  }))

  const handleExportCSV = () => {
    const reportData = [
      { type: 'Users', count: stats.totalUsers },
      { type: 'Activities', count: stats.totalActivities },
      { type: 'Calories', count: stats.totalCalories },
      { type: 'Meditations', count: stats.totalMeditations }
    ]
    exportToCSV(reportData, `tzone-report-${new Date().toISOString().split('T')[0]}`)
  }

  const handleExportExcel = () => {
    const reportData = [
      { Loại: 'Người dùng', 'Số lượng': stats.totalUsers },
      { Loại: 'Hoạt động', 'Số lượng': stats.totalActivities },
      { Loại: 'Calo', 'Số lượng': stats.totalCalories },
      { Loại: 'Thiền', 'Số lượng': stats.totalMeditations }
    ]
    exportToExcel(reportData, `tzone-report-${new Date().toISOString().split('T')[0]}`)
  }

  if (authLoading || loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-white/60 mt-4">Đang tải báo cáo...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">📊 Báo cáo & Thống kê</h1>
          <p className="text-white/60 mt-1">Phân tích chi tiết hoạt động hệ thống</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setDateRange('week')} className={`px-4 py-2 rounded-lg ${dateRange === 'week' ? 'bg-orange-500' : 'bg-white/10'} hover:opacity-90`}>
            Tuần
          </button>
          <button onClick={() => setDateRange('month')} className={`px-4 py-2 rounded-lg ${dateRange === 'month' ? 'bg-orange-500' : 'bg-white/10'} hover:opacity-90`}>
            Tháng
          </button>
          <button onClick={() => setDateRange('year')} className={`px-4 py-2 rounded-lg ${dateRange === 'year' ? 'bg-orange-500' : 'bg-white/10'} hover:opacity-90`}>
            Năm
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard 
          label="Tổng người dùng" 
          value={stats.totalUsers.toLocaleString()} 
          icon="👥" 
          trend={statTrends.users >= 0 ? 'up' : 'down'} 
          trendValue={`${statTrends.users >= 0 ? '+' : ''}${statTrends.users.toFixed(1)}%`}
          color="blue"
        />
        <StatCard 
          label="Tổng hoạt động" 
          value={stats.totalActivities.toLocaleString()} 
          icon="💪" 
          trend={statTrends.activities >= 0 ? 'up' : 'down'}
          trendValue={`${statTrends.activities >= 0 ? '+' : ''}${statTrends.activities.toFixed(1)}%`}
          color="green"
        />
        <StatCard 
          label="Calo tiêu thụ" 
          value={`${(stats.totalCalories / 1000).toFixed(1)}K`} 
          icon="🔥" 
          trend={statTrends.calories >= 0 ? 'up' : 'down'}
          trendValue={`${statTrends.calories >= 0 ? '+' : ''}${statTrends.calories.toFixed(1)}%`}
          color="orange"
        />
        <StatCard 
          label="Phiên thiền" 
          value={stats.totalMeditations.toLocaleString()} 
          icon="🧘" 
          trend={statTrends.meditations >= 0 ? 'up' : 'down'}
          trendValue={`${statTrends.meditations >= 0 ? '+' : ''}${statTrends.meditations.toFixed(1)}%`}
          color="purple"
        />
      </div>

      {/* User Growth Chart */}
      <div className="tz-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">Tăng trưởng người dùng</h3>
            <p className="text-sm text-white/50">12 tháng gần nhất</p>
          </div>
          <div className="flex gap-2">
            <button className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-sm">Tháng</button>
            <button className="px-3 py-1 rounded-lg bg-white/10 text-sm">Năm</button>
          </div>
        </div>
        <LineArea data={userGrowthData} color="#1e3a8a" />
      </div>

      {/* Activity & Calories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="tz-card p-6">
          <h3 className="text-lg font-semibold mb-4">Hoạt động theo tuần</h3>
          <BarStack data={activityData} color="#ff6a00" />
        </div>
        <div className="tz-card p-6">
          <h3 className="text-lg font-semibold mb-4">Calo tiêu thụ (30 ngày)</h3>
          <LineArea data={caloriesData} color="#10b981" />
        </div>
      </div>

      {/* Detailed Stats Table */}
      <div className="tz-card p-6">
        <h3 className="text-lg font-semibold mb-4">Thống kê chi tiết</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-white/5">
              <tr>
                <th className="px-4 py-3 text-left">Loại hoạt động</th>
                <th className="px-4 py-3 text-right">Số lượng</th>
                <th className="px-4 py-3 text-right">Thời gian (phút)</th>
                <th className="px-4 py-3 text-right">Calo</th>
                <th className="px-4 py-3 text-right">Tăng trưởng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {chartData.detailedStats.length > 0 ? (
                chartData.detailedStats.map((row: any, i: number) => (
                  <tr key={i} className="hover:bg-white/5">
                    <td className="px-4 py-3 font-medium">{row.activityType}</td>
                    <td className="px-4 py-3 text-right">{row.quantity.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{row.duration.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{row.calories.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-green-400">{row.growth}</span>
                    </td>
                  </tr>
                ))
              ) : (
                [
                { type: '🏃 Chạy bộ', count: 3420, time: 102600, calories: 1536000, growth: '+12%' },
                { type: '💪 Gym', count: 2150, time: 129000, calories: 1806000, growth: '+8%' },
                { type: '🧘 Yoga', count: 1890, time: 85050, calories: 510300, growth: '+23%' },
                { type: '🧘‍♀️ Thiền', count: 8956, time: 179120, calories: 358240, growth: '+34%' },
                { type: '🚴 Đạp xe', count: 1240, time: 62000, calories: 744000, growth: '+5%' },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-white/5">
                  <td className="px-4 py-3 font-medium">{row.type}</td>
                  <td className="px-4 py-3 text-right">{row.count.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">{row.time.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">{row.calories.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-green-400">{row.growth}</span>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Options */}
      <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
        <h3 className="text-lg font-semibold mb-4 text-white">Xuất báo cáo</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={handleExportExcel} className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-500/20 to-cyan-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 transition-colors">
            📊 Xuất Excel
          </button>
          <button onClick={() => exportToPDF([], 'tzone-report', 'T-Zone Report')} className="px-4 py-2 rounded-lg bg-gradient-to-r from-green-500/20 to-emerald-500/20 hover:bg-green-500/30 text-green-300 border border-green-500/30 transition-colors">
            📄 Xuất PDF
          </button>
          <button onClick={handleExportCSV} className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500/20 to-amber-500/20 hover:bg-orange-500/30 text-orange-300 border border-orange-500/30 transition-colors">
            📈 Xuất CSV
          </button>
        </div>
        <p className="text-xs text-white/50 mt-3">💡 Báo cáo được lấy trực tiếp từ Firebase Firestore</p>
      </div>
    </div>
  )
}
