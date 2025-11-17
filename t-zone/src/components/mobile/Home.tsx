import { AppBar, Avatar, BottomNavigation, BottomNavigationAction, Box, Container, IconButton, Stack, Typography } from '@mui/material'
import { useUserProfile, useAuth } from '../../hooks/useFirebase'
import { useUserData } from '../../services/userData'
import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import SearchIcon from '@mui/icons-material/Search'
import { Notifications } from './Notifications'
import { SearchOverlay } from './SearchOverlay'
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter'
import HomeIcon from '@mui/icons-material/Home'
import TimelineIcon from '@mui/icons-material/Timeline'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import PersonIcon from '@mui/icons-material/Person'
import { Dash } from './Dash'
// Removed Explore UI; use Workout as training interface
import { Challenges } from './Challenges'
import { Ranking } from './Ranking'
import { Reports } from './Reports'
import { Profile } from './Profile'
import { Settings } from './Settings'
import { PersonalInfo } from './PersonalInfo'
import { EditProfile } from './EditProfile'
import { Achievements } from './Achievements'
import { ReportsCalendar } from './ReportsCalendar'
import { RunActivity } from './RunActivity'
import { Meditation } from './Meditation'
import { Workout } from './Workout'
import { Nutrition } from './Nutrition'
import { Smartwatch } from './Smartwatch'
import { SurveyProvider, SurveyPrompt } from '../survey';

export function Home() {
  const [showUtilities, setShowUtilities] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { profile } = useUserProfile()
  const { data: userData } = useUserData()
  const isExplore = location.pathname.startsWith('/explore')
  const isChallenges = location.pathname.startsWith('/challenges')
  const isRanking = location.pathname.startsWith('/ranking')
  const isReports = location.pathname.startsWith('/reports')
  const isProfile = location.pathname.startsWith('/profile')
  const isSettings = location.pathname.startsWith('/settings')
  const isPersonal = location.pathname.startsWith('/personal')
  const isEditProfile = location.pathname.startsWith('/edit-profile')
  const isAchievements = location.pathname.startsWith('/profile/achievements')
  const isReportsCalendar = location.pathname.startsWith('/reports/calendar')
  const isRunActivity = location.pathname.startsWith('/run')
  const isMeditation = location.pathname.startsWith('/meditation')
  const isWorkout = location.pathname.startsWith('/workout')
  const isCalendar = location.pathname.startsWith('/calendar')
  const isNutrition = location.pathname.startsWith('/nutrition')
  const isSmartwatch = location.pathname.startsWith('/smartwatch')
  const isRunHistory = location.pathname.startsWith('/runhistory')
  const isHome = !isExplore && !isChallenges && !isRanking && !isReports && !isProfile && !isSettings && !isPersonal && !isEditProfile && !isAchievements && !isReportsCalendar && !isRunActivity && !isMeditation && !isWorkout && !isCalendar && !isNutrition && !isSmartwatch && !isRunHistory
  
  const hideBottomNav = isSettings || isPersonal || isEditProfile || isAchievements || isRunActivity || isMeditation || isWorkout || isCalendar || isRanking || isNutrition || isSmartwatch || isRunHistory
  const currentIndex = location.pathname.startsWith('/explore') ? 1 : location.pathname.startsWith('/challenges') ? 2 : location.pathname.startsWith('/reports') ? 3 : location.pathname.startsWith('/profile') ? 4 : 0

  // Đảm bảo khi vào Home (sau đăng nhập hoặc điều hướng) luôn ở đầu trang
  useEffect(() => {
    if (isHome) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
  }, [isHome, location.pathname])
  const displayName =
    userData?.fullName ||
    userData?.name ||
    (profile as any)?.fullName ||
    profile?.username ||
    (profile as any)?.name ||
    user?.displayName ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'T-Zone User'

  const displayInitial = (displayName || 'T').toString().trim().charAt(0).toUpperCase()

  return (
    <SurveyProvider userId={user?.uid || undefined}>
      <Box sx={{ pb: 8 }}>
        {isHome && (
          <AppBar 
            position="sticky" 
            elevation={0}
            sx={{ 
              background: 'linear-gradient(180deg, rgba(10, 14, 20, 0.95) 0%, rgba(10, 14, 20, 0.7) 100%)',
              backdropFilter: 'blur(20px)',
              borderBottom: '1px solid rgba(16, 185, 129, 0.1)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
            }}
          >
            <Container maxWidth={false} sx={{ px: 2 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 1.5 }}>
                <Stack 
                  direction="row" 
                  alignItems="center" 
                  spacing={1.5} 
                  onClick={()=>navigate('/personal')} 
                  sx={{ cursor: 'pointer', transition: 'transform 0.2s', '&:hover': { transform: 'scale(1.02)' } }}
                >
                  <Box sx={{ position: 'relative' }}>
                    <Avatar 
                      src={userData?.avatarUrl}
                      sx={{ 
                        width: 40, 
                        height: 40, 
                        border: '2px solid',
                        borderColor: 'rgba(16, 185, 129, 0.5)',
                        boxShadow: '0 0 15px rgba(16, 185, 129, 0.3)',
                        bgcolor: userData?.avatarUrl ? 'transparent' : 'linear-gradient(135deg, #10b981, #14b8a6)'
                      }}
                    >
                      {userData?.avatarUrl ? null : (
                        displayInitial
                      )}
                    </Avatar>
                    <Box sx={{
                      position: 'absolute',
                      bottom: -2,
                      right: -2,
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      bgcolor: '#10b981',
                      border: '2px solid #0a0e14',
                      boxShadow: '0 0 8px rgba(16, 185, 129, 0.6)'
                    }} />
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '10px', display: 'block', lineHeight: 1 }}>
                      Xin chào 👋
                    </Typography>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '14px', lineHeight: 1.2, mt: 0.3 }}>
                      {displayName}
                    </Typography>
                  </Box>
                </Stack>
                <Stack direction="row" spacing={0.5}>
                  <IconButton 
                    color="inherit" 
                    onClick={() => setShowSearch(true)}
                    sx={{
                      bgcolor: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.2)',
                      '&:hover': {
                        bgcolor: 'rgba(16, 185, 129, 0.2)',
                        boxShadow: '0 0 15px rgba(16, 185, 129, 0.3)'
                      }
                    }}
                  >
                    <SearchIcon sx={{ fontSize: 20 }} />
                  </IconButton>
                  <Notifications />
                </Stack>
              </Stack>
            </Container>
          </AppBar>
        )}

        <Container maxWidth={false} sx={{ px: 2, py: 2, pb: 12 }}>
          {isHome && <SurveyPrompt />}
          {isExplore ? (
            <Workout />
          ) : isChallenges ? (
            <Challenges />
          ) : isRanking ? (
            <Ranking />
          ) : isReportsCalendar ? (
            <ReportsCalendar />
          ) : isReports ? (
            <Reports />
          ) : isAchievements ? (
            <Achievements />
          ) : isProfile ? (
            <Profile />
          ) : isSettings ? (
            <Settings />
          ) : isPersonal ? (
            <PersonalInfo />
          ) : isEditProfile ? (
            <EditProfile />
          ) : isRunActivity ? (
            <RunActivity />
          ) : isMeditation ? (
            <Meditation />
          ) : isWorkout ? (
            <Workout />
          ) : isCalendar ? (
            <ReportsCalendar />
          ) : isNutrition ? (
            <Nutrition />
          ) : isSmartwatch ? (
            <Smartwatch />
          ) : isRunHistory ? (
            <div style={{ padding: '20px', textAlign: 'center', minHeight: '100vh', backgroundColor: '#0E0E0E' }}>
              <h1 style={{ color: 'white', fontSize: '24px', marginBottom: '20px' }}>🎉 ĐÃ CHUYỂN ĐẾN TRANG LỊCH SỬ!</h1>
              <p style={{ color: 'white', fontSize: '16px', marginBottom: '20px' }}>URL: {location.pathname}</p>
              <div style={{ backgroundColor: '#1f2937', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
                <h2 style={{ color: 'white', marginBottom: '10px' }}>Thống kê tổng quát</h2>
                <p style={{ color: '#d1d5db' }}>• Tổng quãng đường: 156.8 km</p>
                <p style={{ color: '#d1d5db' }}>• Tổng thời gian: 24:35:42</p>
                <p style={{ color: '#d1d5db' }}>• Tổng calories: 12,450</p>
              </div>
              <div style={{ backgroundColor: '#1f2937', padding: '20px', borderRadius: '8px' }}>
                <h2 style={{ color: 'white', marginBottom: '10px' }}>Hoạt động gần đây</h2>
                <p style={{ color: '#d1d5db' }}>• Chạy bộ - 14/10/2024: 3.2 km, 18:45, 245 cal</p>
                <p style={{ color: '#d1d5db' }}>• Chạy bộ - 13/10/2024: 7.5 km, 42:30, 580 cal</p>
              </div>
            </div>
          ) : (
            <>
              <Box onClick={()=>navigate('/challenges')} sx={{ 
                mb: 2.5, 
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(20, 184, 166, 0.1) 100%)',
                backdropFilter: 'blur(16px)',
                borderRadius: '20px',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                p: 2,
                boxShadow: '0 8px 24px rgba(16, 185, 129, 0.15), 0 0 40px rgba(16, 185, 129, 0.1)',
                position: 'relative',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'transform 0.2s ease',
                '&:hover': { transform: 'translateY(-2px)' }
              }}>
                <Box sx={{
                  position: 'absolute',
                  top: -50,
                  right: -50,
                  width: 150,
                  height: 150,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(16, 185, 129, 0.2) 0%, transparent 70%)',
                  filter: 'blur(40px)'
                }} />
                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ position: 'relative' }}>
                  <Box sx={{
                    width: 48,
                    height: 48,
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(20, 184, 166, 0.2))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                  }}>
                    🏆
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle1" fontWeight={800} sx={{ fontSize: '15px', lineHeight: 1.3 }}>
                      Thử thách chạy 5Km đầu năm
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px' }}>
                      Hoàn thành nhận quà 🎁
                    </Typography>
                  </Box>
                </Stack>
              </Box>
              <Dash showUtilities={showUtilities} onToggleUtilities={() => setShowUtilities(!showUtilities)} />
            </>
          )}

          {/* Tiện ích đã di chuyển vào giữa 2 khu vực bên trong Dashboard */}
        </Container>

        {!hideBottomNav && (
          <Box sx={{ 
            position: 'fixed', 
            bottom: 0, 
            left: 0, 
            right: 0, 
            borderTop: '1px solid rgba(16, 185, 129, 0.15)', 
            zIndex: 1201, 
            transform: 'translateZ(0)',
            background: 'linear-gradient(180deg, rgba(10, 14, 20, 0.7) 0%, rgba(10, 14, 20, 0.95) 100%)',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.3)'
          }}>
            <BottomNavigation 
              showLabels 
              value={currentIndex} 
              onChange={(_, v) => {
                if (v === 0) navigate('/')
                if (v === 1) navigate('/explore')
                if (v === 2) navigate('/challenges')
                if (v === 3) navigate('/reports')
                if (v === 4) navigate('/profile')
              }} 
              sx={{ 
                bgcolor: 'transparent',
                '& .MuiBottomNavigationAction-root': { 
                  minWidth: 0, 
                  py: 1,
                  transition: 'all 0.3s ease'
                },
                '& .MuiSvgIcon-root': { 
                  fontSize: 24, 
                  opacity: 0.6, 
                  transition: 'all 0.3s ease',
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
                },
                '& .Mui-selected .MuiSvgIcon-root': { 
                  fontSize: 32, 
                  opacity: 1, 
                  filter: 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.8))',
                  color: '#10b981'
                },
                '& .MuiBottomNavigationAction-label': { 
                  fontSize: '0.7rem', 
                  opacity: 0.7, 
                  whiteSpace: 'nowrap',
                  transition: 'all 0.3s ease',
                  fontWeight: 500
                },
                '& .Mui-selected .MuiBottomNavigationAction-label': { 
                  fontSize: '0.75rem', 
                  opacity: 1, 
                  whiteSpace: 'nowrap',
                  fontWeight: 700,
                  color: '#10b981'
                },
                '& .MuiBottomNavigationAction-root.Mui-selected': { 
                  color: '#10b981'
                }
              }}
            >
              <BottomNavigationAction label="Trang chủ" icon={<HomeIcon />} />
              <BottomNavigationAction label="Luyện tập" icon={<FitnessCenterIcon />} />
              <BottomNavigationAction label="Thử thách" icon={<EmojiEventsIcon />} />
              <BottomNavigationAction label="Báo cáo" icon={<TimelineIcon />} />
              <BottomNavigationAction label="Cá nhân" icon={<PersonIcon />} />
            </BottomNavigation>
          </Box>
        )}

        {/* Search Overlay */}
        <SearchOverlay 
          isOpen={showSearch} 
          onClose={() => setShowSearch(false)} 
        />

      </Box>
    </SurveyProvider>
  )
}


