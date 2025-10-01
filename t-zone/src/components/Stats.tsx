import { Box, Paper, Stack, Typography } from '@mui/material'

const stats = [
  { label: 'đã chạy', value: '100K+ km' },
  { label: 'bài tập', value: '500K+' },
  { label: 'người dùng hoạt động', value: '50K+' },
  { label: 'thử thách mỗi tháng', value: '1K+' },
]

export function Stats() {
  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
      {stats.map((s) => (
        <Paper key={s.label} variant="outlined" sx={{ p: 2, bgcolor: 'background.paper' }}>
          <Stack>
            <Typography variant="h5" fontWeight={800} color="primary.main">{s.value}</Typography>
            <Typography variant="body2" color="text.secondary">{s.label}</Typography>
          </Stack>
        </Paper>
      ))}
    </Box>
  )
}


