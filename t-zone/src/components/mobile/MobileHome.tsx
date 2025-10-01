import { AppBar, Avatar, BottomNavigation, BottomNavigationAction, Box, Card, CardContent, Container, Fab, IconButton, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import SearchIcon from '@mui/icons-material/Search'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard'
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun'
import ExploreIcon from '@mui/icons-material/Explore'
import HomeIcon from '@mui/icons-material/Home'
import TimelineIcon from '@mui/icons-material/Timeline'
import PersonIcon from '@mui/icons-material/Person'
import { MobileDashboard } from './MobileDashboard'

// quick actions moved into MobileDashboard

export function MobileHome() {
  const [showUtilities, setShowUtilities] = useState(false)
  return (
    <Box sx={{ pb: 8 }}>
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

      <Container sx={{ px: 2, py: 2, pb: 12 }}>
        <Card variant="outlined" sx={{ mb: 2, background: 'linear-gradient(135deg, rgba(22,163,74,0.25), transparent)' }}>
          <CardContent>
            <Typography variant="subtitle1" fontWeight={700}>Thử thách chạy 5Km đầu năm – Hoàn thành nhận quà</Typography>
          </CardContent>
        </Card>

        <MobileDashboard showUtilities={showUtilities} onToggleUtilities={() => setShowUtilities(!showUtilities)} />

        {/* Tiện ích đã di chuyển vào giữa 2 khu vực bên trong MobileDashboard */}
      </Container>

      <Box sx={{ position: 'fixed', bottom: 0, left: 0, right: 0, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <BottomNavigation showLabels sx={{ bgcolor: 'background.default' }}>
          <BottomNavigationAction label="Trang chủ" icon={<HomeIcon />} />
          <BottomNavigationAction label="Khám phá" icon={<ExploreIcon />} />
          <BottomNavigationAction label="Hoạt động" icon={<DirectionsRunIcon />} />
          <BottomNavigationAction label="Báo cáo" icon={<TimelineIcon />} />
          <BottomNavigationAction label="Cá nhân" icon={<PersonIcon />} />
        </BottomNavigation>
      </Box>

      <Fab color="primary" aria-label="Tiện ích" onClick={() => setShowUtilities(!showUtilities)} sx={{ position: 'fixed', right: 16, bottom: 86, bgcolor: 'primary.main' }}>
        <ExploreIcon />
      </Fab>
    </Box>
  )
}


