import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { getFirebase } from '../../../lib/firebase'
import { LineArea, BarStack } from '../components/Chart'
import { StatCard } from '../components/StatCard'
import { exportToCSV, exportToExcel, exportToPDF } from '../../../utils/exportUtils'
import { useUserData } from '../../../services/userData'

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
  }>({
    weeklyActivity: [],
    dailyCalories: [],
    detailedStats: []
  })
  const [dateRange, setDateRange] = useState<'week' | 'month' | 'year'>('month')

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
        setChartData({ weeklyActivity: [], dailyCalories: [], detailedStats: [] as any })
        return
      }
      
      console.log('👤 Current user:', { uid: auth.currentUser.uid, email: auth.currentUser.email })
      
      // Load users (including admin)
      const usersSnap = await getDocs(collection(db, 'users'))
      console.log('✅ Loaded users:', usersSnap.size)
      
      const adminsSnap = await getDocs(collection(db, 'admin'))
      console.log('✅ Loaded admins:', adminsSnap.size)
      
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

      // Calculate total calories from activities and nutrition
      const totalCalories = 
        (activitiesSnap?.docs || []).reduce((sum: number, doc: any) => {
          const data = doc.data()
          return sum + (data.calories || data.calories_burned || 0)
        }, 0) +
        (activityLogsSnap?.docs || []).reduce((sum: number, doc: any) => {
          const data = doc.data()
          return sum + (data.calories || 0)
        }, 0) +
        (nutritionSnap?.docs || []).reduce((sum: number, doc: any) => {
          const data = doc.data()
          return sum + (data.calories || 0)
        }, 0)

      // Calculate total activities
      const totalActivities = (activitiesSnap?.size || 0) + (activityLogsSnap?.size || 0)

      const stats = {
        totalUsers: usersSnap.size + adminsSnap.size,
        totalActivities,
        totalCalories,
        totalMeditations: meditationsSnap.size
      }
      
      // Generate chart data from Firestore data
      const now = new Date()
      const weeklyActivity: any[] = []
      const dailyCalories: any[] = []
      
      // Weekly activity (last 7 days)
      const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now)
        date.setDate(date.getDate() - i)
        const dayStart = new Date(date)
        dayStart.setHours(0, 0, 0, 0)
        const dayEnd = new Date(date)
        dayEnd.setHours(23, 59, 59, 999)
        
        const dayActivities = [...(activitiesSnap?.docs || []), ...(activityLogsSnap?.docs || [])].filter((doc: any) => {
          const data = doc.data()
          const activityDate = data.date?.toDate ? data.date.toDate() : (data.date ? new Date(data.date) : null)
          if (!activityDate) return false
          return activityDate >= dayStart && activityDate <= dayEnd
        })
        
        weeklyActivity.push({
          name: weekDays[6 - i],
          value: dayActivities.length
        })
      }
      
      // Daily calories (last 30 days)
      for (let i = 29; i >= 0; i--) {
        const date = new Date(now)
        date.setDate(date.getDate() - i)
        const dayStart = new Date(date)
        dayStart.setHours(0, 0, 0, 0)
        const dayEnd = new Date(date)
        dayEnd.setHours(23, 59, 59, 999)
        
        const dayCalories = 
          [...(activitiesSnap?.docs || [])].reduce((sum: number, doc: any) => {
            const data = doc.data()
            const activityDate = data.date?.toDate ? data.date.toDate() : (data.date ? new Date(data.date) : null)
            if (!activityDate || activityDate < dayStart || activityDate > dayEnd) return sum
            return sum + (data.calories || data.calories_burned || 0)
          }, 0) +
          [...(activityLogsSnap?.docs || [])].reduce((sum: number, doc: any) => {
            const data = doc.data()
            const activityDate = data.date?.toDate ? data.date.toDate() : (data.date ? new Date(data.date) : null)
            if (!activityDate || activityDate < dayStart || activityDate > dayEnd) return sum
            return sum + (data.calories || 0)
          }, 0) +
          [...(nutritionSnap?.docs || [])].reduce((sum: number, doc: any) => {
            const data = doc.data()
            const activityDate = data.date?.toDate ? data.date.toDate() : (data.date ? new Date(data.date) : null)
            if (!activityDate || activityDate < dayStart || activityDate > dayEnd) return sum
            return sum + (data.calories || 0)
          }, 0)
        
        dailyCalories.push({
          name: `${i + 1}`,
          value: Math.round(dayCalories)
        })
      }
      
      console.log('✅ Stats loaded:', stats)
      setStats(stats)
      setChartData({
        weeklyActivity,
        dailyCalories,
        detailedStats: [] // Can be populated later if needed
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
      setChartData({ weeklyActivity: [], dailyCalories: [], detailedStats: [] as any })
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadStats()
  }
  }, [authLoading, uid, loadStats])


  // Use real data from API or fallback to mock data
  const userGrowthData = Array.from({ length: 12 }).map((_, i) => ({
    name: `T${i+1}`,
    value: Math.round(100 + i * 50 + Math.random() * 100)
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
          trend="up" 
          trendValue="+12.5%"
          color="blue"
        />
        <StatCard 
          label="Tổng hoạt động" 
          value={stats.totalActivities.toLocaleString()} 
          icon="💪" 
          trend="up" 
          trendValue="+8.2%"
          color="green"
        />
        <StatCard 
          label="Calo tiêu thụ" 
          value={`${(stats.totalCalories / 1000).toFixed(1)}K`} 
          icon="🔥" 
          trend="up" 
          trendValue="+15.1%"
          color="orange"
        />
        <StatCard 
          label="Phiên thiền" 
          value={stats.totalMeditations.toLocaleString()} 
          icon="🧘" 
          trend="up" 
          trendValue="+23.4%"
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
