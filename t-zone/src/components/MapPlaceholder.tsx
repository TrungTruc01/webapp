import { Box, Typography } from '@mui/material'

export function MapPlaceholder() {
  return (
    <Box sx={{ height: 320, bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 2, display: 'grid', placeItems: 'center', border: '1px dashed rgba(255,255,255,0.2)' }}>
      <Typography color="text.secondary">Bản đồ GPS (Google/Mapbox) sẽ hiển thị tại đây</Typography>
    </Box>
  )
}


