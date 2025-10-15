import { AppBar, Box, Container, IconButton, Toolbar, Typography, Stack, Button } from '@mui/material'
import HomeIcon from '@mui/icons-material/Home'
import { useNavigate } from 'react-router-dom'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import LanguageIcon from '@mui/icons-material/Language'
import AccountCircleIcon from '@mui/icons-material/AccountCircle'

const menu = [
  { label: 'Bài tập', path: '/exercises' },
  { label: 'Chạy bộ', path: '/run' },
  { label: 'Thiền', path: '/meditation' },
  { label: 'Chế độ ăn', path: '/nutrition' },
  { label: 'Bản đồ GPS', path: '/map' },
  { label: 'Hướng dẫn', path: '/guide' },
  { label: 'Hỗ trợ', path: '/support' },
]

export function Header() {
  const navigate = useNavigate()
  return (
    <AppBar position="sticky" color="transparent" elevation={0} sx={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 3 }}>
          <Typography variant="h6" fontWeight={800} color="primary.main" sx={{ cursor: 'pointer' }} onClick={() => navigate('/')}>T-Zone</Typography>
          <Stack direction="row" spacing={2} sx={{ ml: 4, flex: 1 }}>
            {menu.map((m) => (
              <Button key={m.label} onClick={()=>navigate(m.path)} color="inherit" size="small" sx={{ textTransform: 'none', color: 'rgba(255,255,255,0.8)' }}>{m.label}</Button>
            ))}
          </Stack>
          <Box>
            <IconButton color="inherit" onClick={() => navigate('/')} aria-label="Trang chủ"><HomeIcon /></IconButton>
            <IconButton color="inherit" onClick={() => navigate('/notifications')} aria-label="Thông báo"><NotificationsNoneIcon /></IconButton>
            <IconButton color="inherit" aria-label="Ngôn ngữ"><LanguageIcon /></IconButton>
            <IconButton color="inherit" onClick={() => navigate('/profile')} aria-label="Hồ sơ"><AccountCircleIcon /></IconButton>
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  )
}


