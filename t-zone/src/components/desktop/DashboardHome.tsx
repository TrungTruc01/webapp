import { useState, useEffect } from 'react'
import { getApiBase } from '../../utils/apiConfig'

function Card({ title, value, icon }: { title: string; value: string; icon: string }) {
  return (
    <div className="tz-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-white/60">{title}</div>
          <div className="text-2xl font-bold">{value}</div>
        </div>
        <div className="text-2xl">{icon}</div>
      </div>
    </div>
  )
}

export function DashboardHome() {
  const [userData, setUserData] = useState({
    steps: 0,
    distanceKm: 0,
    calories: 0,
    heartRate: 0,
    meditationMinutes: 0,
    sleepHours: 0,
    goalSteps: 10000
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadUserData = async () => {
      try {
        setLoading(true)
        const currentUser = localStorage.getItem('currentUser') || 'test_user_data'
        
        // Fetch user data from API
        const API_BASE = getApiBase()
        if (!API_BASE) {
          throw new Error('API_BASE not configured')
        }
        const response = await fetch(`${API_BASE}/api/user-data/${currentUser}`)
        if (response.ok) {
          const data = await response.json()
          setUserData({
            steps: data.steps || 0,
            distanceKm: data.distanceKm || 0,
            calories: data.calories || 0,
            heartRate: data.heartRate || 0,
            meditationMinutes: data.meditationMinutes || 0,
            sleepHours: data.sleepHours || 0,
            goalSteps: data.goalSteps || 10000
          })
        }
      } catch (error) {
        console.error('Error loading user data:', error)
      } finally {
        setLoading(false)
      }
    }
    
    loadUserData()
  }, [])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="tz-card p-4 animate-pulse">
              <div className="flex items-center justify-between">
                <div>
                  <div className="h-3 bg-white/20 rounded mb-2"></div>
                  <div className="h-8 bg-white/20 rounded"></div>
                </div>
                <div className="w-8 h-8 bg-white/20 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <Card title="Số bước hôm nay" value={`${userData.steps.toLocaleString('vi-VN')} bước`} icon="👣" />
        <Card title="Quãng đường" value={`${userData.distanceKm} km`} icon="🏃" />
        <Card title="Calo" value={`${userData.calories} kcal`} icon="🔥" />
        <Card title="Nhịp tim" value={`${userData.heartRate} bpm`} icon="❤️" />
        <Card title="Thời gian thiền" value={`${userData.meditationMinutes} phút`} icon="🧘" />
        <Card title="Giấc ngủ" value={`${userData.sleepHours}h`} icon="😴" />
      </div>

      <div className="tz-card p-5 bg-gradient-to-r from-[#ff6a00]/10 to-[#1e3a8a]/10 border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-white/70">Mục tiêu bước hôm nay</div>
            <div className="text-3xl font-extrabold">{userData.goalSteps.toLocaleString('vi-VN')}</div>
          </div>
          <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Cập nhật mục tiêu</button>
        </div>
      </div>
    </div>
  )
}


