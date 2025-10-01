import { Box, Paper, Stack, Typography } from '@mui/material'
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter'
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import WatchIcon from '@mui/icons-material/Watch'

const features = [
  { icon: <FitnessCenterIcon color="primary" />, title: 'Theo dõi tập luyện (Gym/Fitness)' },
  { icon: <DirectionsRunIcon color="primary" />, title: 'Chạy bộ với bản đồ GPS' },
  { icon: <EmojiEventsIcon color="primary" />, title: 'Thử thách & bảng xếp hạng' },
  { icon: <WatchIcon color="primary" />, title: 'Kết nối smartwatch' },
]

export function Features() {
  return (
    <Box sx={{ mt: 3, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
      {features.map((f) => (
        <Paper key={f.title} variant="outlined" sx={{ p: 2, height: '100%', display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {f.icon}
          <Stack>
            <Typography variant="subtitle1" fontWeight={700}>{f.title}</Typography>
          </Stack>
        </Paper>
      ))}
    </Box>
  )
}


