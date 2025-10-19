import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { useUserData } from '../../../services/userData'

type Challenge = {
  id: string
  title: string
  description: string
  category: 'running' | 'meditation' | 'nutrition' | 'strength' | 'cardio'
  difficulty: 'easy' | 'medium' | 'hard'
  duration: number // days
  rewardPoints: number
  requirements: string[]
  isActive: boolean
  startDate: Date
  endDate: Date
  participants: number
  completionRate: number
}

export default function Challenges() {
  const { uid, loading: authLoading } = useUserData()
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null)
  const [formData, setFormData] = useState<Partial<Challenge>>({})
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('all')

  const loadChallenges = useCallback(async () => {
    if (!uid) return
    
    try {
      setLoading(true)
      
      // Try backend API first (Firebase primary for challenges)
      try {
        const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:3000' : '')
        if (API_BASE) {
          const response = await fetch(`${API_BASE}/api/admin-dashboard/challenges`)
          if (response.ok) {
            const data = await response.json()
            // Ensure dates are properly formatted
            const formattedChallenges = (data.challenges || []).map((challenge: any) => ({
              ...challenge,
              startDate: challenge.startDate ? new Date(challenge.startDate) : new Date(),
              endDate: challenge.endDate ? new Date(challenge.endDate) : new Date(),
              duration: typeof challenge.duration === 'number' ? challenge.duration : 7,
              rewardPoints: typeof challenge.rewardPoints === 'number' ? challenge.rewardPoints : 100,
              participants: typeof challenge.participants === 'number' ? challenge.participants : 0,
              completionRate: typeof challenge.completionRate === 'number' ? challenge.completionRate : 0
            }))
            setChallenges(formattedChallenges)
            return
          }
        }
      } catch (apiError) {
        // Silently fall back to Firebase when no API base configured
      }
      
      // Fallback to Firebase
      const snapshot = await getDocs(collection(db, 'challenges'))
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        startDate: doc.data().startDate?.toDate() || new Date(),
        endDate: doc.data().endDate?.toDate() || new Date()
      } as Challenge))
      setChallenges(data)
    } catch (error) {
      console.error('Error loading challenges:', error)
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadChallenges()
    }
  }, [authLoading, uid, loadChallenges])

  const filteredChallenges = challenges.filter(c => {
    const matchSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       c.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchCategory = filterCategory === 'all' || c.category === filterCategory
    return matchSearch && matchCategory
  })

  function handleAdd() {
    setEditingChallenge(null)
    setFormData({
      category: 'running',
      difficulty: 'easy',
      duration: 7,
      rewardPoints: 100,
      requirements: [],
      isActive: true,
      startDate: new Date(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      participants: 0,
      completionRate: 0
    })
    setShowModal(true)
  }

  function handleEdit(challenge: Challenge) {
    setEditingChallenge(challenge)
    setFormData(challenge)
    setShowModal(true)
  }

  async function handleSave() {
    if (!formData.title || !formData.description) {
      alert('Vui lòng điền đầy đủ thông tin bắt buộc')
      return
    }

    try {
      if (editingChallenge) {
        await updateDoc(doc(db, 'challenges', editingChallenge.id), formData as any)
        alert('✅ Cập nhật thành công!')
      } else {
        await addDoc(collection(db, 'challenges'), {
          ...formData,
          createdAt: new Date()
        })
        alert('✅ Thêm thành công!')
      }
      setShowModal(false)
      loadChallenges()
    } catch (error) {
      console.error('Error saving challenge:', error)
      alert('❌ Lỗi khi lưu')
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Bạn có chắc muốn xóa thử thách này?')) return
    try {
      await deleteDoc(doc(db, 'challenges', id))
      alert('✅ Đã xóa')
      loadChallenges()
    } catch (error) {
      console.error('Error deleting challenge:', error)
      alert('❌ Không thể xóa')
    }
  }

  const categoryLabels = { 
    running: '🏃 Chạy bộ', 
    meditation: '🧘 Thiền', 
    nutrition: '🥗 Dinh dưỡng', 
    strength: '💪 Sức mạnh', 
    cardio: '❤️ Cardio' 
  }

  const difficultyColors = { 
    easy: 'text-green-400', 
    medium: 'text-yellow-400', 
    hard: 'text-red-400' 
  }

  if (authLoading || loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-white/60 mt-4">Đang tải thử thách...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            🎯 Quản lý Thử thách
          </h1>
          <p className="text-white/60 mt-1">
            Tổng số: <span className="text-orange-400 font-semibold">{filteredChallenges.length}</span> thử thách
          </p>
        </div>
        <button onClick={handleAdd} className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90">
          ➕ Thêm Thử thách
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <input
          type="text"
          placeholder="🔍 Tìm kiếm thử thách..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 bg-white/5 rounded-lg px-4 py-2 outline-none placeholder-white/40"
        />
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="bg-white/5 rounded-lg px-4 py-2 outline-none"
        >
          <option value="all">Tất cả danh mục</option>
          <option value="running">🏃 Chạy bộ</option>
          <option value="meditation">🧘 Thiền</option>
          <option value="nutrition">🥗 Dinh dưỡng</option>
          <option value="strength">💪 Sức mạnh</option>
          <option value="cardio">❤️ Cardio</option>
        </select>
      </div>

      {/* Challenges Grid */}
      {filteredChallenges.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">🎯</p>
          <p className="text-white/60">Chưa có thử thách nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredChallenges.map((challenge) => (
            <div key={challenge.id} className="tz-card p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold">{challenge.title}</h3>
                  <p className="text-sm text-white/60">{categoryLabels[challenge.category]}</p>
                </div>
                <span className={`text-xs ${difficultyColors[challenge.difficulty]}`}>
                  {challenge.difficulty === 'easy' ? '⭐' : challenge.difficulty === 'medium' ? '⭐⭐' : '⭐⭐⭐'}
                </span>
              </div>

              <p className="text-xs text-white/50 mb-3 line-clamp-2">{challenge.description}</p>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">Thời gian:</span>
                  <span className="text-white">{challenge.duration} ngày</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">Điểm thưởng:</span>
                  <span className="text-orange-400">{challenge.rewardPoints} pts</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">Người tham gia:</span>
                  <span className="text-blue-400">{challenge.participants}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">Tỷ lệ hoàn thành:</span>
                  <span className="text-green-400">{challenge.completionRate}%</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => handleEdit(challenge)} 
                  className="flex-1 px-3 py-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-sm transition-colors"
                >
                  ✏️ Sửa
                </button>
                <button 
                  onClick={() => handleDelete(challenge.id)} 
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
              <h2 className="text-2xl font-bold text-white">{editingChallenge ? 'Chỉnh sửa Thử thách' : 'Thêm Thử thách mới'}</h2>
              <p className="text-white/60 text-sm mt-1">Quản lý thử thách người dùng</p>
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
                  placeholder="Mô tả chi tiết thử thách..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">Danh mục</label>
                  <select
                    value={formData.category || 'running'}
                    onChange={(e) => setFormData({...formData, category: e.target.value as any})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                  >
                    <option value="running">🏃 Chạy bộ</option>
                    <option value="meditation">🧘 Thiền</option>
                    <option value="nutrition">🥗 Dinh dưỡng</option>
                    <option value="strength">💪 Sức mạnh</option>
                    <option value="cardio">❤️ Cardio</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm mb-1">Độ khó</label>
                  <select
                    value={formData.difficulty || 'easy'}
                    onChange={(e) => setFormData({...formData, difficulty: e.target.value as any})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                  >
                    <option value="easy">⭐ Dễ</option>
                    <option value="medium">⭐⭐ Trung bình</option>
                    <option value="hard">⭐⭐⭐ Khó</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">Thời gian (ngày)</label>
                  <input
                    type="number"
                    value={formData.duration || 7}
                    onChange={(e) => setFormData({...formData, duration: parseInt(e.target.value)})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1">Điểm thưởng</label>
                  <input
                    type="number"
                    value={formData.rewardPoints || 100}
                    onChange={(e) => setFormData({...formData, rewardPoints: parseInt(e.target.value)})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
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
                  placeholder="Chạy 5km mỗi ngày&#10;Thiền 10 phút&#10;Ăn 3 bữa đầy đủ"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={handleSave} className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90 rounded-lg font-semibold text-white transition-colors">
                💾 Lưu Thử thách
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