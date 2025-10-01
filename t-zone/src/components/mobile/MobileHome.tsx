import { AppBar, Avatar, BottomNavigation, BottomNavigationAction, Box, Card, CardContent, Container, IconButton, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import SearchIcon from '@mui/icons-material/Search'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard'
import ExploreIcon from '@mui/icons-material/Explore'
import HomeIcon from '@mui/icons-material/Home'
import TimelineIcon from '@mui/icons-material/Timeline'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import PersonIcon from '@mui/icons-material/Person'
import { MobileDashboard } from './MobileDashboard'
import { Explore } from './Explore'
import { MobileChallenges } from './MobileChallenges'
import { MobileRanking } from './MobileRanking'
import { MobileReports } from './MobileReports'

// quick actions moved into MobileDashboard

export function MobileHome() {
  const [showUtilities, setShowUtilities] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const isExplore = location.pathname.startsWith('/explore')
  const isChallenges = location.pathname.startsWith('/challenges')
  const isRanking = location.pathname.startsWith('/ranking')
  const isReports = location.pathname.startsWith('/reports')
  const isHome = !isExplore && !isChallenges && !isRanking && !isReports
  const currentIndex = location.pathname.startsWith('/explore') ? 1 : location.pathname.startsWith('/challenges') ? 2 : location.pathname.startsWith('/reports') ? 3 : 0
  const [tabIndex, setTabIndex] = useState<number>(currentIndex)
  return (
    <Box sx={{ pb: 8 }}>
      {isHome && (
        <AppBar position="sticky" color="transparent" elevation={0} sx={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <Container maxWidth={false} sx={{ px: 2 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 1 }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Avatar sx={{ width: 28, height: 28 }}>T</Avatar>
                <Typography variant="subtitle2">Xin chào!</Typography>
              </Stack>
              <Stack direction="row">
                <IconButton color="inherit"><SearchIcon /></IconButton>
                <IconButton color="inherit"><NotificationsNoneIcon /></IconButton>
                <IconButton color="inherit"><CardGiftcardIcon /></IconButton>
              </Stack>
            </Stack>
          </Container>
        </AppBar>
      )}

      <Container sx={{ px: 2, py: 2, pb: 12 }}>
        {isExplore ? (
          <Explore />
        ) : isChallenges ? (
          <MobileChallenges />
        ) : isRanking ? (
          <MobileRanking />
        ) : isReports ? (
          <MobileReports />
        ) : (
          <>
            <Card variant="outlined" sx={{ mb: 2, background: 'linear-gradient(135deg, rgba(22,163,74,0.25), transparent)' }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={700}>Thử thách chạy 5Km đầu năm – Hoàn thành nhận quà</Typography>
              </CardContent>
            </Card>
            <MobileDashboard showUtilities={showUtilities} onToggleUtilities={() => setShowUtilities(!showUtilities)} />
          </>
        )}

        {/* Tiện ích đã di chuyển vào giữa 2 khu vực bên trong MobileDashboard */}
      </Container>

      <Box sx={{ position: 'fixed', bottom: 0, left: 0, right: 0, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <BottomNavigation showLabels value={tabIndex} onChange={(_, v) => {
          setTabIndex(v)
          if (v === 0) navigate('/')
          if (v === 1) navigate('/explore')
          if (v === 2) navigate('/challenges')
          if (v === 3) navigate('/reports')
          // v === 4: future profile
        }} sx={{ bgcolor: 'background.default',
          '& .MuiBottomNavigationAction-root': { minWidth: 0, py: 0.5 },
          '& .MuiSvgIcon-root': { fontSize: 22, opacity: 0.7, transition: 'all .2s ease' },
          '& .Mui-selected .MuiSvgIcon-root': { fontSize: 30, opacity: 1, filter: 'drop-shadow(0 0 6px rgba(22,163,74,0.7))' },
          '& .MuiBottomNavigationAction-label': { fontSize: '0.75rem', opacity: 1, whiteSpace: 'nowrap' },
          '& .Mui-selected .MuiBottomNavigationAction-label': { fontSize: '0.75rem', opacity: 1, whiteSpace: 'nowrap' },
          '& .MuiBottomNavigationAction-root.Mui-selected': { color: 'primary.main' }
        }}>
          <BottomNavigationAction label="Trang chủ" icon={<HomeIcon />} />
          <BottomNavigationAction label="Khám phá" icon={<ExploreIcon />} />
          <BottomNavigationAction label="Thử thách" icon={<EmojiEventsIcon />} />
          <BottomNavigationAction label="Báo cáo" icon={<TimelineIcon />} />
          <BottomNavigationAction label="Cá nhân" icon={<PersonIcon />} />
        </BottomNavigation>
      </Box>

      {/* Removed floating action button */}
    </Box>
  )
}


