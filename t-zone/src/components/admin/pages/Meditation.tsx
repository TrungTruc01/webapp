import { useState, useEffect, useCallback } from 'react'
import meditationService, { type Meditation, type CreateMeditationData, type UpdateMeditationData, type MeditationFilters } from '../../../services/meditationService'
import meditationStatsService, { type WeeklyStats, type OverallStats } from '../../../services/meditationStatsService'
import { collection, getDocs } from 'firebase/firestore'
import { getFirebase } from '../../../lib/firebase'
import { getApiBase, isBackendAvailable } from '../../../utils/apiConfig'
import { extractVideoId, fetchYouTubeVideoInfo, getYouTubeThumbnail, extractYouTubeChapters, fetchYouTubeAudioStream } from '../../../utils/youtubeUtils'
import { uploadRemoteFile } from '../../../services/cloudinaryService'

// Default data (will be replaced by real data)
const defaultWeek = [
  { name: 'T2', value: 120 }, { name: 'T3', value: 140 }, { name: 'T4', value: 100 }, { name: 'T5', value: 160 }, { name: 'T6', value: 90 }, { name: 'T7', value: 130 }, { name: 'CN', value: 180 },
]
const defaultStreaks = [ 'Nguyễn A – 42 ngày', 'Trần B – 31 ngày', 'Lê C – 25 ngày' ]

// Loading and error states
interface LoadingState {
  loading: boolean;
  error: string | null;
}

export default function Meditation() {
  const [meditations, setMeditations] = useState<Meditation[]>([])
  const [showModal, setShowModal] = useState(false)
  const [showYouTubeModal, setShowYouTubeModal] = useState(false)
  const [editingMeditation, setEditingMeditation] = useState<Meditation | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [extractingYouTube, setExtractingYouTube] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterLevel, setFilterLevel] = useState('')
  const [sortBy, setSortBy] = useState<'name' | 'duration' | 'createdAt'>('name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [loading, setLoading] = useState<LoadingState>({ loading: false, error: null })
  const useFirebase = true // Legacy flag: Firebase fallback is always enabled
  
  // Statistics data
  const [_weeklyStats, setWeeklyStats] = useState<WeeklyStats[]>(defaultWeek)
  const [_streaks, setStreaks] = useState<string[]>(defaultStreaks)
  const [_suggestions, setSuggestions] = useState<string[]>(['Gửi thông báo khuyến khích thiền mỗi tối lúc 21:00.'])
  const [_overallStats, setOverallStats] = useState<OverallStats | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration: 10,
    level: 'dễ' as Meditation['level'],
    type: 'thiền chánh niệm' as Meditation['type'],
    status: 'hiển thị' as Meditation['status'],
    audioUrl: '',
    imageUrl: '',
    youtubeUrl: ''
  })

  // Load meditations from API
  const loadMeditations = useCallback(async () => {
    setLoading({ loading: true, error: null })
    try {
      const API_BASE = getApiBase()
      let loadedFromApi = false

      // Try backend API (MySQL primary) first
      if (API_BASE && await isBackendAvailable()) {
        try {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/meditations`, {
            method: 'GET',
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined
          })

          if (resp.ok) {
            const payload = await resp.json()
            const items = Array.isArray(payload.meditations) ? payload.meditations : []
            const mapped: Meditation[] = items.map((row: any) => ({
              id: Number(row.id),
              seqId: Number(row.id),
              name: row.name || '',
              description: row.description || '',
              duration: Number(row.duration ?? 0),
              level: row.level || 'dễ',
              type: row.type || 'thiền chánh niệm',
              status: row.status || 'hiển thị',
              audioUrl: row.audioUrl || '',
              imageUrl: row.imageUrl || '',
              youtubeUrl: row.youtubeUrl || '',
              createdAt: row.createdAt || new Date().toISOString()
            }))

            setMeditations(mapped)
            loadedFromApi = true
          }
        } catch (apiError) {
          console.warn('[Admin Meditation] Backend API not available, falling back to Firebase:', apiError)
        }
      }

      // Fallback to Firebase-only service if API not used / failed
      if (!loadedFromApi) {
        const filters: MeditationFilters = {
          search: searchTerm || undefined,
          type: filterType || undefined,
          level: filterLevel || undefined,
          sortBy,
          sortOrder
        }

        const response = await meditationService.getAllMeditations(filters, true)

        if (response.success && response.data) {
          setMeditations(response.data)
        } else {
          setLoading({ loading: false, error: response.error || 'Failed to load meditations' })
        }
      }
    } catch (error) {
      setLoading({ loading: false, error: error instanceof Error ? error.message : 'Unknown error' })
    } finally {
      setLoading({ loading: false, error: null })
    }
  }, [searchTerm, filterType, filterLevel, sortBy, sortOrder, useFirebase])

  // Load meditations on component mount and when dependencies change
  useEffect(() => {
    loadMeditations()
  }, [loadMeditations])

  // Load statistics on component mount
  useEffect(() => {
    loadStatistics()
  }, [])

  // Load statistics from API
  const loadStatistics = useCallback(async () => {
    let needFallback = false

    try {
      const weeklyResponse = await meditationStatsService.getWeeklyStats()
      if (weeklyResponse.success && weeklyResponse.data && weeklyResponse.data.length > 0) {
        setWeeklyStats(weeklyResponse.data)
      } else {
        needFallback = true
      }
    } catch (error) {
      needFallback = true
    }

    try {
      const streaksResponse = await meditationStatsService.getLongestStreaks()
      if (streaksResponse.success && streaksResponse.data && streaksResponse.data.length > 0) {
        setStreaks(streaksResponse.data)
      } else {
        needFallback = true
      }
    } catch (error) {
      needFallback = true
    }

    try {
      const suggestionsResponse = await meditationStatsService.getSuggestions()
      if (suggestionsResponse.success && suggestionsResponse.data && suggestionsResponse.data.length > 0) {
        setSuggestions(suggestionsResponse.data)
      } else {
        needFallback = true
      }
    } catch (error) {
      needFallback = true
    }

    try {
      const overallResponse = await meditationStatsService.getOverallStats()
      if (overallResponse.success && overallResponse.data) {
        setOverallStats(overallResponse.data)
      } else {
        needFallback = true
      }
    } catch (error) {
      needFallback = true
    }

    if (needFallback) {
      await loadStatisticsFromFirestore()
    }
  }, [])

  const loadStatisticsFromFirestore = useCallback(async () => {
    try {
      const { auth, db } = getFirebase()
      if (!auth.currentUser || auth.currentUser.isAnonymous) {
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
          try { return value.toDate() } catch { return new Date() }
        }
        return new Date()
      }

      const sessionsSnap = await getDocs(collection(db, 'meditation_sessions'))
      const sessions = sessionsSnap.docs.map((docSnap) => {
        const data = docSnap.data() as any
        const createdAt = toDate(data.createdAt || data.startedAt || data.timestamp || new Date())
        return {
          userId: String(data.userId || data.uid || docSnap.id),
          userName: data.userName || data.username || data.user || data.userId || 'Người dùng',
          duration: Number(data.duration || data.minutes || data.length || 0),
          createdAt
        }
      })

      if (sessions.length === 0) {
        setWeeklyStats(defaultWeek)
        setStreaks(defaultStreaks)
        setSuggestions(['Hãy thêm các phiên thiền để xem thống kê chi tiết.'])
        setOverallStats({ totalSessions: 0, totalMinutes: 0, activeUsers: 0, todaySessions: 0 })
        return
      }

      const now = new Date()
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000)

      const weeklyBuckets: WeeklyStats[] = []
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now)
        date.setDate(now.getDate() - i)
        const dateKey = date.toISOString().slice(0, 10)
        const minutes = sessions
          .filter((s) => s.createdAt.toISOString().slice(0, 10) === dateKey)
          .reduce((sum, s) => sum + (Number.isFinite(s.duration) ? s.duration : 0), 0)
        const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
        weeklyBuckets.push({ name: dayNames[date.getDay()], value: minutes })
      }
      setWeeklyStats(weeklyBuckets)

      const sessionsByUser = new Map<string, { name: string; dates: Set<string> }>()
      for (const session of sessions) {
        const key = session.userId || session.userName
        const entry = sessionsByUser.get(key) || { name: session.userName, dates: new Set<string>() }
        entry.dates.add(session.createdAt.toISOString().slice(0, 10))
        sessionsByUser.set(key, entry)
      }

      const calculateStreak = (dates: Set<string>): number => {
        const sorted = Array.from(dates).sort()
        let longest = 0
        let current = 0
        let prev: Date | null = null
        for (const dateStr of sorted) {
          const currentDate = new Date(dateStr)
          if (prev) {
            const diff = (currentDate.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000)
            if (diff === 1) {
              current += 1
            } else if (diff === 0) {
              // same day, ignore
            } else {
              current = 1
            }
          } else {
            current = 1
          }
          longest = Math.max(longest, current)
          prev = currentDate
        }
        return longest
      }

      const streakEntries = Array.from(sessionsByUser.entries()).map(([_, value]) => ({
        name: value.name,
        streak: calculateStreak(value.dates)
      }))
        .filter(entry => entry.streak > 0)
        .sort((a, b) => b.streak - a.streak)
        .slice(0, 5)

      if (streakEntries.length > 0) {
        setStreaks(streakEntries.map(entry => `${entry.name} – ${entry.streak} ngày`))
      } else {
        setStreaks(defaultStreaks)
      }

      const totalMinutes = sessions.reduce((sum, s) => sum + (Number.isFinite(s.duration) ? s.duration : 0), 0)
      const totalSessions = sessions.length
      const activeUsers = new Set(sessions.filter(s => s.createdAt >= sevenDaysAgo).map(s => s.userId)).size
      const todaySessions = sessions.filter(s => s.createdAt >= startOfDay).length

      setOverallStats({
        totalSessions,
        totalMinutes: Math.round(totalMinutes),
        activeUsers,
        todaySessions
      })

      const topMinuteUser = streakEntries[0]?.name || 'người dùng'
      const fallbackSuggestions = [
        `Khuyến khích ${topMinuteUser} chia sẻ kinh nghiệm thiền cho cộng đồng.`,
        'Nhắc nhở người dùng duy trì streak thiền với thông báo buổi tối.',
        'Tạo thử thách thiền 7 ngày cho toàn bộ người dùng.'
      ]
      setSuggestions(fallbackSuggestions)
    } catch (error) {
      console.error('Fallback meditation stats failed:', error)
    }
  }, [])

  // Filtered meditations (now handled by API)
  const filteredMeditations = meditations

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading({ loading: true, error: null })
    
    try {
      if (editingMeditation) {
        // Update existing meditation
        const updateData: UpdateMeditationData = {
          name: formData.name,
          description: formData.description,
          duration: formData.duration,
          level: formData.level,
          type: formData.type,
          status: formData.status,
          audioUrl: formData.audioUrl,
          imageUrl: formData.imageUrl,
          youtubeUrl: formData.youtubeUrl
        }
        const API_BASE = getApiBase()
        const { auth } = getFirebase()
        const token = await auth.currentUser?.getIdToken()
        const canUseBackend = API_BASE && await isBackendAvailable()

        if (canUseBackend) {
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/meditations/${editingMeditation.id}`, {
            method: 'PUT',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify(updateData)
          })

          if (!resp.ok) {
            console.warn('[Admin Meditation] Backend updateMeditation failed, falling back to Firebase-only')
            const response = await meditationService.updateMeditation(editingMeditation.id, updateData)
            if (!response.success || !response.data) {
              setLoading({ loading: false, error: response.error || 'Failed to update meditation' })
              return
            }
            setMeditations(prev => prev.map(med =>
              med.id === editingMeditation.id ? response.data! : med
            ))
          } else {
            // Reload list from backend to ensure consistency
            await loadMeditations()
          }

          setShowModal(false)
          setEditingMeditation(null)
          resetForm()
        } else {
          // Backend not available: keep Firebase-only behaviour
          const response = await meditationService.updateMeditation(editingMeditation.id, updateData)
          
          if (response.success && response.data) {
            setMeditations(prev => prev.map(med => 
              med.id === editingMeditation.id ? response.data! : med
            ))
            setShowModal(false)
            setEditingMeditation(null)
            resetForm()
          } else {
            setLoading({ loading: false, error: response.error || 'Failed to update meditation' })
          }
        }
      } else {
        // Add new meditation
        const createData: CreateMeditationData = {
          name: formData.name,
          description: formData.description,
          duration: formData.duration,
          level: formData.level,
          type: formData.type,
          status: formData.status,
          audioUrl: formData.audioUrl,
          imageUrl: formData.imageUrl,
          youtubeUrl: formData.youtubeUrl
        }
        const API_BASE = getApiBase()
        const { auth } = getFirebase()
        const token = await auth.currentUser?.getIdToken()
        const canUseBackend = API_BASE && await isBackendAvailable()

        if (canUseBackend) {
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/meditations`, {
            method: 'POST',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify(createData)
          })

          if (resp.ok) {
            // Reload from backend to get real ID/seqId
            await loadMeditations()
            setShowModal(false)
            resetForm()
          } else {
            console.warn('[Admin Meditation] Backend createMeditation failed, falling back to Firebase-only')
            const response = await meditationService.createMeditation(createData)
            if (response.success && response.data) {
              await loadMeditations()
              setShowModal(false)
              resetForm()
              if (response.firebaseSynced === false) {
                setLoading({ loading: false, error: 'Đã tạo bài thiền nhưng chưa đồng bộ lên Firebase. Thử đồng bộ lại.' })
              }
            } else {
              setLoading({ loading: false, error: response.error || 'Failed to create meditation' })
            }
          }
        } else {
          // Backend not available: Firebase-only behaviour
          const response = await meditationService.createMeditation(createData)
          
          if (response.success && response.data) {
            await loadMeditations()
            setShowModal(false)
            resetForm()
            if (response.firebaseSynced === false) {
              setLoading({ loading: false, error: 'Đã tạo bài thiền nhưng chưa đồng bộ lên Firebase. Thử đồng bộ lại.' })
            }
          } else {
            setLoading({ loading: false, error: response.error || 'Failed to create meditation' })
          }
        }
      }
    } catch (error) {
      setLoading({ loading: false, error: error instanceof Error ? error.message : 'Unknown error' })
    } finally {
      setLoading({ loading: false, error: null })
    }
  }

  // Handle edit
  const handleEdit = (meditation: Meditation) => {
    setEditingMeditation(meditation)
    setFormData({
      name: meditation.name,
      description: meditation.description,
      duration: meditation.duration,
      level: meditation.level,
      type: meditation.type,
      status: meditation.status,
      audioUrl: meditation.audioUrl || '',
      imageUrl: meditation.imageUrl || '',
      youtubeUrl: meditation.youtubeUrl || ''
    })
    setShowModal(true)
  }

  // Handle delete
  const handleDelete = async (id: number) => {
    setLoading({ loading: true, error: null })
    try {
      const API_BASE = getApiBase()
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()
      let deletedViaApi = false

      if (API_BASE && await isBackendAvailable()) {
        try {
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/meditations/${id}`, {
            method: 'DELETE',
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined
          })
          if (resp.ok) {
            deletedViaApi = true
          } else {
            console.warn('[Admin Meditation] Backend deleteMeditation failed, status:', resp.status)
          }
        } catch (apiError) {
          console.warn('[Admin Meditation] Backend deleteMeditation error, falling back to Firebase:', apiError)
        }
      }

      if (!deletedViaApi) {
        const response = await meditationService.deleteMeditation(id)
        if (!response.success) {
          setLoading({ loading: false, error: response.error || 'Failed to delete meditation' })
          return
        }
      }

      setMeditations(prev => prev.filter(med => med.id !== id))
      setDeleteConfirm(null)
    } catch (error) {
      setLoading({ loading: false, error: error instanceof Error ? error.message : 'Unknown error' })
    } finally {
      setLoading({ loading: false, error: null })
    }
  }

  // Toggle status
  const toggleStatus = async (id: number) => {
    setLoading({ loading: true, error: null })
    try {
      const current = meditations.find(m => m.id === id)
      const nextStatus: Meditation['status'] =
        current?.status === 'hiển thị' ? 'ẩn' : 'hiển thị'

      const API_BASE = getApiBase()
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()
      let updatedViaApi = false

      if (API_BASE && await isBackendAvailable()) {
        try {
          const resp = await fetch(`${API_BASE}/api/admin-dashboard/meditations/${id}`, {
            method: 'PUT',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify({ status: nextStatus })
          })
          if (resp.ok) {
            updatedViaApi = true
          } else {
            console.warn('[Admin Meditation] Backend toggle status failed, status:', resp.status)
          }
        } catch (apiError) {
          console.warn('[Admin Meditation] Backend toggle status error, falling back to Firebase:', apiError)
        }
      }

      if (!updatedViaApi) {
        const response = await meditationService.toggleMeditationStatus(id)
        if (!response.success || !response.data) {
          setLoading({ loading: false, error: response.error || 'Failed to toggle status' })
          return
        }
      }

      setMeditations(prev => prev.map(med =>
        med.id === id
          ? { ...med, status: nextStatus }
          : med
      ))
    } catch (error) {
      setLoading({ loading: false, error: error instanceof Error ? error.message : 'Unknown error' })
    } finally {
      setLoading({ loading: false, error: null })
    }
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      duration: 10,
      level: 'dễ',
      type: 'thiền chánh niệm',
      status: 'hiển thị',
      audioUrl: '',
      imageUrl: '',
      youtubeUrl: ''
    })
  }

  // Handle open YouTube modal
  const handleOpenYouTubeModal = () => {
    setYoutubeUrl('')
    setShowYouTubeModal(true)
  }

  // Handle close YouTube modal
  const handleCloseYouTubeModal = () => {
    setShowYouTubeModal(false)
    setYoutubeUrl('')
    setExtractingYouTube(false)
  }

  // Extract and auto-fill from YouTube
  const handleExtractFromYouTube = async () => {
    if (!youtubeUrl) {
      setLoading({ loading: false, error: 'Vui lòng nhập URL video YouTube' })
      return
    }

    setExtractingYouTube(true)
    try {
      const videoId = extractVideoId(youtubeUrl)
      if (!videoId) {
        setLoading({ loading: false, error: 'URL YouTube không hợp lệ' })
        setExtractingYouTube(false)
        return
      }

      const videoInfo = await fetchYouTubeVideoInfo(videoId)

      // Fetch direct audio stream via Piped (through backend) and upload to Cloudinary
      let uploadedAudioUrl = ''
      try {
        const directAudioUrl = await fetchYouTubeAudioStream(videoId)
        const audioResult = await uploadRemoteFile(directAudioUrl, {
          folder: 'tzone_uploads/meditations/audio',
          resourceType: 'video',
          publicId: `meditation_audio_${videoId}`,
          tags: ['meditation', 'audio', videoId]
        })
        uploadedAudioUrl = audioResult.secure_url || audioResult.url || ''
      } catch (audioError) {
        console.error('Error uploading YouTube audio to Cloudinary:', audioError)
      }

      // Try to get chapters (may fail due to CORS, but that's OK)
      let result
      try {
        result = await extractYouTubeChapters(youtubeUrl)
      } catch (chapterError) {
        console.warn('Could not extract chapters, continuing with basic info:', chapterError)
        result = {
          videoId,
          title: videoInfo.title || 'Bài thiền từ YouTube',
          chapters: [],
          error: 'Không thể lấy chapters tự động (có thể do CORS).'
        }
      }

      // Calculate duration: prioritize videoInfo.duration, then chapters, then default
      let duration = 10 // default
      
      // Priority 1: Use duration from video info (most accurate)
      if (videoInfo.duration && videoInfo.duration > 0) {
        duration = Math.ceil(videoInfo.duration / 60) // Convert seconds to minutes
      }
      // Priority 2: Calculate from chapters if available
      else if (result.chapters.length > 0) {
        const lastChapter = result.chapters[result.chapters.length - 1]
        duration = Math.ceil((lastChapter.endTime || lastChapter.startTime + 60) / 60)
      }

      // Get YouTube thumbnail (first frame/thumbnail)
      const thumbnailUrl = getYouTubeThumbnail(videoId, 'maxres')
      
      // Get YouTube embed URL for audio (can be used as audio source)
      // Note: YouTube doesn't provide direct audio stream, but embed URL can be used
      const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=0&controls=1&modestbranding=1`

      // Auto-fill form data
      setFormData({
        name: result.title || 'Bài thiền từ YouTube',
        description: result.title 
          ? `${result.title} - Bài thiền được tạo từ video YouTube`
          : 'Bài thiền được tạo từ video YouTube',
        duration: duration,
        level: 'dễ' as Meditation['level'],
        type: 'thiền chánh niệm' as Meditation['type'],
        status: 'hiển thị' as Meditation['status'],
        audioUrl: uploadedAudioUrl || embedUrl,
        imageUrl: thumbnailUrl, // Use thumbnail as image
        youtubeUrl: '' // Don't save YouTube URL
      })


      // Close YouTube modal and open main form
      setShowYouTubeModal(false)
      setShowModal(true)
      setYoutubeUrl('')
      setExtractingYouTube(false)

      if (typeof window !== 'undefined') {
        window.alert('Đã lấy thông tin từ YouTube thành công.')
      }
    } catch (error) {
      console.error('Error extracting YouTube info:', error)
      setLoading({ loading: false, error: 'Không thể lấy thông tin video YouTube' })
      setExtractingYouTube(false)
    }
  }

  // Open add modal
  const openAddModal = () => {
    resetForm()
    setEditingMeditation(null)
    setShowModal(true)
  }

  return (
    <div className="space-y-6">
      {/* Management Section */}
      <div className="tz-card p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h2 className="text-xl font-semibold text-white">Quản lý Bài Thiền</h2>
          <div className="flex gap-3">
              <button
              onClick={handleOpenYouTubeModal}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 rounded-lg font-semibold text-white shadow-lg transition-all flex items-center gap-2"
            >
              <span className="text-xl">🎬</span>
              Thêm từ YouTube
              </button>
          <button
            onClick={openAddModal}
              className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 rounded-lg font-semibold text-white shadow-lg transition-all flex items-center gap-2"
          >
              <span className="text-xl">➕</span>
            Thêm Bài Thiền
          </button>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div>
            <label className="block text-sm text-white/70 mb-2">Tìm kiếm</label>
            <input
              type="text"
              placeholder="Tên bài thiền..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm text-white/70 mb-2">Loại thiền</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500 [&>option]:bg-gray-800 [&>option]:text-white"
            >
              <option value="" className="bg-gray-800 text-white">Tất cả</option>
              <option value="thiền tập trung" className="bg-gray-800 text-white">Thiền tập trung</option>
              <option value="thiền thư giãn" className="bg-gray-800 text-white">Thiền thư giãn</option>
              <option value="thiền hít thở" className="bg-gray-800 text-white">Thiền hít thở</option>
              <option value="thiền chánh niệm" className="bg-gray-800 text-white">Thiền chánh niệm</option>
              <option value="thiền yoga" className="bg-gray-800 text-white">Thiền yoga</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-white/70 mb-2">Cấp độ</label>
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500 [&>option]:bg-gray-800 [&>option]:text-white"
            >
              <option value="" className="bg-gray-800 text-white">Tất cả</option>
              <option value="dễ" className="bg-gray-800 text-white">Dễ</option>
              <option value="trung bình" className="bg-gray-800 text-white">Trung bình</option>
              <option value="khó" className="bg-gray-800 text-white">Khó</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-white/70 mb-2">Sắp xếp</label>
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('-')
                setSortBy(field as any)
                setSortOrder(order as any)
              }}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500 [&>option]:bg-gray-800 [&>option]:text-white"
            >
              <option value="name-asc" className="bg-gray-800 text-white">Tên A-Z</option>
              <option value="name-desc" className="bg-gray-800 text-white">Tên Z-A</option>
              <option value="duration-asc" className="bg-gray-800 text-white">Thời lượng tăng dần</option>
              <option value="duration-desc" className="bg-gray-800 text-white">Thời lượng giảm dần</option>
              <option value="createdAt-desc" className="bg-gray-800 text-white">Mới nhất</option>
              <option value="createdAt-asc" className="bg-gray-800 text-white">Cũ nhất</option>
            </select>
          </div>
        </div>

        {/* Loading and Error States */}
        {loading.loading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <p className="text-white/70 mt-2">Đang tải...</p>
          </div>
        )}

        {loading.error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 mb-4">
            <p className="text-red-400">Lỗi: {loading.error}</p>
            <div className="mt-2 flex items-center gap-2">
              <button
                onClick={loadMeditations}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition-colors"
              >
                Thử lại
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        {!loading.loading && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/20">
                  <th className="text-left py-3 px-4 text-white/70">ID</th>
                  <th className="text-left py-3 px-4 text-white/70">Tên bài thiền</th>
                  <th className="text-left py-3 px-4 text-white/70">Mô tả</th>
                  <th className="text-left py-3 px-4 text-white/70">Thời lượng</th>
                  <th className="text-left py-3 px-4 text-white/70">Cấp độ</th>
                  <th className="text-left py-3 px-4 text-white/70">Loại</th>
                  <th className="text-left py-3 px-4 text-white/70">Trạng thái</th>
                  <th className="text-left py-3 px-4 text-white/70">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredMeditations.map((meditation) => (
                  <tr key={meditation.id} className="border-b border-white/10 hover:bg-white/5">
                  <td className="py-3 px-4 text-white/70">{meditation.seqId || meditation.id}</td>
                  <td className="py-3 px-4 text-white font-medium">{meditation.name}</td>
                  <td className="py-3 px-4 text-white/70 max-w-xs truncate">{meditation.description}</td>
                  <td className="py-3 px-4 text-white/70">{meditation.duration} phút</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      meditation.level === 'dễ' ? 'bg-green-500/20 text-green-400' :
                      meditation.level === 'trung bình' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {meditation.level}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-white/70">{meditation.type}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => toggleStatus(meditation.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        meditation.status === 'hiển thị' 
                          ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' 
                          : 'bg-gray-500/20 text-gray-400 hover:bg-gray-500/30'
                      }`}
                    >
                      {meditation.status}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(meditation)}
                        className="p-2 text-yellow-400 hover:bg-yellow-400/20 rounded-lg transition-colors"
                        title="Sửa"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(meditation.id)}
                        className="p-2 text-red-400 hover:bg-red-400/20 rounded-lg transition-colors"
                        title="Xóa"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading.loading && filteredMeditations.length === 0 && (
          <div className="text-center py-8 text-white/50">
            Không tìm thấy bài thiền nào
          </div>
        )}

      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-white">
                  {editingMeditation ? 'Sửa Bài Thiền' : 'Thêm Bài Thiền Mới'}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-white/70 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-white/70 mb-2">Tên bài thiền *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-white/70 mb-2">Thời lượng (phút) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={formData.duration}
                      onChange={(e) => setFormData(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-2">Mô tả *</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm text-white/70 mb-2">Cấp độ *</label>
                    <select
                      required
                      value={formData.level}
                      onChange={(e) => setFormData(prev => ({ ...prev, level: e.target.value as Meditation['level'] }))}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500 [&>option]:bg-gray-800 [&>option]:text-white"
                    >
                      <option value="dễ" className="bg-gray-800 text-white">Dễ</option>
                      <option value="trung bình" className="bg-gray-800 text-white">Trung bình</option>
                      <option value="khó" className="bg-gray-800 text-white">Khó</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-white/70 mb-2">Loại thiền *</label>
                    <select
                      required
                      value={formData.type}
                      onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as Meditation['type'] }))}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500 [&>option]:bg-gray-800 [&>option]:text-white"
                    >
                      <option value="thiền tập trung" className="bg-gray-800 text-white">Thiền tập trung</option>
                      <option value="thiền thư giãn" className="bg-gray-800 text-white">Thiền thư giãn</option>
                      <option value="thiền hít thở" className="bg-gray-800 text-white">Thiền hít thở</option>
                      <option value="thiền chánh niệm" className="bg-gray-800 text-white">Thiền chánh niệm</option>
                      <option value="thiền yoga" className="bg-gray-800 text-white">Thiền yoga</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-white/70 mb-2">Trạng thái *</label>
                    <select
                      required
                      value={formData.status}
                      onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as Meditation['status'] }))}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500 [&>option]:bg-gray-800 [&>option]:text-white"
                    >
                      <option value="hiển thị" className="bg-gray-800 text-white">Hiển thị</option>
                      <option value="ẩn" className="bg-gray-800 text-white">Ẩn</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-white/70 mb-2">URL File âm thanh</label>
                    <input
                      type="url"
                      value={formData.audioUrl}
                      onChange={(e) => setFormData(prev => ({ ...prev, audioUrl: e.target.value }))}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                      placeholder="https://example.com/audio.mp3"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-white/70 mb-2">URL Ảnh minh họa</label>
                    <input
                      type="url"
                      value={formData.imageUrl}
                      onChange={(e) => setFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>
                </div>


                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    disabled={loading.loading}
                    className="px-4 py-2 text-white/70 hover:text-white transition-colors disabled:opacity-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={loading.loading}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading.loading && (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    )}
                    {editingMeditation ? 'Cập nhật' : 'Thêm mới'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Xác nhận xóa</h3>
            <p className="text-white/70 mb-6">
              Bạn có chắc chắn muốn xóa bài thiền này không?<br />
              <span className="text-red-400 text-sm">(Hành động này không thể hoàn tác.)</span>
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-white/70 hover:text-white transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                Xác nhận xóa
              </button>
            </div>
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
                Thêm bài thiền từ YouTube
              </h2>
              <p className="text-white/60 text-sm mt-1">
                Nhập link video YouTube để tự động lấy thông tin và tạo bài thiền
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
                    if (e.key === 'Enter' && !extractingYouTube) {
                      handleExtractFromYouTube()
                    }
                  }}
                />
                <p className="text-xs text-white/50 mt-2">
                  💡 Hệ thống sẽ tự động lấy tên video, thumbnail và thông tin cơ bản.
                  <br />
                  ⚠️ Nếu video có chapters (timestamps), thời lượng sẽ được tính tự động.
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseYouTubeModal}
                  disabled={extractingYouTube}
                  className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-semibold text-white transition-colors"
                >
                  ❌ Hủy
                </button>
                <button
                  type="button"
                  onClick={handleExtractFromYouTube}
                  disabled={extractingYouTube || !youtubeUrl}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold text-white shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  {extractingYouTube ? (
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


