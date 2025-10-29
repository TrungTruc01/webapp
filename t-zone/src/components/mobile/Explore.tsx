import { useMemo, useState, useEffect, useCallback } from 'react'
import { Box, Chip, Container, IconButton, InputBase, Paper, Stack, Typography, Button, SwipeableDrawer, Divider } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import FavoriteIcon from '@mui/icons-material/Favorite'
import ShareIcon from '@mui/icons-material/Share'
import FilterListIcon from '@mui/icons-material/FilterList'
import { useAuth } from '../../hooks/useFirebase'
import { favoritesService } from '../../services/favoritesService'

type Workout = {
  id: string
  title: string
  durationMin: number
  level: 'Dễ' | 'Trung bình' | 'Khó'
  category: 'Giảm cân' | 'Tăng cơ' | 'Giữ dáng' | 'Thư giãn'
  thumbnail?: string
}

const MOCK_WORKOUTS: Workout[] = [
  { id: 'w1', title: 'Cardio 15p đốt mỡ', durationMin: 15, level: 'Dễ', category: 'Giảm cân' },
  { id: 'w2', title: 'Chạy bền 30p', durationMin: 30, level: 'Trung bình', category: 'Giữ dáng' },
  { id: 'w3', title: 'Yoga giãn cơ 20p', durationMin: 20, level: 'Dễ', category: 'Thư giãn' },
  { id: 'w4', title: 'HIIT 12p nâng cao', durationMin: 12, level: 'Khó', category: 'Giảm cân' },
  { id: 'w5', title: 'Bodyweight toàn thân 25p', durationMin: 25, level: 'Trung bình', category: 'Tăng cơ' },
]

const goals = ['Giảm cân', 'Tăng cơ', 'Giữ dáng', 'Thư giãn'] as const
const levels = ['Dễ', 'Trung bình', 'Khó'] as const
const durations = ['Ngắn', 'Trung bình', 'Dài'] as const

export function Explore() {
  const [query, setQuery] = useState('')
  const [goal, setGoal] = useState<string>('')
  const [level, setLevel] = useState<string>('')
  const [duration, setDuration] = useState<string>('')
  const [favorites, setFavorites] = useState<Record<string, boolean>>({})
  const [filterOpen, setFilterOpen] = useState(false)
  const { user } = useAuth()

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Subscribe to favorites of current user and mirror into local state
  useEffect(() => {
    if (!user) {
      setFavorites({})
      return
    }
    const unsubscribe = favoritesService.subscribeToFavorites(user.uid, (list) => {
      const map: Record<string, boolean> = {}
      list.forEach((f) => { map[f.exerciseId] = true })
      setFavorites(map)
    })
    return unsubscribe
  }, [user])

  const toggleFavorite = useCallback(async (workout: Workout) => {
    if (!user) return
    const isFav = !!favorites[workout.id]
    // optimistic UI
    setFavorites(prev => ({ ...prev, [workout.id]: !isFav }))
    try {
      if (isFav) {
        await favoritesService.removeFavorite(user.uid, workout.id)
      } else {
        await favoritesService.addFavorite(user.uid, {
          exerciseId: workout.id,
          name: workout.title,
          type: 'workout',
          level: workout.level,
          image: workout.thumbnail || ''
        })
      }
    } catch (e) {
      // rollback on error
      setFavorites(prev => ({ ...prev, [workout.id]: isFav }))
    }
  }, [user, favorites])

  const items = useMemo(() => {
    return MOCK_WORKOUTS.filter((w) =>
      (query ? w.title.toLowerCase().includes(query.toLowerCase()) : true)
      && (goal ? w.category === goal : true)
      && (level ? w.level === level : true)
      && (duration ? (
        duration === 'Ngắn' ? w.durationMin <= 15 : duration === 'Trung bình' ? (w.durationMin > 15 && w.durationMin <= 30) : w.durationMin > 30
      ) : true)
    )
  }, [query, goal, level, duration])

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2 }}>
      {/* Modern Glass Search Bar */}
      <Paper 
        elevation={0}
        sx={{ 
          px: 2, 
          py: 1.5,
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(20, 184, 166, 0.05) 100%)',
          backdropFilter: 'blur(16px)',
          borderRadius: '20px',
          border: '1px solid rgba(16, 185, 129, 0.2)',
          boxShadow: '0 8px 24px rgba(16, 185, 129, 0.1)'
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Box sx={{
            width: 40,
            height: 40,
            borderRadius: '14px',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(20, 184, 166, 0.2))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(16, 185, 129, 0.3)'
          }}>
            <SearchIcon sx={{ color: '#10b981', fontSize: 22 }} />
          </Box>
          <InputBase 
            fullWidth 
            placeholder="Tìm bài tập hoặc chủ đề..." 
            value={query} 
            onChange={(e) => setQuery(e.target.value)} 
            sx={{ 
              color: 'white', 
              fontSize: '15px',
              fontWeight: 500,
              '& ::placeholder': {
                color: 'rgba(255,255,255,0.5)',
                opacity: 1
              }
            }} 
          />
          <IconButton 
            color="inherit" 
            onClick={() => setFilterOpen(true)}
            sx={{
              bgcolor: 'rgba(16, 185, 129, 0.2)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              '&:hover': {
                bgcolor: 'rgba(16, 185, 129, 0.3)',
                boxShadow: '0 0 15px rgba(16, 185, 129, 0.4)'
              }
            }}
          >
            <FilterListIcon />
          </IconButton>
        </Stack>
      </Paper>

      {/* Personalized AI suggestions */}
      <Box sx={{ 
        mt: 2.5, 
        p: 2, 
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(147, 51, 234, 0.1))',
        backdropFilter: 'blur(12px)',
        borderRadius: '18px',
        border: '1px solid rgba(59, 130, 246, 0.2)'
      }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{ fontSize: '24px' }}>🤖</Box>
          <Box>
            <Typography variant="caption" sx={{ color: '#60a5fa', fontWeight: 700, fontSize: '10px' }}>✨ PHÙ HỢP VỚI BẠN</Typography>
            <Typography variant="body2" sx={{ fontSize: '13px', fontWeight: 600, mt: 0.3 }}>
              Bạn hay chạy bộ → Gợi ý bài tập <span style={{ color: '#10b981' }}>tăng sức bền</span> & <span style={{ color: '#10b981' }}>yoga giãn cơ</span>
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Modern Workout Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 2.5, mt: 2.5 }}>
        {items.map((w) => {
          const levelColors = {
            'Dễ': { bg: 'rgba(34, 197, 94, 0.15)', border: 'rgba(34, 197, 94, 0.3)', text: '#22c55e' },
            'Trung bình': { bg: 'rgba(251, 146, 60, 0.15)', border: 'rgba(251, 146, 60, 0.3)', text: '#fb923c' },
            'Khó': { bg: 'rgba(239, 68, 68, 0.15)', border: 'rgba(239, 68, 68, 0.3)', text: '#ef4444' }
          }
          const colors = levelColors[w.level]
          
          return (
            <Paper 
              key={w.id} 
              elevation={0}
              sx={{ 
                p: 0,
                borderRadius: '22px',
                overflow: 'hidden',
                background: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,255,255,0.1)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 12px 30px rgba(16, 185, 129, 0.2)',
                  border: '1px solid rgba(16, 185, 129, 0.3)'
                }
              }}
            >
              {/* Image placeholder with gradient overlay */}
              <Box sx={{ 
                height: 140, 
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(20, 184, 166, 0.2), rgba(59, 130, 246, 0.2))',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '48px'
              }}>
                💪
                <IconButton 
                  size="small" 
                  sx={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    bgcolor: 'rgba(0,0,0,0.5)',
                    backdropFilter: 'blur(8px)',
                    border: favorites[w.id] ? '2px solid #ef4444' : '1px solid rgba(255,255,255,0.2)',
                    '&:hover': {
                      bgcolor: 'rgba(0,0,0,0.7)',
                      transform: 'scale(1.1)'
                    }
                  }}
                  onClick={() => toggleFavorite(w)}
                >
                  {favorites[w.id] ? <FavoriteIcon fontSize="small" sx={{ color: '#ef4444' }} /> : <FavoriteBorderIcon fontSize="small" />}
                </IconButton>
              </Box>
              
              <Box sx={{ p: 2 }}>
                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '16px', flex: 1 }}>{w.title}</Typography>
                </Stack>
                
                <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                  <Chip 
                    size="small" 
                    label={`⏱ ${w.durationMin} phút`}
                    sx={{ 
                      bgcolor: 'rgba(16, 185, 129, 0.15)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      color: '#10b981',
                      fontWeight: 600,
                      fontSize: '12px'
                    }}
                  />
                  <Chip 
                    size="small" 
                    label={w.level}
                    sx={{ 
                      bgcolor: colors.bg,
                      border: `1px solid ${colors.border}`,
                      color: colors.text,
                      fontWeight: 600,
                      fontSize: '12px'
                    }}
                  />
                </Stack>
                
                <Stack direction="row" spacing={1.5}>
                  <Button 
                    fullWidth
                    variant="contained"
                    sx={{
                      background: 'linear-gradient(135deg, #10b981 0%, #14b8a6 100%)',
                      borderRadius: '14px',
                      py: 1.2,
                      fontWeight: 700,
                      fontSize: '14px',
                      textTransform: 'none',
                      boxShadow: '0 4px 16px rgba(16, 185, 129, 0.4)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
                        boxShadow: '0 6px 20px rgba(16, 185, 129, 0.5)'
                      }
                    }}
                  >
                    ▶ Bắt đầu
                  </Button>
                  <Button 
                    variant="outlined"
                    sx={{
                      borderRadius: '14px',
                      py: 1.2,
                      px: 2,
                      borderColor: 'rgba(255,255,255,0.2)',
                      color: 'white',
                      fontWeight: 600,
                      fontSize: '13px',
                      textTransform: 'none',
                      minWidth: 'auto',
                      '&:hover': {
                        borderColor: 'rgba(16, 185, 129, 0.5)',
                        bgcolor: 'rgba(16, 185, 129, 0.1)'
                      }
                    }}
                  >
                    +
                  </Button>
                  <IconButton 
                    sx={{ 
                      borderRadius: '14px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      '&:hover': {
                        bgcolor: 'rgba(255,255,255,0.1)',
                        borderColor: 'rgba(255,255,255,0.3)'
                      }
                    }}
                  >
                    <ShareIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Box>
            </Paper>
          )
        })}
      </Box>

      {/* Thematic content */}
      <Box sx={{ mt: 4 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: '16px' }}>🔥 Chuyên đề tuần</Typography>
          <Chip label="Hot" size="small" sx={{ bgcolor: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', fontWeight: 700, fontSize: '11px' }} />
        </Stack>
        <Stack spacing={2}>
          {['Thử thách 7 ngày plank', 'Yoga buổi sáng cho người mới', 'Chạy 5km trong 30 phút'].map((title, i) => (
            <Paper 
              key={i}
              elevation={0}
              sx={{ 
                p: 2.5, 
                borderRadius: '18px',
                background: `linear-gradient(135deg, rgba(16, 185, 129, ${0.1 - i * 0.02}) 0%, rgba(20, 184, 166, ${0.05 - i * 0.01}) 100%)`,
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                transition: 'all 0.3s ease',
                cursor: 'pointer',
                '&:hover': {
                  transform: 'translateX(8px)',
                  borderColor: 'rgba(16, 185, 129, 0.4)',
                  boxShadow: '0 8px 24px rgba(16, 185, 129, 0.2)'
                }
              }}
            >
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(20, 184, 166, 0.2))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px',
                  border: '1px solid rgba(16, 185, 129, 0.3)'
                }}>
                  {i === 0 ? '💪' : i === 1 ? '🧘' : '🏃'}
                </Box>
                <Typography variant="body1" sx={{ fontWeight: 700, flex: 1 }}>{title}</Typography>
                <Typography sx={{ fontSize: '20px' }}>→</Typography>
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Box>

      {/* Highlights */}
      <Box sx={{ mt: 4, mb: 10 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: '16px', mb: 2 }}>⭐ Nổi bật</Typography>
        <Stack direction="row" spacing={2}>
          {['Top bài tập phổ biến', 'Nhiều người yêu thích'].map((title, i) => (
            <Paper 
              key={i}
              elevation={0}
              sx={{ 
                flex: 1,
                p: 2.5, 
                borderRadius: '18px',
                background: i === 0 
                  ? 'linear-gradient(135deg, rgba(251, 146, 60, 0.15), rgba(249, 115, 22, 0.1))'
                  : 'linear-gradient(135deg, rgba(236, 72, 153, 0.15), rgba(219, 39, 119, 0.1))',
                backdropFilter: 'blur(12px)',
                border: i === 0 
                  ? '1px solid rgba(251, 146, 60, 0.3)'
                  : '1px solid rgba(236, 72, 153, 0.3)',
                textAlign: 'center',
                transition: 'all 0.3s ease',
                cursor: 'pointer',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: i === 0
                    ? '0 12px 30px rgba(251, 146, 60, 0.3)'
                    : '0 12px 30px rgba(236, 72, 153, 0.3)'
                }
              }}
            >
              <Box sx={{ fontSize: '32px', mb: 1 }}>{i === 0 ? '🏆' : '❤️'}</Box>
              <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '13px' }}>{title}</Typography>
            </Paper>
          ))}
        </Stack>
      </Box>

      {/* Bottom sheet for filters */}
      <SwipeableDrawer
        anchor="bottom"
        open={filterOpen}
        onOpen={() => setFilterOpen(true)}
        onClose={() => setFilterOpen(false)}
        PaperProps={{ sx: { bgcolor: 'background.paper', borderTopLeftRadius: 12, borderTopRightRadius: 12 } }}
      >
        <Box sx={{ p: 2 }}>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>Bộ lọc</Typography>
          <Typography variant="caption" color="text.secondary">Mục tiêu</Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 1.5 }}>
            {goals.map((g) => (
              <Chip key={g} label={g} onClick={() => setGoal(goal === g ? '' : g)} variant={goal === g ? 'filled' : 'outlined'} color={goal === g ? 'success' : 'default'} />
            ))}
          </Stack>
          <Divider sx={{ opacity: 0.1, my: 1 }} />
          <Typography variant="caption" color="text.secondary">Mức độ</Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 1.5 }}>
            {levels.map((lv) => (
              <Chip key={lv} label={lv} onClick={() => setLevel(level === lv ? '' : lv)} variant={level === lv ? 'filled' : 'outlined'} color={level === lv ? 'success' : 'default'} />
            ))}
          </Stack>
          <Divider sx={{ opacity: 0.1, my: 1 }} />
          <Typography variant="caption" color="text.secondary">Thời lượng</Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 2 }}>
            {durations.map((d) => (
              <Chip key={d} label={d} onClick={() => setDuration(duration === d ? '' : d)} variant={duration === d ? 'filled' : 'outlined'} color={duration === d ? 'success' : 'default'} />
            ))}
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={() => { setGoal(''); setLevel(''); setDuration('') }}>Xoá lọc</Button>
            <Button variant="contained" color="success" onClick={() => setFilterOpen(false)}>Áp dụng</Button>
          </Stack>
        </Box>
      </SwipeableDrawer>
    </Container>
  )
}


