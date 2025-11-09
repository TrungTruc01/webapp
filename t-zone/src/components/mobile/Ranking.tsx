import { Avatar, Box, Chip, Container, IconButton, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import { useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useUserData } from '../../services/userData'
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { getFirebase } from '../../lib/firebase';

type UserRank = { 
  id: string
  username: string
  name: string
  points: number
  avatar?: string
  level?: string
}

export function Ranking() {
  const navigate = useNavigate()
  const location = useLocation()
  const { uid } = useUserData()
  
  const [scope, setScope] = useState<'week'|'month'|'all'>('week')
  const [loading, setLoading] = useState(true)
  const [rankings, setRankings] = useState<UserRank[]>([])

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Load rankings from Firebase
  useEffect(() => {
    loadRankings()
  }, [scope])

  async function loadRankings() {
    try {
      setLoading(true)
      const { db } = getFirebase();

      // Thời gian lọc theo scope (nếu có completedAt)
      let qBase: any = collection(db, 'user_challenges');
      const now = new Date();
      let fromDate: Date | null = null;
      if (scope === 'week') {
        const d = new Date(now);
        d.setDate(d.getDate() - 7);
        fromDate = d;
      } else if (scope === 'month') {
        const d = new Date(now);
        d.setMonth(d.getMonth() - 1);
        fromDate = d;
      }

      // Xây query cơ bản: ưu tiên completed/progress==100; nếu có completedAt thì lọc theo thời gian
      const queries: any[] = [];
      if (fromDate) {
        // Lọc theo thời gian nếu có completedAt, nếu không có vẫn lấy tất cả rồi filter client
        queries.push(query(qBase, where('completedAt', '>=', Timestamp.fromDate(fromDate))));
      } else {
        queries.push(query(qBase));
      }

      // Thu thập dữ liệu từ tất cả query (trong trường hợp nhiều phạm vi)
      const docs: any[] = [];
      for (const q of queries) {
        const snap = await getDocs(q);
        snap.forEach((d) => docs.push(d));
      }

      // Cộng dồn theo userId cho các bản ghi đã hoàn thành
      const byUser = new Map<string, { id: string; username: string; name: string; points: number; avatar?: string; level?: string }>();

      for (const docSnap of docs) {
        const d = docSnap.data() as any;
        const isDone = d?.progress === 100 || d?.completed === true;
        if (!isDone) continue;

        const userId: string = d.userId || d.uid || d.user_id;
        if (!userId) continue;

        const earned = Number(d.points ?? d.score ?? 0) || 0;
        if (!byUser.has(userId)) {
          byUser.set(userId, {
            id: userId,
            username: d.username || userId,
            name: d.name || d.fullName || d.username || userId.slice(0, 6),
            points: 0,
            avatar: d.avatar || undefined,
            level: d.level || undefined,
          });
        }
        const agg = byUser.get(userId)!;
        agg.points += earned;
      }

      // Chuyển sang mảng và sắp xếp
      const items = Array.from(byUser.values())
        .filter((u) => u.points > 0)
        .sort((a, b) => b.points - a.points)
        .slice(0, 100);

      setRankings(items);
    } catch (error) {
      console.error('Error loading rankings:', error);
      setRankings([]);
    } finally {
      setLoading(false)
    }
  }

  const top3 = rankings.slice(0, 3)
  const others = rankings.slice(3)
  
  // Arrange: Silver (left), Gold (center), Bronze (right)
  const podium = top3.length === 3 ? [top3[1], top3[0], top3[2]] : []

  const getLevelColor = (level?: string) => {
    switch (level) {
      case 'Kim cương': return '#B9F2FF'
      case 'Bạch kim': return '#E8E8E8'
      case 'Vàng': return '#FFD700'
      case 'Bạc': return '#C0C0C0'
      case 'Đồng': return '#CD7F32'
      default: return '#9CA3AF'
    }
  }

  const getMedalEmoji = (rank: number) => {
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return `#${rank}`
  }

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 10 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3, px: 0 }}>
        <IconButton color="inherit" onClick={() => {
          const fromHome = (location.state as any)?.from === 'home'
          if (fromHome) {
            navigate('/')
          } else {
            navigate(-1)
          }
        }}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800}>🏆 Bảng xếp hạng</Typography>
      </Stack>

      {/* Filter Tabs */}
      <Box sx={{ mb: 3, px: 0 }}>
        <ToggleButtonGroup 
          value={scope} 
          exclusive 
          onChange={(_,v)=> v && setScope(v)}
          fullWidth
          sx={{ 
            bgcolor: 'rgba(255,255,255,0.05)',
            borderRadius: 1,
            p: 0.5,
            border: '1px solid rgba(255,255,255,0.1)',
            '& .MuiToggleButton-root': {
              border: 'none',
              borderRadius: 1,
              py: 1.5,
              fontWeight: 700,
              fontSize: '0.95rem',
              textTransform: 'none',
              color: 'rgba(255,255,255,0.7)',
              transition: 'all 0.3s ease',
              '&.Mui-selected': {
                bgcolor: 'rgba(16, 185, 129, 0.3)',
                color: '#10b981',
                boxShadow: '0 4px 16px rgba(16, 185, 129, 0.4)',
                '&:hover': {
                  bgcolor: 'rgba(16, 185, 129, 0.4)'
                }
              },
              '&:hover': {
                bgcolor: 'rgba(255,255,255,0.08)'
              }
            }
          }}
        >
          <ToggleButton value="week">📅 Tuần</ToggleButton>
          <ToggleButton value="month">📆 Tháng</ToggleButton>
          <ToggleButton value="all">🌍 Tổng</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-2"></div>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
            Đang tải...
          </Typography>
        </Box>
      ) : (
        <>
          {/* Top 3 Podium */}
          {podium.length === 3 && (
            <Box sx={{ mb: 4, px: 0 }}>
              {/* Title */}
              <Typography 
                variant="subtitle2" 
                sx={{ 
                  textAlign: 'center',
                  mb: 3,
                  color: 'rgba(255,255,255,0.6)',
                  fontWeight: 600,
                  letterSpacing: 1
                }}
              >
                🏅 TOP 3 XUẤT SẮC NHẤT
              </Typography>

              {/* Podium */}
              <Stack 
                direction="row" 
                justifyContent="center" 
                alignItems="flex-end"
                spacing={2}
                sx={{ position: 'relative' }}
              >
                {podium.map((user, index) => {
                  const rank = index === 1 ? 1 : index === 0 ? 2 : 3
                  const isGold = rank === 1
                  const isSilver = rank === 2
                  
                  const height = isGold ? 220 : isSilver ? 180 : 160
                  const avatarSize = isGold ? 80 : 64
                  const medalColor = isGold ? '#FFD700' : isSilver ? '#C0C0C0' : '#CD7F32'
                  
                  return (
                    <Stack 
                      key={user.id}
                      alignItems="center" 
                      spacing={1}
                      sx={{ 
                        width: '33%',
                        position: 'relative',
                        zIndex: isGold ? 3 : 1
                      }}
                    >
                      {/* Avatar with Glow */}
                      <Box sx={{ position: 'relative', mb: 1 }}>
                        {/* Glow Effect */}
                        {isGold && (
                          <Box 
                            sx={{ 
                              position: 'absolute',
                              inset: -8,
                              borderRadius: '50%',
                              background: `radial-gradient(circle, ${medalColor}60 0%, transparent 70%)`,
                              filter: 'blur(12px)',
                              animation: 'pulse 2s ease-in-out infinite'
                            }} 
                          />
                        )}
                        
                        <Avatar 
                          src={user.avatar}
                          sx={{ 
                            width: avatarSize,
                            height: avatarSize,
                            border: `4px solid ${medalColor}`,
                            boxShadow: `0 0 24px ${medalColor}80`,
                            bgcolor: 'rgba(255,255,255,0.1)',
                            fontSize: isGold ? 32 : 24,
                            fontWeight: 700,
                            position: 'relative',
                            zIndex: 2
                          }}
                        >
                          {user.name?.[0] || '?'}
                        </Avatar>

                        {/* Medal Badge */}
                        <Box
                          sx={{
                            position: 'absolute',
                            bottom: -8,
                            left: '50%',
                            transform: 'translateX(-50%)',
                            bgcolor: medalColor,
                            color: '#000',
                            borderRadius: '50%',
                            width: 32,
                            height: 32,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 900,
                            fontSize: '1.2rem',
                            boxShadow: `0 4px 12px ${medalColor}60`,
                            border: '2px solid #000',
                            zIndex: 3
                          }}
                        >
                          {getMedalEmoji(rank)}
                        </Box>
                      </Box>

                      {/* Name */}
                      <Typography 
                        variant={isGold ? 'subtitle1' : 'subtitle2'}
                        fontWeight={900}
                        sx={{ 
                          textAlign: 'center',
                          color: isGold ? medalColor : '#fff',
                          textShadow: isGold ? `0 0 8px ${medalColor}80` : 'none'
                        }}
                      >
                        {user.name}
                      </Typography>

                      {/* Points */}
                      <Chip 
                        label={`${user.points.toLocaleString()} điểm`}
                        size="small"
                        sx={{ 
                          bgcolor: `${medalColor}20`,
                          color: medalColor,
                          fontWeight: 700,
                          border: `1px solid ${medalColor}`,
                          fontSize: '0.75rem'
                        }}
                      />

                      {/* Podium Base */}
                      <Paper
                        sx={{
                          width: '100%',
                          height: height - avatarSize - 60,
                          mt: 2,
                          background: `linear-gradient(180deg, ${medalColor}40 0%, ${medalColor}10 100%)`,
                          border: `2px solid ${medalColor}`,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          position: 'relative',
                          overflow: 'hidden'
                        }}
                      >
                        {/* Rank Number */}
                        <Typography 
                          variant="h2" 
                          fontWeight={900}
                          sx={{ 
                            color: `${medalColor}60`,
                            fontSize: isGold ? '4rem' : '3rem'
                          }}
                        >
                          {rank}
                        </Typography>

                        {/* Sparkles for Gold */}
                        {isGold && (
                          <>
                            <Box sx={{ position: 'absolute', top: 10, left: 10, fontSize: '1.5rem' }}>✨</Box>
                            <Box sx={{ position: 'absolute', top: 10, right: 10, fontSize: '1.5rem' }}>✨</Box>
                            <Box sx={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', fontSize: '1.5rem' }}>⭐</Box>
                          </>
                        )}
                      </Paper>
                    </Stack>
                  )
                })}
              </Stack>
            </Box>
          )}

          {/* Rest of Rankings */}
          <Box sx={{ px: 0 }}>
            <Typography 
              variant="subtitle2" 
              sx={{ 
                mb: 2,
                color: 'rgba(255,255,255,0.6)',
                fontWeight: 600
              }}
            >
              📋 XẾP HẠNG TIẾP THEO
            </Typography>

            <Stack spacing={1.5}>
              {others.map((user, idx) => {
                const rank = idx + 4
                const isCurrentUser = user.id === uid
                
                return (
                  <Paper 
                    key={user.id}
                    sx={{ 
                      p: 2,
                      borderRadius: 3,
                      background: isCurrentUser 
                        ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(16, 185, 129, 0.05) 100%)'
                        : 'rgba(255,255,255,0.03)',
                      border: isCurrentUser 
                        ? '2px solid rgba(16, 185, 129, 0.5)'
                        : '1px solid rgba(255,255,255,0.08)',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        bgcolor: 'rgba(255,255,255,0.08)',
                        transform: 'translateX(4px)',
                        boxShadow: isCurrentUser 
                          ? '0 8px 24px rgba(16, 185, 129, 0.3)'
                          : '0 4px 12px rgba(0,0,0,0.3)'
                      }
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={2}>
                      {/* Rank Number */}
                      <Box 
                        sx={{ 
                          minWidth: 32,
                          height: 32,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: 'rgba(255,255,255,0.1)',
                          fontWeight: 900,
                          fontSize: '0.9rem'
                        }}
                      >
                        #{rank}
                      </Box>

                      {/* Avatar */}
                      <Avatar 
                        src={user.avatar}
                        sx={{ 
                          width: 44,
                          height: 44,
                          bgcolor: getLevelColor(user.level) + '40',
                          border: `2px solid ${getLevelColor(user.level)}`,
                          fontWeight: 700
                        }}
                      >
                        {user.name?.[0] || '?'}
                      </Avatar>

                      {/* Name & Level */}
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body1" fontWeight={700}>
                          {user.name}
                          {isCurrentUser && (
                            <Chip 
                              label="Bạn" 
                              size="small"
                              sx={{ 
                                ml: 1,
                                bgcolor: 'rgba(16, 185, 129, 0.3)',
                                color: '#10b981',
                                fontWeight: 700,
                                fontSize: '0.7rem',
                                height: 20
                              }}
                            />
                          )}
                        </Typography>
                        {user.level && (
                          <Typography 
                            variant="caption" 
                            sx={{ 
                              color: getLevelColor(user.level),
                              fontWeight: 600
                            }}
                          >
                            {user.level}
                          </Typography>
                        )}
                      </Box>

                      {/* Points */}
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="h6" fontWeight={900} sx={{ color: '#10b981' }}>
                          {user.points.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                          điểm
                        </Typography>
                      </Box>
                    </Stack>
                  </Paper>
                )
              })}
            </Stack>
          </Box>
        </>
      )}

      {/* CSS Animation for Gold Glow */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.05); }
        }
      `}</style>
    </Container>
  )
}
