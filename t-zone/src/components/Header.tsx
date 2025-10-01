import { AppBar, Box, Container, IconButton, Toolbar, Typography, Stack, Button } from '@mui/material'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import LanguageIcon from '@mui/icons-material/Language'
import AccountCircleIcon from '@mui/icons-material/AccountCircle'

const menu = ['Bài tập', 'Chạy bộ', 'Thiền', 'Chế độ ăn', 'Bản đồ GPS', 'Hướng dẫn', 'Hỗ trợ']

export function Header() {
  return (
    <AppBar position="sticky" color="transparent" elevation={0} sx={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 3 }}>
          <Typography variant="h6" fontWeight={800} color="primary.main">T-Zone</Typography>
          <Stack direction="row" spacing={2} sx={{ ml: 4, flex: 1 }}>
            {menu.map((item) => (
              <Button key={item} color="inherit" size="small" sx={{ textTransform: 'none', color: 'rgba(255,255,255,0.8)' }}>{item}</Button>
            ))}
          </Stack>
          <Box>
            <IconButton color="inherit"><NotificationsNoneIcon /></IconButton>
            <IconButton color="inherit"><LanguageIcon /></IconButton>
            <IconButton color="inherit"><AccountCircleIcon /></IconButton>
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  )
}


