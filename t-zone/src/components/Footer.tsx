import { Box, Container, Link, Stack, Typography } from '@mui/material'

export function Footer() {
  return (
    <Box component="footer" sx={{ borderTop: '1px solid rgba(255,255,255,0.06)', mt: 6 }}>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" justifyContent="space-between">
          <Typography variant="body2" color="text.secondary">© {new Date().getFullYear()} T-Zone</Typography>
          <Stack direction="row" spacing={3}>
            <Link href="#" color="inherit" underline="hover">Liên hệ</Link>
            <Link href="#" color="inherit" underline="hover">Chính sách</Link>
            <Link href="#" color="inherit" underline="hover">Tải app</Link>
          </Stack>
        </Stack>
      </Container>
    </Box>
  )
}


