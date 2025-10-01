import { Box, Button, Container, Stack, TextField, Typography } from '@mui/material'

export function Hero() {
  return (
    <Box sx={{ pt: 8, pb: 6, background: 'radial-gradient(1200px 400px at 50% -10%, rgba(22,163,74,0.25), transparent)' }}>
      <Container maxWidth="lg">
        <Box sx={{ display: 'grid', gap: 6, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'center' }}>
          <Box>
            <Typography variant="h3" fontWeight={800} gutterBottom>
              Theo dõi, rèn luyện và bứt phá mỗi ngày cùng T-Zone
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Ghi nhận bài tập, theo dõi GPS, thử thách và bảng xếp hạng ngay trong một nơi.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField fullWidth size="small" placeholder="Email/SĐT" />
              <Button variant="contained" color="primary" size="small" sx={{ px: 3 }}>Bắt đầu ngay</Button>
            </Stack>
            <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
              <Button variant="outlined" size="small">QR iOS</Button>
              <Button variant="outlined" size="small">QR Android</Button>
            </Stack>
          </Box>
          <Box>
            <Box className="tz-card" sx={{ p: 3 }}>
              <Box sx={{ height: 260, bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 2 }} />
              <Typography variant="caption" color="text.secondary">Hình minh họa vận động / GPS</Typography>
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  )
}


