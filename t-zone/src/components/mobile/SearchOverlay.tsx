import { useState, useEffect, useRef, useMemo } from 'react'
import { 
  Box, 
  IconButton, 
  InputBase, 
  Stack, 
  Typography, 
  Chip, 
  Card, 
  CardContent, 
  Avatar,
  ClickAwayListener
} from '@mui/material'
import { 
  Search as SearchIcon, 
  Close as CloseIcon, 
  Delete as DeleteIcon,
  Add as AddIcon,
  EmojiEvents as TrophyIcon
} from '@mui/icons-material'
import { motion, AnimatePresence } from 'framer-motion'
import { useChallenges, useMeditations } from '../../hooks/useFirebase'
import { useExercises } from '../../hooks/useFirebase'
import { collection, getDocs } from 'firebase/firestore'
import { getFirebase } from '../../lib/firebase'
import { useNavigate } from 'react-router-dom'

// Popular searches suggestions
const POPULAR_SEARCHES = [
  'Workout giảm mỡ bụng',
  'Smoothie tăng cơ', 
  'Thử thách 10Km',
  'Yoga buổi sáng',
  'Chạy bộ 30 phút'
]

interface SearchOverlayProps {
  isOpen: boolean
  onClose: () => void
}

export function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [workouts, setWorkouts] = useState<any[]>([])
  const [foods, setFoods] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  
  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches')
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved))
      } catch (e) {
        console.warn('Failed to load recent searches:', e)
      }
    }
  }, [])
  
  // Save recent searches to localStorage
  const saveRecentSearches = (searches: string[]) => {
    try {
      localStorage.setItem('recentSearches', JSON.stringify(searches))
    } catch (e) {
      console.warn('Failed to save recent searches:', e)
    }
  }
  
  // Load data from Firestore
  const { challenges, loading: challengesLoading } = useChallenges()
  const { items: exercises, loading: exercisesLoading } = useExercises()
  const { items: meditations, loading: meditationsLoading } = useMeditations()
  
  // Load workouts and foods from Firestore
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const { db } = getFirebase()
        
        // Load workouts
        const workoutsSnap = await getDocs(collection(db, 'workouts'))
        const workoutsData = workoutsSnap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        setWorkouts(workoutsData)
        
        // Load foods from nutrition_entries (sample foods)
        const foodsSnap = await getDocs(collection(db, 'nutrition_entries'))
        const foodsData = foodsSnap.docs
          .map(doc => {
            const data = doc.data()
            return {
              id: doc.id,
              title: data.name || data.foodName || 'Món ăn',
              calories: data.calories || 0,
              protein: data.protein || 0,
              carbs: data.carbs || data.carbohydrates || 0,
              fat: data.fat || 0,
              thumbnail: '🥗'
            }
          })
          .filter((food: any) => food.title !== 'Món ăn' || food.calories > 0)
          .slice(0, 100) // Limit to 100 most recent
        setFoods(foodsData)
      } catch (error) {
        console.error('Error loading search data:', error)
      } finally {
        setLoading(false)
      }
    }
    
    if (isOpen) {
      loadData()
    }
  }, [isOpen])

  // Focus input khi mở overlay
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  // Xử lý tìm kiếm
  const handleSearch = (searchTerm: string) => {
    if (searchTerm.trim()) {
      setQuery(searchTerm)
      // Thêm vào lịch sử tìm kiếm
      if (!recentSearches.includes(searchTerm)) {
        const updated = [searchTerm, ...recentSearches.slice(0, 9)] // Keep last 10
        setRecentSearches(updated)
        saveRecentSearches(updated)
      }
    }
  }

  // Xóa từ khóa tìm kiếm
  const removeRecentSearch = (searchTerm: string) => {
    const updated = recentSearches.filter(item => item !== searchTerm)
    setRecentSearches(updated)
    saveRecentSearches(updated)
  }

  // Xóa tất cả lịch sử
  const clearAllRecent = () => {
    setRecentSearches([])
    saveRecentSearches([])
  }

  // Lọc kết quả tìm kiếm từ dữ liệu thực
  const filteredExercises = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return exercises.filter(ex => 
      (ex.title || '').toLowerCase().includes(q) ||
      (ex.description || '').toLowerCase().includes(q) ||
      (ex.category || '').toLowerCase().includes(q)
    ).slice(0, 10)
  }, [exercises, query])
  
  const filteredWorkouts = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return workouts.filter((workout: any) => 
      (workout.title || workout.name || '').toLowerCase().includes(q) ||
      (workout.description || '').toLowerCase().includes(q)
    ).slice(0, 10)
  }, [workouts, query])
  
  const filteredFoods = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return foods.filter((food: any) => 
      (food.title || '').toLowerCase().includes(q)
    ).slice(0, 10)
  }, [foods, query])
  
  const filteredChallenges = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return challenges.filter((challenge: any) => 
      (challenge.title || '').toLowerCase().includes(q) ||
      (challenge.description || '').toLowerCase().includes(q)
    ).slice(0, 10)
  }, [challenges, query])
  
  const filteredMeditations = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return meditations.filter((meditation: any) => 
      (meditation.title || meditation.name || '').toLowerCase().includes(q) ||
      (meditation.description || '').toLowerCase().includes(q) ||
      (meditation.category || '').toLowerCase().includes(q)
    ).slice(0, 10)
  }, [meditations, query])

  const hasResults = filteredExercises.length > 0 || filteredWorkouts.length > 0 || filteredFoods.length > 0 || filteredChallenges.length > 0 || filteredMeditations.length > 0
  const isLoading = loading || challengesLoading || exercisesLoading || meditationsLoading

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1300,
            backgroundColor: '#0f0f0f'
          }}
        >
          <ClickAwayListener onClickAway={onClose}>
            <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
              {/* Header với thanh tìm kiếm */}
              <Box sx={{ p: 2, borderBottom: '1px solid #1a1a1a' }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <SearchIcon sx={{ color: '#aaa', fontSize: 20 }} />
                  <InputBase
                    ref={inputRef}
                    fullWidth
                    placeholder="Tìm bài tập, món ăn, hoặc thử thách..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && query.trim()) {
                        handleSearch(query.trim())
                      }
                    }}
                    sx={{
                      color: 'white',
                      fontSize: '16px',
                      '& input::placeholder': {
                        color: '#aaa',
                        opacity: 1
                      },
                      '&.Mui-focused': {
                        '& .MuiInputBase-input': {
                          color: '#22c55e'
                        }
                      }
                    }}
                  />
                  {query ? (
                    <IconButton 
                      size="small" 
                      onClick={() => setQuery('')}
                      sx={{ color: '#aaa' }}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  ) : (
                    <IconButton 
                      size="small" 
                      onClick={onClose}
                      sx={{ color: '#aaa' }}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  )}
                </Stack>
              </Box>

              {/* Nội dung tìm kiếm */}
              <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
                {!query ? (
                  // Gợi ý tìm kiếm khi chưa nhập
                  <Stack spacing={3}>
                    {/* Tìm kiếm phổ biến */}
                    <Box>
                      <Typography variant="subtitle2" color="#aaa" sx={{ mb: 1.5 }}>
                        Tìm kiếm phổ biến
                      </Typography>
                      <Stack direction="row" flexWrap="wrap" gap={1}>
                        {POPULAR_SEARCHES.map((search, index) => (
                          <Chip
                            key={index}
                            label={search}
                            onClick={() => handleSearch(search)}
                            sx={{
                              backgroundColor: '#1a1a1a',
                              color: 'white',
                              border: '1px solid #2d2d2d',
                              '&:hover': {
                                backgroundColor: '#22c55e',
                                color: 'white'
                              }
                            }}
                          />
                        ))}
                      </Stack>
                    </Box>

                    {/* Lịch sử tìm kiếm */}
                    {recentSearches.length > 0 && (
                      <Box>
                        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
                          <Typography variant="subtitle2" color="#aaa">
                            Gần đây
                          </Typography>
                          <Typography 
                            variant="caption" 
                            color="#22c55e" 
                            sx={{ cursor: 'pointer' }}
                            onClick={clearAllRecent}
                          >
                            Xóa tất cả
                          </Typography>
                        </Stack>
                        <Stack spacing={1}>
                          {recentSearches.map((search, index) => (
                            <Stack 
                              key={index}
                              direction="row" 
                              alignItems="center" 
                              justifyContent="space-between"
                              sx={{ 
                                p: 1.5, 
                                backgroundColor: '#1a1a1a', 
                                borderRadius: 2,
                                cursor: 'pointer',
                                '&:hover': { backgroundColor: '#2d2d2d' }
                              }}
                              onClick={() => handleSearch(search)}
                            >
                              <Typography variant="body2" color="white">
                                {search}
                              </Typography>
                              <IconButton 
                                size="small" 
                                onClick={(e) => {
                                  e.stopPropagation()
                                  removeRecentSearch(search)
                                }}
                                sx={{ color: '#aaa' }}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Stack>
                          ))}
                        </Stack>
                      </Box>
                    )}
                  </Stack>
                ) : (
                  // Kết quả tìm kiếm
                  <Stack spacing={3}>
                    {isLoading ? (
                      <Box sx={{ textAlign: 'center', py: 8 }}>
                        <Typography variant="body2" color="#aaa">
                          Đang tải...
                        </Typography>
                      </Box>
                    ) : hasResults ? (
                      <>
                        {/* Bài tập (Exercises) */}
                        {filteredExercises.length > 0 && (
                          <Box>
                            <Typography variant="subtitle2" color="#aaa" sx={{ mb: 1.5 }}>
                              Bài tập ({filteredExercises.length})
                            </Typography>
                            <Stack spacing={1.5}>
                              {filteredExercises.map((exercise) => (
                                <Card 
                                  key={exercise.id}
                                  onClick={() => {
                                    navigate('/explore')
                                    onClose()
                                  }}
                                  sx={{ 
                                    backgroundColor: '#1a1a1a', 
                                    border: '1px solid #2d2d2d',
                                    cursor: 'pointer',
                                    '&:hover': { backgroundColor: '#2d2d2d' }
                                  }}
                                >
                                  <CardContent sx={{ p: 2 }}>
                                    <Stack direction="row" spacing={2} alignItems="center">
                                      <Avatar sx={{ backgroundColor: '#22c55e', width: 40, height: 40 }}>
                                        {exercise.thumbnail || '💪'}
                                      </Avatar>
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="subtitle2" color="white" sx={{ mb: 0.5 }}>
                                          {exercise.title}
                                        </Typography>
                                        <Stack direction="row" spacing={1}>
                                          <Typography variant="caption" color="#aaa">
                                            {exercise.difficulty || 'Cơ bản'}
                                          </Typography>
                                          {exercise.duration > 0 && (
                                            <>
                                              <Typography variant="caption" color="#aaa">•</Typography>
                                              <Typography variant="caption" color="#aaa">
                                                {exercise.duration} phút
                                              </Typography>
                                            </>
                                          )}
                                          {exercise.calories && (
                                            <>
                                              <Typography variant="caption" color="#aaa">•</Typography>
                                              <Typography variant="caption" color="#22c55e">
                                                {exercise.calories} cal
                                              </Typography>
                                            </>
                                          )}
                                        </Stack>
                                      </Box>
                                    </Stack>
                                  </CardContent>
                                </Card>
                              ))}
                            </Stack>
                          </Box>
                        )}

                        {/* Lịch tập (Workouts) */}
                        {filteredWorkouts.length > 0 && (
                          <Box>
                            <Typography variant="subtitle2" color="#aaa" sx={{ mb: 1.5 }}>
                              Lịch tập ({filteredWorkouts.length})
                            </Typography>
                            <Stack spacing={1.5}>
                              {filteredWorkouts.map((workout: any) => (
                                <Card 
                                  key={workout.id}
                                  onClick={() => {
                                    navigate('/explore')
                                    onClose()
                                  }}
                                  sx={{ 
                                    backgroundColor: '#1a1a1a', 
                                    border: '1px solid #2d2d2d',
                                    cursor: 'pointer',
                                    '&:hover': { backgroundColor: '#2d2d2d' }
                                  }}
                                >
                                  <CardContent sx={{ p: 2 }}>
                                    <Stack direction="row" spacing={2} alignItems="center">
                                      <Avatar sx={{ backgroundColor: '#22c55e', width: 40, height: 40 }}>
                                        {workout.thumbnail || workout.icon || '🏋️'}
                                      </Avatar>
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="subtitle2" color="white" sx={{ mb: 0.5 }}>
                                          {workout.title || workout.name || 'Lịch tập'}
                                        </Typography>
                                        <Stack direction="row" spacing={1}>
                                          {workout.difficulty && (
                                            <>
                                              <Typography variant="caption" color="#aaa">
                                                {workout.difficulty}
                                              </Typography>
                                              <Typography variant="caption" color="#aaa">•</Typography>
                                            </>
                                          )}
                                          {workout.duration && (
                                            <>
                                              <Typography variant="caption" color="#aaa">
                                                {workout.duration} phút
                                              </Typography>
                                              <Typography variant="caption" color="#aaa">•</Typography>
                                            </>
                                          )}
                                          {workout.calories && (
                                            <Typography variant="caption" color="#22c55e">
                                              {workout.calories} cal
                                            </Typography>
                                          )}
                                        </Stack>
                                      </Box>
                                    </Stack>
                                  </CardContent>
                                </Card>
                              ))}
                            </Stack>
                          </Box>
                        )}

                        {/* Món ăn */}
                        {filteredFoods.length > 0 && (
                          <Box>
                            <Typography variant="subtitle2" color="#aaa" sx={{ mb: 1.5 }}>
                              Món ăn ({filteredFoods.length})
                            </Typography>
                            <Stack spacing={1.5}>
                              {filteredFoods.map((food: any) => (
                                <Card 
                                  key={food.id}
                                  onClick={() => {
                                    navigate('/nutrition')
                                    onClose()
                                  }}
                                  sx={{ 
                                    backgroundColor: '#1a1a1a', 
                                    border: '1px solid #2d2d2d',
                                    cursor: 'pointer',
                                    '&:hover': { backgroundColor: '#2d2d2d' }
                                  }}
                                >
                                  <CardContent sx={{ p: 2 }}>
                                    <Stack direction="row" spacing={2} alignItems="center">
                                      <Avatar sx={{ backgroundColor: '#22c55e', width: 40, height: 40 }}>
                                        {food.thumbnail || '🥗'}
                                      </Avatar>
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="subtitle2" color="white" sx={{ mb: 0.5 }}>
                                          {food.title}
                                        </Typography>
                                        <Stack direction="row" spacing={1}>
                                          <Typography variant="caption" color="#22c55e">
                                            {food.calories} cal
                                          </Typography>
                                          {food.protein > 0 && (
                                            <>
                                              <Typography variant="caption" color="#aaa">•</Typography>
                                              <Typography variant="caption" color="#aaa">
                                                P: {food.protein}g
                                              </Typography>
                                            </>
                                          )}
                                          {food.carbs > 0 && (
                                            <>
                                              <Typography variant="caption" color="#aaa">•</Typography>
                                              <Typography variant="caption" color="#aaa">
                                                C: {food.carbs}g
                                              </Typography>
                                            </>
                                          )}
                                          {food.fat > 0 && (
                                            <>
                                              <Typography variant="caption" color="#aaa">•</Typography>
                                              <Typography variant="caption" color="#aaa">
                                                F: {food.fat}g
                                              </Typography>
                                            </>
                                          )}
                                        </Stack>
                                      </Box>
                                      <IconButton size="small" sx={{ color: '#22c55e' }}>
                                        <AddIcon fontSize="small" />
                                      </IconButton>
                                    </Stack>
                                  </CardContent>
                                </Card>
                              ))}
                            </Stack>
                          </Box>
                        )}

                        {/* Thiền */}
                        {filteredMeditations.length > 0 && (
                          <Box>
                            <Typography variant="subtitle2" color="#aaa" sx={{ mb: 1.5 }}>
                              Thiền ({filteredMeditations.length})
                            </Typography>
                            <Stack spacing={1.5}>
                              {filteredMeditations.map((meditation: any) => (
                                <Card 
                                  key={meditation.id}
                                  onClick={() => {
                                    navigate('/meditation')
                                    onClose()
                                  }}
                                  sx={{ 
                                    backgroundColor: '#1a1a1a', 
                                    border: '1px solid #2d2d2d',
                                    cursor: 'pointer',
                                    '&:hover': { backgroundColor: '#2d2d2d' }
                                  }}
                                >
                                  <CardContent sx={{ p: 2 }}>
                                    <Stack direction="row" spacing={2} alignItems="center">
                                      <Avatar sx={{ backgroundColor: '#f59e0b', width: 40, height: 40 }}>
                                        🧘
                                      </Avatar>
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="subtitle2" color="white" sx={{ mb: 0.5 }}>
                                          {meditation.title || meditation.name || 'Thiền định'}
                                        </Typography>
                                        <Stack direction="row" spacing={1}>
                                          {meditation.duration && (
                                            <>
                                              <Typography variant="caption" color="#f59e0b">
                                                {meditation.duration} phút
                                              </Typography>
                                              <Typography variant="caption" color="#aaa">•</Typography>
                                            </>
                                          )}
                                          {meditation.category && (
                                            <Typography variant="caption" color="#aaa">
                                              {meditation.category}
                                            </Typography>
                                          )}
                                        </Stack>
                                      </Box>
                                    </Stack>
                                  </CardContent>
                                </Card>
                              ))}
                            </Stack>
                          </Box>
                        )}

                        {/* Thử thách */}
                        {filteredChallenges.length > 0 && (
                          <Box>
                            <Typography variant="subtitle2" color="#aaa" sx={{ mb: 1.5 }}>
                              Thử thách ({filteredChallenges.length})
                            </Typography>
                            <Stack spacing={1.5}>
                              {filteredChallenges.map((challenge: any) => {
                                // Get icon based on challenge type
                                const getChallengeIcon = (type?: string) => {
                                  switch (type?.toLowerCase()) {
                                    case 'running':
                                    case 'cardio':
                                      return '🏃'
                                    case 'meditation':
                                      return '🧘'
                                    case 'workout':
                                    case 'strength':
                                      return '💪'
                                    case 'nutrition':
                                      return '🥗'
                                    default:
                                      return '🏆'
                                  }
                                }
                                
                                return (
                                  <Card 
                                    key={challenge.id}
                                    onClick={() => {
                                      navigate('/challenges')
                                      onClose()
                                    }}
                                    sx={{ 
                                      backgroundColor: '#1a1a1a', 
                                      border: '1px solid #2d2d2d',
                                      cursor: 'pointer',
                                      '&:hover': { backgroundColor: '#2d2d2d' }
                                    }}
                                  >
                                    <CardContent sx={{ p: 2 }}>
                                      <Stack direction="row" spacing={2} alignItems="center">
                                        <Avatar sx={{ backgroundColor: '#22c55e', width: 40, height: 40 }}>
                                          {getChallengeIcon(challenge.type)}
                                        </Avatar>
                                        <Box sx={{ flex: 1 }}>
                                          <Typography variant="subtitle2" color="white" sx={{ mb: 0.5 }}>
                                            {challenge.title}
                                          </Typography>
                                          <Stack direction="row" spacing={1} alignItems="center">
                                            {challenge.targetValue && challenge.targetUnit && (
                                              <>
                                                <Typography variant="caption" color="#22c55e">
                                                  {challenge.targetValue} {challenge.targetUnit}
                                                </Typography>
                                                <Typography variant="caption" color="#aaa">•</Typography>
                                              </>
                                            )}
                                            {challenge.duration && (
                                              <Typography variant="caption" color="#aaa">
                                                {challenge.duration} ngày
                                              </Typography>
                                            )}
                                          </Stack>
                                        </Box>
                                        <IconButton size="small" sx={{ color: '#22c55e' }}>
                                          <TrophyIcon fontSize="small" />
                                        </IconButton>
                                      </Stack>
                                    </CardContent>
                                  </Card>
                                )
                              })}
                            </Stack>
                          </Box>
                        )}
                      </>
                    ) : (
                      // Trạng thái rỗng
                      <Box sx={{ textAlign: 'center', py: 8 }}>
                        <SearchIcon sx={{ fontSize: 64, color: '#333', mb: 2 }} />
                        <Typography variant="h6" color="white" sx={{ mb: 1 }}>
                          Không tìm thấy kết quả phù hợp
                        </Typography>
                        <Typography variant="body2" color="#aaa">
                          Thử nhập từ khóa khác hoặc chọn danh mục khác
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                )}
              </Box>
            </Box>
          </ClickAwayListener>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
