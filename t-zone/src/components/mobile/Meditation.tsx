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
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Chip,
  Card,
  CardContent,
  Avatar,
} from '@mui/material'
import { 
  ArrowBackIosNew, 
  Search,
  BarChart,
  PlayArrow,
  Timer,
  Star,
  Psychology,
  Spa,
  Nightlight,
  WbSunny
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'

// Mock data
const MOCK_MEDITATIONS = [
  {
    id: 1,
    title: 'Thiền cơ bản cho người mới',
    duration: '10 phút',
    level: 'Cơ bản',
    rating: 4.8,
    reviews: 1250,
    description: 'Bài thiền nhập môn giúp bạn làm quen với thiền định, thư giãn tâm trí và cơ thể.',
    tags: ['Giảm stress', 'Tập trung', 'Người mới'],
    thumbnail: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=200&fit=crop',
    category: 'Cơ bản',
    instructor: 'Thầy Minh',
    audioUrl: '/meditation-1.mp3'
  },
  {
    id: 2,
    title: 'Thiền ngủ sâu',
    duration: '20 phút',
    level: 'Trung bình',
    rating: 4.9,
    reviews: 2100,
    description: 'Giúp bạn thư giãn hoàn toàn và có giấc ngủ sâu, ngon giấc.',
    tags: ['Ngủ ngon', 'Thư giãn', 'Giảm lo âu'],
    thumbnail: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=300&h=200&fit=crop',
    category: 'Ngủ',
    instructor: 'Cô Lan',
    audioUrl: '/meditation-2.mp3'
  },
  {
    id: 3,
    title: 'Thiền năng lượng buổi sáng',
    duration: '15 phút',
    level: 'Cơ bản',
    rating: 4.7,
    reviews: 980,
    description: 'Khởi động ngày mới với năng lượng tích cực và tinh thần minh mẫn.',
    tags: ['Năng lượng', 'Buổi sáng', 'Tích cực'],
    thumbnail: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=200&fit=crop',
    category: 'Năng lượng',
    instructor: 'Thầy Hùng',
    audioUrl: '/meditation-3.mp3'
  },
  {
    id: 4,
    title: 'Thiền giảm lo âu',
    duration: '25 phút',
    level: 'Nâng cao',
    rating: 4.9,
    reviews: 3200,
    description: 'Kỹ thuật thiền chuyên sâu giúp giảm lo âu, căng thẳng và tìm lại sự bình yên.',
    tags: ['Giảm lo âu', 'Bình yên', 'Chuyên sâu'],
    thumbnail: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=300&h=200&fit=crop',
    category: 'Tâm lý',
    instructor: 'Cô Mai',
    audioUrl: '/meditation-4.mp3'
  },
  {
    id: 5,
    title: 'Thiền chánh niệm',
    duration: '30 phút',
    level: 'Trung bình',
    rating: 4.8,
    reviews: 1800,
    description: 'Thực hành chánh niệm để sống trong hiện tại và tăng cường nhận thức.',
    tags: ['Chánh niệm', 'Hiện tại', 'Nhận thức'],
    thumbnail: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=200&fit=crop',
    category: 'Chánh niệm',
    instructor: 'Thầy Đức',
    audioUrl: '/meditation-5.mp3'
  }
]

const DURATION_OPTIONS = [
  { value: 'all', label: 'Tất cả thời lượng' },
  { value: '5', label: '5 phút' },
  { value: '10', label: '10 phút' },
  { value: '15', label: '15 phút' },
  { value: '20', label: '20 phút' },
  { value: '30', label: '30 phút' }
]

const GOAL_OPTIONS = [
  { value: 'all', label: 'Tất cả mục tiêu' },
  { value: 'stress', label: 'Giảm stress' },
  { value: 'sleep', label: 'Ngủ ngon' },
  { value: 'focus', label: 'Tập trung' },
  { value: 'anxiety', label: 'Giảm lo âu' },
  { value: 'energy', label: 'Tăng năng lượng' }
]

export function Meditation() {
  const navigate = useNavigate()
  
  // State management
  const [searchTerm, setSearchTerm] = useState('')
  const [durationFilter, setDurationFilter] = useState('all')
  const [goalFilter, setGoalFilter] = useState('all')
  const [showDetail, setShowDetail] = useState(false)
  const [selectedMeditation, setSelectedMeditation] = useState<any>(null)
  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Handle meditation selection
  const handleMeditationSelect = (meditation: any) => {
    setSelectedMeditation(meditation)
    setShowDetail(true)
  }

  // Filter meditations
  const filteredMeditations = MOCK_MEDITATIONS.filter(meditation => {
    const matchesSearch = meditation.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         meditation.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesDuration = durationFilter === 'all' || meditation.duration.includes(durationFilter)
    const matchesGoal = goalFilter === 'all' || meditation.tags.some(tag => 
      goalFilter === 'stress' && tag.includes('stress') ||
      goalFilter === 'sleep' && tag.includes('Ngủ') ||
      goalFilter === 'focus' && tag.includes('Tập trung') ||
      goalFilter === 'anxiety' && tag.includes('lo âu') ||
      goalFilter === 'energy' && tag.includes('Năng lượng')
    )
    
    return matchesSearch && matchesDuration && matchesGoal
  })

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

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#0E0E0E' }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 0, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800} sx={{ flex: 1 }}>Thiền</Typography>
        <IconButton color="inherit">
          <BarChart />
        </IconButton>
      </Stack>

      <Container maxWidth={false} sx={{ px: 0, py: 3 }}>
        {/* Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <TextField
            fullWidth
            placeholder="Tìm bài thiền..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{
              mb: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: '#1f2937',
                '& fieldset': { borderColor: '#374151' },
                '&:hover fieldset': { borderColor: '#6b7280' },
                '&.Mui-focused fieldset': { borderColor: '#10b981' }
              }
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ color: '#9ca3af' }} />
                </InputAdornment>
              )
            }}
          />
          
          <Stack direction="row" spacing={2}>
            <FormControl fullWidth>
              <InputLabel sx={{ color: '#9ca3af' }}>Thời lượng</InputLabel>
              <Select
                value={durationFilter}
                onChange={(e) => setDurationFilter(e.target.value)}
                sx={{
                  borderRadius: 3,
                  bgcolor: '#1f2937',
                  color: 'white',
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#374151' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#6b7280' },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#10b981' }
                }}
              >
                {DURATION_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            <FormControl fullWidth>
              <InputLabel sx={{ color: '#9ca3af' }}>Mục tiêu</InputLabel>
              <Select
                value={goalFilter}
                onChange={(e) => setGoalFilter(e.target.value)}
                sx={{
                  borderRadius: 3,
                  bgcolor: '#1f2937',
                  color: 'white',
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#374151' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#6b7280' },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#10b981' }
                }}
              >
                {GOAL_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </motion.div>

        {/* Meditation Cards */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Stack spacing={3}>
            {filteredMeditations.map((meditation, index) => (
              <motion.div
                key={meditation.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card 
                  sx={{ 
                    bgcolor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: 3,
                    cursor: 'pointer',
                    overflow: 'hidden',
                    height: 240,
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                  onClick={() => handleMeditationSelect(meditation)}
                >
                  {/* Thumbnail - 40% height with hover effect */}
                  <Box sx={{ 
                    position: 'relative', 
                    height: '40%', 
                    minHeight: 96,
                    overflow: 'hidden'
                  }}>
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      transition={{ duration: 0.3 }}
                      style={{ width: '100%', height: '100%' }}
                    >
                      <Box
                        component="img"
                        src={meditation.thumbnail}
                        alt={meditation.title}
                        sx={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    </motion.div>
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        bgcolor: 'rgba(0,0,0,0.8)',
                        borderRadius: 1.5,
                        px: 1,
                        py: 0.5
                      }}
                    >
                      <Typography variant="caption" sx={{ color: 'white', display: 'flex', alignItems: 'center', fontWeight: 600 }}>
                        <Timer sx={{ fontSize: 12, mr: 0.5 }} />
                        {meditation.duration}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Content - 60% height */}
                  <Stack sx={{ 
                    flexGrow: 1, 
                    p: 2, 
                    justifyContent: 'space-between',
                    height: '60%'
                  }}>
                    {/* Top section - Title, level, rating */}
                    <Stack spacing={1}>
                      <Typography 
                        variant="subtitle1" 
                        fontWeight={700} 
                        sx={{ 
                          color: 'white', 
                          lineHeight: 1.3,
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {meditation.title}
                      </Typography>

                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <Chip
                          label={meditation.level}
                          size="small"
                          sx={{
                            bgcolor: getLevelColor(meditation.level),
                            color: 'white',
                            fontWeight: 600,
                            fontSize: '0.7rem',
                            height: 20
                          }}
                        />
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <Star sx={{ fontSize: 14, color: '#fbbf24' }} />
                          <Typography variant="caption" sx={{ color: '#d1d5db' }}>
                            {meditation.rating}
                          </Typography>
                        </Stack>
                      </Stack>

                      {/* Tags */}
                      <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                        {meditation.tags.slice(0, 2).map((tag: string, tagIndex: number) => (
                          <Chip
                            key={tagIndex}
                            label={tag}
                            size="small"
                            sx={{
                              bgcolor: '#10b981',
                              color: 'white',
                              fontSize: '0.65rem',
                              fontWeight: 600,
                              height: 18
                            }}
                          />
                        ))}
                        {meditation.tags.length > 2 && (
                          <Chip
                            label={`+${meditation.tags.length - 2}`}
                            size="small"
                            sx={{
                              bgcolor: '#374151',
                              color: '#9ca3af',
                              fontSize: '0.65rem',
                              height: 18
                            }}
                          />
                        )}
                      </Stack>
                    </Stack>

                    {/* Bottom section - Action button */}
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
                        py: 1,
                        mt: 1,
                        '&:hover': { 
                          bgcolor: '#059669',
                          transform: 'translateY(-1px)',
                          boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleMeditationSelect(meditation)
                      }}
                    >
                      Bắt đầu
                    </Button>
                  </Stack>
                </Card>
              </motion.div>
            ))}
          </Stack>
        </motion.div>

        {/* Explore More Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-8"
        >
          <Typography variant="h6" fontWeight={700} sx={{ color: 'white', mb: 3 }}>
            Khám phá thêm
          </Typography>
          
          <Box sx={{ overflowX: 'auto', pb: 1 }}>
            <Stack direction="row" spacing={2} sx={{ minWidth: 'max-content' }}>
              {MOCK_MEDITATIONS.slice(0, 3).map((meditation) => (
                <motion.div
                  key={`explore-${meditation.id}`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Card 
                    sx={{ 
                      minWidth: 200,
                      bgcolor: '#1f2937', 
                      border: '1px solid #374151',
                      borderRadius: 3,
                      cursor: 'pointer'
                    }}
                    onClick={() => handleMeditationSelect(meditation)}
                  >
                    <Box sx={{ position: 'relative' }}>
                      <Box
                        component="img"
                        src={meditation.thumbnail}
                        alt={meditation.title}
                        sx={{
                          width: '100%',
                          height: 120,
                          objectFit: 'cover'
                        }}
                      />
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          bgcolor: 'rgba(0,0,0,0.7)',
                          borderRadius: 1,
                          px: 1,
                          py: 0.5
                        }}
                      >
                        <Typography variant="caption" sx={{ color: 'white' }}>
                          {meditation.duration}
                        </Typography>
                      </Box>
                    </Box>
                    <CardContent sx={{ p: 2 }}>
                      <Typography variant="subtitle2" fontWeight={700} sx={{ color: 'white', mb: 1 }}>
                        {meditation.title}
                      </Typography>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Star sx={{ fontSize: 14, color: '#fbbf24' }} />
                        <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                          {meditation.rating}
                        </Typography>
                      </Stack>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </Stack>
          </Box>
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
            borderRadius: 3,
            bgcolor: '#1a1a1a',
            color: 'white'
          } 
        }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          Chi tiết bài thiền
          <IconButton onClick={() => setShowDetail(false)} sx={{ color: '#9ca3af' }}>
            ×
          </IconButton>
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
                  {selectedMeditation.tags.map((tag: string, index: number) => (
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
                      {selectedMeditation.instructor}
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
            sx={{ color: '#9ca3af' }}
          >
            Đóng
          </Button>
          <Button 
            variant="contained" 
            startIcon={<PlayArrow />}
            sx={{
              bgcolor: '#10b981',
              color: 'white',
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': { bgcolor: '#059669' }
            }}
          >
            Phát ngay
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
