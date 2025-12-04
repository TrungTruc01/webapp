import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, updateDoc, deleteDoc, doc, setDoc } from 'firebase/firestore'
import { db, getFirebase } from '../../../lib/firebase'
import { toast } from '../../../utils/toast'
import { useUserData } from '../../../services/userData'
import { getApiBase, isBackendAvailable } from '../../../utils/apiConfig'
import { extractYouTubeChapters, convertChaptersToExercises, detectCategory, detectDifficulty, fetchYouTubeVideoInfo, extractVideoId, getYouTubeThumbnail, parseChaptersFromDescription } from '../../../utils/youtubeUtils'

type Exercise = {
  id: string
  name: string
  category: 'cardio' | 'strength' | 'yoga' | 'flexibility' | 'sports'
  muscleGroup: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  duration: number // minutes
  calories: number // estimated calories burned
  description: string
  videoUrl?: string
  imageUrl?: string
  equipment: string[]
  instructions: string[]
  benefits: string[]
  // Optional list of sub-exercises (for workout routines)
  exercises?: Array<{
    name: string
    sets?: number
    reps?: number
    rest?: number
    duration?: number
    weight?: number
    startTime?: number // start time in seconds
    startTimeText?: string // form-only helper for editing MM:SS
  }>
  createdAt: Date
  updatedAt: Date
}

const categoryLabels = {
  cardio: '💓 Cardio',
  strength: '💪 Sức mạnh',
  yoga: '🧘 Yoga',
  flexibility: '🤸 Linh hoạt',
  sports: '⚽ Thể thao'
}

const difficultyLabels = {
  beginner: '🟢 Mới bắt đầu',
  intermediate: '🟡 Trung bình',
  advanced: '🔴 Nâng cao'
}

// Helper function to convert seconds to MM:SS format
function formatTime(seconds: number | undefined): string {
  if (seconds === undefined || seconds === null || isNaN(seconds)) return ''
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

// Parse time string like "MM:SS" or "SS" into seconds
function parseTimeInput(value: string): number | undefined {
  const raw = value.trim()
  if (!raw) return undefined

  const parts = raw.split(':').map(v => Number(v))
  if (parts.some(n => Number.isNaN(n))) return undefined

  if (parts.length === 1) {
    // seconds only
    return Math.max(0, parts[0])
  }

  if (parts.length === 2) {
    const [m, s] = parts
    if (s < 0 || s >= 60) return undefined
    return Math.max(0, m) * 60 + s
  }

  return undefined
}

export default function Exercises() {
  const { uid, loading: authLoading } = useUserData()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all')
  const [showModal, setShowModal] = useState(false)
  const [showYouTubeModal, setShowYouTubeModal] = useState(false)
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null)
  const [extractingChapters, setExtractingChapters] = useState(false)
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    category: 'cardio' as Exercise['category'],
    muscleGroup: '',
    difficulty: 'beginner' as Exercise['difficulty'],
    duration: 30,
    calories: 200,
    description: '',
    videoUrl: '',
    imageUrl: '',
    equipment: '',
    instructions: '',
    benefits: '',
    exercises: [] as Array<{ name: string; sets?: number; reps?: number; rest?: number; duration?: number; weight?: number; startTime?: number }>
  })

  // Load exercises
  const loadExercises = useCallback(async () => {
    if (!uid) return
    
    try {
      setLoading(true)
      const API_BASE = getApiBase()
      let loadedFromApi = false

      // Try backend API (MySQL primary) first
      if (API_BASE && await isBackendAvailable()) {
        try {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/exercises`, {
            method: 'GET',
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          })
          if (resp.ok) {
            const payload = await resp.json()
            const items = Array.isArray(payload.exercises) ? payload.exercises : []
            const mapped: Exercise[] = items.map((row: any) => ({
              id: String(row.id),
              name: row.name || '',
              category: row.category || 'cardio',
              muscleGroup: row.muscleGroup || '',
              difficulty: row.difficulty || 'beginner',
              duration: Number(row.duration ?? 0),
              calories: Number(row.calories ?? 0),
              description: row.description || '',
              videoUrl: row.videoUrl || '',
              imageUrl: row.imageUrl || '',
              equipment: Array.isArray(row.equipment) ? row.equipment : [],
              instructions: Array.isArray(row.instructions) ? row.instructions : [],
              benefits: Array.isArray(row.benefits) ? row.benefits : [],
              exercises: Array.isArray(row.exercises) ? row.exercises : [],
              createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
              updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
            }))
            setExercises(mapped.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()))
            loadedFromApi = true
          }
        } catch (apiErr) {
          console.warn('[Exercises] Backend API not available, falling back to Firestore:', apiErr)
        }
      }

      // Fallback to Firestore collection if API not used / failed
      if (!loadedFromApi) {
        const snapshot = await getDocs(collection(db, 'exercises'))
        const data = snapshot.docs.map(docSnap => {
          const docData = docSnap.data()
          return {
            id: docSnap.id,
            ...docData,
            // Ensure arrays are properly formatted
            equipment: Array.isArray(docData.equipment) ? docData.equipment : [],
            instructions: Array.isArray(docData.instructions) ? docData.instructions : [],
            benefits: Array.isArray(docData.benefits) ? docData.benefits : [],
            exercises: Array.isArray(docData.exercises) ? docData.exercises : [],
            createdAt: docData.createdAt?.toDate() || new Date(),
            updatedAt: docData.updatedAt?.toDate() || new Date()
          } as Exercise
        })
        setExercises(data.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()))
      }
    } catch (error) {
      console.error('Error loading exercises:', error)
      toast.error('Không thể tải dữ liệu bài tập')
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadExercises()
    }
  }, [authLoading, uid, loadExercises])

  // Filter exercises
  const filteredExercises = exercises.filter(ex => {
    // Ẩn các bài tập "rỗng" (không có dữ liệu thực sự)
    const looksEmpty =
      (!ex.duration || ex.duration <= 0) &&
      (!ex.calories || ex.calories <= 0) &&
      (!ex.description || String(ex.description).trim().length === 0)

    if (looksEmpty) return false

    const matchSearch = ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       ex.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       ex.muscleGroup.toLowerCase().includes(searchTerm.toLowerCase())
    const matchCategory = filterCategory === 'all' || ex.category === filterCategory
    const matchDifficulty = filterDifficulty === 'all' || ex.difficulty === filterDifficulty
    return matchSearch && matchCategory && matchDifficulty
  })

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      // Không cho lưu nếu chưa có bài tập con nào
      if (!formData.exercises || formData.exercises.length === 0) {
        toast.error('Vui lòng thêm ít nhất 1 bài tập con trước khi lưu bài tập.')
        return
      }

      const exerciseData = {
        name: formData.name,
        category: formData.category,
        muscleGroup: formData.muscleGroup,
        difficulty: formData.difficulty,
        duration: Number(formData.duration),
        calories: Number(formData.calories),
        description: formData.description,
        videoUrl: formData.videoUrl,
        imageUrl: formData.imageUrl,
        equipment: formData.equipment.split(',').map(s => s.trim()).filter(Boolean),
        instructions: formData.instructions.split('\n').filter(Boolean),
        benefits: formData.benefits.split('\n').filter(Boolean),
        exercises: (formData.exercises || [])
          .map(e => {
            const name = String(e.name || '').trim()
            if (!name) return null
            const obj: any = { name }
            if (e.sets !== undefined && e.sets !== null && e.sets !== ('' as any)) obj.sets = Number(e.sets)
            if (e.reps !== undefined && e.reps !== null && e.reps !== ('' as any)) obj.reps = Number(e.reps)
            if (e.rest !== undefined && e.rest !== null && e.rest !== ('' as any)) obj.rest = Number(e.rest)
            if (e.duration !== undefined && e.duration !== null && e.duration !== ('' as any)) obj.duration = Number(e.duration)
            if (e.weight !== undefined && e.weight !== null && e.weight !== ('' as any)) obj.weight = Number(e.weight)
            if (e.startTime !== undefined && e.startTime !== null && e.startTime !== ('' as any)) obj.startTime = Number(e.startTime)
            return obj
          })
          .filter((e): e is Record<string, any> => e !== null),
        updatedAt: new Date()
      }

      const API_BASE = getApiBase()
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()

      const payload: any = {
        name: exerciseData.name,
        category: exerciseData.category,
        muscleGroup: exerciseData.muscleGroup,
        difficulty: exerciseData.difficulty,
        duration: exerciseData.duration,
        calories: exerciseData.calories,
        description: exerciseData.description,
        videoUrl: exerciseData.videoUrl,
        imageUrl: exerciseData.imageUrl,
        equipment: exerciseData.equipment,
        instructions: exerciseData.instructions,
        benefits: exerciseData.benefits,
        exercises: exerciseData.exercises,
      }

      const useBackend = API_BASE && await isBackendAvailable()

      if (editingExercise && useBackend) {
        // Update via backend
        const resp = await fetch(`${API_BASE}/api/admin-dashboard/exercises/${editingExercise.id}`, {
          method: 'PUT',
          mode: 'cors',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        })

        if (!resp.ok) {
          console.warn('[Exercises] Backend updateExercise failed, falling back to Firestore only')
          await updateDoc(doc(db, 'exercises', editingExercise.id), exerciseData)
        }
        toast.success('✅ Đã cập nhật bài tập')
      } else if (!editingExercise && useBackend) {
        // Create via backend
        const resp = await fetch(`${API_BASE}/api/admin-dashboard/exercises`, {
          method: 'POST',
          mode: 'cors',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        })

        if (resp.ok) {
          toast.success('✅ Đã thêm bài tập mới (MySQL + Firestore)')
        } else {
          console.warn('[Exercises] Backend createExercise failed, falling back to Firestore only')
          // Fallback: create with incremental ID in Firestore
          const currentIds = exercises
            .map(ex => ex.id)
            .map(id => {
              const m = /^ex-(\d{3,})$/.exec(id)
              return m ? parseInt(m[1], 10) : null
            })
            .filter((n): n is number => n !== null)

          const nextNumber = (currentIds.length ? Math.max(...currentIds) : 0) + 1
          const nextId = `ex-${String(nextNumber).padStart(3, '0')}`

          await setDoc(doc(db, 'exercises', nextId), {
            ...exerciseData,
            createdAt: new Date()
          })
          toast.success('✅ Đã thêm bài tập mới')
        }
      } else {
        // Backend not available: keep current Firestore-only behaviour
        if (editingExercise) {
          await updateDoc(doc(db, 'exercises', editingExercise.id), exerciseData)
          toast.success('✅ Đã cập nhật bài tập')
        } else {
          const currentIds = exercises
            .map(ex => ex.id)
            .map(id => {
              const m = /^ex-(\d{3,})$/.exec(id)
              return m ? parseInt(m[1], 10) : null
            })
            .filter((n): n is number => n !== null)

          const nextNumber = (currentIds.length ? Math.max(...currentIds) : 0) + 1
          const nextId = `ex-${String(nextNumber).padStart(3, '0')}`

          await setDoc(doc(db, 'exercises', nextId), {
            ...exerciseData,
            createdAt: new Date()
          })
          toast.success('✅ Đã thêm bài tập mới')
        }
      }

      setShowModal(false)
      resetForm()
      loadExercises()
    } catch (error) {
      console.error('Error saving exercise:', error)
      toast.error('❌ Không thể lưu bài tập')
    }
  }

  const handleEdit = (exercise: Exercise) => {
    setEditingExercise(exercise)
    setFormData({
      name: exercise.name,
      category: exercise.category,
      muscleGroup: exercise.muscleGroup,
      difficulty: exercise.difficulty,
      duration: exercise.duration,
      calories: exercise.calories,
      description: exercise.description,
      videoUrl: exercise.videoUrl || '',
      imageUrl: exercise.imageUrl || '',
      equipment: Array.isArray(exercise.equipment) ? exercise.equipment.join(', ') : '',
      instructions: Array.isArray(exercise.instructions) ? exercise.instructions.join('\n') : '',
      benefits: Array.isArray(exercise.benefits) ? exercise.benefits.join('\n') : '',
      exercises: Array.isArray(exercise.exercises) ? exercise.exercises : []
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa bài tập này?')) return
    
    try {
      const API_BASE = getApiBase()
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()

      let deletedViaApi = false
      if (API_BASE && await isBackendAvailable()) {
        try {
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/exercises/${id}`, {
            method: 'DELETE',
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          })
          if (resp.ok) {
            deletedViaApi = true
          } else {
            console.warn('[Exercises] Backend deleteExercise failed, status:', resp.status)
          }
        } catch (err) {
          console.warn('[Exercises] Backend deleteExercise error, falling back to Firestore:', err)
        }
      }

      if (!deletedViaApi) {
        await deleteDoc(doc(db, 'exercises', id))
      }
      toast.success('✅ Đã xóa bài tập')
      loadExercises()
    } catch (error) {
      console.error('Error deleting exercise:', error)
      toast.error('❌ Không thể xóa bài tập')
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'cardio',
      muscleGroup: '',
      difficulty: 'beginner',
      duration: 30,
      calories: 200,
      description: '',
      videoUrl: '',
      imageUrl: '',
      equipment: '',
      instructions: '',
      benefits: '',
      exercises: []
    })
    setEditingExercise(null)
  }

  const handleAddNew = () => {
    resetForm()
    setShowModal(true)
  }

  const handleOpenYouTubeModal = () => {
    setYoutubeUrl('')
    setShowYouTubeModal(true)
  }

  const handleCloseYouTubeModal = () => {
    setShowYouTubeModal(false)
    setYoutubeUrl('')
    setExtractingChapters(false)
  }

  // Extract and auto-fill from YouTube
  const handleExtractFromYouTube = async () => {
    if (!youtubeUrl) {
      toast.error('Vui lòng nhập URL video YouTube')
      return
    }

    setExtractingChapters(true)
    try {
      // First, get basic video info (this works without proxy)
      const videoId = extractVideoId(youtubeUrl)
      if (!videoId) {
        toast.error('❌ URL không hợp lệ. Vui lòng kiểm tra lại.')
        setExtractingChapters(false)
        return
      }

      const videoInfo = await fetchYouTubeVideoInfo(videoId)
      
      // Try to get chapters (may fail due to CORS, but that's OK)
      let result
      try {
        result = await extractYouTubeChapters(youtubeUrl)
      } catch (chapterError) {
        console.warn('Could not extract chapters, continuing with basic info:', chapterError)
        result = {
          videoId,
          title: videoInfo.title || 'Bài tập từ YouTube',
          chapters: [],
          error: 'Không thể lấy chapters tự động (có thể do CORS). Bạn có thể thêm bài tập thủ công.'
        }
      }

      // Auto-detect category and difficulty from title
      const detectedCategory = detectCategory(result.title, result.title)
      const detectedDifficulty = detectDifficulty(result.title, result.title)

      // Extract clean description - use title if no description available
      const cleanDescription = result.title 
        ? `${result.title} - Bài tập được tạo từ video YouTube`
        : 'Bài tập được tạo từ video YouTube'

      // Calculate total duration from chapters
      let totalDuration = 30 // default
      if (result.chapters.length > 0) {
        const lastChapter = result.chapters[result.chapters.length - 1]
        totalDuration = Math.ceil((lastChapter.endTime || lastChapter.startTime + 60) / 60)
      }

      // Convert chapters to exercises (nếu có)
      const exercisesFromChapters = result.chapters.length > 0
        ? convertChaptersToExercises(result.chapters, youtubeUrl)
        : []

      // Get YouTube thumbnail
      const thumbnailUrl = getYouTubeThumbnail(videoId, 'high')

      // Auto-fill form data
      setFormData({
        name: result.title || 'Bài tập từ YouTube',
        category: detectedCategory,
        muscleGroup: 'Toàn thân', // Default, user can change
        difficulty: detectedDifficulty,
        duration: totalDuration,
        calories: Math.round(totalDuration * 6.67), // Rough estimate: ~200 cal per 30 min
        description: cleanDescription,
        videoUrl: youtubeUrl,
        imageUrl: thumbnailUrl, // Auto-fill with YouTube thumbnail
        equipment: '',
        instructions: '',
        benefits: '',
        exercises: exercisesFromChapters
          .map((ex) => {
            const start = ex.startTime !== undefined && ex.startTime !== null ? Number(ex.startTime) : undefined
            return {
              name: ex.name,
              duration: ex.duration,
              startTime: start,
              sets: undefined,
              reps: undefined,
              rest: undefined,
              weight: undefined
            }
          })
          .filter(ex => ex.name)
      })

      // Close YouTube modal and open main form
      setShowYouTubeModal(false)
      setShowModal(true)
      setYoutubeUrl('')

      if (result.chapters.length > 0) {
        toast.success(`✅ Đã tìm thấy ${result.chapters.length} bài tập và tự động điền Danh sách bài tập con!`)
      } else {
        toast.success('✅ Đã lấy thông tin video (tiêu đề, thời lượng, thumbnail).')
        toast.info('💡 Video này không có dữ liệu chapters. Hãy copy đoạn mô tả chứa 0:00, 0:48,... dán vào "Hướng dẫn" rồi bấm "Tạo bài tập con từ Hướng dẫn".')
      }
    } catch (error) {
      console.error('Error extracting from YouTube:', error)
      toast.error('❌ Có lỗi xảy ra khi lấy dữ liệu từ video. Vui lòng thử lại hoặc nhập thủ công.')
    } finally {
      setExtractingChapters(false)
    }
  }


  if (authLoading || loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-white/60 mt-4">Đang tải bài tập...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            🏋️ Quản lý Bài tập
          </h1>
          <p className="text-white/60 mt-1">
            Tổng số: <span className="text-orange-400 font-semibold">{exercises.length}</span> bài tập
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleOpenYouTubeModal}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 rounded-lg font-semibold text-white shadow-lg transition-all flex items-center gap-2"
          >
            <span className="text-xl">🎬</span>
            Thêm từ YouTube
          </button>
          <button
            onClick={handleAddNew}
            className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 rounded-lg font-semibold text-white shadow-lg transition-all flex items-center gap-2"
          >
            <span className="text-xl">➕</span>
            Thêm bài tập mới
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <input
            type="text"
            placeholder="🔍 Tìm kiếm bài tập..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50 transition-colors"
          />
        </div>
        <div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50 transition-colors"
          >
            <option value="all">📋 Tất cả danh mục</option>
            {Object.entries(categoryLabels).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
        <div>
          <select
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50 transition-colors"
          >
            <option value="all">🎯 Tất cả độ khó</option>
            {Object.entries(difficultyLabels).map(([key, label]) => (
              <option key={key} value={key} style={{ whiteSpace: 'nowrap' }}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Exercise Cards */}
      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-white/60 mt-4">Đang tải dữ liệu...</p>
        </div>
      ) : filteredExercises.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">🔍</p>
          <p className="text-white/60">Không tìm thấy bài tập nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExercises.map(exercise => (
            <div
              key={exercise.id}
              className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden hover:border-orange-500/30 transition-all hover:shadow-xl hover:shadow-orange-500/10"
            >
              {/* Image */}
              {exercise.imageUrl && exercise.imageUrl.startsWith('http') ? (
                <div className="h-48 bg-gradient-to-br from-orange-500/20 to-red-500/20 overflow-hidden">
                  <img
                    src={exercise.imageUrl}
                    alt={exercise.name}
                    className="w-full h-full object-cover opacity-80 hover:opacity-100 transition-opacity"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                </div>
              ) : (
                <div className="h-48 bg-gradient-to-br from-orange-500/20 to-red-500/20 flex items-center justify-center">
                  <span className="text-6xl opacity-50">
                    {exercise.category === 'cardio' ? '🏃' : 
                     exercise.category === 'strength' ? '💪' : 
                     exercise.category === 'flexibility' ? '🤸' : '🏋️'}
                  </span>
                </div>
              )}
              
              {/* Content */}
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-lg text-white line-clamp-2">{exercise.name}</h3>
                  <span className="text-2xl shrink-0">
                    {exercise.category === 'cardio' ? '💓' :
                     exercise.category === 'strength' ? '💪' :
                     exercise.category === 'yoga' ? '🧘' :
                     exercise.category === 'flexibility' ? '🤸' : '⚽'}
                  </span>
                </div>

                <p className="text-white/70 text-sm line-clamp-2">{exercise.description}</p>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="text-center">
                    <div className="text-xs text-white/50">Thời gian</div>
                    <div className="text-sm font-semibold text-orange-400">⏱️ {exercise.duration}p</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-white/50">Calo</div>
                    <div className="text-sm font-semibold text-green-400">🔥 {exercise.calories}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-white/50">Độ khó</div>
                    <div className="text-sm font-semibold">
                      {exercise.difficulty === 'beginner' ? '🟢' :
                       exercise.difficulty === 'intermediate' ? '🟡' : '🔴'}
                    </div>
                  </div>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-md">
                    💪 {exercise.muscleGroup}
                  </span>
                  {Array.isArray(exercise.equipment) ? exercise.equipment.slice(0, 2).map((eq, i) => (
                    <span key={i} className="px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-md">
                      🏋️ {eq}
                    </span>
                  )) : null}
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => handleEdit(exercise)}
                    className="flex-1 px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-lg transition-colors text-sm font-medium"
                  >
                    ✏️ Sửa
                  </button>
                  <button
                    onClick={() => handleDelete(exercise.id)}
                    className="flex-1 px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg transition-colors text-sm font-medium"
                  >
                    🗑️ Xóa
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-gradient-to-r from-orange-500/20 to-red-500/20 border-b border-white/10 p-6 backdrop-blur-sm">
              <h2 className="text-2xl font-bold text-white">
                {editingExercise ? '✏️ Chỉnh sửa bài tập' : '➕ Thêm bài tập mới'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Tên bài tập *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
                  placeholder="VD: Chạy bộ, Hít đất, Yoga buổi sáng..."
                />
              </div>

              {/* Category & Difficulty */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Danh mục *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50 [&>option]:bg-gray-900 [&>option]:text-white"
                  >
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Độ khó *</label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as any })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50 [&>option]:bg-gray-900 [&>option]:text-white"
                  >
                    {Object.entries(difficultyLabels).map(([key, label]) => (
                      <option key={key} value={key} style={{ whiteSpace: 'nowrap' }}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Muscle Group */}
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Nhóm cơ *</label>
                <input
                  type="text"
                  required
                  value={formData.muscleGroup}
                  onChange={(e) => setFormData({...formData, muscleGroup: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
                  placeholder="VD: Chân, Ngực, Lưng, Toàn thân..."
                />
              </div>

              {/* Duration & Calories */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Thời gian (phút) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.duration}
                    onChange={(e) => setFormData({...formData, duration: Number(e.target.value)})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Calo đốt cháy *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.calories}
                    onChange={(e) => setFormData({...formData, calories: Number(e.target.value)})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Mô tả *</label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50 resize-none"
                  placeholder="Mô tả ngắn gọn về bài tập..."
                />
              </div>

              {/* Equipment */}
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Dụng cụ (cách nhau bởi dấu phẩy)</label>
                <input
                  type="text"
                  value={formData.equipment}
                  onChange={(e) => setFormData({...formData, equipment: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
                  placeholder="VD: Tạ tay, Thảm yoga, Dây nhảy..."
                />
              </div>

              {/* Instructions */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-white/80">
                    Hướng dẫn (mỗi bước 1 dòng)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const chapters = parseChaptersFromDescription(formData.instructions || '')
                      if (!chapters || chapters.length === 0) {
                        toast.error('❌ Không tìm thấy timestamp trong phần Hướng dẫn. Hãy dán mô tả YouTube có dạng 0:00 Tên bài...')
                        return
                      }
                      const baseUrl = formData.videoUrl || youtubeUrl || ''
                      const exercisesFromChapters = convertChaptersToExercises(chapters, baseUrl || '')
                      if (!exercisesFromChapters.length) {
                        toast.error('❌ Không tạo được bài tập con từ timestamp. Vui lòng kiểm tra lại.')
                        return
                      }
                      const mappedExercises = exercisesFromChapters
                        .map(ex => ({
                          name: ex.name,
                          duration: ex.duration,
                          startTime: ex.startTime
                        }))
                        .filter(ex => ex.name && ex.startTime !== undefined)

                      if (mappedExercises.length === 0) {
                        toast.error('❌ Tìm thấy timestamp nhưng chưa đủ dữ liệu (thiếu tên hoặc thời gian). Vui lòng kiểm tra lại định dạng.')
                        return
                      }

                      setFormData({
                        ...formData,
                        exercises: mappedExercises
                      })
                      toast.success(`✅ Đã tạo ${mappedExercises.length} bài tập con từ Hướng dẫn`)
                    }}
                    className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-md text-xs"
                  >
                    Tạo bài tập con từ Hướng dẫn
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={formData.instructions}
                  onChange={(e) => setFormData({...formData, instructions: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50 resize-none"
                  placeholder="Bước 1: ...&#10;Bước 2: ...&#10;Bước 3: ..."
                />
              </div>

              {/* Benefits */}
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Lợi ích (mỗi lợi ích 1 dòng)</label>
                <textarea
                  rows={3}
                  value={formData.benefits}
                  onChange={(e) => setFormData({...formData, benefits: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50 resize-none"
                  placeholder="Tăng sức mạnh&#10;Giảm cân hiệu quả&#10;Cải thiện sức khỏe tim mạch"
                />
              </div>

              {/* Sub-exercises List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-white/80">Danh sách bài tập con</label>
                  <button
                    type="button"
                    onClick={() => setFormData({
                      ...formData,
                      exercises: [...(formData.exercises || []), { name: '', sets: undefined, reps: undefined, rest: undefined, startTime: undefined }]
                    })}
                    className="px-3 py-1.5 bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 rounded-md text-sm"
                  >
                    ➕ Thêm bài
                  </button>
                </div>

                {(formData.exercises || []).length === 0 ? (
                  <div className="text-white/50 text-sm bg-white/5 border border-white/10 rounded-lg px-4 py-3">Chưa có bài tập con nào. Nhấn "Thêm bài" để bắt đầu.</div>
                ) : (
                  <div className="space-y-3">
                    {formData.exercises.map((item, idx) => {
                      return (
                      <div key={idx} className="grid grid-cols-1 md:grid-cols-7 gap-2 bg-white/5 border border-white/10 rounded-lg p-3">
                        {/* Time input: MM:SS */}
                        <input
                          type="text"
                          placeholder="0:00"
                          value={formatTime(item.startTime)}
                          onChange={(e) => {
                            const seconds = parseTimeInput(e.target.value)
                            if (seconds === undefined) return
                            const next = [...formData.exercises]
                            next[idx] = { ...next[idx], startTime: seconds }
                            setFormData({ ...formData, exercises: next })
                          }}
                          className="bg-transparent border border-white/10 rounded-md px-3 py-2 text-white outline-none focus:border-orange-500/50 text-center"
                          title="Thời gian bắt đầu (MM:SS), ví dụ: 0:00, 0:38, 1:13"
                        />
                        <input
                          type="text"
                          placeholder={`Tên bài #${idx + 1}`}
                          value={item.name ?? ''}
                          onChange={(e) => {
                            const next = [...formData.exercises]
                            next[idx] = { ...next[idx], name: e.target.value }
                            setFormData({ ...formData, exercises: next })
                          }}
                          className="md:col-span-2 bg-transparent border border-white/10 rounded-md px-3 py-2 text-white outline-none focus:border-orange-500/50"
                        />
                        <input
                          type="number"
                          placeholder="Hiệp"
                          value={item.sets ?? ''}
                          onChange={(e) => {
                            const next = [...formData.exercises]
                            const v = e.target.value
                            next[idx] = { ...next[idx], sets: v === '' ? undefined : Number(v) }
                            setFormData({ ...formData, exercises: next })
                          }}
                          className="bg-transparent border border-white/10 rounded-md px-3 py-2 text-white outline-none focus:border-orange-500/50"
                        />
                        <input
                          type="number"
                          placeholder="Lần"
                          value={item.reps ?? ''}
                          onChange={(e) => {
                            const next = [...formData.exercises]
                            const v = e.target.value
                            next[idx] = { ...next[idx], reps: v === '' ? undefined : Number(v) }
                            setFormData({ ...formData, exercises: next })
                          }}
                          className="bg-transparent border border-white/10 rounded-md px-3 py-2 text-white outline-none focus:border-orange-500/50"
                        />
                        <input
                          type="number"
                          placeholder="Nghỉ (s)"
                          value={item.rest ?? ''}
                          onChange={(e) => {
                            const next = [...formData.exercises]
                            const v = e.target.value
                            next[idx] = { ...next[idx], rest: v === '' ? undefined : Number(v) }
                            setFormData({ ...formData, exercises: next })
                          }}
                          className="bg-transparent border border-white/10 rounded-md px-3 py-2 text-white outline-none focus:border-orange-500/50"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...formData.exercises]
                            next.splice(idx, 1)
                            setFormData({ ...formData, exercises: next })
                          }}
                          className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-md"
                        >
                          ✖️
                        </button>
                      </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* URLs */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">URL Hình ảnh</label>
                  <input
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({...formData, imageUrl: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">URL Video YouTube</label>
                  <input
                    type="url"
                    value={formData.videoUrl}
                    onChange={(e) => setFormData({...formData, videoUrl: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
                    placeholder="https://youtube.com/watch?v=..."
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  
                  onClick={() => {
                    setShowModal(false)
                    resetForm()
                  }}
                  className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold text-white transition-colors"
                >
                  ❌ Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 rounded-lg font-semibold text-white shadow-lg transition-all"
                >
                  {editingExercise ? '✅ Cập nhật' : '➕ Thêm mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* YouTube Import Modal */}
      {showYouTubeModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 max-w-2xl w-full shadow-2xl">
            <div className="sticky top-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border-b border-white/10 p-6 backdrop-blur-sm">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <span>🎬</span>
                Thêm bài tập từ YouTube
              </h2>
              <p className="text-white/60 text-sm mt-1">
                Nhập link video YouTube có chapters để tự động tạo bài tập
              </p>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">
                  URL Video YouTube *
                </label>
                <input
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !extractingChapters) {
                      handleExtractFromYouTube()
                    }
                  }}
                />
                <p className="text-xs text-white/50 mt-2">
                  💡 Video cần có chapters (timestamps) trong description để tự động tạo các bài tập.
                  <br />
                  ⚠️ Nếu không lấy được chapters tự động (do CORS), hệ thống vẫn sẽ điền thông tin cơ bản và bạn có thể thêm bài tập thủ công.
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseYouTubeModal}
                  disabled={extractingChapters}
                  className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-semibold text-white transition-colors"
                >
                  ❌ Hủy
                </button>
                <button
                  type="button"
                  onClick={handleExtractFromYouTube}
                  disabled={extractingChapters || !youtubeUrl}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold text-white shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  {extractingChapters ? (
                    <>
                      <span className="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      <span>Đang lấy dữ liệu...</span>
                    </>
                  ) : (
                    <>
                      <span>🔍</span>
                      <span>Lấy dữ liệu và điền form</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

