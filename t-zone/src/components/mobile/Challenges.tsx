import { Box, Container, IconButton, Paper, Stack, Typography, Button, Dialog, DialogContent, DialogTitle } from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import { useNavigate } from 'react-router-dom'
import { useEffect, useState, useRef } from 'react'
import { useChallenges, useUserChallenges } from '../../hooks/useFirebase'
import { speakCongratulation, generateAICongratulation, playCelebrationSound } from '../../utils/soundUtils'
import { motion } from 'framer-motion'
import VolumeUp from '@mui/icons-material/VolumeUp'
import PlayArrow from '@mui/icons-material/PlayArrow'
import Close from '@mui/icons-material/Close'

// Challenge types từ Firebase
interface ChallengeItem {
  id: string
  title: string
  description: string
  type: 'running' | 'meditation' | 'workout' | 'nutrition' | 'general' | 'cardio'
  targetValue: number
  targetUnit: string
  duration: number
  difficulty: 'easy' | 'medium' | 'hard'
  reward?: string | number
  isActive: boolean
  progress?: number
  joined?: boolean
  tasks?: Array<{ title: string; description?: string; targetValue?: number; targetUnit?: string }>
  progressMode?: string
  imageUrl?: string
  videoUrl?: string
}

function ChallengeCard({ item, onJoin, onLeave, onComplete }: { item: ChallengeItem, onJoin: (id: string) => void, onLeave: (id: string) => void, onComplete: (ch: ChallengeItem) => void }) {
  // Icon cố định theo loại thử thách
  const getIconByType = (item: ChallengeItem) => {
    // Thử type trước
    const typeStr = String(item.type || '').toLowerCase()
    const categoryStr = String((item as any).category || '').toLowerCase()
    const unitStr = String(item.targetUnit || '').toLowerCase()
    const descStr = String(item.description || item.title || '').toLowerCase()
    
    // Kiểm tra type trực tiếp
    if (typeStr === 'running' || typeStr === 'cardio' || categoryStr === 'running' || categoryStr === 'cardio') {
      return '🏃'
    }
    if (typeStr === 'meditation' || categoryStr === 'meditation') {
      return '🧘'
    }
    if (typeStr === 'workout' || typeStr === 'strength' || categoryStr === 'workout' || categoryStr === 'strength') {
      return '💪'
    }
    if (typeStr === 'nutrition' || categoryStr === 'nutrition') {
      return '🥗'
    }
    if (typeStr === 'general' || categoryStr === 'general') {
      return '🎯'
    }
    
    // Nếu không có type, thử đoán từ targetUnit hoặc description
    if (unitStr.includes('km') || unitStr.includes('m') || unitStr.includes('meter') || descStr.includes('chạy') || descStr.includes('running')) {
      return '🏃'
    }
    if (descStr.includes('thiền') || descStr.includes('meditation')) {
      return '🧘'
    }
    if (descStr.includes('tập') || descStr.includes('workout') || descStr.includes('bài tập')) {
      return '💪'
    }
    if (descStr.includes('ăn') || descStr.includes('nutrition') || descStr.includes('calo')) {
      return '🥗'
    }
    
    // Fallback
    return '🔥'
  }
  // Lấy icon từ type hoặc category hoặc đoán từ context
  const challengeIcon = getIconByType(item)
  const [expanded, setExpanded] = useState(false)
  const [localJoined, setLocalJoined] = useState<boolean>(!!item.joined)
  const joined = localJoined || !!item.joined
  const [showVideoDialog, setShowVideoDialog] = useState(false)
  const [showImageDialog, setShowImageDialog] = useState(false)
  
  // Check if this is a workout-related challenge
  const isWorkoutChallenge = item.type === 'workout' || item.type === 'cardio' || String(item.type || '').toLowerCase().includes('workout')
  const hasImage = isWorkoutChallenge && item.imageUrl
  const hasVideo = isWorkoutChallenge && item.videoUrl
  
  // Convert YouTube URL to embed format
  const getEmbedUrl = (url: string) => {
    if (!url) return ''
    if (url.includes('youtube.com/watch?v=')) {
      const videoId = url.split('v=')[1]?.split('&')[0]
      return videoId ? `https://www.youtube.com/embed/${videoId}` : url
    }
    if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1]?.split('?')[0]
      return videoId ? `https://www.youtube.com/embed/${videoId}` : url
    }
    if (url.includes('youtube.com/embed/')) {
      return url
    }
    return url
  }
  
  return (
    <Box sx={{ position: 'relative' }}>
      <Paper 
        elevation={0}
        sx={{ 
          p: 2,
          borderRadius: '20px',
          background: item.joined 
            ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(20, 184, 166, 0.1) 100%)'
            : 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
          backdropFilter: 'blur(16px)',
          border: item.joined 
            ? '1px solid rgba(16, 185, 129, 0.3)'
            : '1px solid rgba(255,255,255,0.1)',
          transition: 'all 0.3s ease',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: item.joined
              ? '0 12px 30px rgba(16, 185, 129, 0.25)'
              : '0 12px 30px rgba(255,255,255,0.1)',
            borderColor: item.joined ? 'rgba(16, 185, 129, 0.5)' : 'rgba(255,255,255,0.2)'
          }
        }}
      >
      <Stack direction="row" spacing={2} alignItems="flex-start">
        {/* Image or Icon with Difficulty */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.2, flexShrink: 0 }}>
          {hasImage ? (
            <Box
              onClick={() => setShowImageDialog(true)}
              sx={{
                width: 60,
                height: 60,
                borderRadius: '16px',
                overflow: 'hidden',
                border: '2px solid rgba(16, 185, 129, 0.4)',
                boxShadow: item.joined ? '0 0 20px rgba(16, 185, 129, 0.4)' : 'none',
                cursor: 'pointer',
                position: 'relative',
                '&:hover': {
                  opacity: 0.9,
                  transform: 'scale(1.05)',
                  transition: 'all 0.2s'
                }
              }}
            >
              <img
                src={item.imageUrl}
                alt={item.title}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
              />
              {hasVideo && (
                <Box
                  sx={{
                    position: 'absolute',
                    bottom: 4,
                    right: 4,
                    background: 'rgba(0, 0, 0, 0.7)',
                    borderRadius: '50%',
                    width: 24,
                    height: 24,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowVideoDialog(true)
                  }}
                >
                  <PlayArrow sx={{ fontSize: 14, color: '#fff' }} />
                </Box>
              )}
            </Box>
          ) : (
            <Box sx={{ 
              width: 60, 
              height: 60,
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(20, 184, 166, 0.2))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              border: '2px solid rgba(16, 185, 129, 0.4)',
              boxShadow: item.joined ? '0 0 20px rgba(16, 185, 129, 0.4)' : 'none',
            }}>
              {challengeIcon}
            </Box>
          )}
          {/* Difficulty display */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.8 }}>
            {item.difficulty === 'hard' ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.4 }}>
                <Box sx={{ fontSize: '16px', lineHeight: 1, display: 'flex', justifyContent: 'center' }}>⭐</Box>
                <Box sx={{ display: 'flex', gap: 0.5, fontSize: '16px', lineHeight: 1, justifyContent: 'center' }}>
                  <span>⭐</span>
                  <span>⭐</span>
                </Box>
              </Box>
            ) : (
              <Box sx={{ fontSize: item.difficulty === 'easy' ? '20px' : '16px', lineHeight: 1, display: 'flex', justifyContent: 'center' }}>
                {item.difficulty === 'easy' ? '⭐' : '⭐⭐'}
              </Box>
            )}
            <Typography 
              variant="caption" 
              sx={{ 
                fontSize: '12px',
                color: item.difficulty === 'easy' ? 'rgba(34, 197, 94, 0.9)' :
                       item.difficulty === 'medium' ? 'rgba(234, 179, 8, 0.9)' :
                       'rgba(239, 68, 68, 0.9)',
                fontWeight: 600,
                textAlign: 'center',
                lineHeight: 1.2
              }}
            >
              {item.difficulty === 'easy' ? 'Cơ bản' :
               item.difficulty === 'medium' ? 'Trung bình' :
               'Nâng cao'}
            </Typography>
          </Box>
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '15px', mb: 0.5 }}>
            {item.title}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px', display: 'block', mb: 1.5 }}>
            {item.description}
          </Typography>
          {/* Compact meta */}
          <Stack direction="row" spacing={2} sx={{ mb: 1, flexWrap: 'wrap', rowGap: 0.5 }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              ⏱️ {item.duration}d
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              {(() => {
                const unitRaw = String(item.targetUnit || '')
                const map: Record<string,string> = {
                  seconds: 's', second: 's', s: 's',
                  minutes: 'p', minute: 'p', mins: 'p', min: 'p',
                  days: 'd', day: 'd', d: 'd',
                  kilometers: 'km', kilometer: 'km', kms: 'km', km: 'km',
                  metres: 'm', meters: 'm', meter: 'm', m: 'm'
                }
                const short = map[unitRaw.toLowerCase()] || unitRaw
                return `🎯 ${item.targetValue} ${short}`
              })()}
            </Typography>
            {(() => {
              const rewardField: any = (item as any).rewardPoints ?? (item as any).points
              const reward = rewardField ?? ((typeof item.reward === 'object' && item.reward)
                ? (item.reward as any).points ?? (item.reward as any).value ?? ''
                : item.reward)
              return reward ? (
                <Typography variant="caption" sx={{ color: '#10b981', fontWeight: 700 }}>
                  ⭐ +{reward}
                </Typography>
              ) : null
            })()}
          </Stack>
          {/* Sub tasks list (optional) */}
          {Array.isArray(item.tasks) && item.tasks.length > 0 && (
            <Box sx={{ mt: 1 }}>
              {item.tasks.slice(0, 4).map((t, i) => (
                <Stack key={i} direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#10b981' }}>•</Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                    {t.title}
                  </Typography>
                  {t.targetValue !== undefined && (
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                      – {t.targetValue} {String(t.targetUnit || '').toLowerCase()}
                    </Typography>
                  )}
                </Stack>
              ))}
              {item.tasks.length > 4 && (
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                  +{item.tasks.length - 4} mục khác
                </Typography>
              )}
            </Box>
          )}
          <Box>
            <Box sx={{ 
              height: 10, 
              borderRadius: '12px',
              bgcolor: 'rgba(255,255,255,0.1)',
              overflow: 'hidden',
              position: 'relative',
              mb: 0.75
            }}>
              <Box sx={{
                height: '100%',
                width: `${item.progress || 0}%`,
                background: 'linear-gradient(90deg, #10b981 0%, #14b8a6 100%)',
                borderRadius: '12px',
                boxShadow: '0 0 12px rgba(16, 185, 129, 0.6)',
                transition: 'width 0.5s ease',
                position: 'relative',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                  animation: 'shimmer 2s infinite'
                },
                '@keyframes shimmer': {
                  '0%': { transform: 'translateX(-100%)' },
                  '100%': { transform: 'translateX(100%)' }
                }
              }} />
            </Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
              <Typography variant="caption" sx={{ color: '#10b981', fontWeight: 700, fontSize: '12px', whiteSpace: 'nowrap' }}>
                {item.progress || 0}% hoàn thành
              </Typography>
              <Button 
                size="small"
                variant={joined ? 'contained' : 'outlined'}
                onClick={() => {
                  if (joined) {
                    setExpanded(prev => !prev)
                    return
                  }
                  onJoin(item.id)
                  setLocalJoined(true)
                }}
                sx={{
                  borderRadius: '12px',
                  px: 2,
                  py: 0.75,
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                  ...(joined ? {
                    background: 'linear-gradient(135deg, #10b981 0%, #14b8a6 100%)',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
                      boxShadow: '0 6px 16px rgba(16, 185, 129, 0.5)'
                    }
                  } : {
                    borderColor: 'rgba(16, 185, 129, 0.5)',
                    color: '#10b981',
                    '&:hover': {
                      bgcolor: 'rgba(16, 185, 129, 0.15)',
                      borderColor: 'rgba(16, 185, 129, 0.7)'
                    }
                  })
                }}
              >
                {joined ? 'Đang tham gia' : '+ Tham gia'}
              </Button>
              {joined && (item.progress || 0) >= 100 && !expanded && (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => onComplete(item)}
                  sx={{
                    ml: 1,
                    borderColor: 'rgba(16,185,129,0.5)',
                    color: '#10b981',
                    borderRadius: '12px',
                    px: 2,
                    py: 0.75,
                    fontSize: '12px',
                    fontWeight: 700,
                    textTransform: 'none',
                    '&:hover': { bgcolor: 'rgba(16,185,129,0.15)' }
                  }}
                >
                  ✓ Hoàn thành
                </Button>
              )}
            </Stack>
          </Box>
        </Box>
      </Stack>
    </Paper>
    {/* Expanded content overlay - không làm thay đổi kích thước box */}
    {joined && expanded && (
      <Box 
        sx={{ 
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          mt: 1,
          p: 2,
          borderRadius: '16px',
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(20, 184, 166, 0.15) 100%)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
          zIndex: 10,
          opacity: expanded ? 1 : 0,
          transform: expanded ? 'translateY(0)' : 'translateY(-10px)',
          transition: 'opacity 0.3s ease-out, transform 0.3s ease-out'
        }}
      >
        {Array.isArray(item.tasks) && item.tasks.length > 0 && (
          <Box sx={{ pl: 0.5, mb: 1.5 }}>
            {item.tasks.map((t, i) => (
              <Stack key={i} direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#10b981' }}>•</Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                  {t.title}
                </Typography>
                {t.targetValue !== undefined && (
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                    – {t.targetValue} {String(t.targetUnit || '').toLowerCase()}
                  </Typography>
                )}
              </Stack>
            ))}
          </Box>
        )}
        {(item.progress || 0) >= 100 && (
          <Button
            size="small"
            variant="outlined"
            onClick={() => onComplete(item)}
            fullWidth
            sx={{
              mb: 1.5,
              borderColor: 'rgba(16,185,129,0.5)',
              color: '#10b981',
              borderRadius: '12px',
              px: 2,
              py: 0.75,
              fontSize: '12px',
              fontWeight: 700,
              textTransform: 'none',
              '&:hover': { bgcolor: 'rgba(16,185,129,0.15)' }
            }}
          >
            ✓ Hoàn thành
          </Button>
        )}
        <Button
          size="small"
          variant="outlined"
          onClick={() => {
            if (window.confirm('Bạn có chắc chắn muốn hủy tham gia thử thách này?')) {
              onLeave(item.id)
            }
          }}
          sx={{
            width: '100%',
            borderColor: 'rgba(239, 68, 68, 0.5)',
            color: '#ef4444',
            borderRadius: '12px',
            px: 2,
            py: 0.75,
            fontSize: '12px',
            fontWeight: 700,
            textTransform: 'none',
            '&:hover': {
              bgcolor: 'rgba(239, 68, 68, 0.15)',
              borderColor: 'rgba(239, 68, 68, 0.7)'
            }
          }}
        >
          Hủy tham gia
        </Button>
      </Box>
    )}
    
    {/* Image Dialog */}
    <Dialog
      open={showImageDialog}
      onClose={() => setShowImageDialog(false)}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#0F1115',
          borderRadius: '20px'
        }
      }}
    >
      <DialogTitle sx={{ color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">{item.title}</Typography>
        <IconButton onClick={() => setShowImageDialog(false)} sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt={item.title}
            style={{
              width: '100%',
              height: 'auto',
              borderRadius: '12px'
            }}
          />
        )}
        {hasVideo && (
          <Button
            fullWidth
            variant="contained"
            startIcon={<PlayArrow />}
            onClick={() => {
              setShowImageDialog(false)
              setShowVideoDialog(true)
            }}
            sx={{
              mt: 2,
              py: 1.5,
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #10b981 0%, #14b8a6 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)'
              }
            }}
          >
            Xem video hướng dẫn
          </Button>
        )}
      </DialogContent>
    </Dialog>
    
    {/* Video Dialog */}
    <Dialog
      open={showVideoDialog}
      onClose={() => setShowVideoDialog(false)}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#0F1115',
          borderRadius: '20px'
        }
      }}
    >
      <DialogTitle sx={{ color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Video hướng dẫn: {item.title}</Typography>
        <IconButton onClick={() => setShowVideoDialog(false)} sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        {item.videoUrl && (
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              paddingBottom: '56.25%', // 16:9 aspect ratio
              height: 0,
              overflow: 'hidden',
              borderRadius: '12px',
              bgcolor: '#000'
            }}
          >
            {item.videoUrl.includes('youtube.com') || item.videoUrl.includes('youtu.be') ? (
              <iframe
                src={getEmbedUrl(item.videoUrl)}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  border: 'none'
                }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                src={item.videoUrl}
                controls
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%'
                }}
              />
            )}
          </Box>
        )}
      </DialogContent>
    </Dialog>
    </Box>
  )
}

export function Challenges() {
  const navigate = useNavigate()
  const { challenges: firebaseChallenges, loading: challengesLoading } = useChallenges()
  const { userChallenges, loading: userChallengesLoading, joinChallenge, leaveChallenge, updateProgress } = useUserChallenges()
  const [overallProgress, setOverallProgress] = useState({ completed: 0, total: 0, percentage: 0 })
  const [congratulationMessage, setCongratulationMessage] = useState<string>('')
  const [showCongratulation, setShowCongratulation] = useState(false)
  const previousCompletedCountRef = useRef<number>(0)
  const previousTotalRef = useRef<number>(0)

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Calculate overall progress and detect completion
  useEffect(() => {
    const completed = userChallenges.filter(uc => uc.status === 'completed').length
    const total = firebaseChallenges.length
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0
    
    const prevCompleted = previousCompletedCountRef.current
    
    // Detect when a challenge is completed (completed count increased)
    if (completed > prevCompleted && prevCompleted > 0) {
      const newlyCompleted = completed - prevCompleted
      
      // Check if all challenges are completed
      if (completed === total && total > 0) {
        // All challenges completed - show grand congratulation
        handleAllChallengesCompleted(total)
      } else {
        // Single challenge completed
        handleChallengeCompleted(newlyCompleted, completed, total)
      }
    }
    
    previousCompletedCountRef.current = completed
    previousTotalRef.current = total
    setOverallProgress({ completed, total, percentage })
  }, [userChallenges, firebaseChallenges])

  // Handle single challenge completion
  const handleChallengeCompleted = async (_newlyCompleted: number, totalCompleted: number, totalChallenges: number) => {
    try {
      // Play celebration sound
      playCelebrationSound()
      
      // Generate AI congratulation for challenge
      const context = {
        activityType: 'challenge' as const,
        completedChallenges: totalCompleted,
        totalChallenges: totalChallenges
      }
      
      const message = await generateAICongratulation(context)
      const congratulationMsg = `${message}\n\nBạn đã hoàn thành ${totalCompleted}/${totalChallenges} thử thách!`
      
      setCongratulationMessage(congratulationMsg)
      setShowCongratulation(true)
      
      // Speak the message
      setTimeout(() => {
        speakCongratulation(congratulationMsg)
      }, 300)
      
      // Auto-hide after 8 seconds
      setTimeout(() => {
        setShowCongratulation(false)
        setCongratulationMessage('')
      }, 8000)
    } catch (error) {
      console.error('Error generating challenge congratulation:', error)
      const fallback = `🏆 Chúc mừng! Bạn đã hoàn thành ${totalCompleted}/${totalChallenges} thử thách!`
      setCongratulationMessage(fallback)
      setShowCongratulation(true)
      setTimeout(() => speakCongratulation(fallback), 300)
      setTimeout(() => {
        setShowCongratulation(false)
        setCongratulationMessage('')
      }, 8000)
    }
  }

  // Handle all challenges completed
  const handleAllChallengesCompleted = async (totalChallenges: number) => {
    try {
      // Play celebration sound
      playCelebrationSound()
      
      // Grand congratulation message
      const grandMessages = [
        `🏆 XUẤT SẮC! Bạn đã hoàn thành TẤT CẢ ${totalChallenges} thử thách! Bạn thật phi thường!`,
        `🎊 CHÚC MỪNG! Bạn là người chiến thắng! Đã chinh phục ${totalChallenges} thử thách!`,
        `⭐ TUYỆT VỜI! Bạn đã hoàn thành 100% thử thách! Thành tựu đáng kinh ngạc!`,
      ]
      
      const message = grandMessages[Math.floor(Math.random() * grandMessages.length)]
      setCongratulationMessage(message)
      setShowCongratulation(true)
      
      // Speak the message
      setTimeout(() => {
        speakCongratulation(message)
      }, 300)
      
      // Auto-hide after 10 seconds (longer for grand achievement)
      setTimeout(() => {
        setShowCongratulation(false)
        setCongratulationMessage('')
      }, 10000)
    } catch (error) {
      console.error('Error showing grand congratulation:', error)
    }
  }

  // Merge Firebase challenges with user progress
  const challenges = firebaseChallenges.map(challenge => {
    const userChallenge = userChallenges.find(uc => {
      // Primary: exact match on challengeId
      if (uc.challengeId === challenge.id) return true
      // Fallback: userChallenge.id pattern '<uid>:<challengeId>' endsWith ':<challengeId>'
      if (typeof uc.id === 'string' && uc.id.endsWith(`:${challenge.id}`)) return true
      // Fallback: numeric/string coercion equality
      return String(uc.challengeId) === String((challenge as any).code || '')
    })
    return {
      ...challenge,
      progress: Math.round(userChallenge?.progress || 0),
      joined: !!userChallenge
    }
  })

  const loading = challengesLoading || userChallengesLoading

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 0, pb: 10 }}>
      {/* Modern Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Box>
          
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
          🏆 Thử thách
        </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '13px' }}>
            Chinh phục mục tiêu của bạn
          </Typography>
        </Box>
        <IconButton 
          onClick={() => navigate('/ranking')}
          sx={{
            bgcolor: 'rgba(16, 185, 129, 0.2)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            '&:hover': {
              bgcolor: 'rgba(16, 185, 129, 0.3)',
              boxShadow: '0 0 20px rgba(16, 185, 129, 0.5)',
              transform: 'scale(1.05)'
            },
            transition: 'all 0.3s ease'
          }}
        >
          <EmojiEventsIcon sx={{ color: '#10b981' }} />
        </IconButton>
      </Stack>

      {/* Overall Progress Card with Gradient */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 3,
          borderRadius: '24px',
          mb: 3,
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(20, 184, 166, 0.15) 50%, rgba(59, 130, 246, 0.15) 100%)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          boxShadow: '0 12px 40px rgba(16, 185, 129, 0.2)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Box sx={{
          position: 'absolute',
          top: -100,
          right: -100,
          width: 200,
          height: 200,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(16, 185, 129, 0.3) 0%, transparent 70%)',
          filter: 'blur(60px)'
        }} />
        <Box sx={{ position: 'relative' }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: '18px', mb: 0.5 }}>
                Tiến độ tổng thể
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>
                Hoàn thành <span style={{ color: '#10b981', fontSize: '18px', fontWeight: 800 }}>{overallProgress.completed}/{overallProgress.total}</span> thử thách
              </Typography>
            </Box>
            <Box sx={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #10b981, #14b8a6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              boxShadow: '0 8px 24px rgba(16, 185, 129, 0.5)',
              border: '3px solid rgba(255,255,255,0.2)'
            }}>
              🎯
            </Box>
          </Stack>
          <Box sx={{ 
            height: 14, 
            borderRadius: '16px',
            bgcolor: 'rgba(0,0,0,0.3)',
            overflow: 'hidden',
            position: 'relative',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <Box sx={{
              height: '100%',
              width: `${overallProgress.percentage}%`,
              background: 'linear-gradient(90deg, #10b981 0%, #14b8a6 50%, #3b82f6 100%)',
              borderRadius: '16px',
              boxShadow: '0 0 16px rgba(16, 185, 129, 0.8)',
              transition: 'width 1s ease',
              position: 'relative',
              '&::after': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
                animation: 'shimmer 2s infinite'
              }
            }} />
          </Box>
          <Typography variant="caption" sx={{ color: '#10b981', fontWeight: 700, mt: 1, display: 'block', textAlign: 'right' }}>
            {overallProgress.percentage}% hoàn thành
          </Typography>
        </Box>
      </Paper>

      {/* Challenges List */}
      <Stack spacing={2.5}>
        {loading ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
              Đang tải thử thách...
            </Typography>
          </Box>
        ) : challenges.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
              Chưa có thử thách nào
            </Typography>
          </Box>
        ) : (
          challenges.map((c) => (
            <ChallengeCard 
              key={c.id} 
              item={c} 
              onJoin={async (id) => {
                try {
                  console.log('🎯 Joining challenge:', id)
                  const result = await joinChallenge(id)
                  console.log('✅ Join challenge result:', result)
                  alert('Đã tham gia thử thách!')
                } catch (e) {
                  console.error('❌ joinChallenge error', e)
                  alert('Có lỗi xảy ra khi tham gia thử thách. Vui lòng thử lại.')
                }
              }}
              onLeave={async (id) => {
                try {
                  console.log('🎯 Leaving challenge:', id)
                  await leaveChallenge(id)
                  console.log('✅ Leave challenge success')
                  
                  // Đợi một chút để đảm bảo Firestore đã cập nhật
                  await new Promise(resolve => setTimeout(resolve, 500))
                  
                  alert('Đã hủy tham gia thử thách!')
                  
                  // Tự động reload trang để cập nhật trạng thái
                  window.location.reload()
                } catch (e) {
                  console.error('❌ leaveChallenge error', e)
                  alert('Có lỗi xảy ra khi hủy tham gia thử thách. Vui lòng thử lại.')
                }
              }}
              onComplete={async (challenge) => {
                try {
                  const uc = userChallenges.find(uc => uc.challengeId === challenge.id)
                  if (uc) {
                    await updateProgress(uc.id!, 100, challenge.targetValue)
                    // Congratulation will be handled by useEffect when status changes
                  }
                } catch (e) {
                  console.error('complete challenge error', e)
                  alert('Có lỗi xảy ra khi hoàn thành thử thách. Vui lòng thử lại.')
                }
              }}
            />
          ))
        )}
      </Stack>
      
      {/* Add New Challenge Button */}
      <Paper
        elevation={0}
        sx={{
          mt: 3,
          p: 2.5,
          borderRadius: '18px',
          border: '2px dashed rgba(16, 185, 129, 0.3)',
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05), rgba(20, 184, 166, 0.02))',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          '&:hover': {
            borderColor: 'rgba(16, 185, 129, 0.6)',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(20, 184, 166, 0.05))',
            transform: 'translateY(-2px)'
          }
        }}
        onClick={() => {
          console.log('Test update progress')
          alert('Tính năng cập nhật tiến độ đang được phát triển!')
        }}
      >
        <Typography variant="body2" sx={{ fontWeight: 700, color: '#10b981', fontSize: '15px' }}>
          ➕ Khám phá thêm thử thách mới
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(16, 185, 129, 0.7)', fontSize: '12px', mt: 1, display: 'block' }}>
          (Click để test cập nhật tiến độ)
        </Typography>
      </Paper>

      {/* Congratulation Dialog */}
      <Dialog
        open={showCongratulation}
        onClose={() => {
          setShowCongratulation(false)
          setCongratulationMessage('')
        }}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            background: 'linear-gradient(135deg, rgba(0, 255, 178, 0.15) 0%, rgba(0, 223, 162, 0.15) 100%)',
            backdropFilter: 'blur(20px)',
            border: '2px solid rgba(0, 255, 178, 0.3)',
            borderRadius: '20px',
            boxShadow: '0 8px 32px rgba(0, 255, 178, 0.2)'
          }
        }}
      >
        <DialogContent sx={{ p: 3, textAlign: 'center', position: 'relative' }}>
          {/* Speaker button to replay speech */}
          <IconButton
            onClick={() => speakCongratulation(congratulationMessage)}
            sx={{
              position: 'absolute',
              top: 12,
              right: 12,
              background: 'rgba(0, 255, 178, 0.2)',
              color: '#00FFB2',
              width: 40,
              height: 40,
              '&:hover': {
                background: 'rgba(0, 255, 178, 0.3)',
                transform: 'scale(1.1)',
                boxShadow: '0 0 15px rgba(0, 255, 178, 0.5)'
              }
            }}
          >
            <VolumeUp sx={{ fontSize: 20 }} />
          </IconButton>

          <motion.div
            animate={{ 
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <Typography
              variant="h4"
              sx={{
                fontSize: '48px',
                mb: 2,
                filter: 'drop-shadow(0 0 8px rgba(0, 255, 178, 0.5))'
              }}
            >
              🎉
            </Typography>
          </motion.div>
          
          <Stack spacing={1.5}>
            <Typography
              variant="h6"
              sx={{
                color: '#00FFB2',
                fontFamily: 'Poppins, Inter, sans-serif',
                fontWeight: 700,
                fontSize: '18px',
                textShadow: '0 0 10px rgba(0, 255, 178, 0.3)',
                lineHeight: 1.4,
                pr: 2
              }}
            >
              {congratulationMessage.split('\n\n')[0]}
            </Typography>
            {congratulationMessage.includes('\n\n') && (
              <Typography
                variant="body1"
                sx={{
                  color: 'rgba(255, 255, 255, 0.9)',
                  fontFamily: 'Poppins, Inter, sans-serif',
                  fontWeight: 600,
                  fontSize: '16px',
                  lineHeight: 1.4
                }}
              >
                {congratulationMessage.split('\n\n')[1]}
              </Typography>
            )}
          </Stack>
        </DialogContent>
      </Dialog>
    </Container>
  )
}