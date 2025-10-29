import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardMedia,
  IconButton,
  Chip,
  CircularProgress,
  Alert
} from '@mui/material'
import {
  Favorite as FavoriteIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Close as CloseIcon,
  FitnessCenter as FitnessCenterIcon
} from '@mui/icons-material'
import { favoritesService, FavoriteExercise } from '../services/favoritesService'

interface FavoritesModalProps {
  open: boolean
  onClose: () => void
  userId: string
}

export function FavoritesModal({ open, onClose, userId }: FavoritesModalProps) {
  const [favorites, setFavorites] = useState<FavoriteExercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !userId) return

    setLoading(true)
    setError(null)

    // Subscribe to real-time updates
    const unsubscribe = favoritesService.subscribeToFavorites(userId, (updatedFavorites: any) => {
      setFavorites(updatedFavorites)
      setLoading(false)
    })

    return () => {
      unsubscribe()
    }
  }, [open, userId])

  const handleRemoveFavorite = async (exerciseId: string) => {
    try {
      await favoritesService.removeFavorite(userId, exerciseId)
    } catch (error) {
      console.error('Error removing favorite:', error)
      setError('Không thể xóa bài tập yêu thích')
    }
  }

  const getLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'dễ':
      case 'beginner':
        return 'success'
      case 'trung bình':
      case 'intermediate':
        return 'warning'
      case 'khó':
      case 'advanced':
        return 'error'
      default:
        return 'default'
    }
  }

  const getTypeIcon = (_type: string) => {
    return <FitnessCenterIcon />
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#121212',
          color: 'white',
          borderRadius: 3,
          minHeight: '60vh'
        }
      }}
    >
      <DialogTitle sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        pb: 2
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FavoriteIcon sx={{ color: '#00e676' }} />
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Bài Tập Yêu Thích
          </Typography>
        </Box>
        <IconButton onClick={onClose} sx={{ color: 'white' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress sx={{ color: '#00e676' }} />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : favorites.length === 0 ? (
          <Box sx={{ 
            textAlign: 'center', 
            py: 6,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2
          }}>
            <FavoriteBorderIcon sx={{ fontSize: 64, color: 'rgba(255,255,255,0.3)' }} />
            <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              Bạn chưa lưu bài tập nào
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              Hãy yêu thích một bài tập để lưu lại!
            </Typography>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {favorites.map((favorite) => (
              <Grid item xs={12} sm={6} md={4} key={favorite.id}>
                <Card sx={{
                  bgcolor: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 2,
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'scale(1.02)',
                    boxShadow: '0 8px 32px rgba(0, 230, 118, 0.2)',
                    borderColor: '#00e676'
                  }
                }}>
                  <CardMedia
                    component="img"
                    height="140"
                    image={favorite.image || '/images/exercises/default.jpg'}
                    alt={favorite.name}
                    sx={{
                      objectFit: 'cover',
                      filter: 'brightness(0.8)'
                    }}
                  />
                  <CardContent sx={{ p: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="h6" sx={{ 
                        fontSize: '1rem', 
                        fontWeight: 'bold',
                        color: 'white',
                        lineHeight: 1.2
                      }}>
                        {favorite.name}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={() => handleRemoveFavorite(favorite.exerciseId)}
                        sx={{
                          color: '#00e676',
                          '&:hover': {
                            bgcolor: 'rgba(0, 230, 118, 0.1)'
                          }
                        }}
                      >
                        <FavoriteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                    
                    <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                      <Chip
                        icon={getTypeIcon(favorite.type)}
                        label={favorite.type}
                        size="small"
                        sx={{
                          bgcolor: 'rgba(0, 230, 118, 0.1)',
                          color: '#00e676',
                          border: '1px solid rgba(0, 230, 118, 0.3)'
                        }}
                      />
                      <Chip
                        label={favorite.level}
                        size="small"
                        color={getLevelColor(favorite.level) as any}
                        variant="outlined"
                      />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <Button
          onClick={onClose}
          variant="outlined"
          sx={{
            borderColor: 'rgba(255,255,255,0.3)',
            color: 'white',
            '&:hover': {
              borderColor: '#00e676',
              bgcolor: 'rgba(0, 230, 118, 0.1)'
            }
          }}
        >
          Đóng
        </Button>
      </DialogActions>
    </Dialog>
  )
}
