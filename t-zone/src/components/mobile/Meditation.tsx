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
  TrendingUp
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useMeditationSessions, useAuth, useMeditations, useActivityLogs, useUserChallenges, useChallenges } from '../../hooks/useFirebase'
import firebaseService from '../../services/firebaseService'
import { useUserData } from '../../services/userData'
import { updateAllUserPlansProgress } from '../../services/planProgressService'


export function Meditation() {
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuth()
  const { username } = useUserData() // Lấy username để lưu XP đúng document
  const { addSession } = useMeditationSessions()
  const { items, loading } = useMeditations()
  const { addActivityLog } = useActivityLogs(50)
  const { updateProgress, userChallenges } = useUserChallenges()
  const { challenges } = useChallenges()
  
  // State management
  const [searchTerm, setSearchTerm] = useState('')
  const [showDetail, setShowDetail] = useState(false)
  const [selectedMeditation, setSelectedMeditation] = useState<any>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  
  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Handle meditation selection
  const handleMeditationSelect = (meditation: any) => {
    setSelectedMeditation(meditation)
    setShowDetail(true)
  }

  // Handle starting meditation session
  const handleStartMeditation = async (meditation: any) => {
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để bắt đầu thiền!')
      return
    }

    try {
      setIsPlaying(true)
      // Add meditation session to Firebase
      await addSession({
        meditationId: String(meditation.id),
        title: String(meditation.title || 'Bài thiền'),
        duration: typeof meditation.duration === 'number' ? meditation.duration : parseInt(String(meditation.duration || '0')), 
        completedDuration: 0,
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
      // Update meditation challenges progress heuristically by duration
      try {
        const challenges = await firebaseService.getChallenges()
        const active = challenges.filter(c => c.isActive && c.type === 'meditation')
        for (const ch of active) {
          const uc = userChallenges.find(uc => uc.challengeId === ch.id)
          if (!uc) continue
          const inc = typeof meditation.duration === 'number' ? meditation.duration : parseInt(String(meditation.duration || '0'))
          const current = Math.min((uc.currentValue || 0) + inc, ch.targetValue)
          const progress = Math.min(Math.round((current / ch.targetValue) * 100), 100)
          await updateProgress(uc.id!, progress, current)
        }
      } catch {}
      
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
      
      // Simulate meditation session
      setTimeout(() => {
        setIsPlaying(false)
        alert(`Hoàn thành bài thiền: ${meditation.title}`)
      }, 2000) // Simulate 2 seconds for demo
      
    } catch (error) {
      console.error('Error starting meditation:', error)
      setIsPlaying(false)
      alert('Có lỗi xảy ra khi bắt đầu thiền!')
    }
  }

  // Filter meditations
  const filteredMeditations = (loading ? [] : items).filter((meditation: any) => {
    const title = String(meditation?.title || '')
    const desc = String(meditation?.description || '')
    const q = searchTerm.toLowerCase()
    const matchesSearch = title.toLowerCase().includes(q) || desc.toLowerCase().includes(q)
    
    return matchesSearch
  })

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
        <IconButton 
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
          <TrendingUp />
        </IconButton>
      </Stack>

      <Container maxWidth={false} sx={{ px: 3, py: 3, position: 'relative', zIndex: 1, pb: 4 }}>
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
                sx={{
                flex: 1,
                py: 1.5,
                borderRadius: '25px',
                background: 'rgba(0, 255, 198, 0.1)',
                border: '1px solid rgba(0, 255, 198, 0.3)',
                color: '#F0F5F5',
                fontFamily: 'Inter, sans-serif',
                fontWeight: 600,
                textTransform: 'none',
                fontSize: '14px',
                '&:hover': {
                  background: 'rgba(0, 255, 198, 0.2)',
                  border: '1px solid rgba(0, 255, 198, 0.5)',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 8px 25px rgba(0, 255, 198, 0.2)'
                }
              }}
            >
              Thời lượng
            </Button>
            <Button
              variant="outlined"
              startIcon={<FilterList />}
                sx={{
                flex: 1,
                py: 1.5,
                borderRadius: '25px',
                background: 'rgba(0, 255, 198, 0.1)',
                border: '1px solid rgba(0, 255, 198, 0.3)',
                color: '#F0F5F5',
                fontFamily: 'Inter, sans-serif',
                fontWeight: 600,
                textTransform: 'none',
                fontSize: '14px',
                '&:hover': {
                  background: 'rgba(0, 255, 198, 0.2)',
                  border: '1px solid rgba(0, 255, 198, 0.5)',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 8px 25px rgba(0, 255, 198, 0.2)'
                }
              }}
            >
              Mục tiêu
            </Button>
          </Stack>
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
                  onClick={() => handleMeditationSelect({ ...meditation, title, duration: durationLabel, level, rating, tags, thumbnail, category, instructor })}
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
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          fontFamily: 'Poppins, Inter, sans-serif',
          fontWeight: 700,
          color: '#F0F5F5',
          background: 'linear-gradient(135deg, #F0F5F5, #00FFC6)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          🧘 Chi tiết bài thiền
          <IconButton 
            onClick={() => setShowDetail(false)} 
            sx={{ 
              color: '#7DAAA0',
              background: 'rgba(125, 170, 160, 0.1)',
              borderRadius: '12px',
              '&:hover': {
                background: 'rgba(125, 170, 160, 0.2)',
                color: '#F0F5F5'
              }
            }}
          >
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
    </Box>
  )
}
