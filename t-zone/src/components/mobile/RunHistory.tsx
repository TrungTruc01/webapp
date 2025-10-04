import { 
  Box, 
  Container, 
  IconButton, 
  Stack, 
  Typography
} from '@mui/material'
import { 
  ArrowBackIosNew, 
  Share
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'

export function RunHistory() {
  const navigate = useNavigate()

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#0E0E0E' }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 2, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <IconButton color="inherit" onClick={() => navigate(-1)}>
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        <Typography variant="h6" fontWeight={800} sx={{ flex: 1 }}>Lịch sử hoạt động</Typography>
        <IconButton color="inherit"><Share /></IconButton>
      </Stack>

      <Container maxWidth={false} sx={{ px: 2, py: 3 }}>
        <Typography variant="h4" sx={{ color: 'white', textAlign: 'center', py: 4 }}>
          🎉 TRANG LỊCH SỬ HOẠT ĐỘNG
        </Typography>
        
        <div style={{ 
          backgroundColor: '#1f2937', 
          padding: '20px', 
          borderRadius: '8px',
          marginBottom: '20px'
        }}>
          <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>
            Thống kê tổng quát
          </Typography>
          <Typography variant="body1" sx={{ color: '#d1d5db' }}>
            • Tổng quãng đường: 156.8 km
          </Typography>
          <Typography variant="body1" sx={{ color: '#d1d5db' }}>
            • Tổng thời gian: 24:35:42
          </Typography>
          <Typography variant="body1" sx={{ color: '#d1d5db' }}>
            • Tổng calories: 12,450
          </Typography>
        </div>

        <div style={{ 
          backgroundColor: '#1f2937', 
          padding: '20px', 
          borderRadius: '8px'
        }}>
          <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>
            Hoạt động gần đây
          </Typography>
          <Typography variant="body1" sx={{ color: '#d1d5db' }}>
            • Chạy bộ - 14/10/2024: 3.2 km, 18:45, 245 cal
          </Typography>
          <Typography variant="body1" sx={{ color: '#d1d5db' }}>
            • Chạy bộ - 13/10/2024: 7.5 km, 42:30, 580 cal
          </Typography>
        </div>
      </Container>
    </Box>
  )
}