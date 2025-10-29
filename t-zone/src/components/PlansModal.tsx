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
  IconButton,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  LinearProgress,
  Chip,
  CircularProgress,
  Alert,
  Fab
} from '@mui/material'
import {
  Close as CloseIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CalendarToday as CalendarIcon,
  // Flag,
  // TrendingUp
} from '@mui/icons-material'
import { plansService, PersonalPlan } from '../services/plansService'

interface PlansModalProps {
  open: boolean
  onClose: () => void
  userId: string
}

export function PlansModal({ open, onClose, userId }: PlansModalProps) {
  const [plans, setPlans] = useState<PersonalPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingPlan, setEditingPlan] = useState<PersonalPlan | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    goal: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    progress: 0,
    status: 'Đang thực hiện' as 'Đang thực hiện' | 'Hoàn thành' | 'Tạm dừng',
    category: 'general',
    priority: 'medium' as 'low' | 'medium' | 'high'
  })

  useEffect(() => {
    if (!open || !userId) return

    setLoading(true)
    setError(null)

    // Subscribe to real-time updates
    const unsubscribe = plansService.subscribeToPlans(userId, (updatedPlans: any) => {
      setPlans(updatedPlans)
      setLoading(false)
    })

    return () => {
      unsubscribe()
    }
  }, [open, userId])

  const handleAddPlan = () => {
    setEditingPlan(null)
    setFormData({
      name: '',
      goal: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      progress: 0,
      status: 'Đang thực hiện',
      category: 'general',
      priority: 'medium'
    })
    setShowForm(true)
  }

  const handleEditPlan = (plan: PersonalPlan) => {
    setEditingPlan(plan)
    setFormData({
      name: plan.name,
      goal: plan.goal,
      startDate: plan.startDate,
      endDate: plan.endDate,
      progress: plan.progress,
      status: plan.status,
      category: plan.category,
      priority: plan.priority
    })
    setShowForm(true)
  }

  const handleSavePlan = async () => {
    try {
      if (editingPlan) {
        await plansService.updatePlan(userId, editingPlan.id!, formData)
      } else {
        await plansService.addPlan(userId, formData)
      }
      setShowForm(false)
      setEditingPlan(null)
    } catch (error) {
      console.error('Error saving plan:', error)
      setError('Không thể lưu kế hoạch')
    }
  }

  const handleDeletePlan = async (planId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa kế hoạch này?')) return
    
    try {
      await plansService.deletePlan(userId, planId)
    } catch (error) {
      console.error('Error deleting plan:', error)
      setError('Không thể xóa kế hoạch')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Đang thực hiện':
        return 'primary'
      case 'Hoàn thành':
        return 'success'
      case 'Tạm dừng':
        return 'warning'
      default:
        return 'default'
    }
  }

  const getProgressColor = (progress: number) => {
    if (progress >= 80) return '#00e676'
    if (progress >= 50) return '#ff9800'
    return '#f44336'
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN')
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#121212',
          color: 'white',
          borderRadius: 3,
          minHeight: '70vh'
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
          <CalendarIcon sx={{ color: '#00e676' }} />
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Kế Hoạch Cá Nhân
          </Typography>
        </Box>
        <IconButton onClick={onClose} sx={{ color: 'white' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3, position: 'relative' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress sx={{ color: '#00e676' }} />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : showForm ? (
          <Box sx={{ maxWidth: 600, mx: 'auto' }}>
            <Typography variant="h6" sx={{ mb: 3, color: '#00e676' }}>
              {editingPlan ? 'Chỉnh sửa kế hoạch' : 'Thêm kế hoạch mới'}
            </Typography>
            
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Tên kế hoạch"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: '#00e676' },
                      '&.Mui-focused fieldset': { borderColor: '#00e676' }
                    },
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiInputLabel-root.Mui-focused': { color: '#00e676' }
                  }}
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Mục tiêu"
                  value={formData.goal}
                  onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: '#00e676' },
                      '&.Mui-focused fieldset': { borderColor: '#00e676' }
                    },
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiInputLabel-root.Mui-focused': { color: '#00e676' }
                  }}
                />
              </Grid>
              
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  type="date"
                  label="Ngày bắt đầu"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: '#00e676' },
                      '&.Mui-focused fieldset': { borderColor: '#00e676' }
                    },
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiInputLabel-root.Mui-focused': { color: '#00e676' }
                  }}
                />
              </Grid>
              
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  type="date"
                  label="Ngày kết thúc"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: '#00e676' },
                      '&.Mui-focused fieldset': { borderColor: '#00e676' }
                    },
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiInputLabel-root.Mui-focused': { color: '#00e676' }
                  }}
                />
              </Grid>
              
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="Tiến độ (%)"
                  value={formData.progress}
                  onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) || 0 })}
                  inputProps={{ min: 0, max: 100 }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: '#00e676' },
                      '&.Mui-focused fieldset': { borderColor: '#00e676' }
                    },
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiInputLabel-root.Mui-focused': { color: '#00e676' }
                  }}
                />
              </Grid>
              
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel sx={{ color: 'rgba(255,255,255,0.7)' }}>Trạng thái</InputLabel>
                  <Select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    sx={{
                      color: 'white',
                      '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#00e676' },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#00e676' }
                    }}
                  >
                    <MenuItem value="Đang thực hiện">Đang thực hiện</MenuItem>
                    <MenuItem value="Hoàn thành">Hoàn thành</MenuItem>
                    <MenuItem value="Tạm dừng">Tạm dừng</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
            
            <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
              <Button
                variant="contained"
                onClick={handleSavePlan}
                sx={{
                  bgcolor: '#00e676',
                  color: 'black',
                  '&:hover': { bgcolor: '#00c853' }
                }}
              >
                {editingPlan ? 'Cập nhật' : 'Thêm'}
              </Button>
              <Button
                variant="outlined"
                onClick={() => setShowForm(false)}
                sx={{
                  borderColor: 'rgba(255,255,255,0.3)',
                  color: 'white',
                  '&:hover': { borderColor: '#00e676' }
                }}
              >
                Hủy
              </Button>
            </Box>
          </Box>
        ) : plans.length === 0 ? (
          <Box sx={{ 
            textAlign: 'center', 
            py: 6,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2
          }}>
            <CalendarIcon sx={{ fontSize: 64, color: 'rgba(255,255,255,0.3)' }} />
            <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              Bạn chưa có kế hoạch nào
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              Hãy tạo kế hoạch đầu tiên để bắt đầu!
            </Typography>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {plans.map((plan) => (
              <Grid item xs={12} md={6} key={plan.id}>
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
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Typography variant="h6" sx={{ 
                        fontWeight: 'bold',
                        color: 'white',
                        flex: 1
                      }}>
                        {plan.name}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleEditPlan(plan)}
                          sx={{ color: '#00e676' }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDeletePlan(plan.id!)}
                          sx={{ color: '#f44336' }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>
                    
                    <Typography variant="body2" sx={{ 
                      color: 'rgba(255,255,255,0.7)',
                      mb: 2,
                      minHeight: '2.5em'
                    }}>
                      {plan.goal}
                    </Typography>
                    
                    <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                      <Chip
                        icon={<CalendarIcon />}
                        label={`${formatDate(plan.startDate)} - ${formatDate(plan.endDate)}`}
                        size="small"
                        sx={{
                          bgcolor: 'rgba(0, 230, 118, 0.1)',
                          color: '#00e676',
                          border: '1px solid rgba(0, 230, 118, 0.3)'
                        }}
                      />
                      <Chip
                        label={plan.status}
                        size="small"
                        color={getStatusColor(plan.status) as any}
                        variant="outlined"
                      />
                    </Box>
                    
                    <Box sx={{ mb: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                          Tiến độ
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'white', fontWeight: 'bold' }}>
                          {plan.progress}%
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={plan.progress}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          bgcolor: 'rgba(255,255,255,0.1)',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: getProgressColor(plan.progress),
                            borderRadius: 4
                          }
                        }}
                      />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
        
        {!showForm && (
          <Fab
            color="primary"
            sx={{
              position: 'absolute',
              bottom: 16,
              right: 16,
              bgcolor: '#00e676',
              color: 'black',
              '&:hover': { bgcolor: '#00c853' }
            }}
            onClick={handleAddPlan}
          >
            <AddIcon />
          </Fab>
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
