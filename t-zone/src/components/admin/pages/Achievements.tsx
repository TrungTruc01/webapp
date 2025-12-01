import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, updateDoc, deleteDoc, doc, setDoc } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { getFirebase } from '../../../lib/firebase'
import { useUserData } from '../../../services/userData'
import { getApiBase, isBackendAvailable } from '../../../utils/apiConfig'

type ProgressKey = '7days' | '30days' | '50sessions' | '3000kcal' | '5000kcal' | '100km' | '200km' | '10challenges' | '5community'

type Achievement = {
  id: string
  title: string
  description: string
  tier: 'bronze' | 'silver' | 'gold' | 'platinum'
  category: 'running' | 'meditation' | 'nutrition' | 'strength' | 'social' | 'challenge'
  rewardPoints: number
  requirements: string[]
  icon: string
  unlockedCount: number
  isActive: boolean
  progressKey?: ProgressKey
  createdAt: Date
}

export default function Achievements() {
  const { uid, loading: authLoading } = useUserData()
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingAchievement, setEditingAchievement] = useState<Achievement | null>(null)
  const [formData, setFormData] = useState<Partial<Achievement>>({})
  const [searchTerm, setSearchTerm] = useState('')
  const [filterTier, setFilterTier] = useState<string>('all')

  const loadAchievements = useCallback(async () => {
    if (!uid) return
    
    try {
      setLoading(true)
      
      // Try backend API first (Firebase primary for achievements)
      const API_BASE = getApiBase()
      if (API_BASE && await isBackendAvailable()) {
          try {
            const { auth } = getFirebase()
            const token = await auth.currentUser?.getIdToken()
            const controller = new AbortController()
            const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout
            
            const response = await fetch(`${API_BASE}/api/admin-dashboard/achievements`, {
              signal: controller.signal,
              mode: 'cors',
              headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            })
            clearTimeout(timeoutId)
            
            if (response && response.ok) {
              const data = await response.json()
              if (Array.isArray(data.achievements) && data.achievements.length > 0) {
                setAchievements(data.achievements)
                return
              }
              console.log('API returned no achievement array, using Firestore fallback')
            }
          } catch (apiError: any) {
            // Silently fallback to Firestore - backend may have become unavailable
            if (apiError?.name !== 'AbortError' && apiError?.message && !apiError.message.includes('ERR_CONNECTION_REFUSED') && !apiError.message.includes('Failed to fetch')) {
              console.log('Backend API error, using Firestore:', apiError)
            }
          }
      }
      
      // Fallback to Firebase
      try {
        const { auth } = getFirebase()
        if (!auth.currentUser || auth.currentUser.isAnonymous) {
          setAchievements([])
          return
        }
      } catch {}
      const snapshot = await getDocs(collection(db, 'achievements'))
      const data = snapshot.docs.map(doc => {
        const payload = doc.data() as any
        return {
          id: doc.id,
          title: payload.title || 'Thành tích',
          description: payload.description || '',
          tier: (payload.tier || 'bronze') as Achievement['tier'],
          category: (payload.category || 'running') as Achievement['category'],
          rewardPoints: Number(payload.rewardPoints || 0),
          requirements: Array.isArray(payload.requirements) ? payload.requirements : [],
          icon: payload.icon || '🏆',
          unlockedCount: Number(payload.unlockedCount || 0),
          isActive: payload.isActive !== false,
          createdAt: payload.createdAt?.toDate ? payload.createdAt.toDate() : new Date()
        }
      })
      setAchievements(data)
    } catch (error) {
      console.error('Error loading achievements:', error)
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadAchievements()
    }
  }, [authLoading, uid, loadAchievements])

  const filteredAchievements = achievements.filter(a => {
    const matchSearch = a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       a.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchTier = filterTier === 'all' || a.tier === filterTier
    return matchSearch && matchTier
  })

  function handleAdd() {
    setEditingAchievement(null)
    setFormData({
      tier: 'bronze',
      category: 'running',
      rewardPoints: 50,
      unlockedCount: 0,
      isActive: true,
      icon: '🏆',
      requirements: [],
      progressKey: '7days'
    })
    setShowModal(true)
  }

  function handleEdit(achievement: Achievement) {
    setEditingAchievement(achievement)
    setFormData(achievement)
    setShowModal(true)
  }

  async function handleSave() {
    if (!formData.title || !formData.description) {
      alert('Vui lòng điền đầy đủ thông tin bắt buộc')
      return
    }

    try {
      const API_BASE = getApiBase()
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()

      const payload: any = {
        title: formData.title,
        description: formData.description,
        tier: formData.tier || 'bronze',
        category: formData.category || 'running',
        rewardPoints: formData.rewardPoints ?? 0,
        requirements: Array.isArray(formData.requirements) ? formData.requirements : [],
        icon: formData.icon || '🏆',
        isActive: formData.isActive !== false,
        progressKey: formData.progressKey || undefined,
      }

      const useBackend = API_BASE && await isBackendAvailable()

      if (editingAchievement && useBackend) {
        // Update via backend (MySQL + Firestore sync)
        const resp = await fetch(`${API_BASE}/api/admin-dashboard/achievements/${editingAchievement.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          mode: 'cors',
          body: JSON.stringify(payload),
        })

        if (!resp.ok) {
          console.warn('⚠️ Backend updateAchievement failed, falling back to Firestore only')
          await updateDoc(doc(db, 'achievements', editingAchievement.id), formData as any)
        }
        alert('✅ Cập nhật thành công!')
      } else if (!editingAchievement && useBackend) {
        // Create via backend
        const resp = await fetch(`${API_BASE}/api/admin-dashboard/achievements`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          mode: 'cors',
          body: JSON.stringify(payload),
        })

        if (resp.ok) {
          alert('✅ Thêm thành tích (MySQL + Firestore) thành công!')
        } else {
          console.warn('⚠️ Backend createAchievement failed, falling back to Firestore only')
          // Fallback: create in Firestore as before
          const snap = await getDocs(collection(db, 'achievements'))
          const existingIds = new Set(snap.docs.map(d => d.id))
          let maxNum = 0
          existingIds.forEach(id => {
            const match = id.match(/^ach[_-](\d{3,})$/)
            if (match) {
              const num = parseInt(match[1], 10)
              if (!Number.isNaN(num)) maxNum = Math.max(maxNum, num)
            }
          })
          let nextNum = maxNum + 1
          let nextId = `ach_${String(nextNum).padStart(3, '0')}`
          while (existingIds.has(nextId)) {
            nextNum += 1
            nextId = `ach_${String(nextNum).padStart(3, '0')}`
          }

          await setDoc(doc(db, 'achievements', nextId), {
            ...formData,
            createdAt: new Date()
          } as any)
          alert('✅ Thêm thành công!')
        }
      } else {
        // Backend not available: keep current Firestore-only behaviour
        if (editingAchievement) {
          await updateDoc(doc(db, 'achievements', editingAchievement.id), formData as any)
          alert('✅ Cập nhật thành công!')
        } else {
          const snap = await getDocs(collection(db, 'achievements'))
          const existingIds = new Set(snap.docs.map(d => d.id))
          let maxNum = 0
          existingIds.forEach(id => {
            const match = id.match(/^ach[_-](\d{3,})$/)
            if (match) {
              const num = parseInt(match[1], 10)
              if (!Number.isNaN(num)) maxNum = Math.max(maxNum, num)
            }
          })
          let nextNum = maxNum + 1
          let nextId = `ach_${String(nextNum).padStart(3, '0')}`
          while (existingIds.has(nextId)) {
            nextNum += 1
            nextId = `ach_${String(nextNum).padStart(3, '0')}`
          }

          await setDoc(doc(db, 'achievements', nextId), {
            ...formData,
            createdAt: new Date()
          } as any)
          alert('✅ Thêm thành công!')
        }
      }
      setShowModal(false)
      loadAchievements()
    } catch (error) {
      console.error('Error saving achievement:', error)
      alert('❌ Lỗi khi lưu')
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Bạn có chắc muốn xóa thành tích này?')) return
    try {
      const API_BASE = getApiBase()
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()

      let deletedViaApi = false
      if (API_BASE && await isBackendAvailable()) {
        try {
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/achievements/${id}`, {
            method: 'DELETE',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            mode: 'cors',
          })
          if (resp.ok) {
            deletedViaApi = true
          } else {
            console.warn('⚠️ Backend deleteAchievement failed, status:', resp.status)
          }
        } catch (err) {
          console.warn('⚠️ Backend deleteAchievement threw error, falling back to Firestore:', err)
        }
      }

      if (!deletedViaApi) {
        await deleteDoc(doc(db, 'achievements', id))
      }

      alert('✅ Đã xóa')
      loadAchievements()
    } catch (error) {
      console.error('Error deleting achievement:', error)
      alert('❌ Không thể xóa')
    }
  }

  const tierLabels = { 
    bronze: '🥉 Đồng', 
    silver: '🥈 Bạc', 
    gold: '🥇 Vàng', 
    platinum: '💎 Bạch kim' 
  }

  const tierColors = { 
    bronze: 'text-orange-400', 
    silver: 'text-gray-300', 
    gold: 'text-yellow-400', 
    platinum: 'text-purple-400' 
  }

  const progressKeyOptions: { value: ProgressKey; label: string }[] = [
    { value: '7days', label: '7 ngày liên tiếp' },
    { value: '30days', label: '30 ngày liên tiếp' },
    { value: '50sessions', label: '50 buổi tập' },
    { value: '3000kcal', label: '3000 kcal đốt cháy' },
    { value: '5000kcal', label: '5000 kcal đốt cháy' },
    { value: '100km', label: '100 km chạy' },
    { value: '200km', label: '200 km chạy' },
    { value: '10challenges', label: 'Hoàn thành 10 thử thách' },
    { value: '5community', label: 'Tham gia 5 hoạt động cộng đồng' },
  ]

  const categoryLabels = { 
    running: '🏃 Chạy bộ', 
    meditation: '🧘 Thiền', 
    nutrition: '🥗 Dinh dưỡng', 
    strength: '💪 Sức mạnh', 
    social: '👥 Xã hội',
    challenge: '🏆 Thử thách'
  }

  if (authLoading || loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-white/60 mt-4">Đang tải thành tích...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            🏆 Quản lý Thành tích
          </h1>
          <p className="text-white/60 mt-1">
            Tổng số: <span className="text-orange-400 font-semibold">{filteredAchievements.length}</span> thành tích
          </p>
        </div>
        <button onClick={handleAdd} className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90">
          ➕ Thêm Thành tích
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <input
          type="text"
          placeholder="🔍 Tìm kiếm thành tích..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 bg-white/5 rounded-lg px-4 py-2 outline-none placeholder-white/40"
        />
        <select
          value={filterTier}
          onChange={(e) => setFilterTier(e.target.value)}
          className="bg-white/5 rounded-lg px-4 py-2 outline-none"
        >
          <option value="all">Tất cả cấp độ</option>
          <option value="bronze">🥉 Đồng</option>
          <option value="silver">🥈 Bạc</option>
          <option value="gold">🥇 Vàng</option>
          <option value="platinum">💎 Bạch kim</option>
        </select>
      </div>

      {/* Achievements Grid */}
      {filteredAchievements.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">🏆</p>
          <p className="text-white/60">Chưa có thành tích nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAchievements.map((achievement) => (
            <div key={achievement.id} className="tz-card p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold flex items-center gap-2">
                    <span className="text-2xl">{achievement.icon}</span>
                    {achievement.title}
                  </h3>
                  <p className="text-sm text-white/60">{categoryLabels[achievement.category]}</p>
                </div>
                <span className={`text-xs ${tierColors[achievement.tier]}`}>
                  {tierLabels[achievement.tier]}
                </span>
              </div>

              <p className="text-xs text-white/50 mb-3 line-clamp-2">{achievement.description}</p>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">Điểm thưởng:</span>
                  <span className="text-orange-400">{achievement.rewardPoints} pts</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">Đã mở khóa:</span>
                  <span className="text-green-400">{achievement.unlockedCount} người</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">Trạng thái:</span>
                  <span className={achievement.isActive ? 'text-green-400' : 'text-red-400'}>
                    {achievement.isActive ? 'Hoạt động' : 'Tạm dừng'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => handleEdit(achievement)} 
                  className="flex-1 px-3 py-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-sm transition-colors"
                >
                  ✏️ Sửa
                </button>
                <button 
                  onClick={() => handleDelete(achievement.id)} 
                  className="px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-sm transition-colors"
                >
                  🗑️ Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-b border-white/10 px-6 py-4 -mx-6 -mt-6 mb-6">
              <h2 className="text-2xl font-bold text-white">{editingAchievement ? 'Chỉnh sửa Thành tích' : 'Thêm Thành tích mới'}</h2>
              <p className="text-white/60 text-sm mt-1">Quản lý thành tích người dùng</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-1">Tiêu đề</label>
                <input
                  value={formData.title || ''}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm mb-1 text-white/70">Mô tả</label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                  rows={3}
                  placeholder="Mô tả chi tiết thành tích..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">Cấp độ</label>
                  <select
                    value={formData.tier || 'bronze'}
                    onChange={(e) => setFormData({...formData, tier: e.target.value as any})}
                    className="w-full bg-slate-900/50 border border-white/15 rounded-lg px-3 py-2 outline-none text-white focus:border-purple-400/60 focus:bg-black/40 transition-colors"
                  >
                    <option value="bronze">🥉 Đồng</option>
                    <option value="silver">🥈 Bạc</option>
                    <option value="gold">🥇 Vàng</option>
                    <option value="platinum">💎 Bạch kim</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm mb-1">Danh mục</label>
                  <select
                    value={formData.category || 'running'}
                    onChange={(e) => setFormData({...formData, category: e.target.value as any})}
                    className="w-full bg-slate-900/50 border border-white/15 rounded-lg px-3 py-2 outline-none text-white focus:border-purple-400/60 focus:bg-black/40 transition-colors"
                  >
                    <option value="running">🏃 Chạy bộ</option>
                    <option value="meditation">🧘 Thiền</option>
                    <option value="nutrition">🥗 Dinh dưỡng</option>
                    <option value="strength">💪 Sức mạnh</option>
                    <option value="social">👥 Xã hội</option>
                    <option value="challenge">🏆 Thử thách</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">Điểm thưởng</label>
                  <input
                    type="number"
                    value={formData.rewardPoints || 50}
                    onChange={(e) => setFormData({...formData, rewardPoints: parseInt(e.target.value)})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1">Icon</label>
                  <input
                    value={formData.icon || '🏆'}
                    onChange={(e) => setFormData({...formData, icon: e.target.value})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                    placeholder="🏆"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm mb-1 text-white/70">Yêu cầu (mỗi yêu cầu một dòng)</label>
                <textarea
                  value={Array.isArray(formData.requirements) ? formData.requirements.join('\n') : ''}
                  onChange={(e) => setFormData({...formData, requirements: e.target.value.split('\n').filter(r => r.trim())})}
                  className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                  rows={3}
                  placeholder="Chạy 100km&#10;Thiền 30 ngày liên tiếp&#10;Ăn đủ 3 bữa trong 1 tháng"
                />
              </div>

              <div>
                <label className="block text-sm mb-1 text-white/70">Loại tiến độ (dùng cho app người dùng)</label>
                <select
                  value={formData.progressKey || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    progressKey: (e.target.value || undefined) as ProgressKey | undefined
                  })}
                  className="w-full bg-slate-900/50 border border-white/15 rounded-lg px-3 py-2 outline-none text-white focus:border-purple-400/60 focus:bg-black/40 transition-colors"
                >
                  <option value="">-- Không theo dõi --</option>
                  {progressKeyOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <p className="text-xs text-white/40 mt-1">
                  Chọn cách hệ thống tính tiến độ (ví dụ: 100 km chạy, 5000 kcal...). Nếu để trống, thành tích chỉ hiển thị thông tin mà không có tiến độ.
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={handleSave} className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90 rounded-lg font-semibold text-white transition-colors">
                💾 Lưu Thành tích
              </button>
              <button onClick={() => setShowModal(false)} className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold text-white transition-colors">
                ❌ Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}