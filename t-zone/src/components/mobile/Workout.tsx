import { 
  Box, 
  Container, 
  IconButton, 
  Stack, 
  Typography, 
  Paper, 
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  LinearProgress,
  TextField,
  InputAdornment,
  Card
} from '@mui/material'
import { 
  ArrowBackIosNew, 
  Search, 
  PlayArrow,
  Pause,
  SkipNext,
  SkipPrevious,
  Favorite,
  FavoriteBorder,
  AccessTime,
  FitnessCenter,
  LocalFireDepartment,
  CheckCircle,
  FilterList,
  VolumeUp,
  History,
  Timer
} from '@mui/icons-material'
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useWorkoutSessions, useAuth, useExercises, useActivityLogs, useUserChallenges, useChallenges, useUserWorkouts } from '../../hooks/useFirebase'
import { useUserData } from '../../services/userData'
import { updateAllUserPlansProgress } from '../../services/planProgressService'
import { collection, query, where, getDocs, getDoc, doc, setDoc, deleteDoc, onSnapshot, writeBatch } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { playCelebrationSound, getRandomCongratulation, speakCongratulation, loadVoices, generateAICongratulation } from '../../utils/soundUtils'

const DEFAULT_EXERCISE_DURATION_SECONDS = 30
const PRE_EXERCISE_COUNTDOWN_SECONDS = 5

// Using data from Firebase via useExercises()

export function Workout() {
  const { user, isAuthenticated } = useAuth()
  const { username } = useUserData() // Lấy username để truy cập user data
  const { sessions: workoutSessions, addSession } = useWorkoutSessions()
  const { addActivityLog } = useActivityLogs(50)
  
  // State management
  const { items } = useExercises()
  const { items: userWorkoutItems } = useUserWorkouts()
  const { challenges } = useChallenges()
  const { userChallenges, updateProgress } = useUserChallenges()
  const [workouts, setWorkouts] = useState<any[]>([])
  // Removed joined-challenges horizontal section; no separate state needed
  const [filteredWorkouts, setFilteredWorkouts] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [difficultyFilter, setDifficultyFilter] = useState('all')
  const [durationFilter, setDurationFilter] = useState('all')
  const [selectedWorkout, setSelectedWorkout] = useState(null)
  const [showDetail, setShowDetail] = useState(false)
  const [showSession, setShowSession] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [currentExercise, setCurrentExercise] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [sessionTime, setSessionTime] = useState(0)
  const [completedExercises, setCompletedExercises] = useState<any[]>([])
  const [sessionNotes, setSessionNotes] = useState('')
  
  // Video player state
  const videoRef = useRef<HTMLVideoElement>(null)
  const youtubeIframeRef = useRef<HTMLIFrameElement>(null) // Ref for YouTube iframe
  const videoReadyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null) // Track timeout for video ready
  const [videoUrl, setVideoUrl] = useState<string>('')
  const [videoStartTime, setVideoStartTime] = useState<number>(0)
  const [videoEndTime, setVideoEndTime] = useState<number>(0)
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false)
  const [isVideoReady, setIsVideoReady] = useState<boolean>(false) // Track if video is loaded and ready
  const [exerciseStartTime, setExerciseStartTime] = useState<number>(0)
  const exerciseTimeRef = useRef<number>(0)
  const [prepSecondsLeft, setPrepSecondsLeft] = useState<number>(0)
  const autoCompleteTriggeredRef = useRef<boolean>(false)
  
  // Filter dropdown states
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
  const [showDifficultyDropdown, setShowDifficultyDropdown] = useState(false)
  const [showDurationDropdown, setShowDurationDropdown] = useState(false)
  const [showAIChat, setShowAIChat] = useState(true)
  const [aiMessage, setAiMessage] = useState<string>('')
  const [congratulationMessage, setCongratulationMessage] = useState<string>('')
  const [showHistory, setShowHistory] = useState(false)
  const [showFavorites, setShowFavorites] = useState(false)
  const [favoriteWorkoutIds, setFavoriteWorkoutIds] = useState<Set<string>>(new Set())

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

  const getDefaultWorkoutMessage = () =>
    buildMessageByMode({
      friendly: '🌟 Khởi động nhẹ 20 phút sẽ giúp bạn lấy lại nhịp tập ngay hôm nay!',
      strict: '⚠️ Bạn đang bỏ lỡ buổi tập. Lên lịch và hoàn thành một bài 20 phút ngay.',
      cold: 'ℹ️ Không có dữ liệu tập luyện. Thực hiện và ghi nhận một phiên để cập nhật thống kê.'
    })

  useEffect(() => {
    if (typeof document === 'undefined') return
    const shouldHide = showDetail || showSession
    if (shouldHide) {
      document.body.setAttribute('data-hide-ai-chat', '1')
    } else {
      document.body.removeAttribute('data-hide-ai-chat')
    }
    return () => {
      document.body.removeAttribute('data-hide-ai-chat')
    }
  }, [showDetail, showSession])

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Load speech synthesis voices on component mount
  useEffect(() => {
    loadVoices().then(() => {
      console.log('🗣️ Text-to-speech voices loaded')
      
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

  // Function to analyze data and generate personalized message
  const analyzeAndGenerateMessage = useCallback((sessions: any[], profile: any) => {
    const workoutCount = sessions.length
    const goals: any[] = Array.isArray(profile?.fitnessGoals)
      ? profile.fitnessGoals
      : (Array.isArray(profile?.goals) ? profile.goals : [])
    const matchGoal = (keywords: string[]) =>
      goals.some((goal: any) => {
        const normalized = String(goal || '').toLowerCase()
        return keywords.some(word => normalized.includes(word))
      })

    if (workoutCount === 0) {
      if (matchGoal(['lose_weight', 'giảm cân', 'weight'])) {
        return buildMessageByMode({
          friendly: '💪 Mục tiêu giảm cân đang chờ bạn! Cardio 20 phút sẽ giúp bạn lấy lại nhịp nhanh thôi.',
          strict: '💪 Bạn muốn giảm cân? Bắt đầu ngay một phiên cardio 20 phút, không trì hoãn.',
          cold: '💪 Chưa có dữ liệu giảm cân. Ghi nhận một phiên cardio 20 phút để khởi động.'
        })
      }
      if (matchGoal(['build_muscle', 'tăng cơ', 'muscle'])) {
        return buildMessageByMode({
          friendly: '🏋️ Thử ngay 3 hiệp strength cơ bản để đánh thức nhóm cơ nhé!',
          strict: '🏋️ Mục tiêu tăng cơ không thể trống. Lên tạ và hoàn tất 3 hiệp ngay.',
          cold: '🏋️ Thiếu phiên strength. Thực hiện một bài tập tạ 3 hiệp để cập nhật dữ liệu.'
        })
      }
      if (matchGoal(['flexibility', 'linh hoạt', 'flex'])) {
        return buildMessageByMode({
          friendly: '🧘 15 phút yoga nhẹ sẽ giúp cơ thể mềm mại và thư giãn hơn đó!',
          strict: '🧘 Bạn cần kéo giãn. Lên thảm yoga và hoàn thành 15 phút ngay.',
          cold: '🧘 Không có dữ liệu linh hoạt. Thêm một phiên yoga 15 phút để cân bằng.'
        })
      }
      return buildMessageByMode({
        friendly: '🌟 Đã 7 ngày bạn chưa tập. Thử cardio 20 phút để lấy lại cảm hứng nhé!',
        strict: '⚠️ Một tuần chưa có buổi tập. Chạy 20 phút ngay để tái khởi động.',
        cold: 'ℹ️ Tuần này chưa ghi nhận buổi tập. Hoàn tất một phiên cardio 20 phút để cập nhật.'
      })
    }

    if (workoutCount >= 1 && workoutCount <= 2) {
      return buildMessageByMode({
        friendly: `👏 Tuyệt vời! Bạn đã tập ${workoutCount} buổi tuần này. Giữ nhịp nhé!`,
        strict: `👏 ${workoutCount} buổi vẫn thiếu. Thêm ít nhất một phiên nữa để đạt chuẩn.`,
        cold: `👏 ${workoutCount} buổi đã ghi nhận. Cần thêm hoạt động để đạt mục tiêu.`
      })
    } else if (workoutCount >= 3 && workoutCount <= 4) {
      return buildMessageByMode({
        friendly: `🔥 Xuất sắc! ${workoutCount} buổi rồi, bạn gần chạm mục tiêu tuần.`,
        strict: `🔥 ${workoutCount} buổi – đẩy thêm một phiên cường độ cao để bứt phá.`,
        cold: `🔥 ${workoutCount} buổi được ghi lại. Giữ nhịp để đạt quota tuần.`
      })
    } else if (workoutCount >= 5) {
      return buildMessageByMode({
        friendly: `🏆 ${workoutCount} buổi trong tuần! Đừng quên xen kẽ ngày hồi phục nhẹ.`,
        strict: `🏆 ${workoutCount} buổi. Tiếp tục duy trì kỷ luật và kiểm soát kỹ thuật.`,
        cold: `🏆 ${workoutCount} buổi đã hoàn tất. Theo dõi tải để tránh quá sức.`
      })
    }

    const workoutTypes = sessions.map(s => String(s.workoutType || '')).filter(Boolean)
    const hasCardio = workoutTypes.some(t => t.toLowerCase().includes('cardio'))
    const hasStrength = workoutTypes.some(t => t.toLowerCase().includes('strength'))
    
    if (!hasCardio && hasStrength) {
      return buildMessageByMode({
        friendly: '💓 Bạn tập strength rất ổn! Thêm 15 phút cardio để cân bằng sức bền nhé!',
        strict: '💓 Thiếu cardio. Thực hiện 15 phút chạy hoặc đạp xe ngay.',
        cold: '💓 Dữ liệu cardio đang trống. Ghi nhận một phiên 15 phút để cân bằng.'
      })
    }
    if (hasCardio && !hasStrength) {
      return buildMessageByMode({
        friendly: '💪 Cardio tuyệt vời! Bổ sung 2 hiệp tạ để cơ bắp phát triển đều.',
        strict: '💪 Chỉ cardio là chưa đủ. Lên tạ ngay để hoàn thiện sức mạnh.',
        cold: '💪 Thiếu phiên strength. Thêm một bài tạ ngắn để đa dạng dữ liệu.'
      })
    }

    return getDefaultWorkoutMessage()
  }, [buildMessageByMode])

  // Generate AI message based on user data
  useEffect(() => {
    async function generateAIMessage() {
      if (!user?.uid) {
        setAiMessage(getDefaultWorkoutMessage())
        return
      }

      try {
        // Lấy dữ liệu tập luyện gần đây (7 ngày gần nhất)
        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
        
        const recentSessionsQuery = query(
          collection(db, 'workout_sessions'),
          where('userId', '==', user.uid),
          where('date', '>=', sevenDaysAgo)
        )
        const sessionsSnapshot = await getDocs(recentSessionsQuery)
        const recentSessions = sessionsSnapshot.docs.map(doc => doc.data())

        // Lấy dữ liệu khảo sát/profile người dùng
        const userProfileDoc = await getDoc(doc(db, 'users', user.uid))
        const userProfile = userProfileDoc.data()

        // Phân tích và tạo gợi ý
        const message = analyzeAndGenerateMessage(recentSessions, userProfile)
        setAiMessage(message)
      } catch (error) {
        console.error('Error generating AI message:', error)
        setAiMessage(getDefaultWorkoutMessage())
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

  // Play celebration sound and show congratulation message when workout is completed
  useEffect(() => {
    if (showSummary) {
      console.log('🎉 Workout completed! Triggering celebration...')
      
      // Play celebration sound immediately
      playCelebrationSound()
      console.log('🎵 Sound playing...')
      
      // Generate AI congratulation message with context
      const generateAndSpeak = async () => {
        try {
          // Get workout context
          const workout: any = selectedWorkout
          const context = {
            activityType: 'workout' as const,
            duration: sessionTime, // in seconds
            exerciseCount: completedExercises.length,
            calories: workout?.calories || 0,
            difficulty: workout?.difficulty || ''
          }
          
          // Generate AI message (with fallback if AI fails)
          const message = await generateAICongratulation(context)
          setCongratulationMessage(message)
          console.log('💬 AI Message:', message)
          
          // Speak the congratulation message
          setTimeout(() => {
            console.log('🗣️ Starting speech...')
            speakCongratulation(message)
          }, 300) // Shorter delay for more immediate speech
        } catch (error) {
          console.error('Error generating AI message:', error)
          // Fallback to random message
          const fallback = getRandomCongratulation()
          setCongratulationMessage(fallback)
          setTimeout(() => speakCongratulation(fallback), 300)
        }
      }
      
      generateAndSpeak()
    }
  }, [showSummary, selectedWorkout, sessionTime, completedExercises])

  useEffect(() => {
    if (!showSummary) return
    if (congratulationMessage) return
    const fallbackTimer = setTimeout(() => {
      setCongratulationMessage(getRandomCongratulation())
    }, 300)
    return () => clearTimeout(fallbackTimer)
  }, [showSummary, congratulationMessage])

  // Helper function to normalize difficulty (handle both English and Vietnamese)
  const normalizeDifficulty = useCallback((difficulty: string): string => {
    const d = String(difficulty || '').toLowerCase().trim()
    if (d === 'easy' || d === 'cơ bản' || d === 'beginner' || d === 'basic' || d === '1') return 'easy'
    if (d === 'medium' || d === 'trung bình' || d === 'intermediate' || d === '2') return 'medium'
    if (d === 'hard' || d === 'nâng cao' || d === 'advanced' || d === '3') return 'hard'
    return d
  }, [])

  // Filter out placeholder workouts that were never fully populated
  const looksLikePlaceholderWorkout = useCallback((item: any) => {
    if (!item) return true
    const duration = Number(item.duration ?? item.totalDuration ?? 0)
    const calories = Number(item.calories ?? 0)
    const description = String(item.description ?? '').trim()
    const hasExercises = Array.isArray(item.exercises) && item.exercises.length > 0
    const hasMedia = Boolean(item.imageUrl || item.videoUrl)

    return (
      (!Number.isFinite(duration) || duration <= 0) &&
      (!Number.isFinite(calories) || calories <= 0) &&
      description.length === 0 &&
      !hasExercises &&
      !hasMedia
    )
  }, [])

  // Helper function to check if challenge matches a specific workout
  const hasMatchingExercises = useCallback((challengeMeta: any, workout?: any): boolean => {
    if (!challengeMeta) return false
    
    const challengeTitle = String(challengeMeta.title || '').toLowerCase().trim()
    const challengeDesc = String(challengeMeta.description || '').toLowerCase().trim()
    // Support both 'type' and 'category' fields (category is used in admin, type is used in mobile)
    const challengeCategory = String(challengeMeta.type || challengeMeta.category || '').toLowerCase()
    const challengeDifficulty = normalizeDifficulty(challengeMeta.difficulty || '')
    
    // If workout is provided, check if it matches the challenge
    if (workout) {
      const workoutTitle = String(workout.title || workout.name || '').toLowerCase().trim()
      const workoutDesc = String(workout.description || '').toLowerCase().trim()
      const workoutCategory = String(workout.category || '').toLowerCase()
      const workoutDifficulty = normalizeDifficulty(workout.difficulty || '')
      
      // Match by title similarity (more flexible)
      if (challengeTitle && workoutTitle) {
        // Exact match
        if (workoutTitle === challengeTitle) {
          console.log(`✅ Title exact match: "${workoutTitle}" === "${challengeTitle}"`)
          return true
        }
        // Partial match (one contains the other)
        if (workoutTitle.includes(challengeTitle) || challengeTitle.includes(workoutTitle)) {
          console.log(`✅ Title partial match: "${workoutTitle}" contains "${challengeTitle}" or vice versa`)
          return true
        }
        // Word-based match (check if key words match)
        const challengeWords = challengeTitle.split(/\s+/).filter(w => w.length > 2)
        const workoutWords = workoutTitle.split(/\s+/).filter(w => w.length > 2)
        const commonWords = challengeWords.filter(w => workoutWords.includes(w))
        if (commonWords.length >= 2) {
          console.log(`✅ Title word match: Common words: ${commonWords.join(', ')}`)
          return true
        }
      }
      
      // Match by description keywords (more flexible)
      if (challengeDesc && workoutDesc) {
        const challengeKeywords = challengeDesc.split(/\s+/).filter(w => w.length > 2)
        const workoutKeywords = workoutDesc.split(/\s+/).filter(w => w.length > 2)
        const commonKeywords = challengeKeywords.filter(k => workoutKeywords.includes(k))
        if (commonKeywords.length >= 2) {
          console.log(`✅ Description keyword match: Common keywords: ${commonKeywords.join(', ')}`)
          return true
        }
      }
      
      // Match by category (workout type) - more flexible
      if (challengeCategory && workoutCategory) {
        // Normalize categories for comparison
        const normalizedChallengeCategory = challengeCategory.toLowerCase().trim()
        const normalizedWorkoutCategory = workoutCategory.toLowerCase().trim()
        
        const categoryMatch = 
          (normalizedChallengeCategory === 'workout' && (normalizedWorkoutCategory === 'strength' || normalizedWorkoutCategory === 'cardio')) ||
          (normalizedChallengeCategory === 'cardio' && normalizedWorkoutCategory === 'cardio') ||
          (normalizedChallengeCategory === 'cardio' && normalizedWorkoutCategory.includes('cardio')) ||
          (normalizedChallengeCategory === 'strength' && normalizedWorkoutCategory === 'strength') ||
          (normalizedChallengeCategory === 'strength' && normalizedWorkoutCategory.includes('strength')) ||
          (normalizedChallengeCategory === normalizedWorkoutCategory)
        
        if (categoryMatch) {
          console.log(`✅ Category match: Challenge "${challengeCategory}" matches workout "${workoutCategory}"`)
          
          // Check difficulty match (both normalized to easy/medium/hard)
          const difficultyMatch = challengeDifficulty === workoutDifficulty
          
          if (difficultyMatch) {
            console.log(`✅ Difficulty also matches: Challenge "${challengeDifficulty}" matches workout "${workoutDifficulty}"`)
            return true
          } else {
            console.log(`⚠️ Category matches but difficulty doesn't: Challenge "${challengeDifficulty}" vs workout "${workoutDifficulty}"`)
            // Still return true if category matches - category is primary for workout challenges
            return true
          }
        }
      }
      
      // Additional fallback: if challenge type matches workout category exactly, consider it a match
      // This handles cases where challenge type is "cardio" and workout category is "cardio"
      if (challengeCategory && workoutCategory) {
        const normalizedChallengeCategory = challengeCategory.toLowerCase().trim()
        const normalizedWorkoutCategory = workoutCategory.toLowerCase().trim()
        
        if (normalizedChallengeCategory === normalizedWorkoutCategory) {
          console.log(`✅ Fallback exact category match: Challenge "${challengeCategory}" === Workout "${workoutCategory}"`)
          // Check difficulty match
          const difficultyMatch = challengeDifficulty === workoutDifficulty
          if (difficultyMatch) {
            console.log(`✅ Difficulty also matches in fallback: "${challengeDifficulty}" === "${workoutDifficulty}"`)
            return true
          } else {
            console.log(`⚠️ Category exact match but difficulty doesn't: "${challengeDifficulty}" vs "${workoutDifficulty}" - Still matching`)
            return true
          }
        }
      }
      
      // Additional fallback: if challenge type is workout and workout category is not empty, consider it a match
      // This is a more lenient matching for workout challenges
      if (challengeCategory === 'workout' && workoutCategory && workoutCategory.length > 0) {
        console.log(`✅ Fallback match: Challenge type is "workout" and workout has category "${workoutCategory}"`)
        return true
      }
      
      console.log(`❌ No match found for challenge "${challengeTitle}" (${challengeCategory}, ${challengeDifficulty}) vs workout "${workoutTitle}" (${workoutCategory}, ${workoutDifficulty})`)
      return false
    }
    
    // If no workout provided, check if any exercise in items matches
    if (!Array.isArray(items) || items.length === 0) return false
    
    return items.some((exercise: any) => {
      const exTitle = String(exercise.title || exercise.name || '').toLowerCase()
      const exDesc = String(exercise.description || '').toLowerCase()
      const exCategory = String(exercise.category || '').toLowerCase()
      
      // Match by title similarity
      if (challengeTitle && exTitle && (
        exTitle.includes(challengeTitle) || 
        challengeTitle.includes(exTitle) ||
        exTitle === challengeTitle
      )) return true
      
      // Match by description keywords
      if (challengeDesc && exDesc) {
        const challengeKeywords = challengeDesc.split(/\s+/).filter(w => w.length > 3)
        const hasKeyword = challengeKeywords.some(keyword => exDesc.includes(keyword) || exTitle.includes(keyword))
        if (hasKeyword) return true
      }
      
      // Match by category (workout type)
      if (challengeCategory && exCategory && (
        (challengeCategory === 'workout' && (exCategory === 'strength' || exCategory === 'cardio')) ||
        (challengeCategory === 'cardio' && exCategory === 'cardio') ||
        (challengeCategory === 'strength' && exCategory === 'strength')
      )) return true
      
      return false
    })
  }, [items])

  // Merge per-user workouts (from user_workouts) and joined challenges (from user_challenges) with regular workouts
  useEffect(() => {
    console.log('🔄 Workout useEffect - Items:', items?.length, 'UserWorkouts:', userWorkoutItems?.length, 'Challenges:', challenges?.length, 'UserChallenges:', userChallenges?.length)
    
    // Initialize with items if available - preserve all fields including videoUrl and exercises
    const meaningfulItems = Array.isArray(items)
      ? items.filter((item: any) => !looksLikePlaceholderWorkout(item))
      : []
    const regularWorkouts = meaningfulItems.map((item: any) => {
      const workout = {
        ...item,
        videoUrl: item.videoUrl || undefined,
        exercises: Array.isArray(item.exercises) ? item.exercises : []
      }
      console.log('📦 Regular workout loaded:', {
        id: workout.id,
        title: workout.title,
        hasVideoUrl: !!workout.videoUrl,
        videoUrl: workout.videoUrl,
        exercisesCount: workout.exercises?.length,
        exercises: workout.exercises
      })
      return workout
    }) || []
    // Bring in persisted user_workouts linked to challenges (server-side)
    // Filter out daily workout history entries (those with date in ID) - only keep main workout entries
    const fromUserWorkouts = (Array.isArray(userWorkoutItems) ? userWorkoutItems : [])
      .filter((uw: any) => {
        // Only include workouts that don't have date in their ID (main workout entries, not daily history)
        const id = String(uw.id || '')
        // Main workout entries have format: uw_${userId}_${challengeId}
        // Daily history entries have format: uw_${userId}_${challengeId}_${dayKey} (contains date like 2024-01-15)
        // Filter out entries with date pattern in ID
        return !id.match(/_\d{4}-\d{2}-\d{2}$/) && !id.includes('_202')
      })
      .map((uw: any) => {
      const durationMin = Math.max(1, Number.isFinite(uw.duration) && uw.duration > 0
        ? Math.ceil(uw.duration)
        : Math.ceil((uw.durationSec || 0) / 60)) || 30
      return ({
        id: uw.id || `uw-${uw.challengeId}`,
        title: uw.title || 'Bài tập thử thách',
        description: uw.description || '',
        category: uw.category || 'Strength',
        difficulty: uw.difficulty || 'Trung bình',
        duration: durationMin,
        calories: uw.calories || 0,
        rating: 4.5,
        isChallenge: true,
        challengeId: uw.challengeId,
        challengeProgress: uw.progress || 0,
        challengeTarget: uw.targetValue,
        challengeUnit: uw.targetUnit,
        exercises: [
          { name: 'Khởi động', sets: 1, reps: 20, rest: 20, duration: 5 },
          { name: 'Bài chính', sets: 3, reps: 12, rest: 30, duration: Math.max(10, Math.floor(durationMin * 0.7)) },
          { name: 'Hạ nhiệt', sets: 1, reps: 15, rest: 0, duration: 5 }
        ]
      })
    })

    // Instead of creating new workouts from challenges, mark existing workouts with challenge badge
    // Build challenge metadata map
        const metaById: Record<string, any> = {}
        if (Array.isArray(challenges)) {
          for (const ch of challenges) metaById[ch.id] = ch
        }
    
    // Get joined challenge IDs
    const joinedChallengeIds = new Set<string>()
    if (Array.isArray(userChallenges) && userChallenges.length > 0) {
      userChallenges.forEach((uc) => {
            const meta = metaById[uc.challengeId] || {}
            const t = String(meta.type || '').toLowerCase()
            const unit = String(meta.targetUnit || '').toLowerCase()
            const mode = String((meta as any).progressMode || '').toLowerCase()
            const title = String(meta.title || '').toLowerCase()
            const description = String(meta.description || '').toLowerCase()
            
            // Hide running/cardio & meditation challenges from Workout screen
            const isRunningType = 
              t === 'running' || 
              t === 'cardio' || 
              mode === 'distance' || 
              unit.includes('km') || 
              unit === 'm' ||
              unit === 'meter' ||
              unit === 'meters' ||
              title.includes('chạy') ||
              title.includes('running') ||
              title.includes('km') ||
              description.includes('chạy') ||
              description.includes('running') ||
              description.includes('km')
            
            const isMeditationType = 
              t === 'meditation' ||
              title.includes('thiền') ||
              title.includes('meditation') ||
              description.includes('thiền') ||
              description.includes('meditation')
            
        if (!isRunningType && !isMeditationType) {
          joinedChallengeIds.add(uc.challengeId)
        }
      })
    }
    
    // Mark existing workouts with challenge badge if they match joined challenges
    const workoutsWithChallengeBadge = regularWorkouts.map((workout: any) => {
      // Check if this workout matches any joined challenge
      for (const challengeId of joinedChallengeIds) {
        const meta = metaById[challengeId]
        if (!meta) continue
        
        // Check if workout matches challenge
        const isMatch = hasMatchingExercises(meta, workout)
        console.log(`🔍 Checking match: Challenge "${meta.title}" (${meta.difficulty}) vs Workout "${workout.title}" (${workout.difficulty}) - Match: ${isMatch}`)
        
        if (isMatch) {
          const uc = userChallenges?.find((uc: any) => uc.challengeId === challengeId)
          
          // Map challenge difficulty to workout difficulty
          // Normalize challenge difficulty first (handle both English and Vietnamese)
          const normalizedChallengeDifficulty = normalizeDifficulty(meta.difficulty || 'medium')
          let mappedDifficulty = workout.difficulty || 'Trung bình'
          
          // Always override difficulty to match challenge
          if (normalizedChallengeDifficulty === 'easy') {
            mappedDifficulty = 'Cơ bản'
          } else if (normalizedChallengeDifficulty === 'medium') {
            mappedDifficulty = 'Trung bình'
          } else if (normalizedChallengeDifficulty === 'hard') {
            mappedDifficulty = 'Nâng cao'
          }
          
          console.log(`✅ Match found! Adding challenge badge to workout "${workout.title}" with difficulty "${mappedDifficulty}"`)
          
          return {
            ...workout,
            isChallenge: true,
            challengeId: challengeId,
            challengeProgress: uc?.progress || 0,
            challengeTarget: meta.targetValue,
            challengeUnit: meta.targetUnit,
            // Update difficulty to match challenge
            difficulty: mappedDifficulty,
            // Use videoUrl and imageUrl from challenge if available
            videoUrl: meta.videoUrl || workout.videoUrl || undefined,
            imageUrl: meta.imageUrl || workout.imageUrl || undefined,
          }
        }
      }
      return workout
    })

    // Combined list: user_workouts (completed history cards) + regular workouts (with challenge badges)
    const combined = [...fromUserWorkouts, ...workoutsWithChallengeBadge]
    // De-duplicate: prefer user_workouts over joined challenges for the same challengeId
    const seen = new Set<string>()
    const dedup: any[] = []
    for (const w of combined) {
      const key = w?.isChallenge && w?.challengeId
        ? `ch:${w.challengeId}`
        : (w?.id ? `id:${w.id}` : `t:${String(w?.title||'')}|c:${String(w?.category||'')}|d:${String(w?.duration||'')}`)
      if (seen.has(key)) continue
      seen.add(key)
      // Set isFavorite based on favoriteWorkoutIds (normalize to string for comparison)
      const workoutId = w?.id
      const isFavorite = workoutId !== undefined && workoutId !== null 
        ? favoriteWorkoutIds.has(String(workoutId))
        : false
      dedup.push({
        ...w,
        isFavorite
      })
    }
    console.log(`📊 Total workouts (deduped): ${dedup.length} (src: ${fromUserWorkouts.length} user-linked, ${workoutsWithChallengeBadge.length} regular with challenge badges)`)
    console.log(`🎯 Joined challenge IDs:`, Array.from(joinedChallengeIds))
    console.log(`📋 Challenges metadata:`, Object.keys(metaById).map(id => ({ id, title: metaById[id]?.title, difficulty: metaById[id]?.difficulty, type: metaById[id]?.type })))
    setWorkouts(dedup)
    setFilteredWorkouts(dedup)
  }, [items, userWorkoutItems, challenges, userChallenges, favoriteWorkoutIds, hasMatchingExercises, normalizeDifficulty, looksLikePlaceholderWorkout])

  // Auto-select first workout for a smoother start (only once)
  useEffect(() => {
    if (!selectedWorkout && workouts && workouts.length > 0) {
      const first: any = { ...workouts[0] }
      // Chọn workout dù có exercises hay không (bài tập đơn lẻ sẽ được xử lý khi start)
      setSelectedWorkout(first)
    }
  }, [workouts, selectedWorkout])

  // Handle starting workout session
  const handleStartWorkout = async () => {
    if (!isAuthenticated || !user) {
      alert('Vui lòng đăng nhập để bắt đầu tập luyện!')
      return
    }

    // Prime speech synthesis on user interaction
    // This ensures speech will work later when workout completes
    if ('speechSynthesis' in window) {
      try {
        // Create and immediately cancel a silent utterance
        // This "unlocks" speech synthesis for later use
        const silent = new SpeechSynthesisUtterance('')
        silent.volume = 0
        window.speechSynthesis.speak(silent)
        window.speechSynthesis.cancel()
        console.log('🔓 Speech synthesis primed for later use')
      } catch (e) {
        console.log('Could not prime speech synthesis:', e)
      }
    }

    let workout: any = selectedWorkout

    if (!workout) {
      // Try to fallback to first available item
      if (items && items.length > 0) workout = items[0]
    }
    if (!workout) {
      alert('Không có bài tập để bắt đầu!')
      return
    }

    // Phân biệt: bài tập đơn lẻ (không có exercises) vs workout có bài tập con
    if (!Array.isArray(workout.exercises) || workout.exercises.length === 0) {
      // Đây là bài tập đơn lẻ (như Plank) - tạo 1 exercise từ chính workout đó
      workout = {
        ...workout,
        exercises: [{
          name: workout.title || workout.name || 'Bài tập',
          sets: workout.sets || undefined,
          reps: workout.reps || undefined,
          rest: workout.rest || 0,
          duration: workout.duration || 0,
          videoUrl: workout.videoUrl || undefined
        }]
      }
      console.log('📝 Single exercise workout - created from workout data:', workout.exercises)
    } else {
      console.log('📋 Multi-exercise workout - using exercises array:', workout.exercises)
    }

    console.log('Starting workout:', workout)
    console.log('Workout exercises:', workout.exercises)

    try {
      // Ensure we are using the currently selected workout
      setSelectedWorkout(workout)
      setCurrentExercise(0) // Reset to first exercise
      setShowSession(true)
      setIsPlaying(true)
      setSessionTime(0)
      setExerciseStartTime(0)
      exerciseTimeRef.current = 0
      setCompletedExercises([]) // Reset progress mỗi lần bắt đầu lại buổi tập
      setIsVideoReady(false) // Reset video ready state - sẽ được set khi video load xong
      
      // Initialize video URL
      const url = workout.videoUrl || ''
      if (url) {
        setVideoUrl(url)
      }
      
      console.log('Workout session started')

      // Update challenges progress by workout category and duration
      try {
        const increments: Record<string, number> = {
          workout: 1,
        }
        const type = String((workout as any).category || 'workout').toLowerCase()
        if (type.includes('cardio') || type.includes('run')) {
          increments.running = 1
        }
        // Log to activity (already saved on summary). Progress will be updated on save as well
      } catch {}
      
    } catch (error) {
      console.error('Error starting workout:', error)
      alert('Có lỗi xảy ra khi bắt đầu tập luyện!')
    }
  }

  // Filter workouts
  useEffect(() => {
    let filtered = workouts.filter((workout: any) => 
      String(workout.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(workout.description || '').toLowerCase().includes(searchQuery.toLowerCase())
    )
    
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(workout => {
        const workoutCategory = normalizeCategory(String(workout.category || ''))
        const filterCategory = normalizeCategory(categoryFilter)
        return workoutCategory && filterCategory && workoutCategory === filterCategory
      })
    }
    
    if (difficultyFilter !== 'all') {
      filtered = filtered.filter(workout => {
        const workoutDifficulty = normalizeDifficultyToVietnamese(String(workout.difficulty || ''))
        const filterDifficulty = normalizeDifficultyToVietnamese(difficultyFilter)
        return workoutDifficulty && filterDifficulty && workoutDifficulty === filterDifficulty
      })
    }
    
    if (durationFilter !== 'all') {
      if (durationFilter === 'short') {
        filtered = filtered.filter(workout => workout.duration <= 20)
      } else if (durationFilter === 'medium') {
        filtered = filtered.filter(workout => workout.duration > 20 && workout.duration <= 40)
      } else if (durationFilter === 'long') {
        filtered = filtered.filter(workout => workout.duration > 40)
      }
    }
    
    setFilteredWorkouts(filtered)
  }, [searchQuery, categoryFilter, difficultyFilter, durationFilter, workouts])

  // Filter dropdown handlers
  const handleCategorySelect = (category: string) => {
    setCategoryFilter(category)
    setShowCategoryDropdown(false)
  }

  const handleDifficultySelect = (difficulty: string) => {
    setDifficultyFilter(difficulty)
    setShowDifficultyDropdown(false)
  }

  const handleDurationSelect = (duration: string) => {
    setDurationFilter(duration)
    setShowDurationDropdown(false)
  }

  // Get filter display labels
  const getCategoryLabel = () => {
    if (categoryFilter === 'all') return 'Loại'
    return categoryFilter
  }

  const getDifficultyLabel = () => {
    if (difficultyFilter === 'all') return 'Cấp độ'
    return difficultyFilter
  }

  const getDurationLabel = () => {
    if (durationFilter === 'all') return 'Thời lượng'
    if (durationFilter === 'short') return 'Dưới 15 phút'
    if (durationFilter === 'medium') return '15–30 phút'
    if (durationFilter === 'long') return 'Trên 45 phút'
    return 'Thời lượng'
  }

  // Convert difficulty from English to Vietnamese
  const translateDifficulty = (difficulty: string): string => {
    const difficultyMap: { [key: string]: string } = {
      'beginner': 'Cơ bản',
      'easy': 'Cơ bản',
      'intermediate': 'Trung bình',
      'medium': 'Trung bình',
      'advanced': 'Nâng cao',
      'hard': 'Nâng cao',
      'Cơ bản': 'Cơ bản',
      'Trung bình': 'Trung bình',
      'Nâng cao': 'Nâng cao'
    }
    return difficultyMap[difficulty] || difficulty
  }

  // Normalize difficulty for comparison (convert to Vietnamese) - renamed to avoid conflict
  const normalizeDifficultyToVietnamese = (difficulty: string): string => {
    return translateDifficulty(String(difficulty || ''))
  }

  // Normalize category for comparison
  const normalizeCategory = (category: string): string => {
    if (!category) return ''
    const normalized = String(category).trim()
    const categoryMap: { [key: string]: string } = {
      'Strength': 'Strength',
      'strength': 'Strength',
      'Cardio': 'Cardio',
      'cardio': 'Cardio',
      'Yoga': 'Yoga',
      'yoga': 'Yoga',
      'HIIT': 'HIIT',
      'hiit': 'HIIT',
      'Core': 'Core',
      'core': 'Core',
      'Flexibility': 'Flexibility',
      'flexibility': 'Flexibility',
      'Pilates': 'Pilates',
      'pilates': 'Pilates'
    }
    return categoryMap[normalized] || normalized
  }

  // Handle workout selection
  const handleSelectWorkout = (workout: any) => {
    setSelectedWorkout(workout)
    setShowDetail(true)
  }

  // Handle play/pause
  const handlePlayPause = () => {
    const newPlayingState = !isPlaying
    setIsPlaying(newPlayingState)
    
    // Đảm bảo video cũng dừng/phát theo
    const isYouTube = videoUrl && (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be'))
    
    if (isYouTube && youtubeIframeRef.current) {
      // Với YouTube, reload iframe với autoplay tương ứng
      const iframe = youtubeIframeRef.current
      const currentSrc = iframe.src
      
      if (newPlayingState) {
        // Play - reload with autoplay=1
        if (currentSrc.includes('autoplay=0')) {
          iframe.src = currentSrc.replace('autoplay=0', 'autoplay=1')
        } else if (!currentSrc.includes('autoplay=')) {
          const separator = currentSrc.includes('?') ? '&' : '?'
          iframe.src = `${currentSrc}${separator}autoplay=1`
        }
        setIsVideoPlaying(true)
      } else {
        // Pause - reload with autoplay=0
        if (currentSrc.includes('autoplay=1')) {
          iframe.src = currentSrc.replace('autoplay=1', 'autoplay=0')
        } else if (!currentSrc.includes('autoplay=')) {
          const separator = currentSrc.includes('?') ? '&' : '?'
          iframe.src = `${currentSrc}${separator}autoplay=0`
        }
        setIsVideoPlaying(false)
      }
    } else if (videoRef.current) {
      // Với video trực tiếp
      if (newPlayingState) {
        videoRef.current.play().catch(err => {
          console.error('Error playing video:', err)
        })
        setIsVideoPlaying(true)
      } else {
        videoRef.current.pause()
        setIsVideoPlaying(false)
      }
    }
  }

  const pauseCurrentMediaPlayback = useCallback(() => {
    const isYouTube = videoUrl && (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be'))
    if (isYouTube && youtubeIframeRef.current) {
      const iframe = youtubeIframeRef.current
      const currentSrc = iframe.src
      if (currentSrc.includes('autoplay=1')) {
        iframe.src = currentSrc.replace('autoplay=1', 'autoplay=0')
      }
    } else if (videoRef.current) {
      videoRef.current.pause()
    }
    setIsVideoPlaying(false)
  }, [videoUrl])

  // Handle complete exercise
  const handleCompleteExercise = useCallback(() => {
    autoCompleteTriggeredRef.current = true

    // Đánh dấu bài tập hiện tại là đã hoàn thành
    setCompletedExercises((prev) => {
      const newCompleted = Array.from(new Set([...prev, currentExercise]))
      return newCompleted
    })

    const totalExercises = (selectedWorkout as any)?.exercises?.length || 0
    const hasNext = selectedWorkout && totalExercises > 0 && currentExercise < totalExercises - 1

    if (hasNext) {
      // Chuyển sang bài tiếp theo nhưng vẫn giữ trạng thái đang phát
      setCurrentExercise(prev => prev + 1)
      setIsPlaying(true)
      // Không pause video ở đây để tránh bị dừng hẳn khi Next
    } else {
      // Bài cuối cùng: dừng hẳn media và hiển thị tổng kết
      pauseCurrentMediaPlayback()
      setIsPlaying(false)
      setShowSummary(true)
      setShowSession(false)
    }
  }, [currentExercise, pauseCurrentMediaPlayback, selectedWorkout])

  // Handle previous exercise
  const handlePrevExercise = () => {
    if (currentExercise > 0) {
      // Dừng video hiện tại trước khi chuyển
      const isYouTube = videoUrl && (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be'))
      if (isYouTube && youtubeIframeRef.current) {
        const iframe = youtubeIframeRef.current
        const currentSrc = iframe.src
        if (currentSrc.includes('autoplay=1')) {
          iframe.src = currentSrc.replace('autoplay=1', 'autoplay=0')
        }
        setIsVideoPlaying(false)
      } else if (videoRef.current) {
        videoRef.current.pause()
        setIsVideoPlaying(false)
      }
      
      // Chuyển sang bài tập trước
      setCurrentExercise(prev => {
        const nextIndex = prev - 1
        // Khi quay lại, loại bỏ các bài đã đánh dấu hoàn thành ở sau vị trí mới
        setCompletedExercises((completed) =>
          completed.filter((idx) => idx <= nextIndex)
        )
        return nextIndex
      })
      // Video sẽ tự động chuyển segment trong useEffect khi currentExercise thay đổi
    }
  }

  // Handle next exercise (chuyển bài, KHÔNG đánh dấu hoàn thành để tránh nhảy tiến độ sai)
  const handleNextExercise = useCallback(() => {
    if (!selectedWorkout || !(selectedWorkout as any)?.exercises) return
    const total = (selectedWorkout as any).exercises.length || 0
    if (total === 0) return

    const hasNext = currentExercise < total - 1
    if (hasNext) {
      // Chuyển sang bài tiếp theo, reset timer bài tập nhưng KHÔNG reset tổng thời gian buổi
      setCurrentExercise(prev => prev + 1)
      setExerciseStartTime(0)
      exerciseTimeRef.current = 0
      autoCompleteTriggeredRef.current = false
      setIsPlaying(true) // tiếp tục chạy
    } else {
      // Bài cuối: kết thúc session nhưng KHÔNG đánh dấu thêm completion nào
      pauseCurrentMediaPlayback()
      setIsPlaying(false)
      setShowSummary(true)
      setShowSession(false)
    }
  }, [currentExercise, selectedWorkout, pauseCurrentMediaPlayback])

  // Load and subscribe to workout favorites from Firebase (top-level collection)
  useEffect(() => {
    if (!isAuthenticated || !user?.uid) {
      setFavoriteWorkoutIds(new Set())
      return
    }

    const userId = user.uid
    // Use top-level collection with userId filter
    const favoritesRef = collection(db, 'workout_favorites')
    const favoritesQuery = query(favoritesRef, where('userId', '==', userId))
    
    const unsubscribe = onSnapshot(favoritesQuery, async (snapshot) => {
      const favoriteIds = new Set<string>()
      snapshot.docs.forEach((doc) => {
        const data = doc.data()
        const workoutId = data.workoutId
        if (workoutId !== undefined && workoutId !== null) {
          // Normalize all IDs to string for consistent comparison
          favoriteIds.add(String(workoutId))
        }
      })
      
      // Migrate from old subcollection path if exists
      if (favoriteIds.size === 0) {
        try {
          // Try to migrate from users/{userId}/workout_favorites
          const oldFavoritesRef = collection(db, 'users', userId, 'workout_favorites')
          const oldSnapshot = await getDocs(oldFavoritesRef)
          if (!oldSnapshot.empty) {
            console.log('🔄 Migrating favorites from subcollection to top-level collection...')
            // Copy favorites to new top-level collection
            const batch = writeBatch(db)
            oldSnapshot.docs.forEach((oldDoc) => {
              const oldData = oldDoc.data()
              const workoutId = oldData.workoutId
              if (workoutId) {
                // Create new document in top-level collection
                const newDocId = `${userId}_${String(workoutId).replace(/\//g, '_').replace(/[^a-zA-Z0-9_-]/g, '_')}`
                const newRef = doc(db, 'workout_favorites', newDocId)
                batch.set(newRef, {
                  ...oldData,
                  userId: userId
                })
                favoriteIds.add(String(workoutId))
              }
            })
            await batch.commit()
            console.log('✅ Migrated favorites to top-level collection')
          }
        } catch (migrateError) {
          console.warn('Could not migrate favorites (may not exist):', migrateError)
        }
      }
      
      setFavoriteWorkoutIds(favoriteIds)
      console.log('❤️ Loaded workout favorites:', Array.from(favoriteIds))
    }, (error) => {
      console.error('Error loading workout favorites:', error)
    })

    return () => unsubscribe()
  }, [isAuthenticated, user?.uid])

  // Handle favorite toggle - save to Firebase
  const handleToggleFavorite = async (id: string | number) => {
    if (!isAuthenticated || !user?.uid) {
      console.warn('User not authenticated, cannot save favorite')
      return
    }

    const userId = user.uid
    // Normalize ID to string for consistent comparison
    const idString = String(id)
    
    // Determine if this is an exercise (starts with "ex-") or a workout
    const isExercise = idString.startsWith('ex-')
    const isFavorite = favoriteWorkoutIds.has(idString)
    
    // Use top-level collections instead of subcollections
    const collectionName = isExercise ? 'favorites' : 'workout_favorites'
    // Create unique document ID: userId_itemId
    const favoriteDocId = `${userId}_${idString.replace(/\//g, '_').replace(/[^a-zA-Z0-9_-]/g, '_')}`
    const favoriteRef = doc(db, collectionName, favoriteDocId)

    try {
      if (isFavorite) {
        // Remove from favorites
        console.log('🗑️ Attempting to remove favorite:', { id: idString, userId, favoriteRef: favoriteRef.path, type: isExercise ? 'exercise' : 'workout', currentFavorites: Array.from(favoriteWorkoutIds) })
        await deleteDoc(favoriteRef)
        // Update state immediately for instant UI feedback
        setFavoriteWorkoutIds(prev => {
          const newSet = new Set(prev)
          newSet.delete(idString)
          return newSet
        })
        console.log(`✅ Successfully removed ${isExercise ? 'exercise' : 'workout'} from favorites:`, id)
      } else {
        // Add to favorites
        console.log('❤️ Attempting to add favorite:', { id: idString, userId, favoriteRef: favoriteRef.path, type: isExercise ? 'exercise' : 'workout', currentFavorites: Array.from(favoriteWorkoutIds) })
        if (isExercise) {
          // For exercises, use the favoritesService format
        await setDoc(favoriteRef, {
            userId: userId,
            exerciseId: idString,
            // Note: We need exercise details, but for now just save the ID
            // The full exercise data should be passed separately if available
          createdAt: new Date(),
          updatedAt: new Date()
        })
        } else {
          // For workouts, save workoutId with userId
          await setDoc(favoriteRef, {
            userId: userId,
            workoutId: idString,
            createdAt: new Date(),
            updatedAt: new Date()
          })
        }
        // Update state immediately for instant UI feedback
        setFavoriteWorkoutIds(prev => {
          const newSet = new Set(prev)
          newSet.add(idString)
          return newSet
        })
        console.log(`✅ Successfully added ${isExercise ? 'exercise' : 'workout'} to favorites:`, id)
      }
    } catch (error: any) {
      console.error('❌ Error toggling favorite:', {
        error,
        message: error?.message,
        code: error?.code,
        id,
        userId,
        isFavorite,
        isExercise,
        favoriteRef: favoriteRef.path
      })
      // Show user-friendly error message
      alert(`Không thể ${isFavorite ? 'xóa' : 'thêm'} yêu thích: ${error?.message || 'Lỗi không xác định'}`)
    }
  }

  // Session timer - chỉ chạy khi đang ở trong session, video đã sẵn sàng và hết phần chuẩn bị
  useEffect(() => {
    if (!showSession) return
    if (!isPlaying) return
    if (!isVideoReady) return
    if (prepSecondsLeft > 0) return

    const interval = setInterval(() => {
      setSessionTime(prev => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [showSession, isPlaying, isVideoReady, prepSecondsLeft])

  // Exercise timer - đếm thời gian bài tập hiện tại
  // Chỉ bắt đầu timer khi video đã sẵn sàng để đồng bộ với video
  useEffect(() => {
    if (!showSession) return
    const prep = getCurrentExercise?.prepSeconds ?? 0
    setPrepSecondsLeft(prep)
    setExerciseStartTime(0)
    exerciseTimeRef.current = 0
  }, [currentExercise, selectedWorkout, showSession])

  useEffect(() => {
    if (!showSession || !isPlaying || prepSecondsLeft <= 0) return
    const interval = setInterval(() => {
      setPrepSecondsLeft(prev => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(interval)
  }, [isPlaying, prepSecondsLeft, showSession])

  useEffect(() => {
    if (isPlaying && selectedWorkout && isVideoReady && prepSecondsLeft === 0) {
      const interval = setInterval(() => {
        setExerciseStartTime(prev => prev + 1)
        exerciseTimeRef.current = exerciseTimeRef.current + 1
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [isPlaying, selectedWorkout, isVideoReady, prepSecondsLeft])

  // Mark completed exercises based on sessionTime and startTime from Firestore.
  // Khi sessionTime vượt qua startTime của bài tiếp theo, bài trước đó được coi là hoàn thành.
  useEffect(() => {
    if (!showSession || !selectedWorkout) return
    const workout = selectedWorkout as any
    const exercises = workout?.exercises
    if (!Array.isArray(exercises) || exercises.length === 0) return

    const newCompleted: number[] = []

    for (let i = 0; i < exercises.length; i++) {
      const currentStart = Number(exercises[i].startTime ?? (i === 0 ? 0 : NaN))
      if (!Number.isFinite(currentStart)) continue

      const next = exercises[i + 1]
      const nextStart = next && next.startTime !== undefined && next.startTime !== null
        ? Number(next.startTime)
        : undefined

      if (nextStart !== undefined && Number.isFinite(nextStart)) {
        // Bài i hoàn thành khi sessionTime >= startTime của bài i+1
        if (sessionTime >= nextStart) {
          newCompleted.push(i)
        }
      } else {
        // Bài cuối: coi là hoàn thành khi sessionTime vượt quá startTime + duration ước lượng
        const dataDuration =
          typeof exercises[i].durationSeconds === 'number'
            ? exercises[i].durationSeconds
            : typeof exercises[i].duration === 'number'
              ? exercises[i].duration * 60
              : DEFAULT_EXERCISE_DURATION_SECONDS
        if (sessionTime >= currentStart + dataDuration) {
          newCompleted.push(i)
        }
      }
    }

    const uniqueCompleted = Array.from(new Set(newCompleted))
    // Merge với completedExercises hiện tại để giữ lại các bài đã đánh dấu hoàn thành thủ công
    setCompletedExercises((prev) => {
      const merged = Array.from(new Set([...prev, ...uniqueCompleted]))
      return merged
    })
  }, [sessionTime, showSession, selectedWorkout])

  // Mock rest timer

  useEffect(() => {
    autoCompleteTriggeredRef.current = false
  }, [currentExercise])

  // Khi hết thời gian của 1 bài (theo dữ liệu video), tự đánh dấu hoàn thành
  // và gọi handleCompleteExercise() để sang đúng 1 bài tiếp theo.
  useEffect(() => {
    if (!showSession || showSummary) return
    if (!selectedWorkout) return

    const workout = selectedWorkout as any
    const exercises = workout?.exercises
    if (!Array.isArray(exercises) || exercises.length === 0) return
    if (currentExercise < 0 || currentExercise >= exercises.length) return

    // Auto-next theo thời lượng, nhưng KHÔNG can thiệp vào completedExercises (tiến độ).
    const targetDurationSeconds = getCurrentExercise?.calculatedDurationSeconds
    if (typeof targetDurationSeconds !== 'number' || targetDurationSeconds <= 0) return

    if (exerciseStartTime <= 0) return
    if (prepSecondsLeft > 0) return

    if (exerciseStartTime >= targetDurationSeconds && !autoCompleteTriggeredRef.current) {
      autoCompleteTriggeredRef.current = true
      // Đánh dấu bài tập hiện tại là đã hoàn thành khi tự động chuyển bài
      setCompletedExercises((prev) => {
        const newCompleted = Array.from(new Set([...prev, currentExercise]))
        return newCompleted
      })
      handleNextExercise()
    }
  }, [exerciseStartTime, prepSecondsLeft, showSession, showSummary, selectedWorkout, currentExercise, handleNextExercise])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getCurrentExercise = useMemo(() => {
    if (!selectedWorkout) {
      return null
    }
    
    const workout = selectedWorkout as any
    const exercises = workout?.exercises
    
    if (!exercises || !Array.isArray(exercises) || exercises.length === 0) {
      return null
    }
    
    if (currentExercise >= exercises.length) {
      return null
    }
    
    const exercise = exercises[currentExercise]
    
    const restSeconds = typeof exercise.rest === 'number' ? Math.max(0, exercise.rest) : 0
    const startBasedDuration =
      exercise.startTime !== undefined && exercise.startTime !== null
        ? (() => {
            const currentStartTime = Number(exercise.startTime)
            const nextExercise = exercises[currentExercise + 1]
            if (nextExercise && nextExercise.startTime !== undefined && nextExercise.startTime !== null) {
              const delta = Number(nextExercise.startTime) - currentStartTime
              return Math.max(0, delta - restSeconds)
            }
            return undefined
          })()
        : undefined
    
    const dataDuration =
      typeof exercise.durationSeconds === 'number'
        ? exercise.durationSeconds
        : typeof exercise.duration === 'number'
          ? exercise.duration * 60
          : undefined

    // Thời gian chuẩn bị trước bài tập (đếm ngược 3s, 5s, ...)
    let prepSeconds = 0

    // Ưu tiên:
    // 1. durationSeconds nếu admin cấu hình rõ bằng giây
    // 2. Nếu không có, lấy chênh lệch startTime giữa bài hiện tại và bài tiếp theo (đồng bộ đúng với video)
    // 3. Cuối cùng fallback về DEFAULT_EXERCISE_DURATION_SECONDS
    let workDuration = DEFAULT_EXERCISE_DURATION_SECONDS

    if (dataDuration !== undefined) {
      workDuration = dataDuration
    }

    if (startBasedDuration !== undefined) {
      // Nếu có startTime trong video thì luôn ưu tiên dùng để khớp chính xác với video
      workDuration = startBasedDuration
    }

    if (prepSeconds === 0 && restSeconds >= 3) {
      prepSeconds = Math.min(PRE_EXERCISE_COUNTDOWN_SECONDS, restSeconds)
    }

    workDuration = Math.max(1, workDuration)

    return {
      ...exercise,
      calculatedDurationSeconds: workDuration,
      prepSeconds,
    }
  }, [selectedWorkout, currentExercise])

  const getProgress = () => {
    if (!selectedWorkout) return 0
    const totalExercises = (selectedWorkout as any)?.exercises?.length || 1
    if (totalExercises === 0) return 0

    // Dùng số bài đã HOÀN THÀNH để tính tiến độ, tránh bị nhảy khi chỉ Next qua lại.
    const uniqueCompleted = Array.from(new Set(completedExercises)).filter(
      (idx) => typeof idx === 'number' && idx >= 0 && idx < totalExercises
    )
    const completedCount = Math.min(uniqueCompleted.length, totalExercises)

    return (completedCount / totalExercises) * 100
  }

  const getCurrentExerciseIndexForDisplay = () => {
    if (!selectedWorkout) return 1
    const totalExercises = (selectedWorkout as any)?.exercises?.length || 1
    if (totalExercises === 0) return 1
    // Hiển thị đúng bài đang phát (khớp với video và tiêu đề)
    return Math.min(currentExercise + 1, totalExercises)
  }

  // Calculate video segments based on exercise durations and startTime
  const calculateVideoSegments = useCallback(() => {
    if (!selectedWorkout || !(selectedWorkout as any)?.exercises) return []
    
    const exercises = (selectedWorkout as any).exercises
    const segments: Array<{ startTime: number; endTime: number }> = []
    
    exercises.forEach((exercise: any, index: number) => {
      // Sử dụng startTime từ exercise nếu có
      let startTime: number
      let endTime: number
      
      if (exercise.startTime !== undefined && exercise.startTime !== null) {
        // startTime từ admin (tính bằng giây)
        startTime = Number(exercise.startTime)
        
        // Tính endTime dựa trên startTime của bài tiếp theo hoặc duration
        const nextExercise = exercises[index + 1]
        if (nextExercise && nextExercise.startTime !== undefined && nextExercise.startTime !== null) {
          // Có startTime của bài tiếp theo
          const nextStartTime = Number(nextExercise.startTime)
          // Trừ đi thời gian nghỉ (rest) để endTime là thời điểm kết thúc bài tập (trước khi nghỉ)
          const restTime = exercise.rest || 0
          endTime = nextStartTime - restTime
        } else {
          // Không có bài tiếp theo, tính từ duration
          const duration = exercise.duration || 0 // duration in minutes
          const durationSeconds = duration * 60 // convert to seconds
          endTime = startTime + durationSeconds
        }
      } else {
        // Fallback: tính từ thời gian trước đó
        const lastSegment = segments.length > 0 ? segments[segments.length - 1] : null
        startTime = lastSegment ? lastSegment.endTime : 0
        const duration = exercise.duration || 0 // duration in minutes
        const durationSeconds = duration * 60 // convert to seconds
        endTime = startTime + durationSeconds
      }
      
      segments.push({
        startTime: startTime,
        endTime: endTime
      })
    })
    
    return segments
  }, [selectedWorkout])

  // Convert YouTube URL to embed URL if needed
  // startTime: thời gian bắt đầu trong video (giây) - optional
  const convertToEmbedUrl = (url: string, startTime?: number): string => {
    if (!url || typeof url !== 'string') return ''
    
    console.log('🔍 convertToEmbedUrl - Original URL:', url, 'startTime:', startTime)
    
    // Normalize URL - remove m.youtube.com and convert to www.youtube.com
    // Handle all possible YouTube URL formats
    url = url.trim()
    
    // Replace m.youtube.com with www.youtube.com
    url = url.replace(/https?:\/\/(m\.)?youtube\.com/g, 'https://www.youtube.com')
    
    console.log('🔍 convertToEmbedUrl - After normalize:', url)
    
    // Handle YouTube Shorts FIRST: https://www.youtube.com/shorts/VIDEO_ID
    const shortsMatch = url.match(/youtube\.com\/shorts\/([^&\n?#\/]+)/)
    if (shortsMatch) {
      const videoId = shortsMatch[1]
      // No controls, no UI, full screen fit, LOOP for short videos
      let embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=0&modestbranding=1&showinfo=0&rel=0&iv_load_policy=3&playsinline=1&mute=1&loop=1&playlist=${videoId}&enablejsapi=1&fs=0&cc_load_policy=0&disablekb=1&origin=${encodeURIComponent(window.location.origin)}`
      // Thêm thời gian bắt đầu nếu có
      if (startTime !== undefined && startTime !== null && startTime > 0) {
        embedUrl += `&start=${Math.floor(startTime)}`
      }
      console.log('✅ convertToEmbedUrl - Shorts detected! Video ID:', videoId)
      console.log('✅ convertToEmbedUrl - Shorts Embed URL (with loop):', embedUrl)
      return embedUrl
    }
    
    // Convert youtu.be to watch URL
    if (url.includes('youtu.be/')) {
      const youtuBeMatch = url.match(/youtu\.be\/([^&\n?#]+)/)
      if (youtuBeMatch) {
        url = `https://www.youtube.com/watch?v=${youtuBeMatch[1]}`
      }
    }
    
    console.log('🔍 convertToEmbedUrl - Normalized URL:', url)
    
    // YouTube watch URL: https://www.youtube.com/watch?v=VIDEO_ID
    const watchMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)
    if (watchMatch) {
      const videoId = watchMatch[1]
      // Check if it's a short video (duration < 60 seconds) - auto loop
      // For now, we'll loop all videos, but you can add duration check later
      // No controls, no UI, full screen fit, LOOP for better UX
      let embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=0&modestbranding=1&showinfo=0&rel=0&iv_load_policy=3&playsinline=1&mute=1&loop=1&playlist=${videoId}&enablejsapi=1&fs=0&cc_load_policy=0&disablekb=1&origin=${encodeURIComponent(window.location.origin)}`
      // Thêm thời gian bắt đầu nếu có
      if (startTime !== undefined && startTime !== null && startTime > 0) {
        embedUrl += `&start=${Math.floor(startTime)}`
      }
      console.log('✅ convertToEmbedUrl - Watch URL detected! Video ID:', videoId)
      console.log('✅ convertToEmbedUrl - Embed URL (with loop):', embedUrl)
      return embedUrl
    }
    
    // Already embed URL - update parameters and ensure it's www.youtube.com
    if (url.includes('youtube.com/embed')) {
      // Ensure it's www.youtube.com, not m.youtube.com
      url = url.replace(/https?:\/\/(m\.)?youtube\.com/g, 'https://www.youtube.com')
      try {
        const urlObj = new URL(url)
        urlObj.searchParams.set('autoplay', '1')
        urlObj.searchParams.set('controls', '0')
        urlObj.searchParams.set('modestbranding', '1')
        urlObj.searchParams.set('showinfo', '0')
        urlObj.searchParams.set('rel', '0')
        urlObj.searchParams.set('iv_load_policy', '3')
        urlObj.searchParams.set('playsinline', '1')
        urlObj.searchParams.set('mute', '1')
        urlObj.searchParams.set('enablejsapi', '1')
        urlObj.searchParams.set('fs', '0') // Disable fullscreen button
        urlObj.searchParams.set('cc_load_policy', '0') // No captions
        urlObj.searchParams.set('disablekb', '1') // Disable keyboard controls
        // Add loop for short videos
        urlObj.searchParams.set('loop', '1')
        const videoIdMatch = url.match(/embed\/([^&\n?#]+)/)
        if (videoIdMatch) {
          urlObj.searchParams.set('playlist', videoIdMatch[1]) // Required for loop to work
        }
        // Thêm thời gian bắt đầu nếu có
        if (startTime !== undefined && startTime !== null && startTime > 0) {
          urlObj.searchParams.set('start', Math.floor(startTime).toString())
        }
        const finalUrl = urlObj.toString()
        console.log('✅ convertToEmbedUrl - Updated embed URL (with loop):', finalUrl)
        return finalUrl
      } catch (e) {
        console.error('❌ Error parsing YouTube URL:', e, url)
        // Fallback: try to extract video ID and create embed URL
        const embedMatch = url.match(/youtube\.com\/embed\/([^&\n?#]+)/)
        if (embedMatch) {
          const videoId = embedMatch[1]
          let fallbackUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=0&modestbranding=1&showinfo=0&rel=0&iv_load_policy=3&playsinline=1&mute=1&loop=1&playlist=${videoId}&enablejsapi=1&fs=0&cc_load_policy=0&disablekb=1&origin=${encodeURIComponent(window.location.origin)}`
          // Thêm thời gian bắt đầu nếu có
          if (startTime !== undefined && startTime !== null && startTime > 0) {
            fallbackUrl += `&start=${Math.floor(startTime)}`
          }
          return fallbackUrl
        }
        return url
      }
    }
    
    // Direct video URL (mp4, webm, etc.)
    console.log('✅ convertToEmbedUrl - Direct video URL:', url)
    return url
  }

  // Get video URL from workout or exercise
  const getVideoUrl = useCallback(() => {
    if (!selectedWorkout) {
      console.log('❌ getVideoUrl: No selectedWorkout')
      return ''
    }
    
    const workout = selectedWorkout as any
    let url = ''
    
    // Check if workout has videoUrl
    if (workout.videoUrl && typeof workout.videoUrl === 'string' && workout.videoUrl.trim()) {
      url = workout.videoUrl.trim()
      console.log('✅ Using workout videoUrl:', url)
    } else {
      // Check if current exercise has videoUrl
      const exercises = workout?.exercises
      if (exercises && Array.isArray(exercises) && exercises[currentExercise]?.videoUrl) {
        const exUrl = exercises[currentExercise].videoUrl
        if (typeof exUrl === 'string' && exUrl.trim()) {
          url = exUrl.trim()
          console.log('✅ Using exercise videoUrl:', url)
        }
      }
    }
    
    if (!url) {
      console.log('❌ No videoUrl found')
      return ''
    }
    
    // Normalize YouTube URLs immediately
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      // Convert m.youtube.com to www.youtube.com
      url = url.replace(/^https?:\/\/(m\.)?youtube\.com/, 'https://www.youtube.com')
      // Convert youtu.be to watch URL
      url = url.replace(/^https?:\/\/youtu\.be\//, 'https://www.youtube.com/watch?v=')
      // YouTube Shorts URLs are already handled in convertToEmbedUrl
    }
    
    return url
  }, [selectedWorkout, currentExercise])

  // Update video segment when exercise changes
  useEffect(() => {
    if (!selectedWorkout || !(selectedWorkout as any)?.exercises) return
    
    const url = getVideoUrl()
    const isYouTube = url && (url.includes('youtube.com') || url.includes('youtu.be'))
    
    // Reset video ready state khi chuyển bài tập hoặc đổi video URL
    setIsVideoReady(false)
    
    if (url && url !== videoUrl) {
      setVideoUrl(url)
    }
    
    const segments = calculateVideoSegments()
    if (segments.length > 0 && currentExercise < segments.length) {
      const segment = segments[currentExercise]
      setVideoStartTime(segment.startTime)
      setVideoEndTime(segment.endTime)
      
      // Nếu không có video URL, timer có thể chạy ngay
      if (!url || !url.trim()) {
        setIsVideoReady(true)
        return
      }
      
      // For direct video URLs, wait for video to load and seek to start time
      if (!isYouTube && videoRef.current) {
        const video = videoRef.current
        if (video.readyState >= 2) { // HAVE_CURRENT_DATA or higher
          video.currentTime = segment.startTime
          setIsVideoReady(true) // Video is ready
        } else {
          // Wait for video to load
          const onLoadedData = () => {
            if (videoRef.current) {
              videoRef.current.currentTime = segment.startTime
              setIsVideoReady(true) // Video is ready after loading
              videoRef.current.removeEventListener('loadeddata', onLoadedData)
            }
          }
          video.addEventListener('loadeddata', onLoadedData)
        }
      } else if (isYouTube) {
        // Với YouTube iframe, chúng ta không thể seek chính xác trước khi iframe load xong.
        // Tuy nhiên, convertToEmbedUrl đã nhúng start time vào URL embed.
        // Ở đây chỉ cần đánh dấu video là "ready" để timer tiếp tục chạy.
        if (videoReadyTimeoutRef.current) {
          clearTimeout(videoReadyTimeoutRef.current)
          videoReadyTimeoutRef.current = null
        }
        setIsVideoReady(true)
      }
    } else {
      // No segments or exercise out of bounds - allow timer to run
      setIsVideoReady(true)
    }
    
    // Reset exercise timer khi chuyển bài tập
    setExerciseStartTime(0)
    exerciseTimeRef.current = 0
  }, [currentExercise, selectedWorkout, calculateVideoSegments, getVideoUrl, videoUrl])

  // Control video playback based on exercise state
  useEffect(() => {
    if (!videoUrl) return
    
    const isYouTube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')
    
    // For YouTube iframe, reload iframe to pause/play
    if (isYouTube) {
      if (youtubeIframeRef.current) {
        const iframe = youtubeIframeRef.current
        const currentSrc = iframe.src
        
        if (isPlaying) {
          if (currentSrc.includes('autoplay=0')) {
            iframe.src = currentSrc.replace('autoplay=0', 'autoplay=1')
            setIsVideoPlaying(true)
          } else if (!currentSrc.includes('autoplay=')) {
            const separator = currentSrc.includes('?') ? '&' : '?'
            iframe.src = `${currentSrc}${separator}autoplay=1`
            setIsVideoPlaying(true)
          }
        } else {
          if (currentSrc.includes('autoplay=1')) {
            iframe.src = currentSrc.replace('autoplay=1', 'autoplay=0')
            setIsVideoPlaying(false)
          }
        }
      }
      return
    }
    
    if (!videoRef.current) return
    
    const video = videoRef.current
    
    if (isPlaying) {
      if (video.paused) {
        video.play().catch(err => {
          console.error('Error playing video:', err)
        })
        setIsVideoPlaying(true)
      }
    } else {
      if (!video.paused) {
        video.pause()
        setIsVideoPlaying(false)
      }
    }
  }, [isPlaying, videoUrl])

  // Monitor video time - chỉ pause video khi đến endTime, không tự động chuyển bài
  useEffect(() => {
    if (!videoRef.current || !isPlaying || !selectedWorkout || !videoUrl) return
    
    const video = videoRef.current
    
    const checkTime = () => {
      if (!video) return
      
      const currentTime = video.currentTime
      
      // Check if exercise segment ended - chỉ pause video, không tự động chuyển bài
      if (videoEndTime > 0 && currentTime >= videoEndTime) {
        // Exercise segment completed, chỉ pause video
        video.pause()
        setIsVideoPlaying(false)
        // Không tự động chuyển bài, người dùng sẽ tự ấn next
      }
    }
    
    const interval = setInterval(checkTime, 100) // Check every 100ms
    return () => clearInterval(interval)
  }, [isPlaying, videoStartTime, videoEndTime, selectedWorkout, videoUrl])

  // Đã xóa logic tự động chuyển bài khi hết thời gian - chỉ để lại nút next và pause

  // Đã xóa logic tự động chuyển bài sau rest timer - chỉ để lại nút next và pause

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      width: '100vw',
      background: 'linear-gradient(135deg, #0A0A0A 0%, #1B1B1B 100%)',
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
        background: 'radial-gradient(circle at 20% 30%, rgba(0, 255, 178, 0.03) 0%, transparent 50%)',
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
          background: 'rgba(10, 10, 10, 0.8)',
          backdropFilter: 'blur(30px)',
          borderBottom: '1px solid rgba(0, 255, 178, 0.1)',
          position: 'relative',
          zIndex: 1
        }}
      >
        
        <Typography 
          variant="h5" 
          fontWeight={700} 
          sx={{ 
            flex: 1,
            color: '#F9F9F9',
            fontFamily: 'Poppins, Inter, sans-serif',
            background: 'linear-gradient(135deg, #F9F9F9, #00FFB2)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          🏋️ Tập luyện
        </Typography>
        <Stack direction="row" spacing={1}>
          <IconButton 
            onClick={() => setShowFavorites(true)}
            sx={{
              color: favoriteWorkoutIds.size > 0 ? '#FF6B6B' : '#00FFB2',
              background: favoriteWorkoutIds.size > 0 ? 'rgba(255, 107, 107, 0.1)' : 'rgba(0, 255, 178, 0.1)',
              backdropFilter: 'blur(10px)',
              border: favoriteWorkoutIds.size > 0 ? '1px solid rgba(255, 107, 107, 0.2)' : '1px solid rgba(0, 255, 178, 0.2)',
              borderRadius: '12px',
              '&:hover': {
                background: favoriteWorkoutIds.size > 0 ? 'rgba(255, 107, 107, 0.2)' : 'rgba(0, 255, 178, 0.2)',
                transform: 'scale(1.05)',
                boxShadow: favoriteWorkoutIds.size > 0 ? '0 0 20px rgba(255, 107, 107, 0.3)' : '0 0 20px rgba(0, 255, 178, 0.3)'
              }
            }}
          >
            <Favorite />
          </IconButton>
          <IconButton 
            onClick={() => setShowHistory(true)}
            sx={{
              color: '#00FFB2',
              background: 'rgba(0, 255, 178, 0.1)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(0, 255, 178, 0.2)',
              borderRadius: '12px',
              '&:hover': {
                background: 'rgba(0, 255, 178, 0.2)',
                transform: 'scale(1.05)',
                boxShadow: '0 0 20px rgba(0, 255, 178, 0.3)'
              }
            }}
          >
            <History />
          </IconButton>
        </Stack>
      </Stack>

      <Container maxWidth={false} sx={{ px: 2, py: 3, pb: 10, position: 'relative', zIndex: 1 }}>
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
                      {aiMessage || 'Tuyệt vời! Hãy bắt đầu hành trình khỏe mạnh của bạn ngay hôm nay và cùng nhau tạo nên những thói quen tốt nhé!'}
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
        <Stack spacing={3} sx={{ mb: 4 }}>
          {/* Search Bar */}
          <Paper
            elevation={0}
            sx={{
              background: 'rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(30px)',
              border: '1px solid rgba(0, 255, 178, 0.2)',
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
                background: 'linear-gradient(90deg, rgba(0, 255, 178, 0.05) 0%, transparent 100%)',
                pointerEvents: 'none'
              }
            }}
          >
          <TextField
            placeholder="Tìm kiếm bài tập..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            fullWidth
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
                  color: '#F9F9F9',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '16px',
                  py: 2,
                  '&::placeholder': {
                    color: '#7EA8A0',
                    opacity: 1
                  }
                }
              }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                    <Search sx={{ 
                      color: '#00FFD1',
                      filter: 'drop-shadow(0 0 8px rgba(0, 255, 209, 0.4))'
                    }} />
                </InputAdornment>
                )
              }}
            />
          </Paper>
          
          {/* Filter Buttons */}
          <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 0.5, position: 'relative' }}>
            {/* Category Filter */}
            <Box sx={{ flex: 1, position: 'relative', minWidth: 0 }}>
              <Button
                variant="outlined"
                startIcon={<FilterList />}
                onClick={() => {
                  setShowCategoryDropdown(!showCategoryDropdown)
                  setShowDifficultyDropdown(false)
                  setShowDurationDropdown(false)
                }}
                sx={{
                  width: '100%',
                  py: 1.5,
                  px: 1.5,
                  borderRadius: '25px',
                  background: categoryFilter !== 'all' 
                    ? 'rgba(0, 255, 178, 0.15)' 
                    : 'rgba(255, 255, 255, 0.08)',
                  border: categoryFilter !== 'all' 
                    ? '1px solid rgba(0, 255, 178, 0.5)' 
                    : '1px solid rgba(0, 255, 178, 0.3)',
                  color: '#F9F9F9',
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '13px',
                  minWidth: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  '&:hover': {
                    background: 'rgba(0, 255, 178, 0.15)',
                    border: '1px solid rgba(0, 255, 178, 0.5)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 25px rgba(0, 255, 178, 0.2)'
                  }
                }}
              >
                {getCategoryLabel()}
              </Button>
              
              {/* Category Dropdown */}
              <AnimatePresence>
                {showCategoryDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 1000,
                      marginTop: 8
                    }}
                  >
                    <Paper
                      elevation={0}
                      sx={{
                        background: 'rgba(28, 28, 28, 0.95)',
                        backdropFilter: 'blur(30px)',
                        border: '1px solid rgba(0, 255, 178, 0.2)',
                        borderRadius: '16px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
                        overflow: 'hidden'
                      }}
                    >
                      {['all', 'HIIT', 'Cardio', 'Yoga', 'Strength', 'Core'].map((category) => (
                        <Button
                          key={category}
            fullWidth
                          onClick={() => handleCategorySelect(category)}
            sx={{
                            py: 1.5,
                            px: 2,
                            justifyContent: 'space-between',
                            color: '#F9F9F9',
                            fontFamily: 'Inter, sans-serif',
                            fontWeight: 500,
                            textTransform: 'none',
                            borderRadius: 0,
                            '&:hover': {
                              background: 'rgba(0, 255, 178, 0.1)',
                              borderLeft: '3px solid #00FFB2'
                            }
                          }}
                        >
                          <Typography variant="body2">
                            {category === 'all' ? 'Tất cả' : category}
                          </Typography>
                          {categoryFilter === category && (
                            <Typography sx={{ color: '#00FFB2', fontSize: '16px' }}>✓</Typography>
                          )}
                        </Button>
                      ))}
                    </Paper>
                  </motion.div>
                )}
              </AnimatePresence>
            </Box>

            {/* Difficulty Filter */}
            <Box sx={{ flex: 1, position: 'relative', minWidth: 0 }}>
              <Button
                variant="outlined"
                startIcon={<FilterList />}
                onClick={() => {
                  setShowDifficultyDropdown(!showDifficultyDropdown)
                  setShowCategoryDropdown(false)
                  setShowDurationDropdown(false)
                }}
                sx={{
                  width: '100%',
                  py: 1.5,
                  px: 1.5,
                  borderRadius: '25px',
                  background: difficultyFilter !== 'all' 
                    ? 'rgba(0, 255, 178, 0.15)' 
                    : 'rgba(255, 255, 255, 0.08)',
                  border: difficultyFilter !== 'all' 
                    ? '1px solid rgba(0, 255, 178, 0.5)' 
                    : '1px solid rgba(0, 255, 178, 0.3)',
                  color: '#F9F9F9',
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '13px',
                  minWidth: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  '&:hover': {
                    background: 'rgba(0, 255, 178, 0.15)',
                    border: '1px solid rgba(0, 255, 178, 0.5)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 25px rgba(0, 255, 178, 0.2)'
                  }
                }}
              >
                {getDifficultyLabel()}
              </Button>
              
              {/* Difficulty Dropdown */}
              <AnimatePresence>
                {showDifficultyDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 1000,
                      marginTop: 8
                    }}
                  >
                    <Paper
                      elevation={0}
                sx={{
                        background: 'rgba(28, 28, 28, 0.95)',
                        backdropFilter: 'blur(30px)',
                        border: '1px solid rgba(0, 255, 178, 0.2)',
                        borderRadius: '16px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
                        overflow: 'hidden'
                      }}
                    >
                      {['all', 'Cơ bản', 'Trung bình', 'Nâng cao'].map((difficulty) => (
                        <Button
                          key={difficulty}
                          fullWidth
                          onClick={() => handleDifficultySelect(difficulty)}
                          sx={{
                            py: 1.5,
                            px: 2,
                            justifyContent: 'space-between',
                            color: '#F9F9F9',
                            fontFamily: 'Inter, sans-serif',
                            fontWeight: 500,
                            textTransform: 'none',
                            borderRadius: 0,
                            '&:hover': {
                              background: 'rgba(0, 255, 178, 0.1)',
                              borderLeft: '3px solid #00FFB2'
                            }
                          }}
                        >
                          <Typography variant="body2">
                            {difficulty === 'all' ? 'Tất cả' : difficulty}
                          </Typography>
                          {difficultyFilter === difficulty && (
                            <Typography sx={{ color: '#00FFB2', fontSize: '16px' }}>✓</Typography>
                          )}
                        </Button>
                      ))}
                    </Paper>
                  </motion.div>
                )}
              </AnimatePresence>
            </Box>

            {/* Duration Filter */}
            <Box sx={{ flex: 1, position: 'relative', minWidth: 0 }}>
              <Button
                variant="outlined"
                startIcon={<FilterList />}
                onClick={() => {
                  setShowDurationDropdown(!showDurationDropdown)
                  setShowCategoryDropdown(false)
                  setShowDifficultyDropdown(false)
                }}
                sx={{
                  width: '100%',
                  py: 1.5,
                  px: 1.5,
                  borderRadius: '25px',
                  background: durationFilter !== 'all' 
                    ? 'rgba(0, 255, 178, 0.15)' 
                    : 'rgba(255, 255, 255, 0.08)',
                  border: durationFilter !== 'all' 
                    ? '1px solid rgba(0, 255, 178, 0.5)' 
                    : '1px solid rgba(0, 255, 178, 0.3)',
                  color: '#F9F9F9',
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '13px',
                  minWidth: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  '&:hover': {
                    background: 'rgba(0, 255, 178, 0.15)',
                    border: '1px solid rgba(0, 255, 178, 0.5)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 25px rgba(0, 255, 178, 0.2)'
                  }
                }}
              >
                {getDurationLabel()}
              </Button>
              
              {/* Duration Dropdown */}
              <AnimatePresence>
                {showDurationDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 1000,
                      marginTop: 8
                    }}
                  >
                    <Paper
                      elevation={0}
                      sx={{
                        background: 'rgba(28, 28, 28, 0.95)',
                        backdropFilter: 'blur(30px)',
                        border: '1px solid rgba(0, 255, 178, 0.2)',
                        borderRadius: '16px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
                        overflow: 'hidden'
                      }}
                    >
                      {[
                        { value: 'all', label: 'Tất cả' },
                        { value: 'short', label: 'Dưới 15 phút' },
                        { value: 'medium', label: '15–30 phút' },
                        { value: 'long', label: 'Trên 45 phút' }
                      ].map((duration) => (
                        <Button
                          key={duration.value}
                          fullWidth
                          onClick={() => handleDurationSelect(duration.value)}
                          sx={{
                            py: 1.5,
                            px: 2,
                            justifyContent: 'space-between',
                            color: '#F9F9F9',
                            fontFamily: 'Inter, sans-serif',
                            fontWeight: 500,
                            textTransform: 'none',
                            borderRadius: 0,
                            '&:hover': {
                              background: 'rgba(0, 255, 178, 0.1)',
                              borderLeft: '3px solid #00FFB2'
                            }
                          }}
                        >
                          <Typography variant="body2">
                            {duration.label}
                          </Typography>
                          {durationFilter === duration.value && (
                            <Typography sx={{ color: '#00FFB2', fontSize: '16px' }}>✓</Typography>
                          )}
                        </Button>
                      ))}
                    </Paper>
                  </motion.div>
                )}
              </AnimatePresence>
            </Box>
          </Stack>
        </Stack>

        {/* Joined Challenges Section removed per request */}

        {/* Workouts Grid */}
        {filteredWorkouts.length === 0 ? (
          <Paper 
            elevation={0}
            sx={{ 
              p: 4, 
              borderRadius: '24px', 
              textAlign: 'center', 
              background: 'rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(30px)',
              border: '1px solid rgba(0, 255, 178, 0.2)',
              position: 'relative',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(135deg, rgba(0, 255, 178, 0.05) 0%, transparent 100%)',
                pointerEvents: 'none'
              }
            }}
          >
            <FitnessCenter sx={{ fontSize: 64, color: '#00FFB2', mb: 2, filter: 'drop-shadow(0 0 20px rgba(0, 255, 178, 0.3))' }} />
            <Typography variant="h5" sx={{ mb: 1, color: '#F9F9F9', fontFamily: 'Poppins, Inter, sans-serif', fontWeight: 700 }}>
              Không tìm thấy bài tập phù hợp
            </Typography>
          </Paper>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 3 }}>
            {filteredWorkouts.map((workout: any, index) => (
              <motion.div
                key={workout.id || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Paper 
                  elevation={0}
                  sx={{ 
                    background: 'rgba(255, 255, 255, 0.08)',
                    backdropFilter: 'blur(30px)',
                    border: '1px solid rgba(0, 255, 178, 0.2)',
                    borderRadius: '24px',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    height: 320,
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      border: '1px solid rgba(0, 255, 178, 0.4)',
                      boxShadow: '0 8px 32px rgba(0, 255, 178, 0.15)',
                      transform: 'translateY(-4px)'
                    }
                  }}
                  onClick={() => handleSelectWorkout(workout)}
                >
                  {/* Thumbnail - Full width with gradient overlay */}
                  <Box sx={{ 
                    position: 'relative', 
                    height: '40%', 
                    minHeight: 120,
                    overflow: 'hidden',
                    borderRadius: '24px 24px 0 0'
                  }}>
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      transition={{ duration: 0.3 }}
                      style={{ width: '100%', height: '100%' }}
                    >
                      <Box
                    component="img"
                        src={workout.thumbnail || ''}
                    alt={workout.title || 'Bài tập'}
                        sx={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    </motion.div>
                    
                    {/* Gradient Overlay */}
                    <Box
                      sx={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: '60%',
                        background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)'
                      }}
                    />
                    
                    {/* Challenge Badge - Top Left */}
                    {workout.isChallenge && (
                      <Chip
                        label="Thử thách"
                        size="small"
                        sx={{
                          position: 'absolute',
                          top: 12,
                          left: 12,
                          background: 'linear-gradient(135deg, rgba(242,201,76,0.95), rgba(224,166,75,0.95))',
                          color: '#111',
                          fontWeight: 700,
                          fontSize: '0.7rem',
                          height: 24,
                          borderRadius: '12px',
                          boxShadow: '0 2px 8px rgba(242, 201, 76, 0.4)',
                          border: '1px solid rgba(224, 166, 75, 0.5)',
                          zIndex: 2
                        }}
                      />
                    )}
                    
                    {/* Favorite button */}
                      <IconButton 
                      sx={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        background: 'rgba(0, 0, 0, 0.6)',
                        backdropFilter: 'blur(10px)',
                        color: 'white',
                        borderRadius: '12px',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        '&:hover': { 
                          background: 'rgba(0, 0, 0, 0.8)',
                          transform: 'scale(1.1)',
                          boxShadow: '0 0 20px rgba(255, 255, 255, 0.3)'
                        }
                      }}
                        onClick={async (e) => {
                          e.stopPropagation()
                          console.log('💖 Favorite button clicked:', { workoutId: workout.id, workoutTitle: workout.title, isFavorite: workout.isFavorite, favoriteWorkoutIds: Array.from(favoriteWorkoutIds) })
                          await handleToggleFavorite(workout.id)
                        }}
                      >
                      {workout.isFavorite ? (
                        <Favorite sx={{ 
                          color: '#FF6B3E',
                          filter: 'drop-shadow(0 0 8px rgba(255, 107, 62, 0.5))'
                        }} />
                      ) : (
                        <FavoriteBorder sx={{ color: 'white' }} />
                      )}
                      </IconButton>
                  </Box>

                  {/* Content - 60% height */}
                  <Stack sx={{ 
                    flexGrow: 1, 
                    p: 3, 
                    justifyContent: 'flex-start',
                    minHeight: '60%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    backdropFilter: 'blur(10px)'
                  }}>
                    {/* Top section - Title, rating, duration, difficulty */}
                    <Stack spacing={2}>
                      <Typography 
                        variant="h6" 
                        fontWeight={700} 
                        sx={{ 
                          color: '#FFFFFF', 
                          lineHeight: 1.3,
                          fontFamily: 'Poppins, Inter, sans-serif',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {workout.title}
                      </Typography>

                      <Stack direction="row" alignItems="center" spacing={2} sx={{ flexWrap: 'wrap', gap: 1 }}>
                      <Stack direction="row" alignItems="center" spacing={0.5}>
                          <AccessTime sx={{ fontSize: 16, color: '#EAEAEA' }} />
                          <Typography variant="body2" sx={{ color: '#EAEAEA', fontWeight: 500 }}>
                            {workout.duration}p
                          </Typography>
                        </Stack>
                          <Chip
                          label={translateDifficulty(workout.difficulty)}
                            size="small"
                            sx={{
                            background: translateDifficulty(workout.difficulty) === 'Cơ bản' ? 'linear-gradient(135deg, #00FFB2, #00DFA2)' : 
                                      translateDifficulty(workout.difficulty) === 'Trung bình' ? 'linear-gradient(135deg, rgba(242,201,76,0.85), rgba(224,166,75,0.85))' : 
                                      'linear-gradient(135deg, #FF56C1, #FF1493)',
                            color: 'white',
                            fontWeight: 700,
                            fontSize: '0.7rem',
                            height: 24,
                            borderRadius: '12px',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
                          }}
                        />
                      </Stack>

                      <Stack direction="row" alignItems="center" spacing={2} sx={{ flexWrap: 'wrap', gap: 1 }}>
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <LocalFireDepartment sx={{ fontSize: 16, color: '#FF6B3E', filter: 'drop-shadow(0 0 4px rgba(255, 107, 62, 0.4))' }} />
                          <Typography variant="body2" sx={{ color: '#F9F9F9', fontWeight: 600 }}>
                            {workout.calories} cal
                          </Typography>
                        </Stack>
                        <Chip
                          label={workout.category}
                          size="small"
                          sx={{
                            background: 'rgba(0, 255, 178, 0.15)',
                            color: '#00FFB2',
                            border: '1px solid rgba(0, 255, 178, 0.3)',
                            fontSize: '0.65rem',
                            fontWeight: 600,
                            height: 22,
                            borderRadius: '11px',
                            '&:hover': {
                              background: 'rgba(0, 255, 178, 0.25)',
                              boxShadow: '0 0 12px rgba(0, 255, 178, 0.3)'
                            }
                          }}
                        />
                    </Stack>
                    
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          color: '#7EA8A0', 
                          lineHeight: 1.4,
                          fontFamily: 'Inter, sans-serif',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                      {workout.description}
                    </Typography>
                    </Stack>
                    
                  </Stack>
                </Paper>
              </motion.div>
            ))}
          </Box>
        )}
      </Container>

      {/* Workout Detail Modal */}
      <Dialog
        open={showDetail}
        onClose={() => setShowDetail(false)}
        maxWidth="sm"
        fullWidth
        fullScreen
        PaperProps={{ 
          sx: { 
            borderRadius: 0,
            bgcolor: '#000000',
            color: 'white'
          } 
        }}
      >
        {selectedWorkout && (
          <Box sx={{ minHeight: '100vh', bgcolor: '#000000' }}>
            {/* Header with Hero Image */}
            <Box sx={{ position: 'relative', height: '40vh', overflow: 'hidden' }}>
              <Box
                component="img"
                src={(selectedWorkout as any).thumbnail}
                alt={(selectedWorkout as any).title}
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
              />
              
              {/* Gradient Overlay */}
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.7))'
                }}
              />
              
              {/* Header Actions */}
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ position: 'absolute', top: 0, left: 0, right: 0, p: 2 }}>
                <IconButton 
                  onClick={() => setShowDetail(false)}
                  sx={{ 
                    bgcolor: 'rgba(0,0,0,0.5)', 
                    color: 'white',
                    '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }
                  }}
                >
                  <ArrowBackIosNew />
                </IconButton>
                <Stack direction="row" spacing={1}>
                  <IconButton 
                    sx={{ 
                      bgcolor: 'rgba(0,0,0,0.5)', 
                      color: 'white',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }
                    }}
                  >
                    <Favorite sx={{ color: (selectedWorkout as any).isFavorite ? '#ef4444' : 'white' }} />
                  </IconButton>
                </Stack>
              </Stack>
              
              {/* Title and Quick Info */}
              <Stack sx={{ position: 'absolute', bottom: 0, left: 0, right: 0, p: 3 }}>
                <Typography variant="h4" fontWeight={800} sx={{ color: 'white', mb: 2 }}>
                  {(selectedWorkout as any).title}
                </Typography>
                
                <Stack direction="row" spacing={3} sx={{ mb: 2 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <AccessTime sx={{ color: '#2ECC71', fontSize: 20 }} />
                    <Typography variant="body1" fontWeight={600} sx={{ color: 'white' }}>
                      {(selectedWorkout as any).duration} phút
                    </Typography>
                  </Stack>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <LocalFireDepartment sx={{ color: '#2ECC71', fontSize: 20 }} />
                    <Typography variant="body1" fontWeight={600} sx={{ color: 'white' }}>
                      {(selectedWorkout as any).calories} cal
                    </Typography>
                  </Stack>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <FitnessCenter sx={{ color: '#2ECC71', fontSize: 20 }} />
                    <Typography variant="body1" fontWeight={600} sx={{ color: 'white' }}>
                      {(selectedWorkout as any)?.exercises?.length || 0} bài
                    </Typography>
                  </Stack>
                </Stack>
              </Stack>
            </Box>

            {/* Content */}
            <Box sx={{ p: 3, bgcolor: '#000000' }}>
              {/* Overview Card */}
              <Card sx={{ 
                bgcolor: '#1a1a1a', 
                border: 'none',
                borderRadius: 2, 
                mb: 3,
                p: 2.5,
                boxShadow: 'none'
              }}>
                <Stack spacing={1.5}>
                  <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" sx={{ gap: 1 }}>
                    {(selectedWorkout as any).isChallenge && (
                      <Chip 
                        label="Thử thách" 
                        sx={{ 
                          bgcolor: '#D4AF37',
                          color: '#000',
                          fontWeight: 700,
                          fontSize: '12px',
                          height: 26,
                          borderRadius: '6px'
                        }} 
                      />
                    )}
                    <Chip 
                      label={translateDifficulty((selectedWorkout as any).difficulty)} 
                      sx={{ 
                        bgcolor: '#E67E22',
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '12px',
                        height: 26,
                        borderRadius: '6px'
                      }} 
                    />
                    <Chip 
                      label={(selectedWorkout as any).category} 
                      sx={{ 
                        bgcolor: '#2ECC71', 
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '12px',
                        height: 26,
                        borderRadius: '6px'
                      }} 
                    />
                  </Stack>
                  
                  <Stack direction="row" alignItems="flex-start" spacing={1}>
                    <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '13px' }}>Dụng cụ:</Typography>
                    <Typography variant="body2" sx={{ color: 'white', fontSize: '13px', flex: 1 }}>
                      {Array.isArray((selectedWorkout as any).equipment) && (selectedWorkout as any).equipment.length > 0
                        ? (selectedWorkout as any).equipment.join(', ')
                        : 'Không cần dụng cụ'}
                    </Typography>
                  </Stack>
                  
                  <Stack spacing={0.5}>
                    <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '13px' }}>
                      Mục tiêu:
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'white', fontSize: '13px', textAlign: 'justify' }}>
                      {(selectedWorkout as any).goal ||
                        (selectedWorkout as any).description ||
                        'Cải thiện sức khỏe và thể lực'}
                    </Typography>
                  </Stack>
                </Stack>
              </Card>

              {/* Exercise List */}
              <Typography variant="h6" fontWeight={700} sx={{ color: 'white', mb: 2 }}>
                Danh sách bài tập
              </Typography>
              
              <Stack spacing={1.5} sx={{ bgcolor: '#000000' }}>
                {((selectedWorkout as any)?.exercises || []).map((exercise: any, index: number) => (
                  <motion.div
                    key={String(exercise.id ?? `${exercise.name || 'exercise'}-${index}`)}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                  >
                    <Card sx={{ 
                      bgcolor: '#1a1a1a', 
                      border: 'none',
                      borderRadius: 2,
                      p: 2,
                      cursor: 'pointer',
                      '&:hover': { 
                        bgcolor: '#222'
                      },
                      transition: 'all 0.2s ease'
                    }}>
                      <Stack direction="row" alignItems="center" spacing={2}>
                        <Box
                          sx={{
                            width: 44,
                            height: 44,
                            borderRadius: '50%',
                            bgcolor: '#2ECC71',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          <Typography variant="h6" fontWeight={700} sx={{ color: 'white', fontSize: '16px' }}>
                            {index + 1}
                          </Typography>
                        </Box>
                        
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="h6" fontWeight={700} sx={{ color: 'white', mb: 0.3, fontSize: '15px' }}>
                            {exercise.name}
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#9ca3af', mb: 0.3, fontSize: '13px' }}>
                            {exercise.sets} sets × {exercise.reps} reps
                          </Typography>
                          <Stack direction="row" alignItems="center" spacing={0.5}>
                            <AccessTime sx={{ fontSize: 13, color: '#2ECC71' }} />
                            <Typography variant="caption" sx={{ color: '#9ca3af', fontSize: '12px' }}>
                              Nghỉ {exercise.rest}s
                            </Typography>
                          </Stack>
                        </Box>
                        
                        <FitnessCenter sx={{ color: '#2ECC71', fontSize: 24 }} />
                      </Stack>
                    </Card>
                  </motion.div>
                ))}
              </Stack>
            </Box>

            {/* Bottom Action Button */}
            <Box sx={{ 
              position: 'sticky', 
              bottom: 0, 
              p: 3,
              bgcolor: '#000000'
            }}>
              <Button
                variant="contained"
                fullWidth
                size="large"
                startIcon={<PlayArrow sx={{ fontSize: 22 }} />}
                onClick={handleStartWorkout}
                sx={{
                  bgcolor: '#2ECC71',
                  color: 'white',
                  borderRadius: 2,
                  py: 2,
                  fontSize: '15px',
                  fontWeight: 700,
                  textTransform: 'none',
                  boxShadow: 'none',
                  '&:hover': {
                    bgcolor: '#27ae60',
                    boxShadow: 'none'
                  }
                }}
              >
                Bắt đầu tập luyện
              </Button>
            </Box>
          </Box>
        )}
      </Dialog>

      {/* Workout Session - Modern In Progress UI */}
      <Dialog
        open={showSession}
        onClose={() => setShowSession(false)}
        fullScreen
        PaperProps={{ 
          sx: { 
            borderRadius: 0,
            bgcolor: '#000000',
            color: 'white'
          } 
        }}
      >
        {getCurrentExercise && (selectedWorkout as any)?.exercises && Array.isArray((selectedWorkout as any).exercises) && (selectedWorkout as any).exercises.length > 0 && currentExercise < (selectedWorkout as any).exercises.length ? (
          <Box sx={{ minHeight: '100vh', bgcolor: '#000000', display: 'flex', flexDirection: 'column', position: 'relative' }}>
            {/* Header */}
            <Stack 
              direction="row" 
              alignItems="center" 
              justifyContent="space-between" 
              sx={{ 
                p: 2, 
                borderBottom: '1px solid rgba(255,255,255,0.1)',
                bgcolor: 'rgba(0,0,0,0.3)',
                backdropFilter: 'blur(10px)'
              }}
            >
              <IconButton 
                onClick={() => setShowSession(false)}
                sx={{ 
                  bgcolor: 'rgba(255,255,255,0.1)', 
                  color: 'white',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                }}
              >
                <ArrowBackIosNew />
              </IconButton>
              
              <Typography variant="h6" fontWeight={700} sx={{ color: 'white', textAlign: 'center', flex: 1 }}>
                {getCurrentExercise?.name || 'Bài tập'}
              </Typography>
              
            </Stack>

            {/* Video Area - 60% of screen */}
            <Box sx={{ 
              position: 'relative', 
              height: '60vh', 
              overflow: 'hidden',
              bgcolor: '#000000'
            }}>
              {/* Video Player or Placeholder */}
              {videoUrl && videoUrl.trim() ? (
                (() => {
                  // Normalize URL first before checking
                  let normalizedUrl = videoUrl.trim()
                  if (normalizedUrl.includes('youtube.com') || normalizedUrl.includes('youtu.be')) {
                    // Ensure it's www.youtube.com, not m.youtube.com
                    normalizedUrl = normalizedUrl.replace(/https?:\/\/(m\.)?youtube\.com/g, 'https://www.youtube.com')
                  }
                  
                  // Check if it's YouTube (including Shorts)
                  const isYouTube = normalizedUrl.includes('youtube.com') || normalizedUrl.includes('youtu.be') || normalizedUrl.includes('youtube.com/shorts')
                  // Truyền videoStartTime vào convertToEmbedUrl để thêm thời gian bắt đầu vào YouTube URL
                  const embedUrl = isYouTube ? convertToEmbedUrl(normalizedUrl, videoStartTime) : normalizedUrl
                  
                  console.log('🎥 Rendering video:', { original: videoUrl, normalized: normalizedUrl, isYouTube, embedUrl })
                  
                  return isYouTube ? (
                    <Box
                      sx={{
                        width: '100%',
                        height: '100%',
                        position: 'relative',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: '#000000'
                      }}
                    >
                      <iframe
                        ref={youtubeIframeRef}
                        src={embedUrl}
                        style={{
                          width: '100%',
                          height: '100%',
                          border: 'none',
                          pointerEvents: 'none',
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          objectFit: 'contain' // Tự động fit theo aspect ratio của video
                        }}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen={false}
                        frameBorder="0"
                        scrolling="no"
                        title="Exercise Video"
                        onLoad={() => {
                          // YouTube iframe đã load xong, video sẵn sàng
                          console.log('✅ YouTube iframe loaded, video ready')
                          // Clear timeout nếu có vì video đã load xong
                          if (videoReadyTimeoutRef.current) {
                            clearTimeout(videoReadyTimeoutRef.current)
                            videoReadyTimeoutRef.current = null
                          }
                          setIsVideoReady(true)
                        }}
                      />
                    </Box>
                  ) : (
                    <video
                      ref={videoRef}
                      src={embedUrl}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain', // Tự động fit theo aspect ratio
                        backgroundColor: '#000000',
                        display: 'block'
                      }}
                      controls={false}
                      playsInline
                      muted={true}
                      loop={true} // Tự động lặp lại video
                      onPlay={() => setIsVideoPlaying(true)}
                      onPause={() => setIsVideoPlaying(false)}
                      onLoadedData={(e) => {
                        // Video đã load xong, seek đến start time và đánh dấu sẵn sàng
                        const video = e.currentTarget
                        if (videoStartTime > 0) {
                          video.currentTime = videoStartTime
                        }
                        console.log('✅ Direct video loaded, video ready')
                        setIsVideoReady(true)
                      }}
                      onCanPlay={(e) => {
                        // Fallback: nếu onLoadedData không fire, dùng onCanPlay
                        if (!isVideoReady) {
                          const video = e.currentTarget
                          if (videoStartTime > 0 && video.readyState >= 2) {
                            video.currentTime = videoStartTime
                          }
                          console.log('✅ Direct video can play, video ready')
                          setIsVideoReady(true)
                        }
                      }}
                      onError={(e) => {
                        console.error('❌ Video error:', e)
                        const video = e.currentTarget
                        console.error('Video error details:', {
                          error: video.error,
                          networkState: video.networkState,
                          readyState: video.readyState,
                          src: video.src
                        })
                        // Vẫn đánh dấu ready để timer có thể chạy (tránh bị kẹt)
                        setIsVideoReady(true)
                      }}
                      onTimeUpdate={(e) => {
                        const video = e.currentTarget
                        // Prevent video from playing beyond current exercise segment
                        if (videoEndTime > 0 && video.currentTime >= videoEndTime) {
                          // Reset to start time for loop
                          video.currentTime = videoStartTime
                        }
                      }}
                      onEnded={(e) => {
                        // Tự động lặp lại video khi kết thúc
                        const video = e.currentTarget
                        if (videoStartTime > 0) {
                          video.currentTime = videoStartTime
                        }
                        video.play().catch(err => {
                          console.error('Error replaying video:', err)
                        })
                      }}
                    />
                  )
                })()
              ) : (
                <Box
                  sx={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: '#000000',
                    backgroundImage: 'linear-gradient(45deg, #0F1115 25%, transparent 25%), linear-gradient(-45deg, #0F1115 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #0F1115 75%), linear-gradient(-45deg, transparent 75%, #0F1115 75%)',
                    backgroundSize: '20px 20px',
                    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px'
                  }}
                >
                  <Stack alignItems="center" spacing={2}>
                    <FitnessCenter sx={{ fontSize: 80, color: '#2ECC71', opacity: 0.3 }} />
                    <Typography variant="h6" sx={{ color: '#9ca3af' }}>
                      Video hướng dẫn động tác
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#666', fontSize: '12px' }}>
                      Chưa có video được gán
                    </Typography>
                  </Stack>
                </Box>
              )}

              {/* Video Controls Overlay - Only for direct video URLs, not YouTube */}
              {videoUrl && !videoUrl.includes('youtube.com') && !videoUrl.includes('youtu.be') && (
                <Box sx={{ 
                  position: 'absolute', 
                  bottom: 16, 
                  left: 16, 
                  right: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  pointerEvents: 'none'
                }}>
                  <IconButton 
                    onClick={() => {
                      if (videoRef.current) {
                        if (videoRef.current.paused) {
                          videoRef.current.play()
                          setIsPlaying(true)
                        } else {
                          videoRef.current.pause()
                          setIsPlaying(false)
                        }
                      }
                    }}
                    sx={{ 
                      bgcolor: 'rgba(0,0,0,0.7)', 
                      color: 'white',
                      pointerEvents: 'auto',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.9)' }
                    }}
                  >
                    {isVideoPlaying ? <Pause /> : <PlayArrow />}
                  </IconButton>
                  
                  <Stack direction="row" spacing={1}>
                    <IconButton 
                      onClick={() => {
                        if (videoRef.current) {
                          videoRef.current.muted = !videoRef.current.muted
                        }
                      }}
                      sx={{ 
                        bgcolor: 'rgba(0,0,0,0.7)', 
                        color: 'white',
                        pointerEvents: 'auto',
                        '&:hover': { bgcolor: 'rgba(0,0,0,0.9)' }
                      }}
                    >
                      <VolumeUp />
                    </IconButton>
                    <IconButton 
                      onClick={() => {
                        if (videoRef.current) {
                          if (videoRef.current.requestFullscreen) {
                            videoRef.current.requestFullscreen()
                          }
                        }
                      }}
                      sx={{ 
                        bgcolor: 'rgba(0,0,0,0.7)', 
                        color: 'white',
                        pointerEvents: 'auto',
                        '&:hover': { bgcolor: 'rgba(0,0,0,0.9)' }
                      }}
                    >
                      <Typography variant="caption">🔲</Typography>
                    </IconButton>
                  </Stack>
                </Box>
              )}
            </Box>

            {/* Exercise Info Card */}
            <Card sx={{ 
              mx: 2, 
              mt: -3, 
              mb: 2,
              bgcolor: '#1a1a1a', 
              border: 'none',
              borderRadius: 2,
              p: 2.5,
              position: 'relative',
              zIndex: 1
            }}>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Typography variant="h6" fontWeight={700} sx={{ color: 'white', fontSize: '16px' }}>
                    {getCurrentExercise?.name || 'Bài tập'}
                  </Typography>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    {getCurrentExercise?.sets && getCurrentExercise?.reps ? (
                      <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '13px' }}>
                        {getCurrentExercise.sets} sets × {getCurrentExercise.reps} reps
                      </Typography>
                    ) : (() => {
                      const exercise = getCurrentExercise
                      // Luôn ưu tiên dùng calculatedDurationSeconds (tính từ startTime thực tế)
                      if (exercise?.calculatedDurationSeconds !== undefined) {
                        const seconds = exercise.calculatedDurationSeconds
                        if (seconds < 60) {
                          return (
                            <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '13px' }}>
                              {seconds} giây
                            </Typography>
                          )
                        } else {
                          const minutes = Math.floor(seconds / 60)
                          const remainingSeconds = seconds % 60
                          if (remainingSeconds > 0) {
                            return (
                              <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '13px' }}>
                                {minutes} phút {remainingSeconds} giây
                              </Typography>
                            )
                          } else {
                            return (
                              <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '13px' }}>
                                {minutes} phút
                              </Typography>
                            )
                          }
                        }
                      }
                      // Không hiển thị duration nếu không có startTime để tính toán
                      return null
                    })()}
                  </Stack>
                </Stack>
                
                {/* Timer Display */}
                <Box sx={{ textAlign: 'center', py: 1.5 }}>
                  {prepSecondsLeft > 0 ? (
                    <Stack spacing={1} alignItems="center">
                      <Typography variant="body2" sx={{ color: '#FF6B6B', letterSpacing: '2px' }}>
                        Chuẩn bị
                      </Typography>
                      <Typography
                        variant="h1"
                        fontWeight={600}
                        sx={{
                          color: '#FF6B6B',
                          fontSize: '56px',
                          letterSpacing: '2px',
                          fontFamily: 'monospace'
                        }}
                      >
                        {formatTime(prepSecondsLeft)}
                      </Typography>
                    </Stack>
                  ) : (
                    <Typography
                      variant="h1"
                      fontWeight={600}
                      sx={{
                        color: '#2ECC71',
                        fontSize: '56px',
                        letterSpacing: '2px',
                        fontFamily: 'monospace'
                      }}
                    >
                      {formatTime(sessionTime)}
                    </Typography>
                  )}
                </Box>
              </Stack>
            </Card>

            {/* Workout Controls */}
            <Box sx={{ px: 2, mb: 3 }}>
              <Stack direction="row" alignItems="center" justifyContent="center" spacing={2}>
                <IconButton 
                  onClick={handlePrevExercise} 
                  disabled={currentExercise === 0}
                  sx={{ 
                    width: 56, 
                    height: 56, 
                    bgcolor: 'transparent',
                    color: currentExercise === 0 ? '#666' : 'white',
                    '&:hover': { 
                      bgcolor: 'rgba(255,255,255,0.1)',
                    },
                    '&:disabled': { color: '#444' }
                  }}
                >
                  <SkipPrevious sx={{ fontSize: 32 }} />
                </IconButton>
                
                <IconButton 
                  onClick={handlePlayPause}
                  sx={{ 
                    width: 72, 
                    height: 72, 
                    bgcolor: '#2ECC71',
                    color: 'white',
                    '&:hover': { 
                      bgcolor: '#27ae60',
                      transform: 'scale(1.05)'
                    },
                    boxShadow: '0 4px 16px rgba(46, 204, 113, 0.4)'
                  }}
                >
                  {isPlaying ? <Pause sx={{ fontSize: 36 }} /> : <PlayArrow sx={{ fontSize: 36 }} />}
                </IconButton>
                
                <IconButton 
                  onClick={handleNextExercise}
                  sx={{ 
                    width: 56, 
                    height: 56, 
                    bgcolor: '#2ECC71',
                    color: 'white',
                    '&:hover': { 
                      bgcolor: '#27ae60',
                      transform: 'scale(1.05)'
                    }
                  }}
                >
                  <SkipNext sx={{ fontSize: 32 }} />
                </IconButton>
              </Stack>
            </Box>

            {/* Session Summary */}
            <Box sx={{ 
              px: 2, 
              pb: 3,
              bgcolor: '#000000'
            }}>
              <Stack spacing={2}>
                {/* Overall Progress */}
                <Box>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                    <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '13px' }}>
                      Bài {getCurrentExerciseIndexForDisplay()}/{(selectedWorkout as any)?.exercises?.length || 0}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#2ECC71', fontWeight: 700, fontSize: '13px' }}>
                      {Math.round(getProgress())}%
                    </Typography>
                  </Stack>
                  <LinearProgress 
                    variant="determinate" 
                    value={getProgress()} 
                    sx={{ 
                      height: 6, 
                      borderRadius: 1,
                      bgcolor: '#1a1a1a',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: '#2ECC71',
                        borderRadius: 1
                      }
                    }} 
                  />
                </Box>

                {/* Action Buttons */}
                <Stack direction="row" spacing={1.5}>
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<CheckCircle sx={{ fontSize: 18 }} />}
                    onClick={handleCompleteExercise}
                    sx={{
                      bgcolor: '#2ECC71',
                      color: 'white',
                      borderRadius: 2,
                      py: 1.5,
                      fontSize: '14px',
                      fontWeight: 700,
                      textTransform: 'none',
                      boxShadow: 'none',
                      '&:hover': {
                        bgcolor: '#27ae60',
                        boxShadow: 'none'
                      }
                    }}
                  >
                    Hoàn thành
                  </Button>
                  
                  <Button
                    variant="outlined"
                    onClick={() => {
                      // Kết thúc buổi tập thủ công: đóng session và reset trạng thái
                      setShowSession(false)
                      setIsPlaying(false)
                      setCurrentExercise(0)
                      setSessionTime(0)
                      setExerciseStartTime(0)
                      exerciseTimeRef.current = 0
                      setCompletedExercises([])
                    }}
                    sx={{
                      borderColor: '#e74c3c',
                      borderWidth: 1.5,
                      color: '#e74c3c',
                      borderRadius: 2,
                      py: 1.5,
                      px: 2.5,
                      fontSize: '14px',
                      fontWeight: 700,
                      textTransform: 'none',
                      minWidth: 110,
                      '&:hover': {
                        borderColor: '#e74c3c',
                        borderWidth: 1.5,
                        bgcolor: 'rgba(231, 76, 60, 0.08)'
                      }
                    }}
                  >
                    Kết thúc
                  </Button>
                </Stack>
              </Stack>
            </Box>
          </Box>
        ) : (
          <Box sx={{ minHeight: '100vh', bgcolor: '#000000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 3 }}>
            <Typography variant="h4" sx={{ color: 'white', mb: 2, textAlign: 'center' }}>
              Không tìm thấy bài tập
            </Typography>
            <Typography variant="body1" sx={{ color: '#9ca3af', mb: 3, textAlign: 'center' }}>
              Vui lòng kiểm tra lại thông tin bài tập
            </Typography>
            <Button
              variant="contained"
              onClick={() => setShowSession(false)}
              sx={{
                bgcolor: '#2ECC71',
                color: 'white',
                borderRadius: 3,
                py: 1.5,
                px: 3,
                fontSize: '1rem',
                fontWeight: 600,
                textTransform: 'none',
                '&:hover': {
                  bgcolor: '#27ae60'
                }
              }}
            >
              Quay lại
            </Button>
          </Box>
        )}
      </Dialog>

      {/* Summary Modal */}
      <Dialog
        open={showSummary}
        onClose={() => setShowSummary(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ 
          sx: { 
            borderRadius: 3,
            background: 'linear-gradient(135deg, #0A0A0A 0%, #1B1B1B 100%)',
            color: '#F9F9F9'
          } 
        }}
      >
        <DialogTitle sx={{ 
          textAlign: 'center', 
          pb: 1,
          color: '#F9F9F9',
          fontFamily: 'Poppins, Inter, sans-serif',
          fontWeight: 700
        }}>
          Hoàn thành bài tập
        </DialogTitle>
        
        <DialogContent>
          <Stack spacing={3}>
            {congratulationMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <Box
                  sx={{
                    borderRadius: 3,
                    p: 3,
                    background: 'linear-gradient(135deg, rgba(14,165,233,0.25) 0%, rgba(99,102,241,0.35) 100%)',
                    border: '1px solid rgba(125,211,252,0.4)',
                    boxShadow: '0 12px 30px rgba(14,165,233,0.25)',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <IconButton
                    onClick={() => speakCongratulation(congratulationMessage)}
                    sx={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      bgcolor: 'rgba(255,255,255,0.15)',
                      color: '#00FFB2',
                      width: 36,
                      height: 36,
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' }
                    }}
                  >
                    <VolumeUp sx={{ fontSize: 18 }} />
                  </IconButton>
                  <Typography sx={{ fontSize: 28, mb: 1 }}>🎉</Typography>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                      lineHeight: 1.5,
                      fontFamily: 'Poppins, Inter, sans-serif'
                    }}
                  >
                    {congratulationMessage}
                  </Typography>
                </Box>
              </motion.div>
            )}
            {/* Summary Stats */}
            <Paper 
              variant="outlined" 
              sx={{ 
                p: 3, 
                borderRadius: 3,
                background: 'rgba(255, 255, 255, 0.05)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(0, 255, 178, 0.2)'
              }}
            >
              <Typography 
                variant="subtitle2" 
                sx={{ 
                  mb: 2, 
                  color: '#00FFB2',
                  fontWeight: 700,
                  fontFamily: 'Poppins, Inter, sans-serif'
                }}
              >
                📊 Tóm tắt
              </Typography>
              
          <Stack spacing={2}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <AccessTime sx={{ fontSize: 20, color: '#00FFB2' }} />
                    <Typography variant="body2" sx={{ color: '#F9F9F9' }}>Thời gian:</Typography>
                </Stack>
                  <Typography variant="body2" fontWeight={700} sx={{ color: '#00FFB2', fontSize: '16px' }}>
                    {formatTime(sessionTime)}
                  </Typography>
                </Stack>
                
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <CheckCircle sx={{ fontSize: 20, color: '#00FFB2' }} />
                    <Typography variant="body2" sx={{ color: '#F9F9F9' }}>Bài hoàn thành:</Typography>
                  </Stack>
                  <Typography variant="body2" fontWeight={700} sx={{ color: '#00FFB2', fontSize: '16px' }}>
                    {completedExercises.length}/{(selectedWorkout as any)?.exercises?.length || 0}
                  </Typography>
                </Stack>
                
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <LocalFireDepartment sx={{ fontSize: 20, color: '#FF6B3E' }} />
                    <Typography variant="body2" sx={{ color: '#F9F9F9' }}>Calo đốt cháy:</Typography>
                  </Stack>
                  <Typography variant="body2" fontWeight={700} sx={{ color: '#FF6B3E', fontSize: '16px' }}>
                    {(selectedWorkout as any)?.calories} cal
                  </Typography>
                </Stack>
                </Stack>
            </Paper>
            
            {/* Notes Input */}
            <TextField
              label="Ghi chú"
              placeholder="Thêm ghi chú về buổi tập của bạn..."
              multiline
              rows={3}
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: 2,
                  '& fieldset': {
                    borderColor: 'rgba(0, 255, 178, 0.2)'
                  },
                  '&:hover fieldset': {
                    borderColor: 'rgba(0, 255, 178, 0.4)'
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#00FFB2'
                  }
                },
                '& .MuiInputBase-input': {
                  color: '#F9F9F9',
                  fontFamily: 'Inter, sans-serif'
                },
                '& .MuiInputLabel-root': {
                  color: '#7EA8A0'
                },
                '& .MuiInputLabel-root.Mui-focused': {
                  color: '#00FFB2'
                }
              }}
            />
          </Stack>
        </DialogContent>
        
        <DialogActions sx={{ p: 3, gap: 1.5 }}>
          <Button 
            onClick={() => setShowSummary(false)}
            sx={{
              color: '#7EA8A0',
              fontFamily: 'Inter, sans-serif',
              fontWeight: 600,
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.05)'
              }
            }}
          >
            Đóng
          </Button>
          <Button
            variant="contained"
            startIcon={<CheckCircle />}
            sx={{
              background: 'linear-gradient(135deg, #00FFB2, #00DFA2)',
              color: 'white',
              fontFamily: 'Inter, sans-serif',
              fontWeight: 700,
              px: 3,
              boxShadow: '0 4px 20px rgba(0, 255, 178, 0.3)',
              '&:hover': {
                background: 'linear-gradient(135deg, #00E66B, #00C88A)',
                boxShadow: '0 6px 25px rgba(0, 255, 178, 0.4)'
              }
            }}
            onClick={async () => {
              try {
                if (!selectedWorkout) return
                // Luôn lưu lịch sử buổi tập (kể cả với workouts gắn thử thách)
                await addSession({
                  workoutType: (selectedWorkout as any).category || 'Unknown',
                  exercises: ((selectedWorkout as any).exercises || []).map((ex: any) => ({
                    name: ex.name || 'Unknown Exercise',
                    sets: ex.sets || 0,
                    reps: ex.reps || 0,
                    weight: ex.weight || 0,
                    duration: ex.duration || 0,
                  })),
                  totalDuration: sessionTime,
                  calories: (selectedWorkout as any).calories || 0,
                  notes: sessionNotes,
                  date: new Date(),
                })
                // Write to unified activity logs for reports
                await addActivityLog({
                  type: 'workout',
                  title: (selectedWorkout as any).title || 'Workout',
                  date: new Date(),
                  // Lưu duration theo PHÚT để đồng bộ với Reports & thống kê khác
                  duration: Math.round(sessionTime / 60),
                  distance: 0,
                  calories: (selectedWorkout as any).calories || 0,
                  notes: sessionNotes
                })
                // Auto-update joined challenges progress based on duration/calories
                try {
                  const sw: any = selectedWorkout as any

                  console.log('🎯 [Workout Complete] Checking challenge progress update:', {
                    isChallenge: sw?.isChallenge,
                    challengeId: sw?.challengeId,
                    workoutTitle: sw?.title,
                    sessionTime,
                    calories: sw?.calories
                  })

                  // If current session is a challenge workout, update that challenge directly
                  if (sw?.isChallenge && sw?.challengeId) {
                    console.log('✅ [Workout Complete] Workout has challenge badge, updating progress...')
                    const ch = Array.isArray(challenges) ? challenges.find((c: any) => c.id === sw.challengeId) : undefined
                    const uc = Array.isArray(userChallenges) ? userChallenges.find(uu => uu.challengeId === sw.challengeId && (uu.status === 'active' || (uu.progress ?? 0) < 100)) : undefined
                    
                    console.log('🔍 [Workout Complete] Challenge lookup:', {
                      challengeFound: !!ch,
                      challengeTitle: ch?.title,
                      challengeId: ch?.id,
                      userChallengeFound: !!uc,
                      userChallengeId: uc?.id,
                      userChallengeFormat: uc?.id ? (uc.id.includes(':') ? 'correct' : 'incorrect') : 'missing',
                      currentProgress: uc?.progress,
                      currentValue: uc?.currentValue,
                      challengeTarget: ch?.targetValue,
                      challengeUnit: ch?.targetUnit
                    })
                    
                    if (ch && uc && uc.id) {
                      // Validate userChallengeId format: should be ${userId}:${challengeId}
                      if (!uc.id.includes(':')) {
                        console.error('❌ [Challenge Progress] Invalid userChallengeId format:', uc.id, '- Expected format: userId:challengeId')
                        // Try to construct correct ID
                        const correctId = user?.uid ? `${user.uid}:${ch.id}` : uc.id
                        console.log('🔧 [Challenge Progress] Attempting to use corrected ID:', correctId)
                        // Update uc.id temporarily for this update
                        uc.id = correctId
                      }
                      let increment = 0
                      let newCurrent = uc.currentValue || 0
                      const unit = String(ch.targetUnit || '').toLowerCase()
                      const mode = String((ch as any).progressMode || '').toLowerCase()
                      const isMinuteBased = mode === 'minutes' || unit.includes('phút') || unit.includes('minute') || unit.includes('min')
                      const isSecondBased = mode === 'seconds' || unit === 's' || unit.includes('sec')
                      const isCalBased = mode === 'calories' || unit.includes('cal') || unit.includes('kcal')
                      const isCountBased = mode === 'count' || unit.includes('bài') || unit.includes('buổi')
                      const isDistanceBased = mode === 'distance' || unit.includes('km') || unit.includes('kilometer') || unit === 'm'
                      const isDayBased = mode === 'days' || (!isMinuteBased && !isCalBased && !isCountBased && !isDistanceBased && typeof ch.duration === 'number' && ch.duration > 1)

                      if (isMinuteBased) { increment = Math.max(0, Math.min(sessionTime / 60, ch.targetValue || sessionTime / 60)); newCurrent += increment }
                      else if (isSecondBased) { increment = Math.max(0, Math.min(sessionTime, ch.targetValue || sessionTime)); newCurrent += increment }
                      else if (isCalBased) { const cal = (sw?.calories || 0); increment = Math.max(0, Math.min(cal, ch.targetValue || cal)); newCurrent += increment }
                      else if (isCountBased) { increment = 1; newCurrent += increment }
                      else if (isDistanceBased) { const dist = sw?.distance || 1; increment = Math.max(0, Math.min(dist, ch.targetValue || dist)); newCurrent += increment }
                      else if (isDayBased) { increment = 1; newCurrent = Math.min((uc.currentValue || 0) + 1, ch.duration || 1) }
                      else { increment = 1; newCurrent += increment }

                      const denominator = isDayBased ? (ch.duration || 1) : (ch.targetValue || 1)
                      const progressPct = Math.min(100, (newCurrent / denominator) * 100)
                      const maybePoints = progressPct >= 100 ? ((ch as any).rewardPoints ?? 100) : undefined
                      console.log('📊 [Challenge Progress] Direct update:', { 
                        challengeId: ch.id, 
                        challengeTitle: ch.title,
                        userChallengeId: uc.id, 
                        increment, 
                        newCurrent, 
                        progressPct,
                        targetValue: ch.targetValue,
                        targetUnit: ch.targetUnit,
                        mode: mode || 'auto-detect'
                      })
                      try { 
                        console.log('🔄 [Challenge Progress] Calling updateProgress with:', {
                          userChallengeId: uc.id,
                          progress: progressPct,
                          currentValue: newCurrent,
                          points: maybePoints
                        })
                        await updateProgress(uc.id, progressPct, newCurrent, maybePoints)
                        console.log('✅ [Challenge Progress] Direct update OK - Progress:', progressPct + '%', 'CurrentValue:', newCurrent, 'Target:', ch.targetValue)
                      } catch (e) { 
                        console.error('❌ [Challenge Progress] Direct update failed:', e)
                        console.error('❌ [Challenge Progress] Error details:', {
                          userChallengeId: uc.id,
                          challengeId: ch.id,
                          error: e instanceof Error ? e.message : String(e)
                        })
                      }
                      // Note: We don't call addCompletedUserWorkout here to avoid creating duplicate workout entries
                      // Progress is already updated via updateProgress above
                      console.log('✅ [Challenge Progress] Progress updated, skipping workout history creation to avoid duplicates')
                    } else {
                      console.warn('⚠️ [Challenge Progress] Challenge or userChallenge not found:', {
                        challengeFound: !!ch,
                        userChallengeFound: !!uc,
                        userChallengeHasId: !!uc?.id
                      })
                    }
                  } else {
                    console.log('ℹ️ [Workout Complete] Workout does not have challenge badge (isChallenge:', sw?.isChallenge, ', challengeId:', sw?.challengeId, ')')
                  }

                  // Also try updating by scanning all active challenges (fallback)
                  // This handles cases where challenge is filtered out (e.g., cardio challenges)
                  const activeChallenges = Array.isArray(challenges) ? challenges.filter(c => c.isActive) : []
                  console.log('🔄 [Challenge Progress] Scanning all active challenges:', activeChallenges.length, 'challenges')
                  for (const ch of activeChallenges) {
                    // Skip if workout has a specific challenge badge and it's not this challenge
                    if (sw?.isChallenge && sw?.challengeId && sw.challengeId !== ch.id) {
                      console.log(`⏭️ [Challenge Progress] Skipping challenge "${ch.title}" (${ch.id}) - workout has different challenge badge`)
                      continue
                    }
                    const uc = Array.isArray(userChallenges) ? userChallenges.find(uu => uu.challengeId === ch.id && (uu.status === 'active' || (uu.progress ?? 0) < 100)) : undefined
                    if (!uc || !uc.id) {
                      console.log(`⏭️ [Challenge Progress] Skipping challenge "${ch.title}" (${ch.id}) - no active userChallenge found`)
                      continue
                    }
                    
                    // Check if challenge matches workout category/type
                    const challengeType = String(ch.type || '').toLowerCase()
                    const workoutCategory = String((selectedWorkout as any)?.category || '').toLowerCase()
                    const isCardioChallenge = challengeType === 'cardio' || challengeType === 'workout'
                    const isCardioWorkout = workoutCategory === 'cardio' || workoutCategory.includes('cardio')
                    
                    // For cardio challenges, check if workout is cardio
                    if (isCardioChallenge && !isCardioWorkout) {
                      console.log(`⏭️ [Challenge Progress] Skipping cardio challenge "${ch.title}" - workout is not cardio (${workoutCategory})`)
                      continue
                    }
                    
                    console.log(`✅ [Challenge Progress] Processing challenge: "${ch.title}" (${ch.id}, type: ${ch.type})`)
                    let increment = 0
                    let newCurrent = uc.currentValue || 0
                    const unit = (ch.targetUnit || '').toLowerCase()
                    const mode = String((ch as any).progressMode || '').toLowerCase()
                    const isMinuteBased = mode === 'minutes' || unit.includes('phút') || unit.includes('minute') || unit.includes('min')
                    const isCalBased = mode === 'calories' || unit.includes('cal') || unit.includes('kcal')
                    const isCountBased = mode === 'count' || unit.includes('bài') || unit.includes('buổi')
                    const isDistanceBased = mode === 'distance' || unit.includes('km') || unit.includes('kilometer') || unit === 'm'
                    const isDayBased = mode === 'days' || (!isMinuteBased && !isCalBased && !isCountBased && !isDistanceBased && typeof ch.duration === 'number' && ch.duration > 1)

                    if (isMinuteBased) {
                      increment = Math.max(0, Math.min(sessionTime / 60, ch.targetValue || sessionTime / 60))
                      newCurrent = newCurrent + increment
                    } else if (isCalBased) {
                      increment = Math.max(0, Math.min(((selectedWorkout as any).calories || 0), ch.targetValue || ((selectedWorkout as any).calories || 0)))
                      newCurrent = newCurrent + increment
                    } else if (isCountBased) {
                      increment = 1
                      newCurrent = newCurrent + increment
                    } else if (isDistanceBased) {
                      // If we have distance data in selected workout in the future, use it; for now count as 1 unit
                      const distance = (selectedWorkout as any)?.distance || 1
                      increment = Math.max(0, Math.min(distance, ch.targetValue || distance))
                      newCurrent = newCurrent + increment
                    } else if (isDayBased) {
                      // Each day done contributes 1 day toward duration
                      increment = 1
                      newCurrent = Math.min((uc.currentValue || 0) + 1, ch.duration || 1)
                    } else {
                      // Fallback: for cardio challenges, use minutes
                      if (isCardioChallenge && sessionTime > 0) {
                        increment = Math.max(0, Math.min(sessionTime / 60, ch.targetValue || sessionTime / 60))
                        newCurrent = newCurrent + increment
                      } else {
                      increment = 1
                      newCurrent = newCurrent + increment
                      }
                    }

                    if (increment <= 0) {
                      console.log(`⏭️ [Challenge Progress] Skipping challenge "${ch.title}" - increment is 0`)
                      continue
                    }

                    const denominator = isDayBased ? (ch.duration || 1) : (ch.targetValue || 1)
                    const progressPct = Math.min(100, (newCurrent / denominator) * 100)
                    const maybePoints = progressPct >= 100 ? ((ch as any).rewardPoints ?? 100) : undefined
                    console.log('📊 [Challenge Progress] Fallback update:', { 
                      challengeId: ch.id, 
                      challengeTitle: ch.title,
                      challengeType: ch.type,
                      userChallengeId: uc.id, 
                      increment, 
                      newCurrent, 
                      progressPct,
                      targetValue: ch.targetValue,
                      targetUnit: ch.targetUnit,
                      mode: mode || 'auto-detect',
                      sessionTime,
                      workoutCategory: (selectedWorkout as any)?.category
                    })
                    // Validate userChallengeId format
                    let validUserChallengeId = uc.id
                    if (!uc.id.includes(':')) {
                      console.warn('⚠️ [Challenge Progress] Invalid userChallengeId format:', uc.id, '- Attempting to correct')
                      validUserChallengeId = user?.uid ? `${user.uid}:${ch.id}` : uc.id
                      console.log('🔧 [Challenge Progress] Using corrected ID:', validUserChallengeId)
                    }
                    
                    try {
                      console.log('🔄 [Challenge Progress] Calling updateProgress (fallback) with:', {
                        userChallengeId: validUserChallengeId,
                          progress: progressPct,
                        currentValue: newCurrent,
                        points: maybePoints
                        })
                      await updateProgress(validUserChallengeId, progressPct, newCurrent, maybePoints)
                      console.log('✅ [Challenge Progress] Fallback update OK - Progress:', progressPct + '%', 'CurrentValue:', newCurrent, 'Target:', ch.targetValue)
                      } catch (err) {
                      console.error('❌ [Challenge Progress] Fallback update failed:', err)
                      console.error('❌ [Challenge Progress] Error details:', {
                        userChallengeId: validUserChallengeId,
                        challengeId: ch.id,
                        error: err instanceof Error ? err.message : String(err)
                      })
                    }

                    // Note: We don't call addCompletedUserWorkout here to avoid creating duplicate workout entries
                    // Progress is already updated via updateProgress above
                    console.log('✅ [Challenge Progress] Progress updated via fallback scan, skipping workout history creation')
                  }
                  // Removed all addCompletedUserWorkout calls to prevent creating duplicate workout entries
                  // Progress is already handled by updateProgress calls above
                } catch (err) {
                  console.error('Error updating challenge progress & history', err)
                }
                // Cập nhật XP khi hoàn thành bài tập
                // Sử dụng username từ useUserData để đảm bảo XP được lưu đúng document
                if (user?.uid) {
                  try {
                    const { xpService } = await import('../../services/xpService')
                    // Ưu tiên username (document ID), fallback về uid
                    const userId = username || user.uid
                    const sw: any = selectedWorkout as any
                    const difficulty = sw?.difficulty || undefined
                    const result = await xpService.handleWorkoutCompletion(userId, difficulty)
                    console.log(`✅ Đã cộng ${result.xpEarned} XP cho bài tập (Tổng: ${result.totalXP} XP, User: ${userId})`)
                  } catch (xpError) {
                    console.error('Error updating XP for workout:', xpError)
                  }
                  
                  // Cập nhật tiến độ kế hoạch liên quan đến tập luyện
                  try {
                    await updateAllUserPlansProgress(user.uid)
                  } catch (planError) {
                    console.error('Error updating plan progress:', planError)
                  }
                }
                setShowSummary(false)
              } catch (e) {
                console.error('Failed to save workout session', e)
              }
            }}
          >
            Lưu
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
            border: '1px solid rgba(0, 255, 178, 0.2)',
            color: '#F0F5F5',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
          } 
        }}
      >
        <DialogTitle sx={{ 
          fontFamily: 'Poppins, Inter, sans-serif',
          fontWeight: 700,
          color: '#F0F5F5',
          background: 'linear-gradient(135deg, #F0F5F5, #00FFB2)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          📜 Lịch sử tập luyện
        </DialogTitle>
        
        <DialogContent>
          {workoutSessions.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <History sx={{ fontSize: 64, color: '#7DAAA0', mb: 2, opacity: 0.5 }} />
              <Typography sx={{ color: '#7DAAA0' }}>Chưa có lịch sử tập luyện</Typography>
              <Typography variant="caption" sx={{ color: '#7DAAA0', display: 'block', mt: 1 }}>
                Hoàn thành các bài tập để xem lịch sử tại đây
              </Typography>
            </Box>
          ) : (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {workoutSessions
                .sort((a: any, b: any) => {
                  const dateA = a.date?.toDate ? a.date.toDate() : (a.date ? new Date(a.date) : new Date(0))
                  const dateB = b.date?.toDate ? b.date.toDate() : (b.date ? new Date(b.date) : new Date(0))
                  return dateB.getTime() - dateA.getTime()
                })
                .map((session: any, index: number) => {
                  const date = session.date?.toDate ? session.date.toDate() : (session.date ? new Date(session.date) : new Date())
                  const durationMinutes = session.durationSec ? Math.floor(session.durationSec / 60) : 0
                  const calories = session.calories || 0
                  
                  return (
                    <Paper
                      key={session.id || index}
                      sx={{
                        p: 2,
                        background: 'rgba(42, 42, 42, 0.4)',
                        backdropFilter: 'blur(30px)',
                        border: '1px solid rgba(0, 255, 178, 0.2)',
                        borderRadius: '16px',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          border: '1px solid rgba(0, 255, 178, 0.4)',
                          transform: 'translateY(-2px)',
                          boxShadow: '0 8px 25px rgba(0, 255, 178, 0.2)'
                        }
                      }}
                      onClick={() => {
                        // Tìm workout tương ứng (nếu có) để mở lại chi tiết
                        const workout = workouts.find((w: any) => w.id === session.workoutId || w.title === session.title)
                        if (workout) {
                          setSelectedWorkout(workout)
                          setShowDetail(true)
                        }
                        setShowHistory(false)
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Box sx={{ flex: 1 }}>
                          <Typography sx={{ color: '#F0F5F5', fontWeight: 600, mb: 0.5 }}>
                            {session.title || 'Bài tập'}
                          </Typography>
                          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                            {durationMinutes > 0 && (
                              <Typography variant="caption" sx={{ color: '#7DAAA0', display: 'flex', alignItems: 'center' }}>
                                <Timer sx={{ fontSize: 14, mr: 0.5 }} />
                                {durationMinutes} phút
                              </Typography>
                            )}
                            {calories > 0 && (
                              <Typography variant="caption" sx={{ color: '#7DAAA0', display: 'flex', alignItems: 'center' }}>
                                <LocalFireDepartment sx={{ fontSize: 14, mr: 0.5 }} />
                                {calories} cal
                              </Typography>
                            )}
                            <Typography variant="caption" sx={{ color: '#7DAAA0' }}>
                              {date.toLocaleDateString('vi-VN', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </Typography>
                          </Stack>
                        </Box>
                        <CheckCircle sx={{ color: '#00FFB2', fontSize: 24 }} />
                      </Stack>
                    </Paper>
                  )
                })}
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
            border: '1px solid rgba(0, 255, 178, 0.2)',
            color: '#F0F5F5',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
          } 
        }}
      >
        <DialogTitle sx={{ 
          fontFamily: 'Poppins, Inter, sans-serif',
          fontWeight: 700,
          color: '#F0F5F5',
          background: 'linear-gradient(135deg, #F0F5F5, #00FFB2)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          ❤️ Bài tập yêu thích
        </DialogTitle>
        
        <DialogContent>
          {favoriteWorkoutIds.size === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <FavoriteBorder sx={{ fontSize: 64, color: '#7DAAA0', mb: 2, opacity: 0.5 }} />
              <Typography sx={{ color: '#7DAAA0' }}>Chưa có bài tập yêu thích nào</Typography>
              <Typography variant="caption" sx={{ color: '#7DAAA0', display: 'block', mt: 1 }}>
                Nhấn vào icon ❤️ trên các bài tập để thêm vào yêu thích
              </Typography>
            </Box>
          ) : (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {workouts
                .filter((workout: any) => {
                  const workoutId = workout?.id
                  return workoutId !== undefined && workoutId !== null 
                    && favoriteWorkoutIds.has(String(workoutId))
                })
                .map((workout: any, index: number) => {
                  const thumbnail = workout.thumbnail || workout.imageUrl || ''
                  const duration = workout.duration || 'N/A'
                  const difficulty = workout.difficulty || 'N/A'
                  
                  return (
                    <Paper
                      key={workout.id || index}
                      onClick={() => {
                        setShowFavorites(false)
                        setSelectedWorkout(workout)
                        setShowDetail(true)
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
                            alt={workout.title}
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
                            {workout.title || 'Bài tập'}
                          </Typography>
                          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                            {duration !== 'N/A' && (
                              <Typography variant="caption" sx={{ color: '#7DAAA0', display: 'flex', alignItems: 'center' }}>
                                <Timer sx={{ fontSize: 14, mr: 0.5 }} />
                                {duration}
                              </Typography>
                            )}
                            {difficulty !== 'N/A' && (
                              <Chip 
                                label={translateDifficulty(difficulty)} 
                                size="small" 
                                sx={{ 
                                  height: 20,
                                  fontSize: '0.7rem',
                                  background: 'rgba(0, 255, 178, 0.2)',
                                  color: '#00FFB2',
                                  border: '1px solid rgba(0, 255, 178, 0.3)'
                                }} 
                              />
                            )}
                            <IconButton
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleToggleFavorite(workout.id)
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
