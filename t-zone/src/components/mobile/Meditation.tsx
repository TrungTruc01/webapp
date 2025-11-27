import { 
  Box, 
  Container, 
  IconButton, 
  Stack, 
  Typography, 
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  InputAdornment,
  Chip,
  Avatar,
  Paper,
  Menu,
  MenuItem,
  ListItemText,
} from '@mui/material'
import { 
  ArrowBackIosNew, 
  Search,
  PlayArrow,
  Timer,
  Star,
  Psychology,
  Spa,
  Nightlight,
  WbSunny,
  FilterList,
  History,
  Favorite,
  FavoriteBorder
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { collection, query, where, getDocs, getDoc, doc } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useMeditationSessions, useAuth, useMeditations, useActivityLogs, useUserChallenges, useChallenges } from '../../hooks/useFirebase'
import firebaseService from '../../services/firebaseService'
import { useUserData } from '../../services/userData'
import { updateAllUserPlansProgress } from '../../services/planProgressService'
import { playCelebrationSound, getRandomCongratulation, speakCongratulation, loadVoices, generateAICongratulation } from '../../utils/soundUtils'
import { MeditationPlayer } from './MeditationPlayer'


export function Meditation() {
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuth()
  const { username } = useUserData() // Lấy username để lưu XP đúng document
  const { addSession, sessions: meditationSessions } = useMeditationSessions(50)
  const { items, loading } = useMeditations()
  const { addActivityLog } = useActivityLogs(50)
  const { userChallenges } = useUserChallenges()
  const { challenges } = useChallenges()
  
  // State management
  const [searchTerm, setSearchTerm] = useState('')
  const [durationFilter, setDurationFilter] = useState<string>('all') // 'all', 'short' (1-10), 'medium' (11-20), 'long' (21+)
  const [goalFilter, setGoalFilter] = useState<string>('all') // 'all', 'focus', 'relax', 'sleep', 'energy', 'mindfulness'
  const [durationMenuAnchor, setDurationMenuAnchor] = useState<null | HTMLElement>(null)
  const [goalMenuAnchor, setGoalMenuAnchor] = useState<null | HTMLElement>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [selectedMeditation, setSelectedMeditation] = useState<any>(null)
  const [isPlaying, _setIsPlaying] = useState(false)
  const [showPlayer, setShowPlayer] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [showFavorites, setShowFavorites] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [showAIChat, setShowAIChat] = useState(true)
  const [aiMessage, setAiMessage] = useState<string>('')
  
  const getAIModePreference = (): 'friendly' | 'strict' | 'cold' => {
    try {
      const prefs = localStorage.getItem('tz-preferences')
      if (prefs) {
        const parsed = JSON.parse(prefs)
        return parsed.aiMode || 'friendly'
      }
    } catch {}
    return 'friendly'
  }

  const buildMessageByMode = (options: { friendly: string; strict: string; cold: string }) => {
    const mode = getAIModePreference()
    if (mode === 'strict') return options.strict
    if (mode === 'cold') return options.cold
    return options.friendly
  }

  const getDefaultMeditationMessage = () =>
    buildMessageByMode({
      friendly: '🧘 Hãy bắt đầu hành trình thiền định của bạn ngay hôm nay! Chỉ cần 10 phút mỗi ngày để tìm thấy sự bình yên.',
      strict: '🧘 Bạn chưa thiền tuần này. Đặt lịch và khởi động một phiên 10 phút ngay.',
      cold: '🧘 Tuần này chưa ghi nhận phiên thiền. Bắt đầu phiên đầu tiên để cập nhật dữ liệu.'
    })
  
  const getCurrentWeekRange = () => {
    const now = new Date()
    const weekday = (now.getDay() + 6) % 7 // Monday = 0
    const start = new Date(now)
    start.setDate(now.getDate() - weekday)
    start.setHours(0, 0, 0, 0)
    const end = new Date(start)
    end.setDate(end.getDate() + 7)
    return { start, end }
  }
  
  // Load favorites from localStorage
  useEffect(() => {
    if (user?.uid) {
      const savedFavorites = localStorage.getItem(`meditation_favorites_${user.uid}`)
      if (savedFavorites) {
        try {
          setFavorites(JSON.parse(savedFavorites))
        } catch (e) {
          console.error('Error loading favorites:', e)
        }
      }
    }
  }, [user?.uid])
  
  // Save favorites to localStorage
  const saveFavorites = (favs: string[]) => {
    if (user?.uid) {
      localStorage.setItem(`meditation_favorites_${user.uid}`, JSON.stringify(favs))
      setFavorites(favs)
    }
  }
  
  // Toggle favorite
  const toggleFavorite = (meditationId: string) => {
    const newFavorites = favorites.includes(meditationId)
      ? favorites.filter(id => id !== meditationId)
      : [...favorites, meditationId]
    saveFavorites(newFavorites)
  }

  // Function to analyze meditation data and generate personalized message
  const analyzeAndGenerateMessage = useCallback((sessions: any[], _profile: any) => {
    const meditationCount = sessions.length
    
    const countMessage = (count: number, level: 'low' | 'medium' | 'high') => {
      if (level === 'low') {
        return buildMessageByMode({
          friendly: `🧘 Hãy bắt đầu hành trình thiền ngay hôm nay! Chỉ cần 10 phút để thấy nhẹ nhàng hơn.`,
          strict: `🧘 Bạn chưa thiền tuần này. Thiết lập lịch và bắt đầu ngay để không bỏ lỡ kế hoạch.`,
          cold: `🧘 Tuần này chưa có buổi thiền nào. Bắt đầu phiên đầu tiên để duy trì kế hoạch dữ liệu.`
        })
      }
      if (level === 'medium') {
        return buildMessageByMode({
          friendly: `👏 Tuyệt vời! Bạn đã thiền ${count} buổi tuần này. Cứ thế duy trì nhé!`,
          strict: `👏 ${count} buổi thiền chưa đủ để bứt phá. Hãy tăng thêm ít nhất 1 phiên nữa.`,
          cold: `👏 ${count} phiên thiền đã ghi nhận. Duy trì tần suất để đảm bảo tiến độ.`
        })
      }
      return buildMessageByMode({
        friendly: `🏆 ${count} buổi thiền trong tuần! Bạn đang rất kiên trì, tiếp tục nuôi dưỡng tâm trí nhé!`,
        strict: `🏆 ${count} phiên thiền – thành tích tốt, nhưng vẫn có thể tăng thời lượng để vượt ngưỡng.`,
        cold: `🏆 ${count} phiên thiền đã hoàn tất. Tiếp tục giữ nhịp để bảo toàn chuỗi.`
      })
    }

    if (meditationCount === 0) {
      return countMessage(0, 'low')
    }

    if (meditationCount >= 1 && meditationCount <= 2) {
      return countMessage(meditationCount, 'medium')
    } else if (meditationCount >= 3 && meditationCount <= 4) {
      return buildMessageByMode({
        friendly: `🔥 Xuất sắc! ${meditationCount} buổi thiền rồi. Bạn đang trên đà hoàn thành mục tiêu!`,
        strict: `🔥 ${meditationCount} buổi thiền – còn thiếu vài phiên để đạt chuẩn tuần. Tiếp tục thôi!`,
        cold: `🔥 ${meditationCount} phiên đã ghi nhận. Hoàn tất thêm để đạt ngưỡng mục tiêu tuần.`
      })
    } else if (meditationCount >= 5) {
      return countMessage(meditationCount, 'high')
    }

    const totalDuration = sessions.reduce((sum, s) => sum + (s.completedDuration || s.duration || 0), 0)
    const avgDuration = meditationCount > 0 ? totalDuration / meditationCount : 0

    if (avgDuration >= 20) {
      return buildMessageByMode({
        friendly: '🌟 Bạn đang thiền với thời lượng rất tốt! Tiếp tục duy trì để nhận nhiều lợi ích sâu sắc nhé!',
        strict: '🌟 Thời lượng mỗi phiên đã ấn tượng. Giữ nhịp này và tăng thêm cường độ thở để bứt phá.',
        cold: '🌟 Thời lượng trung bình ≥20 phút/phiên. Duy trì để giữ hiệu suất ổn định.'
      })
    } else if (avgDuration >= 10) {
      return buildMessageByMode({
        friendly: '✨ Thời lượng thiền của bạn đã ổn định! Hãy thử tăng thêm vài phút để cảm nhận sâu hơn.',
        strict: '✨ 10-20 phút/phiên là ổn, nhưng hãy nâng dần lên để đạt chuẩn tập trung cao hơn.',
        cold: '✨ Thời lượng trung bình 10-20 phút. Có thể tăng thêm 5 phút để cải thiện số liệu.'
      })
    }

    return buildMessageByMode({
      friendly: '🧘 Tuyệt vời! Duy trì thêm vài phút mỗi phiên để cơ thể và tâm trí thư giãn trọn vẹn.',
      strict: '🧘 Thời lượng còn thấp. Hãy đặt đồng hồ ít nhất 10 phút để đạt hiệu quả tối thiểu.',
      cold: '🧘 Thời lượng trung bình dưới 10 phút. Điều chỉnh lịch để đạt mức chuẩn.'
    })
  }, [])

  // Generate AI message based on user meditation data
  useEffect(() => {
    async function generateAIMessage() {
      if (!user?.uid) {
        setAiMessage(getDefaultMeditationMessage())
        return
      }

      try {
        // Lấy dữ liệu thiền của tuần hiện tại (tính từ thứ 2)
        const { start: weekStart, end: weekEnd } = getCurrentWeekRange()
        
        const recentSessionsQuery = query(
          collection(db, 'meditation_sessions'),
          where('userId', '==', user.uid),
          where('date', '>=', weekStart)
        )
        const sessionsSnapshot = await getDocs(recentSessionsQuery)
        const recentSessions = sessionsSnapshot.docs
          .map(doc => doc.data())
          .filter(session => {
            const rawDate = (session as any)?.date
            const sessionDate = rawDate?.toDate
              ? rawDate.toDate()
              : rawDate
                ? new Date(rawDate)
                : null
            if (!sessionDate) return false
            return sessionDate >= weekStart && sessionDate < weekEnd
          })

        // Lấy dữ liệu khảo sát/profile người dùng
        const userProfileDoc = await getDoc(doc(db, 'users', user.uid))
        const userProfile = userProfileDoc.data()

        // Phân tích và tạo gợi ý
        const message = analyzeAndGenerateMessage(recentSessions, userProfile)
        setAiMessage(message)
      } catch (error) {
        console.error('Error generating AI message:', error)
        setAiMessage(getDefaultMeditationMessage())
      }
    }

    generateAIMessage()
  }, [user, analyzeAndGenerateMessage])

  // Auto-hide AI chat after 10 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowAIChat(false)
    }, 10000) // 10 seconds

    return () => clearTimeout(timer)
  }, [])
  
  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Load speech synthesis voices on component mount
  useEffect(() => {
    loadVoices().then(() => {
      console.log('🗣️ Text-to-speech voices loaded for meditation')
      
      // Get all available voices for debugging
      const voices = window.speechSynthesis?.getVoices() || []
      console.log(`📢 Total voices available: ${voices.length}`)
      
      // Log Vietnamese voices if any
      const viVoices = voices.filter(v => v.lang.startsWith('vi') || v.lang.includes('VN'))
      if (viVoices.length > 0) {
        console.log('🇻🇳 Vietnamese voices found:', viVoices.map(v => v.name))
      } else {
        console.log('⚠️ No Vietnamese voices found, will use default voice')
      }
    })
    
    // Ensure speech synthesis is ready
    if ('speechSynthesis' in window) {
      // This helps ensure voices are loaded in Chrome/Edge
      window.speechSynthesis.getVoices()
    }
  }, [])

  // Handle meditation selection
  const handleMeditationSelect = (meditation: any) => {
    setSelectedMeditation(meditation)
    setShowDetail(true)
  }

  // Handle starting meditation session
  const handleStartMeditation = async (_meditation: any) => {
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để bắt đầu thiền!')
      return
    }

    // Allow meditation without audioUrl if it has YouTube URL
    // The player will handle YouTube URLs separately

    // Prime speech synthesis on user interaction
    // This ensures speech will work later when meditation completes
    if ('speechSynthesis' in window) {
      try {
        // Create and immediately cancel a silent utterance
        // This "unlocks" speech synthesis for later use
        const silent = new SpeechSynthesisUtterance('')
        silent.volume = 0
        window.speechSynthesis.speak(silent)
        window.speechSynthesis.cancel()
        console.log('🔓 Speech synthesis primed for meditation completion')
      } catch (e) {
        console.log('Could not prime speech synthesis:', e)
      }
    }

    // Close detail modal and show player
    setShowDetail(false)
    setShowPlayer(true)
  }

  // Handle meditation completion
  const handleMeditationComplete = async (meditation: any) => {
    if (!isAuthenticated) return

    try {
      // Check if meditation uses YouTube (has audio/video with Vietnamese already)
      const { extractVideoId } = await import('../../utils/youtubeUtils')
      const isYouTube = !!(meditation.audioUrl && extractVideoId(meditation.audioUrl)) || 
                        !!(meditation.youtubeUrl && extractVideoId(meditation.youtubeUrl))
      
      // Add meditation session to Firebase
      await addSession({
        meditationId: String(meditation.id),
        title: String(meditation.title || 'Bài thiền'),
        duration: typeof meditation.duration === 'number' ? meditation.duration : parseInt(String(meditation.duration || '0')), 
        completedDuration: typeof meditation.duration === 'number' ? meditation.duration : parseInt(String(meditation.duration || '0')),
        rating: null as any,
        notes: '',
        date: new Date() as any
      })
      await addActivityLog({
        type: 'meditation',
        title: String(meditation.title || 'Bài thiền'),
        date: new Date() as any,
        duration: typeof meditation.duration === 'number' ? meditation.duration : parseInt(String(meditation.duration || '0')),
        calories: 0,
        notes: ''
      })
      const meditationMinutes = typeof meditation.duration === 'number'
        ? meditation.duration
        : parseInt(String(meditation.duration || '0'))
      if (user?.uid && meditationMinutes > 0) {
        try {
          await firebaseService.applyChallengeActivityProgress({
            userId: user.uid,
            activity: 'meditation',
            amount: meditationMinutes
          })
        } catch (challengeErr) {
          console.error('Error updating meditation challenge progress:', challengeErr)
        }
      }
      
      // Cập nhật XP khi hoàn thành thiền
      // Sử dụng username từ useUserData để đảm bảo XP được lưu đúng document
      if (user?.uid) {
        try {
          const { xpService } = await import('../../services/xpService')
          // Ưu tiên username (document ID), fallback về uid
          const userId = username || user.uid
          const result = await xpService.handleMeditationCompletion(userId)
          console.log(`✅ Đã cộng ${result.xpEarned} XP cho thiền (Tổng: ${result.totalXP} XP, User: ${userId})`)
        } catch (xpError) {
          console.error('Error updating XP for meditation:', xpError)
        }
        
        // Cập nhật tiến độ kế hoạch liên quan đến thiền
        try {
          await updateAllUserPlansProgress(user.uid)
        } catch (planError) {
          console.error('Error updating plan progress:', planError)
        }
      }
      
      // 🎉 Play celebration sound and speak congratulation message
      console.log('🧘 Meditation completed! Triggering celebration...')
      
      // Play celebration sound immediately
      playCelebrationSound()
      console.log('🎵 Sound playing...')
      
      // Generate AI congratulation message with context
      try {
        const duration = typeof meditation.duration === 'number' 
          ? meditation.duration 
          : parseInt(String(meditation.duration || '0'))
        
        const context = {
          activityType: 'meditation' as const,
          duration: duration // in minutes
        }
        
        // Generate AI message (with fallback if AI fails)
        const congratulationMsg = await generateAICongratulation(context)
        console.log('💬 AI Message:', congratulationMsg)
        
        // Only speak if NOT using YouTube (YouTube videos already have Vietnamese audio)
        if (!isYouTube) {
        // Speak the congratulation message
        setTimeout(() => {
          console.log('🗣️ Starting speech...')
          speakCongratulation(congratulationMsg)
        }, 300)
        } else {
          console.log('🔇 Skipping text-to-speech (YouTube video already has Vietnamese audio)')
        }
        
        // Show success message with congratulation
        alert(`${congratulationMsg}\n\nBài thiền: ${meditation.title}`)
      } catch (error) {
        console.error('Error generating AI message:', error)
        // Fallback to random message
        const fallback = getRandomCongratulation()
        // Only speak if NOT using YouTube
        if (!isYouTube) {
        setTimeout(() => speakCongratulation(fallback), 300)
        } else {
          console.log('🔇 Skipping text-to-speech (YouTube video already has Vietnamese audio)')
        }
        alert(`${fallback}\n\nBài thiền: ${meditation.title}`)
      }
    } catch (error) {
      console.error('Error completing meditation:', error)
    }
  }

  // Filter meditations
  const filteredMeditations = (loading ? [] : items).filter((meditation: any) => {
    const title = String(meditation?.title || '')
    const desc = String(meditation?.description || '')
    const q = searchTerm.toLowerCase()
    const matchesSearch = title.toLowerCase().includes(q) || desc.toLowerCase().includes(q)
    
    // Duration filter
    const duration = typeof meditation?.duration === 'number' ? meditation.duration : 
                     typeof meditation?.duration === 'string' ? parseInt(meditation.duration) || 0 : 0
    let matchesDuration = true
    if (durationFilter === 'short') {
      matchesDuration = duration >= 1 && duration <= 10
    } else if (durationFilter === 'medium') {
      matchesDuration = duration >= 11 && duration <= 20
    } else if (durationFilter === 'long') {
      matchesDuration = duration >= 21
    }
    
    // Goal filter (based on type/category)
    const type = String(meditation?.type || '').toLowerCase()
    const category = String(meditation?.category || '').toLowerCase()
    const description = String(meditation?.description || '').toLowerCase()
    let matchesGoal = true
    if (goalFilter === 'focus') {
      matchesGoal = type.includes('tập trung') || category.includes('focus') || description.includes('tập trung')
    } else if (goalFilter === 'relax') {
      matchesGoal = type.includes('thư giãn') || category.includes('relax') || description.includes('thư giãn')
    } else if (goalFilter === 'sleep') {
      matchesGoal = type.includes('ngủ') || category.includes('sleep') || description.includes('ngủ') || description.includes('giấc ngủ')
    } else if (goalFilter === 'energy') {
      matchesGoal = type.includes('năng lượng') || category.includes('energy') || description.includes('năng lượng')
    } else if (goalFilter === 'mindfulness') {
      matchesGoal = type.includes('chánh niệm') || category.includes('mindfulness') || description.includes('chánh niệm')
    }
    
    return matchesSearch && matchesDuration && matchesGoal
  })
  
  // Get filter label
  const getDurationLabel = () => {
    switch (durationFilter) {
      case 'short': return 'Ngắn'
      case 'medium': return 'Trung bình'
      case 'long': return 'Dài'
      default: return 'Thời lượng'
    }
  }
  
  const getGoalLabel = () => {
    switch (goalFilter) {
      case 'focus': return 'Tập trung'
      case 'relax': return 'Thư giãn'
      case 'sleep': return 'Ngủ ngon'
      case 'energy': return 'Năng lượng'
      case 'mindfulness': return 'Chánh niệm'
      default: return 'Mục tiêu'
    }
  }

  // Joined meditation challenges built from user_challenge_state and challenges meta
  const meditationChallengeWorkouts = (() => {
    try {
      const metaById: Record<string, any> = {}
      if (Array.isArray(challenges)) challenges.forEach((c: any) => (metaById[c.id] = c))
      const onlyMeditation = (Array.isArray(userChallenges) ? userChallenges : []).filter((uc: any) => {
        const meta = metaById[uc.challengeId] || {}
        return (meta.type === 'meditation')
      })
      return onlyMeditation.map((uc: any) => {
        const meta = metaById[uc.challengeId] || {}
        return {
          id: uc.id || uc.challengeId,
          title: meta.title || `Thử thách ${uc.challengeId}`,
          description: meta.description || '',
          duration: meta.targetValue || 15,
          progress: Math.round(uc.progress || 0),
        }
      })
    } catch {
      return []
    }
  })()

  // Get category icon
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Cơ bản': return <Psychology />
      case 'Ngủ': return <Nightlight />
      case 'Năng lượng': return <WbSunny />
      case 'Tâm lý': return <Psychology />
      case 'Chánh niệm': return <Spa />
      default: return <Psychology />
    }
  }

  // Get level color
  const getLevelColor = (level: string) => {
    switch (level) {
      case 'Cơ bản': return '#10b981'
      case 'Trung bình': return '#f59e0b'
      case 'Nâng cao': return '#ef4444'
      default: return '#6b7280'
    }
  }

  // Show player if active
  if (showPlayer && selectedMeditation) {
    return (
      <MeditationPlayer
        meditation={selectedMeditation}
        onBack={() => {
          setShowPlayer(false)
          setSelectedMeditation(null)
        }}
        onComplete={() => {
          handleMeditationComplete(selectedMeditation)
          setShowPlayer(false)
          setSelectedMeditation(null)
        }}
      />
    )
  }

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      width: '100vw',
      background: 'linear-gradient(135deg, #0A0E13 0%, #002622 100%)',
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overflow: 'auto',
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'radial-gradient(circle at 30% 20%, rgba(0, 255, 198, 0.05) 0%, transparent 50%)',
        pointerEvents: 'none'
      }
    }}>
      {/* Header */}
      <Stack 
        direction="row" 
        alignItems="center" 
        spacing={2} 
        sx={{ 
          p: 3, 
          background: 'rgba(10, 14, 19, 0.8)',
          backdropFilter: 'blur(30px)',
          borderBottom: '1px solid rgba(0, 255, 198, 0.1)',
          position: 'relative',
          zIndex: 1
        }}
      >
        <IconButton 
          onClick={() => navigate(-1)}
          sx={{
            color: '#F0F5F5',
            background: 'rgba(0, 255, 198, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(0, 255, 198, 0.2)',
            borderRadius: '12px',
            '&:hover': {
              background: 'rgba(0, 255, 198, 0.2)',
              transform: 'scale(1.05)'
            }
          }}
        >
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        <Typography 
          variant="h5" 
          fontWeight={700} 
          sx={{ 
            flex: 1,
            color: '#F0F5F5',
            fontFamily: 'Poppins, Inter, sans-serif',
            background: 'linear-gradient(135deg, #F0F5F5, #00FFC6)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          🧘 Thiền
        </Typography>
        <Stack direction="row" spacing={1}>
          <IconButton 
            onClick={() => setShowFavorites(true)}
            sx={{
              color: favorites.length > 0 ? '#FF6B6B' : '#00E0C7',
              background: favorites.length > 0 ? 'rgba(255, 107, 107, 0.1)' : 'rgba(0, 224, 199, 0.1)',
              backdropFilter: 'blur(10px)',
              border: favorites.length > 0 ? '1px solid rgba(255, 107, 107, 0.2)' : '1px solid rgba(0, 224, 199, 0.2)',
              borderRadius: '12px',
              '&:hover': {
                background: favorites.length > 0 ? 'rgba(255, 107, 107, 0.2)' : 'rgba(0, 224, 199, 0.2)',
                transform: 'scale(1.05)',
                boxShadow: favorites.length > 0 ? '0 0 20px rgba(255, 107, 107, 0.3)' : '0 0 20px rgba(0, 224, 199, 0.3)'
              }
            }}
          >
            <Favorite />
          </IconButton>
          <IconButton 
            onClick={() => setShowHistory(true)}
            sx={{
              color: '#00E0C7',
              background: 'rgba(0, 224, 199, 0.1)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(0, 224, 199, 0.2)',
              borderRadius: '12px',
              '&:hover': {
                background: 'rgba(0, 224, 199, 0.2)',
                transform: 'scale(1.05)',
                boxShadow: '0 0 20px rgba(0, 224, 199, 0.3)'
              }
            }}
          >
            <History />
          </IconButton>
        </Stack>
      </Stack>

      <Container maxWidth={false} sx={{ px: 3, py: 3, position: 'relative', zIndex: 1, pb: 4 }}>
        {/* AI Chat Bubble */}
        <AnimatePresence>
          {showAIChat && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <Paper
                elevation={0}
                sx={{
                  background: 'linear-gradient(135deg, rgba(0, 70, 60, 0.95) 0%, rgba(0, 50, 45, 0.95) 100%)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(0, 255, 178, 0.25)',
                  borderRadius: '20px',
                  p: 2,
                  mb: 3,
                  position: 'relative',
                  overflow: 'hidden',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)'
                }}
              >
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  {/* Robot Avatar */}
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: '14px',
                      background: 'linear-gradient(135deg, #00FFB2, #00DFA2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '28px',
                      flexShrink: 0,
                      boxShadow: '0 4px 12px rgba(0, 255, 178, 0.3)'
                    }}
                  >
                    🤖
                  </Box>

                  {/* Chat Content */}
                  <Stack spacing={0} sx={{ flex: 1, pt: 0.5 }}>
                    <Typography
                      variant="body1"
                      sx={{
                        color: '#FFFFFF',
                        fontFamily: 'Inter, sans-serif',
                        fontSize: '14px',
                        lineHeight: 1.5,
                        fontWeight: 500,
                        pr: 4
                      }}
                    >
                      {aiMessage || getDefaultMeditationMessage()}
                    </Typography>
                  </Stack>

                  {/* Close Button */}
                  <IconButton
                    size="small"
                    onClick={() => setShowAIChat(false)}
                    sx={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      color: 'rgba(255, 255, 255, 0.5)',
                      width: 24,
                      height: 24,
                      '&:hover': {
                        color: '#fff',
                        background: 'rgba(255, 255, 255, 0.1)'
                      }
                    }}
                  >
                    <Typography sx={{ fontSize: '18px' }}>✕</Typography>
                  </IconButton>
                </Stack>
              </Paper>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          {/* Search Bar */}
          <Paper
            elevation={0}
            sx={{
              mb: 3,
              background: 'rgba(42, 42, 42, 0.4)',
              backdropFilter: 'blur(30px)',
              border: '1px solid rgba(0, 255, 198, 0.2)',
              borderRadius: '20px',
              overflow: 'hidden',
              position: 'relative',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(90deg, rgba(0, 255, 198, 0.05) 0%, transparent 100%)',
                pointerEvents: 'none'
              }
            }}
        >
          <TextField
            fullWidth
            placeholder="Tìm bài thiền..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{
              '& .MuiOutlinedInput-root': {
                  borderRadius: '20px',
                  background: 'transparent',
                  '& fieldset': { 
                    border: 'none'
                  },
                  '&:hover fieldset': { 
                    border: 'none'
                  },
                  '&.Mui-focused fieldset': { 
                    border: 'none'
                  }
                },
                '& .MuiInputBase-input': {
                  color: '#F0F5F5',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '16px',
                  py: 2,
                  '&::placeholder': {
                    color: '#7DAAA0',
                    opacity: 1
                  }
              }
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                    <Search sx={{ 
                      color: '#00FFB2',
                      filter: 'drop-shadow(0 0 8px rgba(0, 255, 178, 0.4))'
                    }} />
                </InputAdornment>
              )
            }}
          />
          </Paper>
          
          {/* Filter Buttons */}
          <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
            <Button
              variant="outlined"
              startIcon={<FilterList />}
              onClick={(e) => setDurationMenuAnchor(e.currentTarget)}
                sx={{
                flex: 1,
                py: 1.2,
                px: 1.5,
                borderRadius: '25px',
                background: durationFilter !== 'all' ? 'rgba(0, 255, 198, 0.2)' : 'rgba(0, 255, 198, 0.1)',
                border: durationFilter !== 'all' ? '1px solid rgba(0, 255, 198, 0.5)' : '1px solid rgba(0, 255, 198, 0.3)',
                color: '#F0F5F5',
                fontFamily: 'Inter, sans-serif',
                fontWeight: 600,
                textTransform: 'none',
                fontSize: '13px',
                minHeight: 'auto',
                '& .MuiButton-startIcon': {
                  marginRight: '8px',
                  marginLeft: 0
                },
                '&:hover': {
                  background: 'rgba(0, 255, 198, 0.2)',
                  border: '1px solid rgba(0, 255, 198, 0.5)',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 8px 25px rgba(0, 255, 198, 0.2)'
                }
              }}
            >
              {durationFilter === 'all' ? 'Thời lượng' : (
                <Stack direction="column" alignItems="flex-start" spacing={0.2} sx={{ width: '100%', lineHeight: 1.3 }}>
                  <Typography variant="body2" sx={{ fontSize: '12px', lineHeight: 1.2, opacity: 0.9 }}>
                    Thời lượng:
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '13px', fontWeight: 700, lineHeight: 1.2 }}>
                    {getDurationLabel()}
                  </Typography>
                  {durationFilter === 'short' && (
                    <Typography variant="caption" sx={{ fontSize: '10px', lineHeight: 1.2, opacity: 0.7 }}>
                      (1-10 phút)
                    </Typography>
                  )}
                  {durationFilter === 'medium' && (
                    <Typography variant="caption" sx={{ fontSize: '10px', lineHeight: 1.2, opacity: 0.7 }}>
                      (11-20 phút)
                    </Typography>
                  )}
                  {durationFilter === 'long' && (
                    <Typography variant="caption" sx={{ fontSize: '10px', lineHeight: 1.2, opacity: 0.7 }}>
                      (21+ phút)
                    </Typography>
                  )}
                </Stack>
              )}
            </Button>
            <Button
              variant="outlined"
              startIcon={<FilterList />}
              onClick={(e) => setGoalMenuAnchor(e.currentTarget)}
                sx={{
                flex: 1,
                py: 1.2,
                px: 1.5,
                borderRadius: '25px',
                background: goalFilter !== 'all' ? 'rgba(0, 255, 198, 0.2)' : 'rgba(0, 255, 198, 0.1)',
                border: goalFilter !== 'all' ? '1px solid rgba(0, 255, 198, 0.5)' : '1px solid rgba(0, 255, 198, 0.3)',
                color: '#F0F5F5',
                fontFamily: 'Inter, sans-serif',
                fontWeight: 600,
                textTransform: 'none',
                fontSize: '13px',
                minHeight: 'auto',
                '& .MuiButton-startIcon': {
                  marginRight: '8px',
                  marginLeft: 0
                },
                '&:hover': {
                  background: 'rgba(0, 255, 198, 0.2)',
                  border: '1px solid rgba(0, 255, 198, 0.5)',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 8px 25px rgba(0, 255, 198, 0.2)'
                }
              }}
            >
              {getGoalLabel()}
            </Button>
          </Stack>
          
          {/* Duration Filter Menu */}
          <Menu
            anchorEl={durationMenuAnchor}
            open={Boolean(durationMenuAnchor)}
            onClose={() => setDurationMenuAnchor(null)}
            PaperProps={{
              sx: {
                bgcolor: 'rgba(42, 42, 42, 0.95)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(0, 255, 198, 0.3)',
                borderRadius: '16px',
                mt: 1,
                minWidth: 200
              }
            }}
          >
            <MenuItem 
              onClick={() => { setDurationFilter('all'); setDurationMenuAnchor(null); }}
              selected={durationFilter === 'all'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Tất cả" />
            </MenuItem>
            <MenuItem 
              onClick={() => { setDurationFilter('short'); setDurationMenuAnchor(null); }}
              selected={durationFilter === 'short'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Ngắn (1-10 phút)" />
            </MenuItem>
            <MenuItem 
              onClick={() => { setDurationFilter('medium'); setDurationMenuAnchor(null); }}
              selected={durationFilter === 'medium'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Trung bình (11-20 phút)" />
            </MenuItem>
            <MenuItem 
              onClick={() => { setDurationFilter('long'); setDurationMenuAnchor(null); }}
              selected={durationFilter === 'long'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Dài (21+ phút)" />
            </MenuItem>
          </Menu>
          
          {/* Goal Filter Menu */}
          <Menu
            anchorEl={goalMenuAnchor}
            open={Boolean(goalMenuAnchor)}
            onClose={() => setGoalMenuAnchor(null)}
            PaperProps={{
              sx: {
                bgcolor: 'rgba(42, 42, 42, 0.95)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(0, 255, 198, 0.3)',
                borderRadius: '16px',
                mt: 1,
                minWidth: 200
              }
            }}
          >
            <MenuItem 
              onClick={() => { setGoalFilter('all'); setGoalMenuAnchor(null); }}
              selected={goalFilter === 'all'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Tất cả" />
            </MenuItem>
            <MenuItem 
              onClick={() => { setGoalFilter('focus'); setGoalMenuAnchor(null); }}
              selected={goalFilter === 'focus'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Tập trung" />
            </MenuItem>
            <MenuItem 
              onClick={() => { setGoalFilter('relax'); setGoalMenuAnchor(null); }}
              selected={goalFilter === 'relax'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Thư giãn" />
            </MenuItem>
            <MenuItem 
              onClick={() => { setGoalFilter('sleep'); setGoalMenuAnchor(null); }}
              selected={goalFilter === 'sleep'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Ngủ ngon" />
            </MenuItem>
            <MenuItem 
              onClick={() => { setGoalFilter('energy'); setGoalMenuAnchor(null); }}
              selected={goalFilter === 'energy'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Năng lượng" />
            </MenuItem>
            <MenuItem 
              onClick={() => { setGoalFilter('mindfulness'); setGoalMenuAnchor(null); }}
              selected={goalFilter === 'mindfulness'}
              sx={{ color: '#F0F5F5', '&.Mui-selected': { bgcolor: 'rgba(0, 255, 198, 0.2)' } }}
            >
              <ListItemText primary="Chánh niệm" />
            </MenuItem>
          </Menu>
        </motion.div>

        {/* Joined Meditation Challenges (from user_challenge_state) */}
        {meditationChallengeWorkouts.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" sx={{ color: '#F0F5F5', fontWeight: 700, mb: 1.5 }}>
              Thử thách thiền đã tham gia
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1 }}>
              {meditationChallengeWorkouts.map((cw: any) => (
                <Paper key={cw.id} sx={{ minWidth: 240, borderRadius: 3, p: 2, background: 'rgba(42,42,42,0.4)', border: '1px solid rgba(0,255,198,0.2)' }}>
                  <Typography variant="subtitle2" sx={{ color: '#F0F5F5', fontWeight: 700, mb: 1 }}>{cw.title}</Typography>
                  <Typography variant="caption" sx={{ color: '#9ca3af', display: 'block', mb: 1 }}>{cw.description}</Typography>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Chip label={`${cw.progress}%`} size="small" sx={{ bgcolor: 'rgba(0,255,198,0.15)', color: '#00FFC6', border: '1px solid rgba(0,255,198,0.3)' }} />
                    <Chip label={`${cw.duration}p`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: '#F0F5F5' }} />
                  </Stack>
                </Paper>
              ))}
            </Box>
          </Box>
        )}

        {/* Meditation Cards */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Stack spacing={3}>
            {filteredMeditations.map((meditation: any, index) => {
              const title = String(meditation?.title || meditation?.name || 'Bài thiền')
              const durationLabel = typeof meditation?.duration === 'number' ? `${meditation.duration} phút` : (meditation?.duration || '15 phút')
              const level = String(meditation?.level || 'Cơ bản')
              const rating = meditation?.rating || 4.8
              const tags: string[] = Array.isArray(meditation?.tags) ? meditation.tags : []
              const thumbnail = meditation?.thumbnail || meditation?.imageUrl || ''
              const category = meditation?.category || ''
              const instructor = meditation?.instructor || ''
              return (
              <motion.div
                key={meditation.id || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Paper 
                  elevation={0}
                  sx={{ 
                    background: 'rgba(42, 42, 42, 0.4)',
                    backdropFilter: 'blur(30px)',
                    border: '1px solid rgba(0, 255, 198, 0.2)',
                    borderRadius: '24px',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    height: 240,
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      border: '1px solid rgba(0, 255, 198, 0.4)',
                      boxShadow: '0 8px 32px rgba(0, 255, 198, 0.15)',
                      transform: 'translateY(-4px)'
                    }
                  }}
                  onClick={() => handleMeditationSelect({ ...meditation, title: title || meditation?.name || meditation?.title, name: meditation?.name, duration: durationLabel, level, rating, tags, thumbnail, imageUrl: meditation?.imageUrl || thumbnail, category, description: meditation?.description || '', instructor })}
                >
                  {/* Thumbnail - Full width with overlay */}
                  <Box sx={{ 
                    position: 'relative', 
                    height: '45%', 
                    minHeight: 120,
                    overflow: 'hidden',
                    borderRadius: '24px 24px 0 0'
                  }}>
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      transition={{ duration: 0.3 }}
                      style={{ width: '100%', height: '100%' }}
                    >
                      {thumbnail ? (
                        <Box
                          component="img"
                          src={thumbnail}
                          alt={title}
                          sx={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <Box sx={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, rgba(0,255,198,0.08), rgba(0,0,0,0.2))' }} />
                      )}
                    </motion.div>
                    {/* Gradient Overlay */}
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.1) 100%)'
                      }}
                    />
                    {/* Favorite Button */}
                    <IconButton
                      onClick={(e) => {
                        e.stopPropagation()
                        const meditationId = String(meditation?.id || meditation?.seqId || '')
                        toggleFavorite(meditationId)
                      }}
                      sx={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                        background: 'rgba(0, 0, 0, 0.6)',
                        backdropFilter: 'blur(10px)',
                        color: favorites.includes(String(meditation?.id || meditation?.seqId || '')) ? '#FF6B6B' : '#F0F5F5',
                        '&:hover': {
                          background: 'rgba(0, 0, 0, 0.8)',
                          transform: 'scale(1.1)'
                        }
                      }}
                    >
                      {favorites.includes(String(meditation?.id || meditation?.seqId || '')) ? (
                        <Favorite />
                      ) : (
                        <FavoriteBorder />
                      )}
                    </IconButton>
                    {/* Duration Badge */}
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        background: 'rgba(0, 0, 0, 0.8)',
                        backdropFilter: 'blur(10px)',
                        borderRadius: '20px',
                        px: 2,
                        py: 1,
                        border: '1px solid rgba(0, 255, 198, 0.2)'
                      }}
                    >
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          color: '#F0F5F5', 
                          display: 'flex', 
                          alignItems: 'center', 
                          fontWeight: 600,
                          fontFamily: 'Inter, sans-serif',
                          fontSize: '12px'
                        }}
                      >
                        <Timer sx={{ fontSize: 14, mr: 0.5, color: '#00FFC6' }} />
                        {durationLabel}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Content - 55% height */}
                  <Stack sx={{ 
                    flexGrow: 1, 
                    p: 2.5, 
                    justifyContent: 'flex-start',
                    height: '55%',
                    minHeight: 120
                  }}>
                    {/* Top section - Title, level, rating */}
                    <Stack spacing={1.5}>
                      <Typography 
                        variant="h6" 
                        fontWeight={700} 
                        sx={{ 
                          color: '#F0F5F5', 
                          lineHeight: 1.3,
                          fontFamily: 'Poppins, Inter, sans-serif',
                          fontSize: '18px',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {title}
                      </Typography>

                      <Stack direction="row" alignItems="center" spacing={2}>
                        <Chip
                          label={level}
                          size="small"
                          sx={{
                            background: getLevelColor(level) === '#10b981' 
                              ? 'linear-gradient(135deg, #00FFC6, #00B894)'
                              : getLevelColor(level) === '#f59e0b'
                              ? 'linear-gradient(135deg, #FFD85E, #FFA726)'
                              : 'linear-gradient(135deg, #FF6B6B, #FF5252)',
                            color: 'white',
                            fontWeight: 600,
                            fontSize: '0.75rem',
                            height: 24,
                            borderRadius: '12px',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
                          }}
                        />
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <Star sx={{ fontSize: 16, color: '#FFD85E' }} />
                          <Typography 
                            variant="caption" 
                            sx={{ 
                              color: '#F0F5F5',
                              fontFamily: 'Inter, sans-serif',
                              fontWeight: 600
                            }}
                          >
                            {rating}
                          </Typography>
                        </Stack>
                      </Stack>

                      {/* Tags */}
                      <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5, overflow: 'hidden' }}>
                        {tags.slice(0, 3).map((tag: string, tagIndex: number) => (
                          <Chip
                            key={tagIndex}
                            label={tag}
                            size="small"
                            sx={{
                              background: 'rgba(0, 255, 198, 0.15)',
                              color: '#00FFC6',
                              border: '1px solid rgba(0, 255, 198, 0.3)',
                              fontSize: '0.65rem',
                              fontWeight: 600,
                              height: 20,
                              borderRadius: '10px',
                              maxWidth: 'fit-content',
                              '&:hover': {
                                background: 'rgba(0, 255, 198, 0.25)',
                                boxShadow: '0 0 12px rgba(0, 255, 198, 0.3)'
                              }
                            }}
                          />
                        ))}
                        {tags.length > 3 && (
                          <Chip
                            label={`+${tags.length - 3}`}
                            size="small"
                            sx={{
                              background: 'rgba(42, 42, 42, 0.6)',
                              color: '#7DAAA0',
                              fontSize: '0.65rem',
                              height: 20,
                              borderRadius: '10px'
                            }}
                          />
                        )}
                      </Stack>
                    </Stack>

                  </Stack>
                </Paper>
              </motion.div>
            )})}
          </Stack>
        </motion.div>

      </Container>

      {/* Detail Modal */}
      <Dialog 
        open={showDetail} 
        onClose={() => setShowDetail(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ 
          sx: { 
            borderRadius: '28px',
            background: 'rgba(10, 14, 19, 0.95)',
            backdropFilter: 'blur(30px)',
            border: '1px solid rgba(0, 255, 198, 0.2)',
            color: '#F0F5F5',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
          } 
        }}
      >
        <DialogTitle sx={{ 
          fontFamily: 'Poppins, Inter, sans-serif',
          fontWeight: 700,
          color: '#F0F5F5',
          background: 'linear-gradient(135deg, #F0F5F5, #00FFC6)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          🧘 Chi tiết bài thiền
        </DialogTitle>
        
        <DialogContent>
          {selectedMeditation && (
            <Stack spacing={3} sx={{ mt: 1 }}>
              {/* Meditation Info */}
              <Box sx={{ position: 'relative', borderRadius: 2, overflow: 'hidden' }}>
                <Box
                  component="img"
                  src={selectedMeditation.thumbnail}
                  alt={selectedMeditation.title}
                  sx={{
                    width: '100%',
                    height: 200,
                    objectFit: 'cover'
                  }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    top: 16,
                    right: 16,
                    bgcolor: 'rgba(0,0,0,0.7)',
                    borderRadius: 1,
                    px: 2,
                    py: 1
                  }}
                >
                  <Typography variant="body2" sx={{ color: 'white', display: 'flex', alignItems: 'center' }}>
                    <Timer sx={{ fontSize: 16, mr: 1 }} />
                    {selectedMeditation.duration}
                  </Typography>
                </Box>
              </Box>

              <Stack spacing={2}>
                <Typography variant="h5" fontWeight={700} sx={{ color: 'white' }}>
                  {selectedMeditation.title}
                </Typography>
                
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Chip
                    label={selectedMeditation.level}
                    sx={{
                      bgcolor: getLevelColor(selectedMeditation.level),
                      color: 'white',
                      fontWeight: 600
                    }}
                  />
                  <Stack direction="row" alignItems="center" spacing={0.5}>
                    <Star sx={{ fontSize: 18, color: '#fbbf24' }} />
                    <Typography variant="body2" sx={{ color: '#d1d5db' }}>
                      {selectedMeditation.rating} ({selectedMeditation.reviews} đánh giá)
                    </Typography>
                  </Stack>
                </Stack>

                <Typography variant="body1" sx={{ color: '#d1d5db', lineHeight: 1.6 }}>
                  {selectedMeditation.description}
                </Typography>

                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                  {(selectedMeditation.tags || []).map((tag: string, index: number) => (
                    <Chip
                      key={index}
                      label={tag}
                      sx={{
                        bgcolor: '#374151',
                        color: '#d1d5db',
                        fontSize: '0.75rem'
                      }}
                    />
                  ))}
                </Stack>

                <Stack direction="row" alignItems="center" spacing={1}>
                  <Avatar sx={{ bgcolor: '#10b981', width: 32, height: 32 }}>
                    {getCategoryIcon(selectedMeditation.category)}
                  </Avatar>
                  <Stack>
                    <Typography variant="body2" sx={{ color: '#9ca3af' }}>
                      Hướng dẫn bởi
                    </Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ color: 'white' }}>
                      {selectedMeditation.instructor || 'Tác giả'}
                    </Typography>
                  </Stack>
                </Stack>
              </Stack>
            </Stack>
          )}
        </DialogContent>
        
        <DialogActions sx={{ p: 3 }}>
          <Button 
            onClick={() => setShowDetail(false)}
            sx={{ 
              color: '#7DAAA0',
              fontFamily: 'Inter, sans-serif',
              fontWeight: 600,
              textTransform: 'none',
              borderRadius: '20px',
              px: 3,
              py: 1.5,
              '&:hover': {
                background: 'rgba(125, 170, 160, 0.1)',
                color: '#F0F5F5'
              }
            }}
          >
            Đóng
          </Button>
          <Button 
            variant="contained" 
            startIcon={<PlayArrow />}
            onClick={() => handleStartMeditation(selectedMeditation)}
            disabled={isPlaying}
            sx={{
              background: isPlaying 
                ? 'linear-gradient(135deg, #6b7280, #4b5563)' 
                : 'linear-gradient(135deg, #00FF7F, #00DFA2)',
              color: 'white',
              borderRadius: '25px',
              textTransform: 'none',
              fontWeight: 700,
              fontFamily: 'Inter, sans-serif',
              px: 3,
              py: 1.5,
              boxShadow: isPlaying 
                ? '0 4px 20px rgba(107, 114, 128, 0.3)' 
                : '0 4px 20px rgba(0, 255, 127, 0.3)',
              '&:hover': { 
                background: isPlaying 
                  ? 'linear-gradient(135deg, #6b7280, #4b5563)' 
                  : 'linear-gradient(135deg, #00E66B, #00C88A)',
                transform: isPlaying ? 'none' : 'translateY(-2px)',
                boxShadow: isPlaying 
                  ? '0 4px 20px rgba(107, 114, 128, 0.3)' 
                  : '0 8px 30px rgba(0, 255, 127, 0.4)'
              }
            }}
          >
            {isPlaying ? 'Đang thiền...' : 'Phát ngay'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* History Dialog */}
      <Dialog 
        open={showHistory} 
        onClose={() => setShowHistory(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ 
          sx: { 
            borderRadius: '28px',
            background: 'rgba(10, 14, 19, 0.95)',
            backdropFilter: 'blur(30px)',
            border: '1px solid rgba(0, 255, 198, 0.2)',
            color: '#F0F5F5',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
          } 
        }}
      >
        <DialogTitle sx={{ 
          fontFamily: 'Poppins, Inter, sans-serif',
          fontWeight: 700,
          color: '#F0F5F5',
          background: 'linear-gradient(135deg, #F0F5F5, #00FFC6)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          📜 Lịch sử thiền
        </DialogTitle>
        
        <DialogContent>
          {meditationSessions.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography sx={{ color: '#7DAAA0' }}>Chưa có lịch sử thiền</Typography>
            </Box>
          ) : (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {meditationSessions.map((session: any) => (
                <Paper
                  key={session.id}
                  sx={{
                    p: 2,
                    background: 'rgba(42, 42, 42, 0.4)',
                    backdropFilter: 'blur(30px)',
                    border: '1px solid rgba(0, 255, 198, 0.2)',
                    borderRadius: '16px'
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography sx={{ color: '#F0F5F5', fontWeight: 600, mb: 0.5 }}>
                        {session.title || 'Bài thiền'}
                      </Typography>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Typography variant="caption" sx={{ color: '#7DAAA0', display: 'flex', alignItems: 'center' }}>
                          <Timer sx={{ fontSize: 14, mr: 0.5 }} />
                          {session.completedDuration || session.duration || 0} phút
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#7DAAA0' }}>
                          {session.date ? new Date(session.date).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          }) : ''}
                        </Typography>
                      </Stack>
                    </Box>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}
        </DialogContent>
        
        <DialogActions sx={{ p: 3 }}>
          <Button 
            onClick={() => setShowHistory(false)}
            sx={{ 
              color: '#7DAAA0',
              fontFamily: 'Inter, sans-serif',
              fontWeight: 600,
              textTransform: 'none',
              borderRadius: '20px',
              px: 3,
              py: 1.5,
              '&:hover': {
                background: 'rgba(125, 170, 160, 0.1)',
                color: '#F0F5F5'
              }
            }}
          >
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Favorites Dialog */}
      <Dialog 
        open={showFavorites} 
        onClose={() => setShowFavorites(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ 
          sx: { 
            borderRadius: '28px',
            background: 'rgba(10, 14, 19, 0.95)',
            backdropFilter: 'blur(30px)',
            border: '1px solid rgba(0, 255, 198, 0.2)',
            color: '#F0F5F5',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
          } 
        }}
      >
        <DialogTitle sx={{ 
          fontFamily: 'Poppins, Inter, sans-serif',
          fontWeight: 700,
          color: '#F0F5F5',
          background: 'linear-gradient(135deg, #F0F5F5, #00FFC6)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          ❤️ Bài thiền yêu thích
        </DialogTitle>
        
        <DialogContent>
          {favorites.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <FavoriteBorder sx={{ fontSize: 64, color: '#7DAAA0', mb: 2, opacity: 0.5 }} />
              <Typography sx={{ color: '#7DAAA0' }}>Chưa có bài thiền yêu thích nào</Typography>
              <Typography variant="caption" sx={{ color: '#7DAAA0', display: 'block', mt: 1 }}>
                Nhấn vào icon ❤️ trên các bài thiền để thêm vào yêu thích
              </Typography>
            </Box>
          ) : (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {(loading ? [] : items)
                .filter((meditation: any) => {
                  const meditationId = String(meditation?.id || meditation?.seqId || '')
                  return favorites.includes(meditationId)
                })
                .map((meditation: any, index) => {
                  const title = String(meditation?.title || meditation?.name || 'Bài thiền')
                  const durationLabel = typeof meditation?.duration === 'number' ? `${meditation.duration} phút` : (meditation?.duration || '15 phút')
                  const thumbnail = meditation?.thumbnail || meditation?.imageUrl || ''
                  
                  return (
                    <Paper
                      key={meditation.id || index}
                      onClick={() => {
                        setShowFavorites(false)
                        handleMeditationSelect({ 
                          ...meditation, 
                          title: title || meditation?.name || meditation?.title, 
                          name: meditation?.name, 
                          duration: durationLabel, 
                          thumbnail, 
                          imageUrl: meditation?.imageUrl || thumbnail,
                          description: meditation?.description || '',
                          category: meditation?.category || ''
                        })
                      }}
                      sx={{
                        p: 2,
                        background: 'rgba(42, 42, 42, 0.4)',
                        backdropFilter: 'blur(30px)',
                        border: '1px solid rgba(255, 107, 107, 0.2)',
                        borderRadius: '16px',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          border: '1px solid rgba(255, 107, 107, 0.4)',
                          transform: 'translateY(-2px)',
                          boxShadow: '0 8px 25px rgba(255, 107, 107, 0.2)'
                        }
                      }}
                    >
                      <Stack direction="row" spacing={2} alignItems="center">
                        {thumbnail && (
                          <Box
                            component="img"
                            src={thumbnail}
                            alt={title}
                            sx={{
                              width: 80,
                              height: 80,
                              borderRadius: '12px',
                              objectFit: 'cover'
                            }}
                          />
                        )}
                        <Box sx={{ flex: 1 }}>
                          <Typography sx={{ color: '#F0F5F5', fontWeight: 600, mb: 0.5 }}>
                            {title}
                          </Typography>
                          <Stack direction="row" spacing={2} alignItems="center">
                            <Typography variant="caption" sx={{ color: '#7DAAA0', display: 'flex', alignItems: 'center' }}>
                              <Timer sx={{ fontSize: 14, mr: 0.5 }} />
                              {durationLabel}
                            </Typography>
                            <IconButton
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation()
                                const meditationId = String(meditation?.id || meditation?.seqId || '')
                                toggleFavorite(meditationId)
                              }}
                              sx={{
                                color: '#FF6B6B',
                                padding: 0.5,
                                '&:hover': {
                                  background: 'rgba(255, 107, 107, 0.1)'
                                }
                              }}
                            >
                              <Favorite fontSize="small" />
                            </IconButton>
                          </Stack>
                        </Box>
                      </Stack>
                    </Paper>
                  )
                })}
            </Stack>
          )}
        </DialogContent>
        
        <DialogActions sx={{ p: 3 }}>
          <Button 
            onClick={() => setShowFavorites(false)}
            sx={{ 
              color: '#7DAAA0',
              fontFamily: 'Inter, sans-serif',
              fontWeight: 600,
              textTransform: 'none',
              borderRadius: '20px',
              px: 3,
              py: 1.5,
              '&:hover': {
                background: 'rgba(125, 170, 160, 0.1)',
                color: '#F0F5F5'
              }
            }}
          >
            Đóng
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
