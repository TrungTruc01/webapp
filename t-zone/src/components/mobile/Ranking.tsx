import { Avatar, Box, Chip, Container, IconButton, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import { useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useUserData } from '../../services/userData'
import { useAuth } from '../../hooks/useFirebase'
import { collection, getDocs, Timestamp } from 'firebase/firestore'
import { getFirebase } from '../../lib/firebase'
import { getApiBase, isBackendAvailable } from '../../utils/apiConfig'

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
  const { uid, username: currentUsername } = useUserData()
  const { user } = useAuth()
  const currentUserId = user?.uid || uid
  
  const [scope, setScope] = useState<'week'|'month'|'all'>('week')
  const [loading, setLoading] = useState(true)
  const [rankings, setRankings] = useState<UserRank[]>([])

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Load rankings from backend (MySQL) with Firebase fallback
  useEffect(() => {
    loadRankings()
  }, [scope])

  async function loadRankings() {
    try {
      setLoading(true)
      const { auth } = getFirebase()
      const API_BASE = getApiBase()

      // Try backend /api/rankings (MySQL + Firestore) first
      if (API_BASE && await isBackendAvailable()) {
        try {
          const token = await auth.currentUser?.getIdToken()
          const url = new URL(`${API_BASE}/api/rankings`)
          url.searchParams.set('scope', scope)
          if (currentUsername) {
            url.searchParams.set('username', currentUsername)
          }
          const resp = await fetch(url.toString(), {
            method: 'GET',
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined
          })

          if (resp.ok) {
            const payload = await resp.json()
            const rows = Array.isArray(payload.rankings) ? payload.rankings : []
            const fromApi: UserRank[] = rows.map((r: any) => ({
              id: String(r.id ?? r.username ?? ''),
              username: r.username || '',
              name: r.name || r.full_name || r.username || '',
              points: Number(r.points ?? r.total_points ?? 0),
              avatar: r.avatar || r.avatar_url,
              level: r.level
            }))

            setRankings(fromApi)
            return
          } else {
            console.warn('[Mobile Ranking] API /api/rankings returned status', resp.status)
          }
        } catch (apiError) {
          console.warn('[Mobile Ranking] Unable to load rankings from API, falling back to Firebase:', apiError)
        }
      }

      // Fallback: build rankings directly from Firebase challenge state
      const { db: fallbackDb } = getFirebase()

      // Lấy tất cả user_challenge_state (người dùng đã tham gia thử thách)
      const userChallengeStateRef = collection(fallbackDb, 'user_challenge_state')
      const userChallengeStateSnap = await getDocs(userChallengeStateRef)

      console.log('📊 Loading rankings - user_challenge_state count:', userChallengeStateSnap.docs.length);

      // Tập hợp tất cả userId đã tham gia thử thách
      const userIdsSet = new Set<string>();
      const userChallengeData = new Map<string, Array<{ points: number; lastUpdated: any }>>();

      userChallengeStateSnap.docs.forEach((doc) => {
        const state = doc.data() as any;
        let userId = doc.id; // Document ID có thể là chan_username hoặc uid
        
        // Nếu document ID bắt đầu bằng "chan_", lấy username
        if (userId.startsWith('chan_')) {
          userId = userId.replace('chan_', '');
        }
        
        if (!userId) {
          console.warn('⚠️ No userId found in user_challenge_state:', doc.id);
          return;
        }

        // Lấy entries từ state
        const entries = state.entries || {};
        
        // Kiểm tra xem user có tham gia thử thách nào không
        const hasJoinedChallenges = Object.keys(entries).length > 0;
        if (hasJoinedChallenges) {
          userIdsSet.add(userId);
        }

        // Tính điểm từ các thử thách đã hoàn thành
        Object.values(entries).forEach((entry: any) => {
          const isCompleted = entry?.status === 'completed' || entry?.progress === 100;
          if (isCompleted) {
            const earned = Number(entry.points ?? 0) || 0;
            if (earned > 0) {
              if (!userChallengeData.has(userId)) {
                userChallengeData.set(userId, []);
              }
              userChallengeData.get(userId)!.push({
                points: earned,
                lastUpdated: entry.lastUpdated || entry.completedAt || Timestamp.now()
              });
            }
          }
        });
      });

      console.log('📊 Users who joined challenges:', Array.from(userIdsSet));
      console.log('📊 Users with completed challenges:', userChallengeData.size);

      // Lọc theo thời gian nếu cần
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

      // Lấy thông tin user từ collection users
      const usersRef = collection(fallbackDb, 'users')
      const usersSnap = await getDocs(usersRef);
      const usersMap = new Map<string, { username: string; name: string; avatar?: string; level?: string }>();

      usersSnap.docs.forEach((doc) => {
        const d = doc.data() as any;
        const docId = doc.id; // Document ID có thể là username hoặc uid
        const uid = d.uid || docId; // uid field hoặc document ID
        const username = d.username || d.email?.split('@')[0] || docId;
        
        // Map cả username (doc.id) và uid để có thể match
        const userInfo = {
          username: username,
          name: d.fullName || d.name || username || docId.slice(0, 6),
          avatar: d.avatarUrl || d.avatar,
          level: d.level
        };
        
        // Map bằng username (document ID)
        usersMap.set(docId, userInfo);
        // Map bằng username field
        if (username && username !== docId) {
          usersMap.set(username, userInfo);
        }
        // Map bằng uid nếu có
        if (uid && uid !== docId && uid !== username) {
          usersMap.set(uid, userInfo);
        }
      });

      console.log('📊 Total users in database:', usersSnap.docs.length);
      console.log('📊 Users map keys:', Array.from(usersMap.keys()));

      // Tính tổng điểm cho mỗi user (chỉ từ các challenge đã hoàn thành)
      const byUser = new Map<string, { id: string; username: string; name: string; points: number; avatar?: string; level?: string }>();

      // Xử lý tất cả user đã tham gia thử thách (kể cả chưa hoàn thành)
      userIdsSet.forEach((userId) => {
        let totalPoints = 0;

        // Tính điểm từ các challenge đã hoàn thành
        const challenges = userChallengeData.get(userId) || [];
        challenges.forEach((challenge) => {
          // Lọc theo thời gian nếu cần
          if (fromDate) {
            const challengeDate = challenge.lastUpdated?.toDate ? challenge.lastUpdated.toDate() : new Date(challenge.lastUpdated);
            if (challengeDate >= fromDate) {
              totalPoints += challenge.points;
            }
          } else {
            totalPoints += challenge.points;
          }
        });

        // Tìm user info bằng nhiều cách
        let userInfo = usersMap.get(userId);
        
        // Nếu không tìm thấy, thử tìm bằng cách khác
        if (!userInfo) {
          // Thử tìm trong users collection bằng userId
          const userDoc = usersSnap.docs.find(doc => {
            const d = doc.data() as any;
            return doc.id === userId || 
                   d.username === userId || 
                   d.uid === userId ||
                   d.email?.split('@')[0] === userId;
          });
          
          if (userDoc) {
            const d = userDoc.data() as any;
            userInfo = {
              username: d.username || d.email?.split('@')[0] || userDoc.id,
              name: d.fullName || d.name || d.username || d.email?.split('@')[0] || userDoc.id.slice(0, 6),
              avatar: d.avatarUrl || d.avatar,
              level: d.level
            };
          } else {
            // Fallback: tạo user info từ userId
            userInfo = {
              username: userId,
              name: userId.slice(0, 6),
              avatar: undefined,
              level: undefined
            };
          }
        }

        // Thêm user vào ranking (kể cả 0 điểm)
          byUser.set(userId, {
            id: userId,
          username: userInfo.username,
          name: userInfo.name,
          points: totalPoints,
          avatar: userInfo.avatar,
          level: userInfo.level
        });
      });

      // Đảm bảo user hiện tại luôn có trong ranking (nếu đã tham gia thử thách)
      if (currentUserId && userIdsSet.has(currentUserId)) {
        if (!byUser.has(currentUserId)) {
          const currentUserInfo = usersMap.get(currentUserId) || {
            username: currentUserId,
            name: currentUserId.slice(0, 6),
            avatar: undefined,
            level: undefined
          };
          byUser.set(currentUserId, {
            id: currentUserId,
            username: currentUserInfo.username,
            name: currentUserInfo.name,
            points: 0,
            avatar: currentUserInfo.avatar,
            level: currentUserInfo.level
          });
        }
      }

      // Chuyển sang mảng và sắp xếp theo điểm giảm dần
      // Nếu tất cả đều 0 điểm, user hiện tại sẽ ở hạng 1
      const items = Array.from(byUser.values())
        .filter((u) => {
          // Đảm bảo user có thông tin hợp lệ
          return u && (u.username || u.name || u.id);
        })
        .sort((a, b) => {
          // Kiểm tra xem có phải user hiện tại không
          const aIsCurrent = a.id === currentUserId || 
                            a.id === currentUsername ||
                            a.username === currentUserId || 
                            a.username === currentUsername
          const bIsCurrent = b.id === currentUserId || 
                            b.id === currentUsername ||
                            b.username === currentUserId || 
                            b.username === currentUsername
          
          // Sắp xếp theo điểm giảm dần
          if (b.points !== a.points) {
            return b.points - a.points;
          }
          
          // Nếu điểm bằng nhau (đặc biệt là 0 điểm), user hiện tại sẽ được ưu tiên lên đầu
          if (a.points === b.points) {
            if (aIsCurrent && !bIsCurrent) return -1; // User hiện tại lên trước
            if (!aIsCurrent && bIsCurrent) return 1;  // User hiện tại lên trước
          }
          
          // Nếu cả hai đều là hoặc không phải user hiện tại, sắp xếp theo id
          return a.id.localeCompare(b.id);
        })
        .map((user) => {
          // Kiểm tra xem có phải user hiện tại không (so sánh bằng id, username, hoặc uid)
          const isCurrentUser = user.id === currentUserId || 
                                user.id === currentUsername ||
                                user.username === currentUserId || 
                                user.username === currentUsername
          
          return {
            ...user,
            // Thêm "(Tôi)" vào tên nếu là user hiện tại
            name: isCurrentUser ? `${user.username} (Tôi)` : user.name
          }
        })
        .slice(0, 100);

      console.log('📊 Rankings loaded:', {
        totalUsers: items.length,
        currentUserId,
        userIdsSet: Array.from(userIdsSet),
        byUserKeys: Array.from(byUser.keys()),
        items: items.map(u => ({ id: u.id, username: u.username, name: u.name, points: u.points })),
        currentUserRank: items.findIndex(u => u.id === currentUserId || u.username === currentUserId) + 1
      });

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
  // Hiển thị podium nếu có ít nhất 1 người
  const podium = top3.length >= 1 ? (top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3) : []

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
          {/* Top 3 Podium - Hiển thị nếu có ít nhất 1 người */}
          {podium.length > 0 && (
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
                {podium.length === 3 ? '🏅 TOP 3 XUẤT SẮC NHẤT' : '🏅 BẢNG XẾP HẠNG'}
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
                  // Nếu có 3 người: Silver (left), Gold (center), Bronze (right)
                  // Nếu có ít hơn 3 người: hiển thị theo thứ tự
                  let rank: number
                  if (podium.length === 3) {
                    rank = index === 1 ? 1 : index === 0 ? 2 : 3
                  } else {
                    rank = index + 1
                  }
                  const isGold = rank === 1
                  const isSilver = rank === 2
                  
                  // Điều chỉnh height và avatarSize dựa trên số lượng người
                  const height = podium.length === 3 
                    ? (isGold ? 220 : isSilver ? 180 : 160)
                    : (isGold ? 200 : 160)
                  const avatarSize = podium.length === 3
                    ? (isGold ? 80 : 64)
                    : (isGold ? 72 : 56)
                  const medalColor = isGold ? '#FFD700' : isSilver ? '#C0C0C0' : '#CD7F32'
                  
                  return (
                    <Stack 
                      key={user.id}
                      alignItems="center" 
                      spacing={1}
                      sx={{ 
                        width: podium.length === 3 ? '33%' : `${100 / podium.length}%`,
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
                const isCurrentUser = user.id === currentUserId || 
                                      user.id === currentUsername ||
                                      user.username === currentUserId || 
                                      user.username === currentUsername
                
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
