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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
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
  Share
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'

// Mock data
const MOCK_WORKOUTS = [
  {
    id: 1,
    title: 'Full Body HIIT',
    duration: 30,
    difficulty: 'Trung bình',
    category: 'HIIT',
    calories: 350,
    thumbnail: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=225&fit=crop',
    description: 'Bài tập toàn thân cường độ cao trong 30 phút',
    exercises: [
      { id: 1, name: 'Burpees', sets: 3, reps: 15, rest: 60, image: '/api/placeholder/100/100' },
      { id: 2, name: 'Push-ups', sets: 3, reps: 12, rest: 45, image: '/api/placeholder/100/100' },
      { id: 3, name: 'Squats', sets: 3, reps: 20, rest: 45, image: '/api/placeholder/100/100' },
      { id: 4, name: 'Mountain Climbers', sets: 3, reps: 30, rest: 60, image: '/api/placeholder/100/100' }
    ],
    isFavorite: true,
    rating: 4.8,
    isCustom: false
  },
  {
    id: 2,
    title: 'Upper Body Strength',
    duration: 45,
    difficulty: 'Nâng cao',
    category: 'Strength',
    calories: 280,
    thumbnail: 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?w=400&h=225&fit=crop',
    description: 'Tập luyện sức mạnh phần trên cơ thể',
    exercises: [
      { id: 1, name: 'Bench Press', sets: 4, reps: 8, rest: 90, image: '/api/placeholder/100/100' },
      { id: 2, name: 'Pull-ups', sets: 3, reps: 10, rest: 60, image: '/api/placeholder/100/100' },
      { id: 3, name: 'Shoulder Press', sets: 3, reps: 12, rest: 60, image: '/api/placeholder/100/100' }
    ],
    isFavorite: false,
    rating: 4.6,
    isCustom: false
  },
  {
    id: 3,
    title: 'Cardio Blast',
    duration: 25,
    difficulty: 'Cơ bản',
    category: 'Cardio',
    calories: 200,
    thumbnail: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&h=225&fit=crop',
    description: 'Bài tập cardio cơ bản cho người mới',
    exercises: [
      { id: 1, name: 'Jumping Jacks', sets: 3, reps: 30, rest: 30, image: '/api/placeholder/100/100' },
      { id: 2, name: 'High Knees', sets: 3, reps: 20, rest: 30, image: '/api/placeholder/100/100' },
      { id: 3, name: 'Butt Kicks', sets: 3, reps: 20, rest: 30, image: '/api/placeholder/100/100' }
    ],
    isFavorite: true,
    rating: 4.4,
    isCustom: true
  },
  {
    id: 4,
    title: 'Yoga Flow',
    duration: 40,
    difficulty: 'Cơ bản',
    category: 'Yoga',
    calories: 150,
    thumbnail: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&h=225&fit=crop',
    description: 'Chuỗi động tác yoga nhẹ nhàng cho cơ thể',
    exercises: [
      { id: 1, name: 'Downward Dog', sets: 1, reps: 1, rest: 0, image: '/api/placeholder/100/100' },
      { id: 2, name: 'Warrior Pose', sets: 1, reps: 1, rest: 0, image: '/api/placeholder/100/100' },
      { id: 3, name: 'Tree Pose', sets: 1, reps: 1, rest: 0, image: '/api/placeholder/100/100' }
    ],
    isFavorite: false,
    rating: 4.7,
    isCustom: false
  },
  {
    id: 5,
    title: 'Core Strength',
    duration: 20,
    difficulty: 'Trung bình',
    category: 'Core',
    calories: 180,
    thumbnail: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=225&fit=crop',
    description: 'Tập luyện cơ bụng và core mạnh mẽ',
    exercises: [
      { id: 1, name: 'Plank', sets: 3, reps: 1, rest: 30, image: '/api/placeholder/100/100' },
      { id: 2, name: 'Crunches', sets: 3, reps: 20, rest: 30, image: '/api/placeholder/100/100' },
      { id: 3, name: 'Russian Twists', sets: 3, reps: 15, rest: 30, image: '/api/placeholder/100/100' }
    ],
    isFavorite: true,
    rating: 4.5,
    isCustom: false
  }
]

export function Workout() {
  const navigate = useNavigate()
  
  // State management
  const [workouts, setWorkouts] = useState(MOCK_WORKOUTS)
  const [filteredWorkouts, setFilteredWorkouts] = useState(MOCK_WORKOUTS)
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

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Filter workouts
  useEffect(() => {
    let filtered = workouts.filter(workout => 
      workout.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      workout.description.toLowerCase().includes(searchQuery.toLowerCase())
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

  // Handle workout selection
  const handleSelectWorkout = (workout: any) => {
    setSelectedWorkout(workout)
    setShowDetail(true)
  }

  // Handle start workout
  const handleStartWorkout = () => {
    setCurrentExercise(0)
    setSessionTime(0)
    setCompletedExercises([])
    setShowSession(true)
    setShowDetail(false)
  }

  // Handle play/pause
  const handlePlayPause = () => {
    setIsPlaying(!isPlaying)
  }

  // Handle next exercise
  const handleNextExercise = () => {
    if (selectedWorkout && currentExercise < (selectedWorkout as any).exercises.length - 1) {
      setCurrentExercise(prev => prev + 1)
      setRestTime((selectedWorkout as any).exercises[currentExercise + 1]?.rest || 0)
      setShowRestTimer(true)
    } else {
      // Workout completed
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
    if (!selectedWorkout) return null
    return (selectedWorkout as any).exercises[currentExercise]
  }

  const getProgress = () => {
    if (!selectedWorkout) return 0
    return ((currentExercise + 1) / (selectedWorkout as any).exercises.length) * 100
  }

  return (
    <Box sx={{ minHeight: '100vh'}}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 0, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800} sx={{ flex: 1, color: 'white' }}>Tập luyện</Typography>
        <IconButton color="inherit">
          <Add />
        </IconButton>
      </Stack>

      <Container maxWidth={false} sx={{ px: 0, py: 2 }}>
        {/* Search and Filters */}
        <Stack spacing={2} sx={{ mb: 3 }}>
          <TextField
            placeholder="Tìm kiếm bài tập..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
            size="small"
            fullWidth
            sx={{
              '& .MuiOutlinedInput-root': {
                bgcolor: '#000000',
                color: 'white',
                '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
                '&:hover fieldset': { borderColor: '#10b981' },
                '&.Mui-focused fieldset': { borderColor: '#10b981' }
              },
              '& .MuiInputBase-input::placeholder': { color: '#9ca3af' }
            }}
          />
          
          <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ flexWrap: 'nowrap', gap: 1, overflowX: 'auto', pt: 1 }}>
            <FormControl size="small" sx={{ minWidth: 90, flexShrink: 0 }}>
              <InputLabel sx={{ color: '#9ca3af' }}>Loại</InputLabel>
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                label="Loại"
                sx={{
                  bgcolor: '#000000',
                  color: 'white',
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.1)' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#10b981' },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#10b981' }
                }}
              >
                <MenuItem value="all">Tất cả</MenuItem>
                <MenuItem value="HIIT">HIIT</MenuItem>
                <MenuItem value="Strength">Strength</MenuItem>
                <MenuItem value="Cardio">Cardio</MenuItem>
                <MenuItem value="Yoga">Yoga</MenuItem>
                <MenuItem value="Core">Core</MenuItem>
              </Select>
            </FormControl>
            
            <FormControl size="small" sx={{ minWidth: 90, flexShrink: 2 }}>
              <InputLabel sx={{ color: '#9ca3af' }}>Cấp độ</InputLabel>
              <Select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                label="Cấp độ"
                sx={{
                  bgcolor: '#000000',
                  color: 'white',
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.1)' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#10b981' },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#10b981' }
                }}
              >
                <MenuItem value="all">Tất cả</MenuItem>
                <MenuItem value="Cơ bản">Cơ bản</MenuItem>
                <MenuItem value="Trung bình">Trung bình</MenuItem>
                <MenuItem value="Nâng cao">Nâng cao</MenuItem>
              </Select>
            </FormControl>
            
            <FormControl size="small" sx={{ minWidth: 90, flexShrink: 0 }}>
              <InputLabel sx={{ color: '#9ca3af' }}>Thời lượng</InputLabel>
              <Select
                value={durationFilter}
                onChange={(e) => setDurationFilter(e.target.value)}
                label="Thời lượng"
                sx={{
                  bgcolor: '#000000',
                  color: 'white',
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.1)' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#10b981' },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#10b981' }
                }}
              >
                <MenuItem value="all">Tất cả</MenuItem>
                <MenuItem value="short">Ngắn (≤20p)</MenuItem>
                <MenuItem value="medium">Trung bình (21-40p)</MenuItem>
                <MenuItem value="long">Dài (&gt;40p)</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Stack>

        {/* Workouts Grid */}
        {filteredWorkouts.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 4, borderRadius: 3, textAlign: 'center', bgcolor: '#000000', border: '1px solid rgba(255,255,255,0.1)' }}>
            <FitnessCenter sx={{ fontSize: 48, color: '#10b981', mb: 2 }} />
            <Typography variant="h6" sx={{ mb: 1, color: 'white' }}>Chưa có bài tập nào</Typography>
            <Typography variant="body2" sx={{ mb: 2, color: '#9ca3af' }}>
              Tạo bài tập đầu tiên của bạn
            </Typography>
            <Button variant="contained" sx={{ bgcolor: '#10b981', '&:hover': { bgcolor: '#059669' } }} startIcon={<Add />}>
              Tạo bài tập
            </Button>
          </Paper>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 2 }}>
            {filteredWorkouts.map((workout, index) => (
              <motion.div
                key={workout.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card 
                  sx={{ 
                    bgcolor: 'transparent',
                    border: '1px solid #404040',
                    borderRadius: 3, 
                    cursor: 'pointer',
                    overflow: 'hidden',
                    height: 280,
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                  onClick={() => handleSelectWorkout(workout)}
                >
                  {/* Thumbnail - 35% height with hover effect */}
                  <Box sx={{ 
                    position: 'relative', 
                    height: '35%', 
                    minHeight: 100,
                    overflow: 'hidden'
                  }}>
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      transition={{ duration: 0.3 }}
                      style={{ width: '100%', height: '100%' }}
                    >
                      <Box
                    component="img"
                        src={workout.thumbnail}
                    alt={workout.title}
                        sx={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    </motion.div>
                    
                    {/* Favorite button */}
                      <IconButton 
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        bgcolor: 'rgba(0,0,0,0.6)',
                        color: 'white',
                        '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' }
                      }}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleToggleFavorite(workout.id)
                        }}
                      >
                      {workout.isFavorite ? <Favorite sx={{ color: '#ef4444' }} /> : <FavoriteBorder />}
                      </IconButton>
                  </Box>

                  {/* Content - 65% height */}
                  <Stack sx={{ 
                    flexGrow: 1, 
                    p: 2, 
                    justifyContent: 'space-between',
                    minHeight: '65%',
                    bgcolor: '#000000',
                    borderRadius: '0 0 12px 12px'
                  }}>
                    {/* Top section - Title, rating, duration, difficulty */}
                    <Stack spacing={1} sx={{ flexGrow: 1 }}>
                      <Typography 
                        variant="subtitle1" 
                        fontWeight={700} 
                        sx={{ 
                          color: 'white', 
                          lineHeight: 1.3,
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 1,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {workout.title}
                      </Typography>

                      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <Star sx={{ fontSize: 14, color: '#fbbf24' }} />
                          <Typography variant="caption" sx={{ color: '#d1d5db' }}>
                            {workout.rating}
                          </Typography>
                        </Stack>
                      <Stack direction="row" alignItems="center" spacing={0.5}>
                          <AccessTime sx={{ fontSize: 14, color: '#9ca3af' }} />
                          <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                            {workout.duration}p
                          </Typography>
                        </Stack>
                        <Chip
                          label={workout.difficulty}
                          size="small"
                          sx={{
                            bgcolor: workout.difficulty === 'Cơ bản' ? '#10b981' : 
                                    workout.difficulty === 'Trung bình' ? '#f59e0b' : '#ef4444',
                            color: 'white',
                            fontWeight: 600,
                            fontSize: '0.7rem',
                            height: 20
                          }}
                        />
                      </Stack>

                      <Stack direction="row" alignItems="center" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <LocalFireDepartment sx={{ fontSize: 14, color: '#ef4444' }} />
                          <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                            {workout.calories} cal
                          </Typography>
                        </Stack>
                        <Chip
                          label={workout.category}
                          size="small"
                          sx={{
                            bgcolor: '#10b981',
                            color: 'white',
                            fontSize: '0.65rem',
                            fontWeight: 600,
                            height: 18
                          }}
                        />
                    </Stack>
                    
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          color: '#9ca3af', 
                          lineHeight: 1.4,
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 1,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                      {workout.description}
                    </Typography>
                    </Stack>
                    
                    {/* Bottom section - Action button */}
                    <Box sx={{ mt: 'auto', pt: 1 }}>
                      <Button
                        variant="contained"
                        startIcon={<PlayArrow />}
                        fullWidth
                        sx={{
                          bgcolor: '#10b981',
                          color: 'white',
                          borderRadius: 2,
                          textTransform: 'none',
                          fontWeight: 600,
                          py: 1.5,
                          minHeight: 44,
                          '&:hover': { 
                            bgcolor: '#059669',
                            transform: 'translateY(-1px)',
                            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                          }
                        }}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleSelectWorkout(workout)
                        }}
                      >
                        Bắt đầu
                      </Button>
                    </Box>
                  </Stack>
                </Card>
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
                      {(selectedWorkout as any).exercises.length} bài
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
                  <Stack direction="row" alignItems="center" spacing={2}>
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
                    key={exercise.id}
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
        {getCurrentExercise() && (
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
                      Bài {currentExercise + 1}/{(selectedWorkout as any)?.exercises.length}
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
        <DialogTitle>
          <Typography variant="h6" fontWeight={700}>Hoàn thành bài tập</Typography>
        </DialogTitle>
        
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
                  <Typography variant="body2" fontWeight={600}>{completedExercises.length}/{(selectedWorkout as any)?.exercises.length}</Typography>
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
          <Button variant="contained" color="success" startIcon={<CheckCircle />}>
            Lưu vào lịch sử
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
