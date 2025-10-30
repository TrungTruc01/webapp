import { Box, Container, IconButton, Paper, Stack, Typography, Button } from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useChallenges, useUserChallenges } from '../../hooks/useFirebase'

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
}

function ChallengeCard({ item, onJoin, onComplete }: { item: ChallengeItem, onJoin: (id: string) => void, onComplete: (ch: ChallengeItem) => void }) {
  const icons = ['🏃', '🧘', '💪', '🔥', '🎯', '⚡']
  const randomIcon = icons[Math.floor(Math.random() * icons.length)]
  const [expanded, setExpanded] = useState(false)
  const [localJoined, setLocalJoined] = useState<boolean>(!!item.joined)
  const joined = localJoined || !!item.joined
  
  return (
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
        <Box sx={{ 
          width: 72, 
          height: 72,
          borderRadius: '18px',
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(20, 184, 166, 0.2))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '32px',
          border: '2px solid rgba(16, 185, 129, 0.4)',
          boxShadow: item.joined ? '0 0 20px rgba(16, 185, 129, 0.4)' : 'none',
          flexShrink: 0
        }}>
          {randomIcon}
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
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="caption" sx={{ color: '#10b981', fontWeight: 700, fontSize: '12px' }}>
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
                  setExpanded(true)
                }}
                sx={{
                  borderRadius: '12px',
                  px: 2,
                  py: 0.75,
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'none',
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
                {joined ? (expanded ? '▼ Đang tham gia' : '▶ Đang tham gia') : '+ Tham gia'}
              </Button>
              {joined && (item.progress || 0) >= 100 && (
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
            {/* Collapsible tasks under join button when joined */}
            {joined && expanded && Array.isArray(item.tasks) && item.tasks.length > 0 && (
              <Box sx={{ mt: 1.25, pl: 0.5 }}>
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
          </Box>
        </Box>
      </Stack>
    </Paper>
  )
}

export function Challenges() {
  const navigate = useNavigate()
  const { challenges: firebaseChallenges, loading: challengesLoading } = useChallenges()
  const { userChallenges, loading: userChallengesLoading, joinChallenge, updateProgress } = useUserChallenges()
  const [overallProgress, setOverallProgress] = useState({ completed: 0, total: 0, percentage: 0 })

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Calculate overall progress
  useEffect(() => {
    const completed = userChallenges.filter(uc => uc.status === 'completed').length
    const total = firebaseChallenges.length
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0
    
    setOverallProgress({ completed, total, percentage })
  }, [userChallenges, firebaseChallenges])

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
          <Typography variant="h5" sx={{ fontWeight: 900, fontSize: '24px', mb: 0.5 }}>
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
              onComplete={async (challenge) => {
                try {
                  const uc = userChallenges.find(uc => uc.challengeId === challenge.id)
                  if (uc) await updateProgress(uc.id!, 100, challenge.targetValue)
                  alert('Bạn đã hoàn thành thử thách!')
                } catch (e) {
                  console.error('complete challenge error', e)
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
    </Container>
  )
}