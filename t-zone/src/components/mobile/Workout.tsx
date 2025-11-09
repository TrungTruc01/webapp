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
  Star,
  AccessTime,
  FitnessCenter,
  LocalFireDepartment,
  CheckCircle,
  Add,
  Share,
  FilterList
} from '@mui/icons-material'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useWorkoutSessions, useAuth, useExercises, useActivityLogs, useUserChallenges, useChallenges, useUserWorkouts } from '../../hooks/useFirebase'
import firebaseService from '../../services/firebaseService'
import { useUserData } from '../../services/userData'
import { updateAllUserPlansProgress } from '../../services/planProgressService'
 

// Using data from Firebase via useExercises()

export function Workout() {
  const { user, isAuthenticated } = useAuth()
  const { username } = useUserData() // Lấy username để lưu XP đúng document
  const { addSession } = useWorkoutSessions()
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
  const [restTime, setRestTime] = useState(0)
  const [showRestTimer, setShowRestTimer] = useState(false)
  const [completedExercises, setCompletedExercises] = useState<any[]>([])
  const [sessionNotes, setSessionNotes] = useState('')
  
  // Filter dropdown states
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
  const [showDifficultyDropdown, setShowDifficultyDropdown] = useState(false)
  const [showDurationDropdown, setShowDurationDropdown] = useState(false)

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Merge per-user workouts (from user_workouts) and joined challenges (from user_challenges) with regular workouts
  useEffect(() => {
    console.log('🔄 Workout useEffect - Items:', items?.length, 'UserWorkouts:', userWorkoutItems?.length, 'Challenges:', challenges?.length, 'UserChallenges:', userChallenges?.length)
    
    // Initialize with items if available
    const regularWorkouts = Array.isArray(items) ? items : []
    // Bring in persisted user_workouts linked to challenges (server-side)
    const fromUserWorkouts = (Array.isArray(userWorkoutItems) ? userWorkoutItems : []).map((uw: any) => {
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

    // Build workouts from joined challenges (user_challenges)
    // Build strictly from user_challenge_state (userChallenges). Merge meta from firebaseChallenges when available.
    let joinedFromChallenges: any[] = []
    try {
      if (Array.isArray(userChallenges) && userChallenges.length > 0) {
        const metaById: Record<string, any> = {}
        if (Array.isArray(challenges)) {
          for (const ch of challenges) metaById[ch.id] = ch
        }
        joinedFromChallenges = userChallenges
          .filter((uc) => {
            const meta = metaById[uc.challengeId] || {}
            const t = String(meta.type || '').toLowerCase()
            const unit = String(meta.targetUnit || '').toLowerCase()
            const mode = String((meta as any).progressMode || '').toLowerCase()
            // Hide running/cardio challenges from Workout screen; they belong to Running UI
            const isRunningType = t === 'running' || t === 'cardio' || mode === 'distance' || unit.includes('km') || unit === 'm'
            return !isRunningType
          })
          .map((uc) => {
          const meta = metaById[uc.challengeId] || {}
          const t = String(meta.type || '').toLowerCase()
          const title = meta.title || `Thử thách ${uc.challengeId}`
          const duration = meta.duration || 30
          return {
            id: `challenge-${uc.id || uc.challengeId}`,
            title,
            description: meta.description || `Thử thách: ${meta.targetValue || ''} ${meta.targetUnit || ''}`,
            category: (t === 'running' || t === 'cardio') ? 'Cardio' : 'Strength',
            difficulty: meta.difficulty === 'easy' ? 'Cơ bản' : meta.difficulty === 'medium' ? 'Trung bình' : 'Nâng cao',
            duration,
            calories: Math.round((meta as any).targetValue ? Number((meta as any).targetValue) * 0.1 : 30),
            rating: 4.5,
            isChallenge: true,
            challengeId: uc.challengeId,
            challengeProgress: uc.progress || 0,
            challengeTarget: meta.targetValue,
            challengeUnit: meta.targetUnit,
            exercises: [
              { name: title, sets: 3, reps: 10, rest: 30, duration }
            ]
          }
        })
      }
    } catch {}

    // Combined list: user_workouts (completed history cards) + joined challenges (active) + regular workouts
    const combined = [...fromUserWorkouts, ...joinedFromChallenges, ...regularWorkouts]
    // De-duplicate: prefer user_workouts over joined challenges for the same challengeId
    const seen = new Set<string>()
    const dedup: any[] = []
    for (const w of combined) {
      const key = w?.isChallenge && w?.challengeId
        ? `ch:${w.challengeId}`
        : (w?.id ? `id:${w.id}` : `t:${String(w?.title||'')}|c:${String(w?.category||'')}|d:${String(w?.duration||'')}`)
      if (seen.has(key)) continue
      seen.add(key)
      dedup.push(w)
    }
    console.log(`📊 Total workouts (deduped): ${dedup.length} (src: ${fromUserWorkouts.length} user-linked, ${joinedFromChallenges.length} joined, ${regularWorkouts.length} regular)`)
    setWorkouts(dedup)
    setFilteredWorkouts(dedup)
  }, [items, userWorkoutItems, challenges, userChallenges])

  // Auto-select first workout for a smoother start (only once)
  useEffect(() => {
    if (!selectedWorkout && workouts && workouts.length > 0) {
      const first: any = { ...workouts[0] }
      if (!Array.isArray(first.exercises) || first.exercises.length === 0) {
        first.exercises = [
          { name: 'Khởi động toàn thân', sets: 1, reps: 20, rest: 20 },
          { name: 'Squat', sets: 3, reps: 12, rest: 30 },
          { name: 'Chống đẩy', sets: 3, reps: 10, rest: 30 }
        ]
      }
      setSelectedWorkout(first)
    }
  }, [workouts, selectedWorkout])

  // Handle starting workout session
  const handleStartWorkout = async () => {
    if (!isAuthenticated || !user) {
      alert('Vui lòng đăng nhập để bắt đầu tập luyện!')
      return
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

    if (!Array.isArray(workout.exercises) || workout.exercises.length === 0) {
      // Generate a minimal default routine so session can run
      workout = {
        ...workout,
        exercises: [
          { name: 'Khởi động', sets: 1, reps: 20, rest: 20 },
          { name: 'Bài chính', sets: 3, reps: 12, rest: 30 },
          { name: 'Hạ nhiệt', sets: 1, reps: 15, rest: 0 }
        ]
      }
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
      filtered = filtered.filter(workout => workout.category === categoryFilter)
    }
    
    if (difficultyFilter !== 'all') {
      filtered = filtered.filter(workout => workout.difficulty === difficultyFilter)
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

  // Handle workout selection
  const handleSelectWorkout = (workout: any) => {
    setSelectedWorkout(workout)
    setShowDetail(true)
  }

  // Handle play/pause
  const handlePlayPause = () => {
    setIsPlaying(!isPlaying)
  }

  // Handle next exercise
  const handleNextExercise = () => {
    if (selectedWorkout && (selectedWorkout as any)?.exercises && currentExercise < (selectedWorkout as any).exercises.length - 1) {
      setCurrentExercise(prev => prev + 1)
      setRestTime((selectedWorkout as any)?.exercises?.[currentExercise + 1]?.rest || 0)
      setShowRestTimer(true)
    } else {
      // Workout completed
      setIsPlaying(false) // stop timer
      setShowSummary(true)
      setShowSession(false)
    }
  }

  // Handle previous exercise
  const handlePrevExercise = () => {
    if (currentExercise > 0) {
      setCurrentExercise(prev => prev - 1)
    }
  }

  // Handle complete exercise
  const handleCompleteExercise = () => {
    setCompletedExercises(prev => [...prev, currentExercise])
    handleNextExercise()
  }

  // Handle favorite toggle
  const handleToggleFavorite = (id: number) => {
    setWorkouts(prev => prev.map(workout => 
      workout.id === id ? { ...workout, isFavorite: !workout.isFavorite } : workout
    ))
  }

  // Mock session timer
  useEffect(() => {
    if (isPlaying) {
      const interval = setInterval(() => {
        setSessionTime(prev => prev + 1)
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [isPlaying])

  // Mock rest timer
  useEffect(() => {
    if (showRestTimer && restTime > 0) {
      const interval = setInterval(() => {
        setRestTime(prev => {
          if (prev <= 1) {
            setShowRestTimer(false)
            return 0
          }
          return prev - 1
        })
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [showRestTimer, restTime])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getCurrentExercise = () => {
    console.log('getCurrentExercise called:', { selectedWorkout, currentExercise })
    if (!selectedWorkout || !(selectedWorkout as any)?.exercises) {
      console.log('No selectedWorkout or exercises found')
      return null
    }
    const exercise = (selectedWorkout as any).exercises[currentExercise]
    console.log('Current exercise:', exercise)
    return exercise
  }

  const getProgress = () => {
    if (!selectedWorkout) return 0
    return ((currentExercise + 1) / ((selectedWorkout as any)?.exercises?.length || 1)) * 100
  }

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
        <IconButton 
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
          <Add />
        </IconButton>
      </Stack>

      <Container maxWidth={false} sx={{ px: 2, py: 3, position: 'relative', zIndex: 1 }}>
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
              Chưa có bài tập nào
            </Typography>
            <Typography variant="body1" sx={{ mb: 3, color: '#7EA8A0', fontFamily: 'Inter, sans-serif' }}>
              Tạo bài tập đầu tiên của bạn
            </Typography>
            <Button 
              variant="contained" 
              sx={{ 
                background: 'linear-gradient(135deg, #00FFB2, #00DFA2)',
                color: 'white',
                borderRadius: '25px',
                py: 1.5,
                px: 3,
                fontFamily: 'Inter, sans-serif',
                fontWeight: 700,
                textTransform: 'none',
                boxShadow: '0 4px 20px rgba(0, 255, 178, 0.3)',
                '&:hover': { 
                  background: 'linear-gradient(135deg, #00E66B, #00C88A)',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 8px 30px rgba(0, 255, 178, 0.4)'
                }
              }} 
              startIcon={<Add />}
            >
              Tạo bài tập
            </Button>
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
                        onClick={(e) => {
                          e.stopPropagation()
                          handleToggleFavorite(workout.id)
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
                          <Star sx={{ fontSize: 16, color: '#F2C94C' }} />
                          <Typography variant="body2" sx={{ color: '#F9F9F9', fontWeight: 600 }}>
                            {workout.rating}
                          </Typography>
                        </Stack>
                      <Stack direction="row" alignItems="center" spacing={0.5}>
                          <AccessTime sx={{ fontSize: 16, color: '#EAEAEA' }} />
                          <Typography variant="body2" sx={{ color: '#EAEAEA', fontWeight: 500 }}>
                            {workout.duration}p
                          </Typography>
                        </Stack>
                        {workout.isChallenge && (
                          <Chip
                            label="Thử thách"
                            size="small"
                            sx={{
                              background: 'linear-gradient(135deg, rgba(242,201,76,0.85), rgba(224,166,75,0.85))',
                              color: '#111',
                              fontWeight: 700,
                              fontSize: '0.7rem',
                              height: 24,
                              borderRadius: '12px',
                              boxShadow: '0 2px 6px rgba(242, 201, 76, 0.25)',
                              border: '1px solid rgba(224, 166, 75, 0.35)'
                            }}
                          />
                        )}
                        <Chip
                          label={workout.difficulty}
                          size="small"
                          sx={{
                            background: workout.difficulty === 'Cơ bản' ? 'linear-gradient(135deg, #00FFB2, #00DFA2)' : 
                                      workout.difficulty === 'Trung bình' ? 'linear-gradient(135deg, rgba(242,201,76,0.85), rgba(224,166,75,0.85))' : 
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
                  <IconButton 
                    sx={{ 
                      bgcolor: 'rgba(0,0,0,0.5)', 
                      color: 'white',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }
                    }}
                  >
                    <Share />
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
                bgcolor: '#000000', 
                border: '1px solid rgba(255,255,255,0.1)', 
                borderRadius: 3, 
                mb: 3,
                p: 3
              }}>
                <Stack spacing={2}>
                  <Stack direction="row" alignItems="center" spacing={2} flexWrap="wrap" sx={{ gap: 1 }}>
                    {(selectedWorkout as any).isChallenge && (
                      <Chip 
                        label="Thử thách" 
                        sx={{ 
                          background: 'linear-gradient(135deg, rgba(242,201,76,0.85), rgba(224,166,75,0.85))',
                          color: '#111',
                          fontWeight: 700,
                          boxShadow: '0 2px 6px rgba(242, 201, 76, 0.25)',
                          border: '1px solid rgba(224, 166, 75, 0.35)'
                        }} 
                      />
                    )}
                    <Chip 
                      label={(selectedWorkout as any).difficulty} 
                      sx={{ 
                        bgcolor: (selectedWorkout as any).difficulty === 'Cơ bản' ? '#2ECC71' : 
                                (selectedWorkout as any).difficulty === 'Trung bình' ? '#f39c12' : '#e74c3c',
                        color: 'white',
                        fontWeight: 600
                      }} 
                    />
                    <Chip 
                      label={(selectedWorkout as any).category} 
                      sx={{ 
                        bgcolor: '#2ECC71', 
                        color: 'white',
                        fontWeight: 600
                      }} 
                    />
                  </Stack>
                  
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography variant="body2" sx={{ color: '#9ca3af' }}>Dụng cụ:</Typography>
                    <Typography variant="body2" sx={{ color: 'white' }}>Không cần dụng cụ</Typography>
                  </Stack>
                  
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography variant="body2" sx={{ color: '#9ca3af' }}>Mục tiêu:</Typography>
                    <Typography variant="body2" sx={{ color: 'white' }}>Giảm mỡ toàn thân</Typography>
                  </Stack>
                  
                  <Typography variant="body2" sx={{ color: '#d1d5db', lineHeight: 1.6 }}>
                    {(selectedWorkout as any).description}
                  </Typography>
                </Stack>
              </Card>

              {/* Exercise List */}
              <Typography variant="h6" fontWeight={700} sx={{ color: 'white', mb: 2 }}>
                Danh sách bài tập
              </Typography>
              
              <Stack spacing={2} sx={{ bgcolor: '#000000' }}>
                {((selectedWorkout as any)?.exercises || []).map((exercise: any, index: number) => (
                  <motion.div
                    key={String(exercise.id ?? `${exercise.name || 'exercise'}-${index}`)}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                  >
                    <Card sx={{ 
                      bgcolor: '#000000', 
                      border: '1px solid rgba(255,255,255,0.1)', 
                      borderRadius: 3,
                      p: 3,
                      cursor: 'pointer',
                      '&:hover': { 
                        bgcolor: '#000000',
                        transform: 'translateY(-2px)',
                        boxShadow: '0 8px 25px rgba(46, 204, 113, 0.1)'
                      },
                      transition: 'all 0.3s ease'
                    }}>
                      <Stack direction="row" alignItems="center" spacing={3}>
                        <Box
                          sx={{
                            width: 50,
                            height: 50,
                            borderRadius: '50%',
                            bgcolor: '#2ECC71',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          <Typography variant="h6" fontWeight={800} sx={{ color: 'white' }}>
                            {index + 1}
                          </Typography>
                        </Box>
                        
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="h6" fontWeight={600} sx={{ color: 'white', mb: 0.5 }}>
                            {exercise.name}
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#9ca3af', mb: 1 }}>
                            {exercise.sets} sets × {exercise.reps} reps
                          </Typography>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <AccessTime sx={{ fontSize: 16, color: '#2ECC71' }} />
                            <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                              Nghỉ {exercise.rest}s
                            </Typography>
                          </Stack>
                        </Box>
                        
                        <Box
                          sx={{
                            width: 60,
                            height: 60,
                            borderRadius: 2,
                            bgcolor: '#000000',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          <FitnessCenter sx={{ color: '#2ECC71', fontSize: 24 }} />
                        </Box>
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
                startIcon={<PlayArrow />}
                onClick={handleStartWorkout}
                sx={{
                  bgcolor: '#2ECC71',
                  color: 'white',
                  borderRadius: 3,
                  py: 2,
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  '&:hover': {
                    bgcolor: '#27ae60',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 25px rgba(46, 204, 113, 0.3)'
                  },
                  transition: 'all 0.3s ease'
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
        {getCurrentExercise() ? (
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
                {getCurrentExercise().name}
              </Typography>
              
              <IconButton 
                sx={{ 
                  bgcolor: 'rgba(255,255,255,0.1)', 
                  color: 'white',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                }}
              >
                <Share />
              </IconButton>
            </Stack>

            {/* Video Area - 60% of screen */}
            <Box sx={{ 
              position: 'relative', 
              height: '60vh', 
              overflow: 'hidden',
              bgcolor: '#000000'
            }}>
              {/* Video Placeholder */}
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
                </Stack>
              </Box>

              {/* Video Controls Overlay */}
              <Box sx={{ 
                position: 'absolute', 
                bottom: 16, 
                left: 16, 
                right: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <IconButton 
                  sx={{ 
                    bgcolor: 'rgba(0,0,0,0.7)', 
                    color: 'white',
                    '&:hover': { bgcolor: 'rgba(0,0,0,0.9)' }
                  }}
                >
                  <PlayArrow />
                </IconButton>
                
                <Stack direction="row" spacing={1}>
                  <IconButton 
                    sx={{ 
                      bgcolor: 'rgba(0,0,0,0.7)', 
                      color: 'white',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.9)' }
                    }}
                  >
                    <Typography variant="caption">🔊</Typography>
                  </IconButton>
                  <IconButton 
                    sx={{ 
                      bgcolor: 'rgba(0,0,0,0.7)', 
                      color: 'white',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.9)' }
                    }}
                  >
                    <Typography variant="caption">🔲</Typography>
                  </IconButton>
                </Stack>
              </Box>
            </Box>

            {/* Exercise Info Card */}
            <Card sx={{ 
              mx: 2, 
              mt: -3, 
              mb: 2,
              bgcolor: '#000000', 
              border: '1px solid rgba(255,255,255,0.1)', 
              borderRadius: 3,
              p: 3,
              position: 'relative',
              zIndex: 1
            }}>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Typography variant="h5" fontWeight={700} sx={{ color: 'white' }}>
                    {getCurrentExercise().name}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#9ca3af' }}>
                    {getCurrentExercise().sets} sets × {getCurrentExercise().reps} reps
                  </Typography>
                </Stack>
                
                {/* Timer Display */}
                <Box sx={{ textAlign: 'center', py: 2 }}>
                  <Typography variant="h2" fontWeight={800} sx={{ color: '#2ECC71', mb: 1 }}>
                    {formatTime(sessionTime)}
                  </Typography>
                  
                  {/* Progress Bar */}
                  <Box sx={{ width: '100%', bgcolor: '#000000', borderRadius: 2, height: 8, overflow: 'hidden' }}>
                    <Box 
                      sx={{ 
                        height: '100%', 
                        bgcolor: '#2ECC71',
                        borderRadius: 2,
                        width: `${(sessionTime / 60) * 100}%`, // Assuming 60 seconds per exercise
                        transition: 'width 0.3s ease'
                      }}
                    />
                  </Box>
                </Box>
              </Stack>
            </Card>

            {/* Workout Controls */}
            <Box sx={{ px: 2, mb: 2 }}>
              <Stack direction="row" alignItems="center" justifyContent="center" spacing={3}>
                <IconButton 
                  onClick={handlePrevExercise} 
                  disabled={currentExercise === 0}
                  sx={{ 
                    width: 60, 
                    height: 60, 
                    bgcolor: currentExercise === 0 ? '#000000' : '#2ECC71',
                    color: 'white',
                    '&:hover': { 
                      bgcolor: currentExercise === 0 ? '#000000' : '#27ae60',
                      transform: 'scale(1.05)'
                    },
                    '&:disabled': { bgcolor: '#000000', color: '#666' }
                  }}
                >
                  <SkipPrevious />
                </IconButton>
                
                <IconButton 
                  onClick={handlePlayPause}
                  sx={{ 
                    width: 80, 
                    height: 80, 
                    bgcolor: '#2ECC71',
                    color: 'white',
                    '&:hover': { 
                      bgcolor: '#27ae60',
                      transform: 'scale(1.1)'
                    },
                    boxShadow: '0 8px 25px rgba(46, 204, 113, 0.3)'
                  }}
                >
                  {isPlaying ? <Pause sx={{ fontSize: 32 }} /> : <PlayArrow sx={{ fontSize: 32 }} />}
                </IconButton>
                
                <IconButton 
                  onClick={handleNextExercise}
                  sx={{ 
                    width: 60, 
                    height: 60, 
                    bgcolor: '#2ECC71',
                    color: 'white',
                    '&:hover': { 
                      bgcolor: '#27ae60',
                      transform: 'scale(1.05)'
                    }
                  }}
                >
                  <SkipNext />
                </IconButton>
              </Stack>
            </Box>

            {/* Session Summary */}
            <Box sx={{ 
              px: 2, 
              pb: 2,
              bgcolor: '#000000',
              borderTop: '1px solid rgba(255,255,255,0.1)'
            }}>
              <Stack spacing={2}>
                {/* Overall Progress */}
                <Box>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                    <Typography variant="body2" sx={{ color: '#9ca3af' }}>
                      Bài {currentExercise + 1}/{(selectedWorkout as any)?.exercises?.length || 0}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#2ECC71', fontWeight: 600 }}>
                      {Math.round(getProgress())}%
                    </Typography>
                  </Stack>
                  <LinearProgress 
                    variant="determinate" 
                    value={getProgress()} 
                    sx={{ 
                      height: 6, 
                      borderRadius: 3,
                      bgcolor: '#000000',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: '#2ECC71',
                        borderRadius: 3
                      }
                    }} 
                  />
                </Box>

                {/* Action Buttons */}
                <Stack direction="row" spacing={2}>
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<CheckCircle />}
                    onClick={handleCompleteExercise}
                    sx={{
                      bgcolor: '#2ECC71',
                      color: 'white',
                      borderRadius: 3,
                      py: 1.5,
                      fontSize: '1rem',
                      fontWeight: 600,
                      textTransform: 'none',
                      '&:hover': {
                        bgcolor: '#27ae60',
                        transform: 'translateY(-2px)',
                        boxShadow: '0 8px 25px rgba(46, 204, 113, 0.3)'
                      },
                      transition: 'all 0.3s ease'
                    }}
                  >
                    Hoàn thành
                  </Button>
                  
                  <Button
                    variant="outlined"
                    onClick={() => setShowSession(false)}
                    sx={{
                      borderColor: '#e74c3c',
                      color: '#e74c3c',
                      borderRadius: 3,
                      py: 1.5,
                      fontSize: '1rem',
                      fontWeight: 600,
                      textTransform: 'none',
                      minWidth: 120,
                      '&:hover': {
                        borderColor: '#c0392b',
                        color: '#c0392b',
                        bgcolor: 'rgba(231, 76, 60, 0.1)'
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

      {/* Rest Timer */}
      <Dialog
        open={showRestTimer}
        onClose={() => setShowRestTimer(false)}
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogContent sx={{ textAlign: 'center', p: 4 }}>
          <Typography variant="h4" fontWeight={700} color="primary.main" sx={{ mb: 2 }}>
            {formatTime(restTime)}
          </Typography>
          <Typography variant="h6" sx={{ mb: 2 }}>Thời gian nghỉ</Typography>
          <Button 
            variant="outlined" 
            onClick={() => setShowRestTimer(false)}
            disabled={restTime > 0}
          >
            Bỏ qua
          </Button>
        </DialogContent>
      </Dialog>

      {/* Summary Modal */}
      <Dialog
        open={showSummary}
        onClose={() => setShowSummary(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle>Hoàn thành bài tập</DialogTitle>
        
        <DialogContent>
          <Stack spacing={2}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Tóm tắt</Typography>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2">Thời gian:</Typography>
                  <Typography variant="body2" fontWeight={600}>{formatTime(sessionTime)}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2">Bài hoàn thành:</Typography>
                  <Typography variant="body2" fontWeight={600}>{completedExercises.length}/{(selectedWorkout as any)?.exercises?.length || 0}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2">Calo ước tính:</Typography>
                  <Typography variant="body2" fontWeight={600}>{(selectedWorkout as any)?.calories}</Typography>
                </Stack>
            </Paper>
            
            <TextField
              label="Ghi chú"
              multiline
              rows={3}
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              fullWidth
            />
          </Stack>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={() => setShowSummary(false)}>Đóng</Button>
          <Button variant="outlined" startIcon={<Share />}>Chia sẻ</Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<CheckCircle />}
            onClick={async () => {
              try {
                if (!selectedWorkout) return
                // Persist workout session only for non-challenge workouts
                if (!(selectedWorkout as any)?.isChallenge) {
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
                }
                // Write to unified activity logs for reports
                await addActivityLog({
                  type: 'workout',
                  title: (selectedWorkout as any).title || 'Workout',
                  date: new Date(),
                  duration: sessionTime,
                  distance: 0,
                  calories: (selectedWorkout as any).calories || 0,
                  notes: sessionNotes
                })
                // Auto-update joined challenges progress based on duration/calories
                try {
                  const sw: any = selectedWorkout as any
                  let wroteHistory = false

                  // If current session is a challenge workout, update that challenge directly
                  if (sw?.isChallenge && sw?.challengeId) {
                    const ch = Array.isArray(challenges) ? challenges.find((c: any) => c.id === sw.challengeId) : undefined
                    const uc = Array.isArray(userChallenges) ? userChallenges.find(uu => uu.challengeId === sw.challengeId && (uu.status === 'active' || (uu.progress ?? 0) < 100)) : undefined
                    if (ch && uc && uc.id) {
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
                      console.log('[Challenge Progress] direct update', { challengeId: ch.id, userChallengeId: uc.id, increment, newCurrent, progressPct })
                      try { await updateProgress(uc.id, progressPct, newCurrent, maybePoints); console.log('[Challenge Progress] direct OK') } catch (e) { console.error('[Challenge Progress] direct failed', e) }
                      if (user?.uid) {
                        try { await firebaseService.addCompletedUserWorkout(user.uid, ch.id, { date: new Date(), durationSec: sessionTime, calories: sw?.calories || 0, title: sw?.title || ch.title, increment, currentValue: newCurrent, progress: progressPct }) ; wroteHistory = true } catch (e) { console.error('addCompletedUserWorkout direct error', e) }
                      }
                    }
                  }

                  // Also try updating by scanning all active challenges (fallback)
                  const activeChallenges = Array.isArray(challenges) ? challenges.filter(c => c.isActive) : []
                  for (const ch of activeChallenges) {
                    if (sw?.isChallenge && sw?.challengeId && sw.challengeId !== ch.id) continue
                    const uc = Array.isArray(userChallenges) ? userChallenges.find(uu => uu.challengeId === ch.id && (uu.status === 'active' || (uu.progress ?? 0) < 100)) : undefined
                    if (!uc || !uc.id) continue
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
                      increment = Math.max(0, Math.min(sessionTime / 60, ch.targetValue))
                      newCurrent = newCurrent + increment
                    } else if (isCalBased) {
                      increment = Math.max(0, Math.min(((selectedWorkout as any).calories || 0), ch.targetValue))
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
                      // Fallback count
                      increment = 1
                      newCurrent = newCurrent + increment
                    }

                    if (increment <= 0) continue

                    const denominator = isDayBased ? (ch.duration || 1) : (ch.targetValue || 1)
                    const progressPct = Math.min(100, (newCurrent / denominator) * 100)
                    const maybePoints = progressPct >= 100 ? ((ch as any).rewardPoints ?? 100) : undefined
                    console.log('[Challenge Progress] update', { challengeId: ch.id, userChallengeId: uc.id, increment, newCurrent, progressPct, maybePoints })
                    try {
                    await updateProgress(uc.id, progressPct, newCurrent, maybePoints)
                      console.log('[Challenge Progress] updated OK')
                    } catch (err) {
                      console.error('[Challenge Progress] update failed', err)
                    }

                    // Always save a workout record for this session (ensures collection/doc exists)
                    if (user?.uid) {
                      try {
                        await firebaseService.addCompletedUserWorkout(user.uid, ch.id, {
                          date: new Date(),
                          durationSec: sessionTime,
                          calories: (selectedWorkout as any)?.calories || 0,
                          title: (selectedWorkout as any)?.title || ch.title,
                          increment,
                          currentValue: newCurrent,
                          progress: progressPct,
                        })
                        wroteHistory = true
                      } catch (err) {
                        console.error('addCompletedUserWorkout error', err)
                    }
                  }
                  }
                  // Fallback: ensure at least one record is written for challenge workouts
                  const swAny: any = selectedWorkout as any
                  if (!wroteHistory && swAny?.isChallenge && swAny?.challengeId && user?.uid) {
                    try {
                      await firebaseService.addCompletedUserWorkout(user.uid, swAny.challengeId, {
                        date: new Date(),
                        durationSec: sessionTime,
                        calories: swAny?.calories || 0,
                        title: swAny?.title || 'Challenge Workout',
                        increment: 0,
                        currentValue: 0,
                        progress: 0,
                      })
                    } catch (err) {
                      console.error('fallback addCompletedUserWorkout error', err)
                    }
                  }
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
            Lưu vào lịch sử
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
