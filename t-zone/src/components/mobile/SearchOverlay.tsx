import { useState, useEffect, useRef } from 'react'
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
  Favorite as FavoriteIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Add as AddIcon,
  EmojiEvents as TrophyIcon
} from '@mui/icons-material'
import { motion, AnimatePresence } from 'framer-motion'

// Mock data cho tìm kiếm
const POPULAR_SEARCHES = [
  'Workout giảm mỡ bụng',
  'Smoothie tăng cơ', 
  'Thử thách 10Km',
  'Yoga buổi sáng',
  'Chạy bộ 30 phút'
]

const RECENT_SEARCHES = [
  'Cardio HIIT',
  'Protein shake',
  'Thử thách 5Km',
  'Yoga thư giãn'
]

const MOCK_WORKOUTS = [
  {
    id: 'w1',
    title: 'Cardio HIIT 20 phút',
    level: 'Trung bình',
    duration: '20 phút',
    calories: '250 cal',
    thumbnail: '🏃‍♂️',
    saved: false
  },
  {
    id: 'w2', 
    title: 'Yoga giãn cơ buổi sáng',
    level: 'Dễ',
    duration: '15 phút',
    calories: '80 cal',
    thumbnail: '🧘‍♀️',
    saved: true
  },
  {
    id: 'w3',
    title: 'HIIT đốt mỡ toàn thân',
    level: 'Khó',
    duration: '25 phút', 
    calories: '350 cal',
    thumbnail: '💪',
    saved: false
  }
]

const MOCK_FOODS = [
  {
    id: 'f1',
    title: 'Smoothie protein chuối',
    calories: '320 cal',
    protein: '25g',
    carbs: '35g',
    fat: '8g',
    thumbnail: '🥤'
  },
  {
    id: 'f2',
    title: 'Salad gà nướng',
    calories: '280 cal',
    protein: '30g', 
    carbs: '15g',
    fat: '12g',
    thumbnail: '🥗'
  }
]

const MOCK_CHALLENGES = [
  {
    id: 'c1',
    title: 'Thử thách 5Km tháng 10',
    progress: 75,
    daysLeft: 5,
    thumbnail: '🏅'
  },
  {
    id: 'c2',
    title: 'Thử thách 30 ngày yoga',
    progress: 60,
    daysLeft: 12,
    thumbnail: '🧘‍♀️'
  }
]

interface SearchOverlayProps {
  isOpen: boolean
  onClose: () => void
}

export function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState('')
  const [recentSearches, setRecentSearches] = useState(RECENT_SEARCHES)
  const inputRef = useRef<HTMLInputElement>(null)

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
        setRecentSearches(prev => [searchTerm, ...prev.slice(0, 3)])
      }
    }
  }

  // Xóa từ khóa tìm kiếm
  const removeRecentSearch = (searchTerm: string) => {
    setRecentSearches(prev => prev.filter(item => item !== searchTerm))
  }

  // Xóa tất cả lịch sử
  const clearAllRecent = () => {
    setRecentSearches([])
  }

  // Lọc kết quả tìm kiếm
  const filteredWorkouts = MOCK_WORKOUTS.filter(workout => 
    workout.title.toLowerCase().includes(query.toLowerCase())
  )
  const filteredFoods = MOCK_FOODS.filter(food => 
    food.title.toLowerCase().includes(query.toLowerCase())
  )
  const filteredChallenges = MOCK_CHALLENGES.filter(challenge => 
    challenge.title.toLowerCase().includes(query.toLowerCase())
  )

  const hasResults = filteredWorkouts.length > 0 || filteredFoods.length > 0 || filteredChallenges.length > 0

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
                  {query && (
                    <IconButton 
                      size="small" 
                      onClick={() => setQuery('')}
                      sx={{ color: '#aaa' }}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  )}
                  <IconButton 
                    size="small" 
                    onClick={onClose}
                    sx={{ color: '#aaa' }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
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
                    {hasResults ? (
                      <>
                        {/* Bài tập */}
                        {filteredWorkouts.length > 0 && (
                          <Box>
                            <Typography variant="subtitle2" color="#aaa" sx={{ mb: 1.5 }}>
                              Bài tập ({filteredWorkouts.length})
                            </Typography>
                            <Stack spacing={1.5}>
                              {filteredWorkouts.map((workout) => (
                                <Card 
                                  key={workout.id}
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
                                        {workout.thumbnail}
                                      </Avatar>
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="subtitle2" color="white" sx={{ mb: 0.5 }}>
                                          {workout.title}
                                        </Typography>
                                        <Stack direction="row" spacing={1}>
                                          <Typography variant="caption" color="#aaa">
                                            {workout.level}
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            •
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            {workout.duration}
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            •
                                          </Typography>
                                          <Typography variant="caption" color="#22c55e">
                                            {workout.calories}
                                          </Typography>
                                        </Stack>
                                      </Box>
                                      <IconButton size="small" sx={{ color: workout.saved ? '#22c55e' : '#aaa' }}>
                                        {workout.saved ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
                                      </IconButton>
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
                              {filteredFoods.map((food) => (
                                <Card 
                                  key={food.id}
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
                                        {food.thumbnail}
                                      </Avatar>
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="subtitle2" color="white" sx={{ mb: 0.5 }}>
                                          {food.title}
                                        </Typography>
                                        <Stack direction="row" spacing={1}>
                                          <Typography variant="caption" color="#22c55e">
                                            {food.calories}
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            •
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            P: {food.protein}
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            •
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            C: {food.carbs}
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            •
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            F: {food.fat}
                                          </Typography>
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

                        {/* Thử thách */}
                        {filteredChallenges.length > 0 && (
                          <Box>
                            <Typography variant="subtitle2" color="#aaa" sx={{ mb: 1.5 }}>
                              Thử thách ({filteredChallenges.length})
                            </Typography>
                            <Stack spacing={1.5}>
                              {filteredChallenges.map((challenge) => (
                                <Card 
                                  key={challenge.id}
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
                                        {challenge.thumbnail}
                                      </Avatar>
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="subtitle2" color="white" sx={{ mb: 0.5 }}>
                                          {challenge.title}
                                        </Typography>
                                        <Stack direction="row" spacing={1} alignItems="center">
                                          <Typography variant="caption" color="#22c55e">
                                            {challenge.progress}% hoàn thành
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            •
                                          </Typography>
                                          <Typography variant="caption" color="#aaa">
                                            {challenge.daysLeft} ngày còn lại
                                          </Typography>
                                        </Stack>
                                      </Box>
                                      <IconButton size="small" sx={{ color: '#22c55e' }}>
                                        <TrophyIcon fontSize="small" />
                                      </IconButton>
                                    </Stack>
                                  </CardContent>
                                </Card>
                              ))}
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
