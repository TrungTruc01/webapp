import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, updateDoc, deleteDoc, doc, setDoc } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { getFirebase } from '../../../lib/firebase'
import { useUserData } from '../../../services/userData'
import { getApiBase, isBackendAvailable } from '../../../utils/apiConfig'

type Challenge = {
  id: string
  title: string
  description: string
  category: 'running' | 'meditation' | 'nutrition' | 'strength' | 'cardio'
  difficulty: 'easy' | 'medium' | 'hard'
  duration: number // days
  rewardPoints: number
  targetValue?: number
  targetUnit?: string // e.g., km, phút, kcal, bài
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
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')

  // Predefined templates per category to speed up creation
  const challengeTemplates: Record<string, Array<Partial<Challenge> & { id: string }>> = {
    running: [
      { id: 'run-5k-7d', title: 'Chạy 5km mỗi ngày', description: 'Duy trì chạy 5km mỗi ngày trong 7 ngày', duration: 7, difficulty: 'medium', targetValue: 5, targetUnit: 'km', rewardPoints: 200 },
      { id: 'run-20k-week', title: 'Tổng 20km/tuần', description: 'Tích lũy 20km trong 1 tuần', duration: 7, difficulty: 'easy', targetValue: 20, targetUnit: 'km', rewardPoints: 250 }
    ],
    meditation: [
      { id: 'med-10min-7d', title: 'Thiền 10 phút', description: 'Thiền 10 phút mỗi ngày trong 7 ngày', duration: 7, difficulty: 'easy', targetValue: 10, targetUnit: 'phút', rewardPoints: 150 },
      { id: 'med-15min-14d', title: 'Thiền 15 phút', description: 'Thiền 15 phút mỗi ngày trong 14 ngày', duration: 14, difficulty: 'medium', targetValue: 15, targetUnit: 'phút', rewardPoints: 300 }
    ],
    nutrition: [
      { id: 'nutri-500kcal', title: 'Giảm 500 kcal/ngày', description: 'Kiểm soát lượng calo nạp vào mỗi ngày', duration: 7, difficulty: 'medium', targetValue: 500, targetUnit: 'kcal', rewardPoints: 200 }
    ],
    strength: [
      { id: 'strength-3workouts', title: '3 buổi/tuần', description: 'Hoàn thành 3 buổi tập sức mạnh/tuần', duration: 7, difficulty: 'medium', targetValue: 3, targetUnit: 'bài', rewardPoints: 220 }
    ],
    cardio: [
      { id: 'cardio-150min', title: '150 phút Cardio', description: 'Tích lũy 150 phút cardio trong 7 ngày', duration: 7, difficulty: 'medium', targetValue: 150, targetUnit: 'phút', rewardPoints: 260 }
    ]
  }

  const loadChallenges = useCallback(async () => {
    if (!uid) return
    
    try {
      setLoading(true)
      
      // Try backend API first (Firebase primary for challenges)
      const API_BASE = getApiBase()
      if (API_BASE && await isBackendAvailable()) {
          try {
            const { auth } = getFirebase()
            const token = await auth.currentUser?.getIdToken()
            const controller = new AbortController()
            const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout
            
            const response = await fetch(`${API_BASE}/api/admin-dashboard/challenges`, {
              signal: controller.signal,
              mode: 'cors',
              headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            })
            clearTimeout(timeoutId)
            
            if (response.ok) {
              const data = await response.json()
              const formattedChallenges = (data.challenges || []).map((challenge: any) => {
                // Normalize difficulty: ensure only easy, medium, or hard
                let normalizedDifficulty: 'easy' | 'medium' | 'hard' = 'easy'
                const rawDifficulty = String(challenge.difficulty || 'easy').toLowerCase().trim()
                if (rawDifficulty === 'easy' || rawDifficulty === 'cơ bản' || rawDifficulty === 'beginner' || rawDifficulty === 'basic' || rawDifficulty === '1') {
                  normalizedDifficulty = 'easy'
                } else if (rawDifficulty === 'medium' || rawDifficulty === 'trung bình' || rawDifficulty === 'intermediate' || rawDifficulty === '2') {
                  normalizedDifficulty = 'medium'
                } else if (rawDifficulty === 'hard' || rawDifficulty === 'nâng cao' || rawDifficulty === 'advanced' || rawDifficulty === '3') {
                  normalizedDifficulty = 'hard'
                }
                // Map category to type for compatibility
                const categoryToType: Record<string, string> = {
                  'running': 'running',
                  'meditation': 'meditation',
                  'nutrition': 'nutrition',
                  'strength': 'workout',
                  'cardio': 'cardio'
                }
                const challengeCategory = challenge.category || 'running'
                const challengeType = categoryToType[challengeCategory] || challengeCategory
                
                return {
                id: challenge.id || challenge.challengeId || crypto.randomUUID?.() || Math.random().toString(36).slice(2),
                title: challenge.title || 'Thử thách',
                description: challenge.description || '',
                  category: (challengeCategory) as Challenge['category'],
                  difficulty: normalizedDifficulty,
                  type: challengeType, // Add type field
                duration: typeof challenge.duration === 'number' ? challenge.duration : 7,
                rewardPoints: typeof challenge.rewardPoints === 'number' ? challenge.rewardPoints : 100,
                targetValue: typeof challenge.targetValue === 'number' ? challenge.targetValue : undefined,
                targetUnit: typeof challenge.targetUnit === 'string' ? challenge.targetUnit : undefined,
                requirements: Array.isArray(challenge.requirements) ? challenge.requirements : [],
                isActive: challenge.isActive !== false,
                startDate: challenge.startDate ? new Date(challenge.startDate) : new Date(),
                endDate: challenge.endDate ? new Date(challenge.endDate) : new Date(),
                participants: typeof challenge.participants === 'number' ? challenge.participants : 0,
                completionRate: typeof challenge.completionRate === 'number' ? challenge.completionRate : 0
                }
              })
              if (formattedChallenges.length > 0) {
                setChallenges(formattedChallenges)
                return
              }
              console.log('API challenges empty, using Firestore fallback')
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
          setChallenges([])
          return
        }
      } catch {}
      const snapshot = await getDocs(collection(db, 'challenges'))
      const data = snapshot.docs.map(doc => {
        const payload = doc.data() as any
        // Normalize difficulty: ensure only easy, medium, or hard
        let normalizedDifficulty: 'easy' | 'medium' | 'hard' = 'easy'
        const rawDifficulty = String(payload.difficulty || 'easy').toLowerCase().trim()
        if (rawDifficulty === 'easy' || rawDifficulty === 'cơ bản' || rawDifficulty === 'beginner' || rawDifficulty === 'basic' || rawDifficulty === '1') {
          normalizedDifficulty = 'easy'
        } else if (rawDifficulty === 'medium' || rawDifficulty === 'trung bình' || rawDifficulty === 'intermediate' || rawDifficulty === '2') {
          normalizedDifficulty = 'medium'
        } else if (rawDifficulty === 'hard' || rawDifficulty === 'nâng cao' || rawDifficulty === 'advanced' || rawDifficulty === '3') {
          normalizedDifficulty = 'hard'
        }
        // Map category to type for compatibility
        const categoryToType: Record<string, string> = {
          'running': 'running',
          'meditation': 'meditation',
          'nutrition': 'nutrition',
          'strength': 'workout',
          'cardio': 'cardio'
        }
        const challengeCategory = payload.category || 'running'
        const challengeType = categoryToType[challengeCategory] || challengeCategory
        
        return {
          id: doc.id,
          title: payload.title || 'Thử thách',
          description: payload.description || '',
          category: (challengeCategory) as Challenge['category'],
          difficulty: normalizedDifficulty,
          type: challengeType, // Add type field
          duration: typeof payload.duration === 'number' ? payload.duration : 7,
          rewardPoints: typeof payload.rewardPoints === 'number' ? payload.rewardPoints : 100,
          targetValue: typeof payload.targetValue === 'number' ? payload.targetValue : undefined,
          targetUnit: typeof payload.targetUnit === 'string' ? payload.targetUnit : undefined,
          requirements: Array.isArray(payload.requirements) ? payload.requirements : [],
          isActive: payload.isActive !== false,
          startDate: payload.startDate?.toDate ? payload.startDate.toDate() : new Date(),
          endDate: payload.endDate?.toDate ? payload.endDate.toDate() : new Date(),
          participants: typeof payload.participants === 'number' ? payload.participants : 0,
          completionRate: typeof payload.completionRate === 'number' ? payload.completionRate : 0
        }
      })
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
      targetValue: undefined,
      targetUnit: undefined,
      requirements: [],
      isActive: true,
      startDate: new Date(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      participants: 0,
      completionRate: 0
    })
    setSelectedTemplate('')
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
      // Normalize difficulty to ensure only easy, medium, or hard
      let normalizedDifficulty: 'easy' | 'medium' | 'hard' = 'easy'
      const rawDifficulty = String(formData.difficulty || 'easy').toLowerCase().trim()
      if (rawDifficulty === 'easy' || rawDifficulty === 'cơ bản' || rawDifficulty === 'beginner' || rawDifficulty === 'basic' || rawDifficulty === '1') {
        normalizedDifficulty = 'easy'
      } else if (rawDifficulty === 'medium' || rawDifficulty === 'trung bình' || rawDifficulty === 'intermediate' || rawDifficulty === '2') {
        normalizedDifficulty = 'medium'
      } else if (rawDifficulty === 'hard' || rawDifficulty === 'nâng cao' || rawDifficulty === 'advanced' || rawDifficulty === '3') {
        normalizedDifficulty = 'hard'
      }

      // Map category to type for compatibility
      const categoryToType: Record<string, string> = {
        'running': 'running',
        'meditation': 'meditation',
        'nutrition': 'nutrition',
        'strength': 'workout',
        'cardio': 'cardio'
      }
      
      const challengeType = categoryToType[formData.category as string] || formData.category || 'general'
      
      const dataToSave = {
        ...formData,
        difficulty: normalizedDifficulty,
        type: challengeType, // Ensure type is saved
        category: formData.category // Keep category for backward compatibility
      }

      const API_BASE = getApiBase()
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()

      const payload: any = {
        title: dataToSave.title,
        description: dataToSave.description,
        category: dataToSave.category,
        difficulty: dataToSave.difficulty,
        duration: dataToSave.duration,
        rewardPoints: dataToSave.rewardPoints,
        targetValue: dataToSave.targetValue,
        targetUnit: dataToSave.targetUnit,
        requirements: Array.isArray(dataToSave.requirements) ? dataToSave.requirements : [],
        isActive: dataToSave.isActive !== false,
        startDate: dataToSave.startDate,
        endDate: dataToSave.endDate,
        participants: dataToSave.participants,
        completionRate: dataToSave.completionRate,
      }

      const useBackend = API_BASE && await isBackendAvailable()

      if (editingChallenge && useBackend) {
        // Update via backend
        const resp = await fetch(`${API_BASE}/api/admin-dashboard/challenges/${editingChallenge.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          mode: 'cors',
          body: JSON.stringify(payload),
        })

        if (!resp.ok) {
          console.warn('⚠️ Backend updateChallenge failed, falling back to Firestore only')
          await updateDoc(doc(db, 'challenges', editingChallenge.id), dataToSave as any)
        }
        alert('✅ Cập nhật thành công!')
      } else if (!editingChallenge && useBackend) {
        // Create via backend
        const resp = await fetch(`${API_BASE}/api/admin-dashboard/challenges`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          mode: 'cors',
          body: JSON.stringify(payload),
        })

        if (resp.ok) {
          alert('✅ Thêm thử thách (MySQL + Firestore) thành công!')
        } else {
          console.warn('⚠️ Backend createChallenge failed, falling back to Firestore only')
          // Fallback: existing Firestore-only flow
          const snapshot = await getDocs(collection(db, 'challenges'))
          let maxNumber = 0
          snapshot.forEach(d => {
            const m = /^ch-(\d+)$/.exec(d.id)
            if (m) {
              const n = parseInt(m[1], 10)
              if (!Number.isNaN(n) && n > maxNumber) maxNumber = n
            }
          })
          const nextNumber = maxNumber + 1
          const nextId = `ch-${String(nextNumber).padStart(3, '0')}`

          await setDoc(doc(db, 'challenges', nextId), {
            ...dataToSave,
            createdAt: new Date()
          })
          alert('✅ Thêm thành công!')
        }
      } else {
        // Backend not available: keep current Firestore-only behaviour
        if (editingChallenge) {
          await updateDoc(doc(db, 'challenges', editingChallenge.id), dataToSave as any)
          alert('✅ Cập nhật thành công!')
        } else {
          const snapshot = await getDocs(collection(db, 'challenges'))
          let maxNumber = 0
          snapshot.forEach(d => {
            const m = /^ch-(\d+)$/.exec(d.id)
            if (m) {
              const n = parseInt(m[1], 10)
              if (!Number.isNaN(n) && n > maxNumber) maxNumber = n
            }
          })
          const nextNumber = maxNumber + 1
          const nextId = `ch-${String(nextNumber).padStart(3, '0')}`

          await setDoc(doc(db, 'challenges', nextId), {
            ...dataToSave,
            createdAt: new Date()
          })
          alert('✅ Thêm thành công!')
        }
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
      const API_BASE = getApiBase()
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()

      let deletedViaApi = false
      if (API_BASE && await isBackendAvailable()) {
        try {
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/challenges/${id}`, {
            method: 'DELETE',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            mode: 'cors',
          })
          if (resp.ok) {
            deletedViaApi = true
          } else {
            console.warn('⚠️ Backend deleteChallenge failed, status:', resp.status)
          }
        } catch (err) {
          console.warn('⚠️ Backend deleteChallenge threw error, falling back to Firestore:', err)
        }
      }

      if (!deletedViaApi) {
        await deleteDoc(doc(db, 'challenges', id))
      }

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
          className="bg-gray-800/80 text-white rounded-lg px-4 py-2 outline-none border border-white/10 hover:bg-gray-700/80 focus:bg-gray-700/80"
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
              <div className="mb-3">
                <h3 className="font-semibold mb-2">{challenge.title}</h3>
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-sm text-white/60">{categoryLabels[challenge.category]}</p>
                </div>
                <span className={`text-xs ${difficultyColors[challenge.difficulty]} flex items-center gap-1`}>
                  {challenge.difficulty === 'easy' ? (
                    <>⭐<span className="text-white/60 ml-1">Cơ bản</span></>
                  ) : challenge.difficulty === 'medium' ? (
                    <>⭐⭐<span className="text-white/60 ml-1">Trung bình</span></>
                  ) : (
                    <>⭐⭐⭐<span className="text-white/60 ml-1">Nâng cao</span></>
                  )}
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
                <div className="flex-[1.2]">
                  <label className="block text-sm mb-1">Danh mục</label>
                  <select
                    value={formData.category || 'running'}
                    onChange={(e) => setFormData({...formData, category: e.target.value as any})}
                    className="w-full bg-gray-800/80 text-white rounded-lg px-3 py-2 outline-none border border-white/10 hover:bg-gray-700/80 focus:bg-gray-700/80"
                  >
                    <option value="running">🏃 Chạy bộ</option>
                    <option value="meditation">🧘 Thiền</option>
                    <option value="nutrition">🥗 Dinh dưỡng</option>
                    <option value="strength">💪 Sức mạnh</option>
                    <option value="cardio">❤️ Cardio</option>
                  </select>
                </div>
                <div className="flex-[0.8]">
                  <label className="block text-sm mb-1">Cấp độ</label>
                  <div className="flex items-center gap-2 bg-gray-800/80 rounded-lg px-3 py-2 border border-white/10">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3].map((star) => {
                        const currentDifficulty = formData.difficulty || 'easy'
                        const starValue = star === 1 ? 'easy' : star === 2 ? 'medium' : 'hard'
                        // Show all stars up to selected level: 1 sao = 1, 2 sao = 1-2, 3 sao = 1-2-3
                        const maxStars = currentDifficulty === 'easy' ? 1 : currentDifficulty === 'medium' ? 2 : 3
                        const isSelected = star <= maxStars
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFormData({...formData, difficulty: starValue as 'easy' | 'medium' | 'hard'})}
                            className={`text-xl transition-all ${
                              isSelected 
                                ? 'text-yellow-400 scale-110' 
                                : 'text-white/30 hover:text-white/50'
                            }`}
                            title={star === 1 ? 'Cơ bản' : star === 2 ? 'Trung bình' : 'Nâng cao'}
                          >
                            ⭐
                          </button>
                        )
                      })}
                    </div>
                    <span className="text-sm text-white/70 flex-1 text-right">
                      {formData.difficulty === 'easy' ? 'Cơ bản' : 
                       formData.difficulty === 'medium' ? 'Trung bình' : 
                       formData.difficulty === 'hard' ? 'Nâng cao' : 'Cơ bản'}
                    </span>
                  </div>
                </div>
              </div>

            {/* Templates by category */}
            <div>
              <label className="block text-sm mb-1">Mẫu thử thách theo danh mục</label>
              <div className="flex gap-2 items-center">
                <select
                  value={selectedTemplate}
                  onChange={(e) => {
                    const id = e.target.value
                    setSelectedTemplate(id)
                    const list = challengeTemplates[(formData.category as string) || 'running'] || []
                    const tpl = list.find(t => t.id === id)
                    if (tpl) {
                      setFormData({
                        ...formData,
                        title: tpl.title || formData.title,
                        description: tpl.description || formData.description,
                        duration: tpl.duration ?? formData.duration,
                        difficulty: (tpl.difficulty as any) || formData.difficulty,
                        rewardPoints: tpl.rewardPoints ?? formData.rewardPoints,
                        targetValue: tpl.targetValue ?? formData.targetValue,
                        targetUnit: tpl.targetUnit ?? formData.targetUnit,
                      })
                    }
                  }}
                  className="flex-1 bg-gray-800/80 text-white rounded-lg px-3 py-2 outline-none border border-white/10 hover:bg-gray-700/80 focus:bg-gray-700/80"
                >
                  <option value="" className="bg-gray-800 text-white">-- Chọn mẫu nhanh --</option>
                  {(challengeTemplates[(formData.category as string) || 'running'] || []).map(t => (
                    <option key={t.id} value={t.id} className="bg-gray-800 text-white">{t.title}</option>
                  ))}
                </select>
                <button
                  onClick={() => setSelectedTemplate('')}
                  className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20"
                >
                  Xóa mẫu
                </button>
              </div>
              <p className="text-xs text-white/40 mt-1">Chọn mẫu để tự động điền nhanh các trường.</p>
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

            {/* Target section */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm mb-1">Mức mục tiêu</label>
                <input
                  type="number"
                  value={formData.targetValue ?? ''}
                  onChange={(e) => setFormData({ ...formData, targetValue: e.target.value === '' ? undefined : parseFloat(e.target.value) })}
                  className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                  placeholder="vd: 5"
                />
              </div>
              <div>
                <label className="block text-sm mb-1">Đơn vị mục tiêu</label>
                <select
                  value={formData.targetUnit || ''}
                  onChange={(e) => setFormData({ ...formData, targetUnit: e.target.value || undefined })}
                  className="w-full bg-gray-800/80 text-white rounded-lg px-3 py-2 outline-none border border-white/10 hover:bg-gray-700/80 focus:bg-gray-700/80"
                >
                  <option value="" className="bg-gray-800 text-white">-- Chọn đơn vị --</option>
                  <option value="km" className="bg-gray-800 text-white">km</option>
                  <option value="phút" className="bg-gray-800 text-white">phút</option>
                  <option value="kcal" className="bg-gray-800 text-white">kcal</option>
                  <option value="bài" className="bg-gray-800 text-white">bài</option>
                </select>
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