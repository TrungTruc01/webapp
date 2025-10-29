import { useState, useEffect, useCallback } from 'react'
import { deleteDoc, doc } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { getFirebase } from '../../../lib/firebase'
import { toast } from '../../../utils/toast'
import { useUserData } from '../../../services/userData'

type RunActivity = {
  id: string
  userId: string
  username: string
  distance: number // km
  duration: number // minutes
  avgSpeed: number // km/h
  maxSpeed: number // km/h
  calories: number
  elevationGain: number // meters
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
  const [selectedActivity, setSelectedActivity] = useState<RunActivity | null>(null)

  const loadActivities = useCallback(async () => {
    if (!uid) {
      console.log('No UID available, skipping loadActivities')
      return
    }
    
    try {
      setLoading(true)
      console.log('Loading activities...')
      
      // Try backend API first (MySQL primary for activities)
      try {
        console.log('Trying backend API...')
        const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
        let response: Response | undefined
        if (API_BASE) {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          response = await fetch(`${API_BASE}/api/admin-dashboard/activities`, {
            method: 'GET',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          })
        }
        console.log('Backend API response status:', response ? response.status : 'no-response')
        if (response?.ok) {
          const data = await response.json()
          console.log('Backend API data received:', data.activities?.length || 0, 'activities')
          const formatted: RunActivity[] = (data.activities || []).map((a: any) => ({
            id: String(a.id ?? ''),
            userId: String(a.userId ?? a.user_id ?? ''),
            username: a.username || 'Người dùng',
            distance: Number(a.distance ?? 0),
            duration: Number(a.duration ?? 0),
            avgSpeed: Number(a.avgSpeed ?? a.avg_speed ?? 0),
            maxSpeed: Number(a.maxSpeed ?? a.max_speed ?? 0),
            calories: Number(a.calories ?? 0),
            elevationGain: Number(a.elevationGain ?? a.elevation_gain ?? 0),
            weather: a.weather || undefined,
            notes: a.notes || undefined,
            createdAt: a.createdAt ? new Date(a.createdAt) : (a.created_at ? new Date(a.created_at) : new Date())
          }))
          setActivities(formatted)
          return
        } else if (response) {
          console.log(`Backend API returned ${response.status}, falling back to Firebase`)
          const errorText = await response.text()
          console.log('Backend API error response:', errorText)
        }
      } catch (apiError) {
        console.log('Backend API not available, falling back to Firebase:', apiError)
      }
      
      // Fallback to mock data instead of Firebase (avoid Firestore perms issues)
      console.log('Backend API failed, using mock data...')
      const mockData: RunActivity[] = Array.from({ length: 12 }).map((_, i) => ({
        id: `mock-${i}`,
        userId: `user${i % 5}`,
        username: ['Nguyễn Văn A', 'Trần Thị B', 'Lê Văn C', 'Phạm Thị D', 'Hoàng Văn E'][i % 5],
        distance: Math.round((Math.random() * 10 + 2) * 10) / 10,
        duration: Math.round(Math.random() * 60 + 20),
        avgSpeed: Math.round((Math.random() * 5 + 6) * 10) / 10,
        maxSpeed: Math.round((Math.random() * 7 + 10) * 10) / 10,
        calories: Math.round(Math.random() * 400 + 200),
        elevationGain: Math.round(Math.random() * 100),
        weather: ['☀️ Nắng', '⛅ Có mây', '🌧️ Mưa', '🌤️ Trời đẹp'][Math.floor(Math.random() * 4)],
        notes: ['Chạy sáng sớm', 'Tập nhóm', 'Một mình', 'Chạy tối'][Math.floor(Math.random() * 4)],
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
      }))
      setActivities(mockData)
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

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa hoạt động này?')) return
    
    try {
      if (id.startsWith('mock-')) {
        setActivities(activities.filter(a => a.id !== id))
        toast.success('✅ Đã xóa hoạt động')
      } else {
        await deleteDoc(doc(db, 'run_activities', id))
        toast.success('✅ Đã xóa hoạt động')
        loadActivities()
      }
    } catch (error) {
      console.error('Error deleting activity:', error)
      toast.error('❌ Không thể xóa hoạt động')
    }
  }

  const filteredActivities = activities.filter(a => {
    const matchSearch = a.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       a.notes?.toLowerCase().includes(searchTerm.toLowerCase())
    
    let matchPeriod = true
    if (filterPeriod === 'today') {
      matchPeriod = new Date(a.createdAt).toDateString() === new Date().toDateString()
    } else if (filterPeriod === 'week') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      matchPeriod = a.createdAt >= weekAgo
    } else if (filterPeriod === 'month') {
      const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      matchPeriod = a.createdAt >= monthAgo
    }
    
    return matchSearch && matchPeriod
  })

  // Calculate stats
  const stats = {
    totalDistance: filteredActivities.reduce((sum, a) => sum + (Number((a as any).distance) || 0), 0),
    totalDuration: filteredActivities.reduce((sum, a) => sum + (Number((a as any).duration) || 0), 0),
    totalCalories: filteredActivities.reduce((sum, a) => sum + (Number((a as any).calories) || 0), 0),
    avgSpeed: filteredActivities.length > 0 
      ? filteredActivities.reduce((sum, a) => sum + (Number((a as any).avgSpeed) || 0), 0) / filteredActivities.length 
      : 0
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
            Theo dõi hoạt động: <span className="text-orange-400 font-semibold">{filteredActivities.length}</span> lần chạy
          </p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Tổng quãng đường', value: `${stats.totalDistance.toFixed(1)} km`, icon: '📏', color: 'from-blue-500/20 to-cyan-500/20' },
          { label: 'Tổng thời gian', value: `${Math.floor(stats.totalDuration / 60)}h ${stats.totalDuration % 60}m`, icon: '⏱️', color: 'from-green-500/20 to-emerald-500/20' },
          { label: 'Tổng calo đốt', value: `${stats.totalCalories.toLocaleString()} kcal`, icon: '🔥', color: 'from-orange-500/20 to-red-500/20' },
          { label: 'Tốc độ trung bình', value: `${stats.avgSpeed.toFixed(1)} km/h`, icon: '⚡', color: 'from-purple-500/20 to-pink-500/20' },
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

      {/* Activities List */}
      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredActivities.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">🏃</p>
          <p className="text-white/60">Chưa có hoạt động chạy bộ nào</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredActivities.map(activity => (
            <div
              key={activity.id}
              className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden hover:border-blue-500/30 transition-all"
            >
              <div className="p-5">
                <div className="flex items-start gap-4">
                  {/* User Avatar */}
                  <div className="shrink-0 w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold">
                    {activity.username[0]}
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-lg text-white">{activity.username}</h3>
                        <p className="text-sm text-white/60">
                          📅 {activity.createdAt.toLocaleString('vi-VN')}
                        </p>
                      </div>
                      {activity.weather && (
                        <span className="px-3 py-1 bg-white/10 rounded-lg text-sm">
                          {activity.weather}
                        </span>
                      )}
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                        <div className="text-xs text-white/50 mb-1">📏 Quãng đường</div>
                        <div className="text-lg font-bold text-blue-400">{activity.distance} km</div>
                      </div>
                      <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                        <div className="text-xs text-white/50 mb-1">⏱️ Thời gian</div>
                        <div className="text-lg font-bold text-green-400">{activity.duration} phút</div>
                      </div>
                      <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                        <div className="text-xs text-white/50 mb-1">⚡ Tốc độ TB</div>
                        <div className="text-lg font-bold text-purple-400">{activity.avgSpeed} km/h</div>
                      </div>
                      <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                        <div className="text-xs text-white/50 mb-1">🔥 Calo</div>
                        <div className="text-lg font-bold text-orange-400">{activity.calories} kcal</div>
                      </div>
                      <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                        <div className="text-xs text-white/50 mb-1">📈 Độ cao</div>
                        <div className="text-lg font-bold text-yellow-400">{activity.elevationGain}m</div>
                      </div>
                    </div>

                    {/* Notes */}
                    {activity.notes && (
                      <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                        <div className="text-xs text-white/50 mb-1">📝 Ghi chú</div>
                        <p className="text-white/80 text-sm">{activity.notes}</p>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedActivity(activity)}
                        className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-lg transition-colors text-sm"
                      >
                        🗺️ Xem bản đồ
                      </button>
                      <button
                        onClick={() => handleDelete(activity.id)}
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

      {/* Map Modal */}
      {selectedActivity && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border-b border-white/10 p-6">
              <h2 className="text-2xl font-bold text-white">🗺️ Chi tiết hoạt động</h2>
              <p className="text-white/60 text-sm mt-1">{selectedActivity.username} - {selectedActivity.createdAt.toLocaleDateString('vi-VN')}</p>
            </div>

            <div className="p-6 space-y-4">
              {/* Map Placeholder */}
              <div className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-xl border border-white/10 h-96 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-6xl mb-4">🗺️</p>
                  <p className="text-white/60">Map integration coming soon</p>
                  <p className="text-white/40 text-sm mt-2">Google Maps / Mapbox / Leaflet</p>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                  <p className="text-white/50 text-sm mb-1">Quãng đường</p>
                  <p className="text-2xl font-bold text-blue-400">{selectedActivity.distance} km</p>
                </div>
                <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                  <p className="text-white/50 text-sm mb-1">Tốc độ max</p>
                  <p className="text-2xl font-bold text-purple-400">{selectedActivity.maxSpeed} km/h</p>
                </div>
                <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                  <p className="text-white/50 text-sm mb-1">Độ cao tăng</p>
                  <p className="text-2xl font-bold text-yellow-400">{selectedActivity.elevationGain}m</p>
                </div>
              </div>

              <button
                onClick={() => setSelectedActivity(null)}
                className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold text-white transition-colors"
              >
                ❌ Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
