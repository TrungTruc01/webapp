import { AppBar, Avatar, BottomNavigation, BottomNavigationAction, Box, Container, IconButton, Stack, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useUserProfile, useAuth, useChallenges } from '../../hooks/useFirebase'
import { useUserData } from '../../services/userData'
import { useEffect, useState, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import SearchIcon from '@mui/icons-material/Search'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos'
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
import { RunHistory } from './RunHistory'
import { SurveyProvider, SurveyPrompt } from '../survey';

const LEVELS = [
  { name: 'Đồng', color: '#CD7F32', minXP: 0 },
  { name: 'Bạc', color: '#C0C0C0', minXP: 1000 },
  { name: 'Vàng', color: '#FFD700', minXP: 3000 },
  { name: 'Bạch kim', color: '#E8E8E8', minXP: 5000 },
  { name: 'Kim cương', color: '#B9F2FF', minXP: 7000 },
]

export function Home() {
  const [showUtilities, setShowUtilities] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { profile } = useUserProfile()
  const { data: userData, username } = useUserData()
  const [xpLevel, setXpLevel] = useState(LEVELS[0])
  const { challenges, loading: challengesLoading } = useChallenges()
  const [currentChallengeIndex, setCurrentChallengeIndex] = useState(1) // Start at 1 because we duplicate first slide at start
  const [isTransitioning, setIsTransitioning] = useState(true)
  const carouselRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number | null>(null)
  const touchEndX = useRef<number | null>(null)
  const autoPlayPausedRef = useRef<boolean>(false)
  const autoPlayTimerRef = useRef<number | null>(null)

  // Swipe gesture handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX
  }

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return
    
    const distance = touchStartX.current - touchEndX.current
    const minSwipeDistance = 50
    
    if (Math.abs(distance) > minSwipeDistance) {
      pauseAutoPlay()
      if (distance > 0) {
        // Swipe left - next (seamless loop handled by useEffect)
        setCurrentChallengeIndex(prev => prev + 1)
      } else {
        // Swipe right - previous (seamless loop handled by useEffect)
        setCurrentChallengeIndex(prev => prev - 1)
      }
    }
    
    touchStartX.current = null
    touchEndX.current = null
  }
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
  const isRunHistory = location.pathname.startsWith('/runhistory')
  const isRunActivity = location.pathname === '/run' || location.pathname.startsWith('/run?')
  const isMeditation = location.pathname.startsWith('/meditation')
  const isWorkout = location.pathname.startsWith('/workout')
  const isCalendar = location.pathname.startsWith('/calendar')
  const isNutrition = location.pathname.startsWith('/nutrition')
  const isSmartwatch = location.pathname.startsWith('/smartwatch')
  const isHome = !isExplore && !isChallenges && !isRanking && !isReports && !isProfile && !isSettings && !isPersonal && !isEditProfile && !isAchievements && !isReportsCalendar && !isRunActivity && !isMeditation && !isWorkout && !isCalendar && !isNutrition && !isSmartwatch && !isRunHistory
  
  const hideBottomNav = isSettings || isPersonal || isEditProfile || isAchievements || isRunActivity || isMeditation || isWorkout || isCalendar || isRanking || isNutrition || isSmartwatch || isRunHistory
  const currentIndex = location.pathname.startsWith('/explore') ? 1 : location.pathname.startsWith('/challenges') ? 2 : location.pathname.startsWith('/reports') ? 3 : location.pathname.startsWith('/profile') ? 4 : 0

  // Đảm bảo khi vào Home (sau đăng nhập hoặc điều hướng) luôn ở đầu trang
  useEffect(() => {
    if (isHome) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
  }, [isHome, location.pathname])

  // Handle seamless loop - jump to real slide when reaching duplicates
  useEffect(() => {
    if (challenges.length === 0) return
    const displayedChallenges = challenges.slice(0, 5)
    const totalSlides = displayedChallenges.length + 2 // +2 for duplicates
    const realMaxIndex = displayedChallenges.length - 1
    
    // If at duplicate last slide (index = totalSlides - 1), jump to real first (index = 1)
    if (currentChallengeIndex === totalSlides - 1) {
      setIsTransitioning(false)
      setTimeout(() => {
        setCurrentChallengeIndex(1)
        setTimeout(() => setIsTransitioning(true), 50)
      }, 300)
    }
    // If at duplicate first slide (index = 0), jump to real last (index = realMaxIndex + 1)
    else if (currentChallengeIndex === 0) {
      setIsTransitioning(false)
      setTimeout(() => {
        setCurrentChallengeIndex(realMaxIndex + 1)
        setTimeout(() => setIsTransitioning(true), 50)
      }, 300)
    }
  }, [currentChallengeIndex, challenges.length])
  
  // Reset carousel index when challenges change
  useEffect(() => {
    if (challenges.length > 0) {
      setCurrentChallengeIndex(1) // Reset to first real slide
    }
  }, [challenges.length])

  // Auto-play carousel
  useEffect(() => {
    if (challenges.length <= 1) return // Don't auto-play if only one or no challenges
    
    const displayedChallenges = challenges.slice(0, 5)
    const totalSlides = displayedChallenges.length + 2 // +2 for duplicates
    if (totalSlides <= 2) return

    // Clear any existing timer
    if (autoPlayTimerRef.current) {
      clearInterval(autoPlayTimerRef.current)
      autoPlayTimerRef.current = null
    }

    // Start auto-play
    autoPlayTimerRef.current = window.setInterval(() => {
      // Only advance if not paused
      if (!autoPlayPausedRef.current) {
        setCurrentChallengeIndex(prev => prev + 1) // Just increment, loop logic handled by useEffect
      }
    }, 4000) // Change slide every 4 seconds

    return () => {
      if (autoPlayTimerRef.current) {
        clearInterval(autoPlayTimerRef.current)
        autoPlayTimerRef.current = null
      }
    }
  }, [challenges.length])

  // Pause auto-play on user interaction
  const pauseAutoPlay = () => {
    autoPlayPausedRef.current = true
    // Resume after 8 seconds of no interaction
    setTimeout(() => {
      autoPlayPausedRef.current = false
    }, 8000)
  }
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
  const levelColor = xpLevel.color
  useEffect(() => {
    if (!username) {
      setXpLevel(LEVELS[0])
      return
    }

    const xpDocId = `XP_${username}`
    const xpRef = doc(db, 'XP_user', xpDocId)
    const unsubscribe = onSnapshot(xpRef, (snapshot) => {
      const data = snapshot.data()
      const xpValue = data && typeof data.xp === 'number' ? data.xp : 0
      const level = [...LEVELS].reverse().find((lvl) => xpValue >= lvl.minXP) ?? LEVELS[0]
      setXpLevel(level)
    }, () => {
      setXpLevel(LEVELS[0])
    })

    return () => unsubscribe()
  }, [username])

  const avatarBorderColor = alpha(levelColor, 0.5)
  const avatarShadowColor = alpha(levelColor, 0.45)
  const avatarBackground = userData?.avatarUrl
    ? 'transparent'
    : `linear-gradient(135deg, ${alpha(levelColor, 0.45)}, ${alpha(levelColor, 0.75)})`

  return (
    <SurveyProvider userId={user?.uid || undefined}>
      <Box sx={{ pb: isRunHistory ? 0 : 8, bgcolor: isRunHistory ? '#050507' : 'transparent', minHeight: isRunHistory ? '100vh' : 'auto' }}>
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
                        border: `2px solid ${avatarBorderColor}`,
                        boxShadow: `0 0 15px ${avatarShadowColor}`,
                        bgcolor: avatarBackground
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
                      boxShadow: `0 0 8px ${avatarShadowColor}`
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

        <Container
          maxWidth={false}
          sx={{
            px: isRunHistory ? 0 : 2,
            py: isRunHistory ? 0 : 2,
            pb: isRunHistory ? 0 : 12,
            bgcolor: isRunHistory ? '#050507' : 'transparent',
            minHeight: isRunHistory ? '100vh' : 'auto'
          }}
        >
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
            <RunHistory />
          ) : (
            <>
              {/* Challenges Carousel */}
              {!challengesLoading && challenges.length > 0 && (() => {
                const displayedChallenges = challenges.slice(0, 5)
                // Create infinite loop by duplicating first and last slides
                const infiniteChallenges = [
                  displayedChallenges[displayedChallenges.length - 1], // Duplicate last at start
                  ...displayedChallenges,
                  displayedChallenges[0] // Duplicate first at end
                ]
                const realMaxIndex = displayedChallenges.length - 1
                // Calculate display index for dots (0-based for real slides)
                const displayIndex = currentChallengeIndex === 0 
                  ? realMaxIndex 
                  : currentChallengeIndex === infiniteChallenges.length - 1 
                    ? 0 
                    : currentChallengeIndex - 1
                
                return (
                <Box sx={{ mb: 2.5, position: 'relative' }}>
                  <Box
                    ref={carouselRef}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    onMouseEnter={() => {
                      autoPlayPausedRef.current = true
                    }}
                    onMouseLeave={() => {
                      autoPlayPausedRef.current = false
                    }}
                    sx={{
                      position: 'relative',
                      overflow: 'hidden',
                      borderRadius: '20px',
                      touchAction: 'pan-x'
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        transition: isTransitioning ? 'transform 0.3s ease-in-out' : 'none',
                        transform: `translateX(-${currentChallengeIndex * 100}%)`,
                        willChange: 'transform'
                      }}
                    >
                      {infiniteChallenges.map((challenge, idx) => (
                        <Box
                          key={`${challenge.id}-${idx}`}
                          onClick={() => navigate('/challenges')}
                          sx={{
                            minWidth: '100%',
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
                          }}
                        >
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
                              {challenge.type === 'running' ? '🏃' : 
                               challenge.type === 'meditation' ? '🧘' : 
                               challenge.type === 'workout' ? '💪' : 
                               challenge.type === 'nutrition' ? '🥗' : 
                               challenge.type === 'cardio' ? '🔥' : '🏆'}
                            </Box>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography variant="subtitle1" fontWeight={800} sx={{ fontSize: '15px', lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {challenge.title}
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {challenge.description || `Hoàn thành nhận ${challenge.reward || 'phần thưởng'} 🎁`}
                              </Typography>
                            </Box>
                          </Stack>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                  
                  {/* Navigation buttons - Always show for infinite loop */}
                  {displayedChallenges.length > 1 && (
                    <>
                      <IconButton
                        onClick={(e) => {
                          e.stopPropagation()
                          pauseAutoPlay()
                          setCurrentChallengeIndex(prev => prev - 1) // Seamless loop handled by useEffect
                        }}
                        sx={{
                          position: 'absolute',
                          left: 8,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          bgcolor: 'transparent',
                          color: '#fff',
                          zIndex: 2,
                          p: 0,
                          minWidth: 'auto',
                          width: 'auto',
                          height: 'auto',
                          '&:hover': { bgcolor: 'transparent' }
                        }}
                      >
                        <ArrowBackIosNewIcon sx={{ fontSize: 18 }} />
                      </IconButton>
                      <IconButton
                        onClick={(e) => {
                          e.stopPropagation()
                          pauseAutoPlay()
                          setCurrentChallengeIndex(prev => prev + 1) // Seamless loop handled by useEffect
                        }}
                        sx={{
                          position: 'absolute',
                          right: 8,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          bgcolor: 'transparent',
                          color: '#fff',
                          zIndex: 2,
                          p: 0,
                          minWidth: 'auto',
                          width: 'auto',
                          height: 'auto',
                          '&:hover': { bgcolor: 'transparent' }
                        }}
                      >
                        <ArrowForwardIosIcon sx={{ fontSize: 18 }} />
                      </IconButton>
                      
                      {/* Dots indicator */}
                      <Stack
                        direction="row"
                        spacing={0.5}
                        justifyContent="center"
                        sx={{ mt: 1.5 }}
                      >
                        {displayedChallenges.map((_, index) => (
                          <Box
                            key={index}
                            onClick={() => {
                              pauseAutoPlay()
                              setCurrentChallengeIndex(index + 1) // +1 because first slide is duplicate
                            }}
                            sx={{
                              width: displayIndex === index ? 24 : 8,
                              height: 8,
                              borderRadius: 4,
                              bgcolor: displayIndex === index ? '#10b981' : 'rgba(255, 255, 255, 0.3)',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease'
                            }}
                          />
                        ))}
                      </Stack>
                    </>
                  )}
                </Box>
                )
              })()}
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
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
                  color: 'rgba(255, 255, 255, 0.6)'
                },
                '& .Mui-selected .MuiSvgIcon-root': { 
                  fontSize: 32, 
                  opacity: 1, 
                  filter: 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.8))',
                  color: 'rgba(255, 255, 255, 0.95)'
                },
                '& .MuiBottomNavigationAction-label': { 
                  fontSize: '0.7rem', 
                  opacity: 0.7, 
                  whiteSpace: 'nowrap',
                  transition: 'all 0.3s ease',
                  fontWeight: 500,
                  color: 'rgba(255, 255, 255, 0.7)'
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
              <BottomNavigationAction label="Tập luyện" icon={<FitnessCenterIcon />} />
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


