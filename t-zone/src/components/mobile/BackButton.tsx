import { IconButton, AppBar, Toolbar, Typography, Stack } from '@mui/material'
import { ArrowBackIosNew } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'

interface BackButtonProps {
  title?: string
  showAppBar?: boolean
  onBack?: () => void
}

export function BackButton({ title, showAppBar = true, onBack }: BackButtonProps) {
  const navigate = useNavigate()

  const handleBack = () => {
    if (onBack) {
      onBack()
    } else {
      navigate(-1)
    }
  }

  if (showAppBar) {
    return (
      <AppBar 
        position="sticky" 
        color="transparent" 
        elevation={0} 
        sx={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <Toolbar sx={{ px: 2, minHeight: 56 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <IconButton 
              color="inherit" 
              onClick={handleBack}
              sx={{ 
                '&:hover': { 
                  backgroundColor: 'rgba(255, 255, 255, 0.1)' 
                } 
              }}
            >
              <ArrowBackIosNew fontSize="small" />
            </IconButton>
            {title && (
              <Typography variant="h6" fontWeight={600}>
                {title}
              </Typography>
            )}
          </Stack>
        </Toolbar>
      </AppBar>
    )
  }

  return (
    <IconButton 
      color="inherit" 
      onClick={handleBack}
      sx={{ 
        position: 'absolute',
        top: 16,
        left: 16,
        zIndex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(10px)',
        '&:hover': { 
          backgroundColor: 'rgba(0, 0, 0, 0.7)' 
        } 
      }}
    >
      <ArrowBackIosNew fontSize="small" />
    </IconButton>
  )
}
