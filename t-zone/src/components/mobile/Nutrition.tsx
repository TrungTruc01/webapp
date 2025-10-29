import { 
  Box, 
  Container, 
  IconButton, 
  Stack, 
  Typography, 
  Paper, 
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  LinearProgress,
  TextField,
  Card,
  CardContent,
  Avatar,
  Fab,
  CircularProgress,
  Slide,
  Tabs,
  Tab
} from '@mui/material'
import { 
  ArrowBackIosNew, 
  Search, 
  Add,
  CameraAlt,
  Restaurant,
  Delete,
  PhotoCamera,
  QrCode,
  ExpandMore,
  ExpandLess,
  TrendingUp,
  History
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useNutritionEntries, useAuth } from '../../hooks/useFirebase'

// Mock data
const MOCK_NUTRITION_DATA = {
  date: '2024-01-15',
  targetCalories: 2000,
  consumedCalories: 1450,
  remainingCalories: 550,
  macros: {
    protein: { consumed: 120, target: 150, unit: 'g' },
    carbs: { consumed: 180, target: 200, unit: 'g' },
    fat: { consumed: 65, target: 80, unit: 'g' }
  },
  meals: {
    breakfast: [
      { id: 1, name: 'Bánh mì trứng', calories: 350, quantity: 1, unit: 'cái' },
      { id: 2, name: 'Sữa tươi', calories: 120, quantity: 1, unit: 'ly' }
    ],
    lunch: [
      { id: 3, name: 'Cơm gà nướng', calories: 450, quantity: 1, unit: 'phần' },
      { id: 4, name: 'Rau xào', calories: 80, quantity: 1, unit: 'phần' }
    ],
    dinner: [
      { id: 5, name: 'Cá hồi nướng', calories: 320, quantity: 1, unit: 'phần' },
      { id: 6, name: 'Salad rau củ', calories: 60, quantity: 1, unit: 'phần' }
    ],
    snacks: [
      { id: 7, name: 'Táo', calories: 70, quantity: 1, unit: 'quả' }
    ]
  }
}

const MOCK_RECIPES = [
  {
    id: 1,
    name: 'Salad gà nướng',
    calories: 320,
    prepTime: '15 phút',
    difficulty: 'Dễ',
    image: '/api/placeholder/200/120',
    macros: { protein: 25, carbs: 15, fat: 18 }
  },
  {
    id: 2,
    name: 'Smoothie protein',
    calories: 280,
    prepTime: '5 phút',
    difficulty: 'Dễ',
    image: '/api/placeholder/200/120',
    macros: { protein: 30, carbs: 20, fat: 8 }
  },
  {
    id: 3,
    name: 'Cá hồi áp chảo',
    calories: 400,
    prepTime: '20 phút',
    difficulty: 'Trung bình',
    image: '/api/placeholder/200/120',
    macros: { protein: 35, carbs: 10, fat: 25 }
  }
]

export function Nutrition() {
  const navigate = useNavigate()
  const { } = useAuth()
  const { } = useNutritionEntries()
  
  // State management
  const [nutritionData, setNutritionData] = useState(MOCK_NUTRITION_DATA)
  const [showAddMeal, setShowAddMeal] = useState(false)
  const [showQuickLog, setShowQuickLog] = useState(false)
  const [showRecipeSuggestions, setShowRecipeSuggestions] = useState(false)
  const [expandedMeal, setExpandedMeal] = useState('')
  const [selectedMeal, setSelectedMeal] = useState('')
  const [newFoodItem, setNewFoodItem] = useState({
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    quantity: 1
  })
  const [activeTab, setActiveTab] = useState(0)
  const [showNutritionGoals, setShowNutritionGoals] = useState(false)
  const [showHistory, setShowHistory] = useState(false)

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Handle adding nutrition entry to Firebase
  // const _handleAddNutritionEntry = async (foodData: any, mealType: string) => {
  //   if (!isAuthenticated) {
  //     alert('Vui lòng đăng nhập để thêm món ăn!')
  //     return
  //   }
  //
  //   try {
  //     await addEntry({
  //       foodName: foodData.name,
  //       calories: parseInt(foodData.calories) || 0,
  //       protein: parseFloat(foodData.protein) || 0,
  //       carbs: parseFloat(foodData.carbs) || 0,
  //       fat: parseFloat(foodData.fat) || 0,
  //       fiber: 0,
  //       servingSize: `${foodData.quantity} phần`,
  //       mealType: mealType as any,
  //       date: new Date()
  //     })
  //     alert('Đã thêm món ăn thành công!')
  //   } catch (error) {
  //     console.error('Error adding nutrition entry:', error)
  //     alert('Có lỗi xảy ra khi thêm món ăn!')
  //   }
  // }


  // Handle add meal
  const handleAddMeal = (mealType: string) => {
    setSelectedMeal(mealType)
    setShowAddMeal(true)
  }

  // Handle save food item
  const handleSaveFoodItem = () => {
    if (newFoodItem.name && newFoodItem.calories) {
      const newItem = {
        id: Date.now(),
        name: newFoodItem.name,
        calories: parseInt(newFoodItem.calories),
        quantity: newFoodItem.quantity,
        unit: 'phần'
      }
      
      setNutritionData(prev => ({
        ...prev,
        meals: {
          ...prev.meals,
          [selectedMeal]: [...prev.meals[selectedMeal as keyof typeof prev.meals], newItem]
        },
        consumedCalories: prev.consumedCalories + newItem.calories,
        remainingCalories: prev.targetCalories - (prev.consumedCalories + newItem.calories)
      }))
      
      setNewFoodItem({ name: '', calories: '', protein: '', carbs: '', fat: '', quantity: 1 })
      setShowAddMeal(false)
    }
  }

  // Handle delete food item
  const handleDeleteFoodItem = (mealType: string, itemId: number) => {
    setNutritionData(prev => {
      const mealItems = prev.meals[mealType as keyof typeof prev.meals]
      const itemToDelete = mealItems.find(item => item.id === itemId)
      const updatedMeals = mealItems.filter(item => item.id !== itemId)
      
      return {
        ...prev,
        meals: {
          ...prev.meals,
          [mealType]: updatedMeals
        },
        consumedCalories: prev.consumedCalories - (itemToDelete?.calories || 0),
        remainingCalories: prev.targetCalories - (prev.consumedCalories - (itemToDelete?.calories || 0))
      }
    })
  }

  // Calculate macro percentages
  const getMacroPercentage = (consumed: number, target: number) => {
    return Math.min(100, (consumed / target) * 100)
  }

  const getCalorieProgress = () => {
    return Math.min(100, (nutritionData.consumedCalories / nutritionData.targetCalories) * 100)
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#0f0f0f' }}>
      {/* Modern Header with Tabs */}
      <Box sx={{ 
        position: 'sticky', 
        top: 0, 
        zIndex: 1000, 
        bgcolor: '#0f0f0f',
        borderBottom: '1px solid rgba(255,255,255,0.08)'
      }}>
        {/* Top Header */}
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <IconButton 
              color="inherit" 
              onClick={() => navigate(-1)}
              sx={{ 
                bgcolor: 'rgba(255,255,255,0.1)', 
                '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
              }}
            >
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
            <Typography variant="h6" fontWeight={800} sx={{ color: 'white' }}>
              Chế độ ăn
            </Typography>
      </Stack>

          <Stack direction="row" spacing={1}>
            <IconButton 
              color="inherit" 
              onClick={() => setShowHistory(true)}
              sx={{ 
                bgcolor: 'rgba(255,255,255,0.1)', 
                '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
              }}
            >
              <History />
            </IconButton>
            <IconButton 
              color="inherit" 
              onClick={() => setShowQuickLog(true)}
              sx={{ 
                bgcolor: '#22c55e', 
                color: 'white',
                '&:hover': { bgcolor: '#16a34a' }
              }}
            >
              <CameraAlt />
            </IconButton>
          </Stack>
        </Stack>

        {/* Modern Tab Slider */}
        <Box sx={{ px: 2, pb: 2 }}>
          <Tabs 
            value={activeTab} 
            onChange={(_, value) => setActiveTab(value)}
            variant="fullWidth"
            sx={{
              '& .MuiTabs-indicator': {
                bgcolor: '#22c55e',
                height: 3,
                borderRadius: '2px 2px 0 0'
              },
              '& .MuiTab-root': {
                  color: 'rgba(255,255,255,0.6)',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '0.9rem',
                  '&.Mui-selected': {
                    color: '#22c55e'
                  }
                }
            }}
          >
            <Tab label="Hôm nay" />
            <Tab label="Hôm qua" />
            <Tab label="Tuần" />
            <Tab label="Tháng" />
          </Tabs>
        </Box>
      </Box>

      <Container maxWidth={false} sx={{ px: 0, py: 2 }}>
        {/* Modern Daily Summary Card */}
        <Card sx={{ 
          mb: 3, 
          borderRadius: 4, 
          bgcolor: '#1a1a1a',
          border: '1px solid rgba(255,255,255,0.08)',
          overflow: 'hidden'
        }}>
          {/* Header with Progress */}
          <Box sx={{ p: 3, bgcolor: 'rgba(34, 197, 94, 0.1)' }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
              <Typography variant="h6" fontWeight={700} sx={{ color: 'white' }}>
                Tổng kết ngày
              </Typography>
            <Chip 
              label={`${nutritionData.consumedCalories}/${nutritionData.targetCalories} cal`} 
                sx={{ 
                  bgcolor: '#22c55e', 
                  color: 'white',
                  fontWeight: 600
                }}
            />
          </Stack>
          
            {/* Calorie Progress Bar */}
            <Box sx={{ mb: 3 }}>
          <LinearProgress 
            variant="determinate" 
            value={getCalorieProgress()} 
                sx={{ 
                  height: 12, 
                  borderRadius: 6,
                  bgcolor: 'rgba(255,255,255,0.1)',
                  '& .MuiLinearProgress-bar': {
                    bgcolor: '#22c55e',
                    borderRadius: 6
                  }
                }}
              />
              <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>
                <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                  Đã ăn: {nutritionData.consumedCalories} cal
                </Typography>
                <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                  Mục tiêu: {nutritionData.targetCalories} cal
                </Typography>
              </Stack>
            </Box>

            {/* Stats Grid */}
            <Stack direction="row" spacing={2} justifyContent="space-between">
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography variant="h4" fontWeight={800} sx={{ color: '#22c55e' }}>
                  {nutritionData.consumedCalories}
                </Typography>
                <Typography variant="caption" sx={{ color: '#9ca3af' }}>Đã ăn</Typography>
              </Stack>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography variant="h4" fontWeight={800} sx={{ color: '#f59e0b' }}>
                  {nutritionData.remainingCalories}
                </Typography>
                <Typography variant="caption" sx={{ color: '#9ca3af' }}>Còn lại</Typography>
              </Stack>
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Typography variant="h4" fontWeight={800} sx={{ color: 'white' }}>
                  {nutritionData.targetCalories}
                </Typography>
                <Typography variant="caption" sx={{ color: '#9ca3af' }}>Mục tiêu</Typography>
              </Stack>
            </Stack>
          </Box>

          {/* Macros with Circular Progress */}
          <Box sx={{ p: 3 }}>
            <Typography variant="subtitle1" fontWeight={600} sx={{ color: 'white', mb: 2 }}>
              Dinh dưỡng đa lượng
            </Typography>
            
            <Stack direction="row" spacing={3} justifyContent="space-between">
              {/* Protein */}
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Box sx={{ position: 'relative', display: 'inline-flex', mb: 1 }}>
                  <CircularProgress
                    variant="determinate"
                    value={getMacroPercentage(nutritionData.macros.protein.consumed, nutritionData.macros.protein.target)}
                    size={60}
                    thickness={4}
                    sx={{ color: '#22c55e' }}
                  />
                  <Box
                    sx={{
                      top: 0,
                      left: 0,
                      bottom: 0,
                      right: 0,
                      position: 'absolute',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography variant="caption" sx={{ color: 'white', fontWeight: 600 }}>
                      {Math.round(getMacroPercentage(nutritionData.macros.protein.consumed, nutritionData.macros.protein.target))}%
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="caption" sx={{ color: '#9ca3af', textAlign: 'center' }}>
                  Protein<br/>{nutritionData.macros.protein.consumed}g
                </Typography>
              </Stack>
              
              {/* Carbs */}
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Box sx={{ position: 'relative', display: 'inline-flex', mb: 1 }}>
                  <CircularProgress
                    variant="determinate"
                    value={getMacroPercentage(nutritionData.macros.carbs.consumed, nutritionData.macros.carbs.target)}
                    size={60}
                    thickness={4}
                    sx={{ color: '#f59e0b' }}
                  />
                  <Box
                    sx={{
                      top: 0,
                      left: 0,
                      bottom: 0,
                      right: 0,
                      position: 'absolute',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography variant="caption" sx={{ color: 'white', fontWeight: 600 }}>
                      {Math.round(getMacroPercentage(nutritionData.macros.carbs.consumed, nutritionData.macros.carbs.target))}%
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="caption" sx={{ color: '#9ca3af', textAlign: 'center' }}>
                  Carbs<br/>{nutritionData.macros.carbs.consumed}g
                </Typography>
              </Stack>
              
              {/* Fat */}
              <Stack alignItems="center" sx={{ flex: 1 }}>
                <Box sx={{ position: 'relative', display: 'inline-flex', mb: 1 }}>
                  <CircularProgress
                    variant="determinate"
                    value={getMacroPercentage(nutritionData.macros.fat.consumed, nutritionData.macros.fat.target)}
                    size={60}
                    thickness={4}
                    sx={{ color: '#ef4444' }}
                  />
                  <Box
                    sx={{
                      top: 0,
                      left: 0,
                      bottom: 0,
                      right: 0,
                      position: 'absolute',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography variant="caption" sx={{ color: 'white', fontWeight: 600 }}>
                      {Math.round(getMacroPercentage(nutritionData.macros.fat.consumed, nutritionData.macros.fat.target))}%
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="caption" sx={{ color: '#9ca3af', textAlign: 'center' }}>
                  Fat<br/>{nutritionData.macros.fat.consumed}g
                </Typography>
              </Stack>
            </Stack>

            {/* Remaining Calories Highlight */}
            <Box sx={{ 
              mt: 3, 
              p: 2, 
              bgcolor: 'rgba(34, 197, 94, 0.1)', 
              borderRadius: 3,
              border: '1px solid rgba(34, 197, 94, 0.2)'
            }}>
              <Typography variant="h6" fontWeight={700} sx={{ color: '#22c55e', textAlign: 'center' }}>
                Còn lại hôm nay: {nutritionData.remainingCalories} kcal
              </Typography>
            </Box>
          </Box>
        </Card>

        {/* Modern Meals List */}
        <Stack spacing={2}>
          {Object.entries(nutritionData.meals).map(([mealType, items]) => {
            const totalCalories = items.reduce((sum, item) => sum + item.calories, 0)
            const mealNames = {
              breakfast: 'Bữa sáng',
              lunch: 'Bữa trưa', 
              dinner: 'Bữa tối',
              snacks: 'Đồ ăn vặt'
            }
            
            return (
              <Card 
                key={mealType}
                sx={{ 
                  borderRadius: 4,
                  bgcolor: '#1a1a1a',
                  border: '1px solid rgba(255,255,255,0.08)',
                  overflow: 'hidden'
                }}
              >
                {/* Meal Header */}
                <Box 
                  sx={{ 
                    p: 3, 
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' }
                  }}
                onClick={() => setExpandedMeal(expandedMeal === mealType ? '' : mealType)}
              >
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <Box sx={{ 
                        width: 40, 
                        height: 40, 
                        borderRadius: 2, 
                        bgcolor: 'rgba(34, 197, 94, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <Restaurant sx={{ color: '#22c55e', fontSize: 20 }} />
                      </Box>
                      <Stack>
                        <Typography variant="h6" fontWeight={700} sx={{ color: 'white' }}>
                          {mealNames[mealType as keyof typeof mealNames]}
                  </Typography>
                        <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                          {items.length} món • {totalCalories} cal
                        </Typography>
                </Stack>
                    </Stack>
                    
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <Typography variant="h6" fontWeight={700} sx={{ color: '#22c55e' }}>
                        {totalCalories}
                  </Typography>
                      <IconButton sx={{ color: 'white' }}>
                  {expandedMeal === mealType ? <ExpandLess /> : <ExpandMore />}
                      </IconButton>
                </Stack>
              </Stack>
                </Box>
                
                {/* Expanded Content */}
                <Slide direction="down" in={expandedMeal === mealType} mountOnEnter unmountOnExit>
                  <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    {items.length === 0 ? (
                      <Box sx={{ p: 3, textAlign: 'center' }}>
                        <Box sx={{ 
                          width: 60, 
                          height: 60, 
                          borderRadius: '50%', 
                          bgcolor: 'rgba(255,255,255,0.05)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          mx: 'auto',
                          mb: 2
                        }}>
                          <Restaurant sx={{ color: '#9ca3af', fontSize: 24 }} />
                        </Box>
                        <Typography variant="body1" sx={{ color: '#9ca3af', mb: 2 }}>
                          Chưa có món nào
                        </Typography>
                        <Button 
                          variant="contained"
                          startIcon={<Add />}
                          onClick={() => handleAddMeal(mealType)}
                          sx={{
                            bgcolor: '#22c55e',
                            color: 'white',
                            borderRadius: 3,
                            px: 3,
                            py: 1,
                            '&:hover': { bgcolor: '#16a34a' }
                          }}
                        >
                          Thêm món
                        </Button>
                      </Box>
                    ) : (
                      <Box sx={{ p: 2 }}>
                      <Stack spacing={1}>
                        {items.map((item) => (
                            <Card 
                            key={item.id} 
                              sx={{ 
                                bgcolor: 'rgba(255,255,255,0.02)',
                                border: '1px solid rgba(255,255,255,0.05)',
                                borderRadius: 3,
                                p: 2
                              }}
                            >
                              <Stack direction="row" alignItems="center" justifyContent="space-between">
                                <Stack direction="row" alignItems="center" spacing={2}>
                                  <Box sx={{ 
                                    width: 8, 
                                    height: 8, 
                                    borderRadius: '50%', 
                                    bgcolor: '#22c55e' 
                                  }} />
                                  <Stack>
                                    <Typography variant="body1" fontWeight={600} sx={{ color: 'white' }}>
                                      {item.name}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                {item.quantity} {item.unit}
                              </Typography>
                            </Stack>
                                </Stack>
                                
                            <Stack direction="row" alignItems="center" spacing={1}>
                                  <Typography variant="body1" fontWeight={700} sx={{ color: '#22c55e' }}>
                                {item.calories} cal
                              </Typography>
                              <IconButton 
                                size="small" 
                                onClick={() => handleDeleteFoodItem(mealType, item.id)}
                                    sx={{ 
                                      color: '#ef4444',
                                      '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.1)' }
                                    }}
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            </Stack>
                          </Stack>
                            </Card>
                        ))}
                          
                        <Button 
                            variant="outlined"
                          startIcon={<Add />}
                          onClick={() => handleAddMeal(mealType)}
                            sx={{ 
                              mt: 2,
                              borderColor: '#22c55e',
                              color: '#22c55e',
                              borderRadius: 3,
                              py: 1.5,
                              '&:hover': { 
                                borderColor: '#16a34a',
                                bgcolor: 'rgba(34, 197, 94, 0.1)'
                              }
                            }}
                        >
                          Thêm món
                        </Button>
                      </Stack>
                  </Box>
                    )}
                  </Box>
                </Slide>
              </Card>
            )
          })}
        </Stack>

        {/* Recipe Suggestions */}
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, mt: 3 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
            <Typography variant="subtitle2" fontWeight={600}>Gợi ý bữa ăn</Typography>
            <Button 
              size="small" 
              onClick={() => setShowRecipeSuggestions(true)}
            >
              Xem tất cả
            </Button>
          </Stack>
          
          <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 1 }}>
            {MOCK_RECIPES.map((recipe) => (
              <Card key={recipe.id} variant="outlined" sx={{ minWidth: 160, borderRadius: 2 }}>
                <CardContent sx={{ p: 1.5 }}>
                  <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                    {recipe.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 1 }}>
                    {recipe.calories} cal • {recipe.prepTime}
                  </Typography>
                  <Chip label={recipe.difficulty} size="small" variant="outlined" />
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Paper>
      </Container>

      {/* Add Meal Modal */}
      <Dialog
        open={showAddMeal}
        onClose={() => setShowAddMeal(false)}
        maxWidth="sm"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle>
          <Box>
            <Typography variant="h6" fontWeight={700} component="div">
              Thêm món ăn - {selectedMeal === 'breakfast' ? 'Bữa sáng' : 
                             selectedMeal === 'lunch' ? 'Bữa trưa' : 
                             selectedMeal === 'dinner' ? 'Bữa tối' : 'Đồ ăn vặt'}
            </Typography>
          </Box>
        </DialogTitle>
        
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Tên món ăn"
              value={newFoodItem.name}
              onChange={(e) => setNewFoodItem(prev => ({ ...prev, name: e.target.value }))}
              fullWidth
            />
            
            <Stack direction="row" spacing={2}>
              <TextField
                label="Calories"
                type="number"
                value={newFoodItem.calories}
                onChange={(e) => setNewFoodItem(prev => ({ ...prev, calories: e.target.value }))}
                sx={{ flex: 1 }}
              />
              <TextField
                label="Số lượng"
                type="number"
                value={newFoodItem.quantity}
                onChange={(e) => setNewFoodItem(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                sx={{ flex: 1 }}
              />
            </Stack>
            
            <Typography variant="subtitle2">Dinh dưỡng (tùy chọn)</Typography>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Protein (g)"
                type="number"
                value={newFoodItem.protein}
                onChange={(e) => setNewFoodItem(prev => ({ ...prev, protein: e.target.value }))}
                sx={{ flex: 1 }}
              />
              <TextField
                label="Carbs (g)"
                type="number"
                value={newFoodItem.carbs}
                onChange={(e) => setNewFoodItem(prev => ({ ...prev, carbs: e.target.value }))}
                sx={{ flex: 1 }}
              />
              <TextField
                label="Fat (g)"
                type="number"
                value={newFoodItem.fat}
                onChange={(e) => setNewFoodItem(prev => ({ ...prev, fat: e.target.value }))}
                sx={{ flex: 1 }}
              />
            </Stack>
          </Stack>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={() => setShowAddMeal(false)}>Hủy</Button>
          <Button variant="contained" color="success" onClick={handleSaveFoodItem}>
            Thêm món
          </Button>
        </DialogActions>
      </Dialog>

      {/* Modern Quick Log Modal */}
      <Dialog
        open={showQuickLog}
        onClose={() => setShowQuickLog(false)}
        maxWidth="sm"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
        PaperProps={{ 
          sx: { 
            borderRadius: 4,
            bgcolor: '#1a1a1a',
            border: '1px solid rgba(255,255,255,0.08)'
          } 
        }}
      >
        <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
          <Box>
            <Typography variant="h5" fontWeight={800} sx={{ color: 'white' }}>
              Ghi nhanh
            </Typography>
            <Typography variant="body2" sx={{ color: '#9ca3af', mt: 1 }}>
              Chọn cách thêm món ăn
            </Typography>
          </Box>
        </DialogTitle>
        
        <DialogContent sx={{ px: 2, pb: 1 }}>
          <Stack spacing={1.5}>
            {/* Camera Button */}
            <Button
              variant="contained"
              startIcon={<PhotoCamera sx={{ fontSize: 20 }} />}
              fullWidth
              sx={{ 
                py: 1.5,
                bgcolor: '#22c55e',
                color: 'white',
                borderRadius: 3,
                fontSize: '0.95rem',
                fontWeight: 600,
                '&:hover': { 
                  bgcolor: '#16a34a',
                  transform: 'translateY(-1px)',
                  boxShadow: '0 4px 15px rgba(34, 197, 94, 0.3)'
                },
                transition: 'all 0.3s ease'
              }}
            >
              📷 Chụp ảnh món ăn
            </Button>
            
            {/* Search Button */}
            <Button
              variant="outlined"
              startIcon={<Search sx={{ fontSize: 20 }} />}
              fullWidth
              sx={{ 
                py: 1.5,
                borderColor: '#22c55e',
                color: '#22c55e',
                borderRadius: 3,
                fontSize: '0.95rem',
                fontWeight: 600,
                '&:hover': { 
                  borderColor: '#16a34a',
                  bgcolor: 'rgba(34, 197, 94, 0.1)',
                  transform: 'translateY(-1px)'
                },
                transition: 'all 0.3s ease'
              }}
            >
              🔍 Tìm món ăn
            </Button>
            
            {/* Barcode Button */}
            <Button
              variant="outlined"
              startIcon={<QrCode sx={{ fontSize: 20 }} />}
              fullWidth
              sx={{ 
                py: 1.5,
                borderColor: '#22c55e',
                color: '#22c55e',
                borderRadius: 3,
                fontSize: '0.95rem',
                fontWeight: 600,
                '&:hover': { 
                  borderColor: '#16a34a',
                  bgcolor: 'rgba(34, 197, 94, 0.1)',
                  transform: 'translateY(-1px)'
                },
                transition: 'all 0.3s ease'
              }}
            >
              🧾 Quét mã vạch
            </Button>
          </Stack>
        </DialogContent>
        
        <DialogActions sx={{ p: 2, pt: 1 }}>
          <Button 
            onClick={() => setShowQuickLog(false)}
            sx={{ 
              color: '#9ca3af',
              fontWeight: 600,
              fontSize: '0.9rem',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.05)' }
            }}
          >
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Recipe Suggestions Modal */}
      <Dialog
        open={showRecipeSuggestions}
        onClose={() => setShowRecipeSuggestions(false)}
        maxWidth="md"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle>
          <Box>
            <Typography variant="h6" fontWeight={700} component="div">Gợi ý bữa ăn</Typography>
          </Box>
        </DialogTitle>
        
        <DialogContent>
          <Stack spacing={2}>
            {MOCK_RECIPES.map((recipe) => (
              <Card key={recipe.id} variant="outlined" sx={{ borderRadius: 2 }}>
                <CardContent>
                  <Stack direction="row" spacing={2}>
                    <Avatar sx={{ width: 60, height: 60, bgcolor: 'primary.main' }}>
                      <Restaurant />
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle1" fontWeight={600}>
                        {recipe.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {recipe.calories} cal • {recipe.prepTime} • {recipe.difficulty}
                      </Typography>
                      <Stack direction="row" spacing={1}>
                        <Chip label={`Protein: ${recipe.macros.protein}g`} size="small" />
                        <Chip label={`Carbs: ${recipe.macros.carbs}g`} size="small" />
                        <Chip label={`Fat: ${recipe.macros.fat}g`} size="small" />
                      </Stack>
                    </Box>
                    <Button variant="outlined" size="small">
                      Thêm
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={() => setShowRecipeSuggestions(false)}>Đóng</Button>
        </DialogActions>
      </Dialog>

      {/* Modern Floating Action Button */}
      <Fab
        sx={{ 
          position: 'fixed', 
          bottom: 24, 
          right: 24,
          zIndex: 1000,
          bgcolor: '#22c55e',
          color: 'white',
          width: 64,
          height: 64,
          '&:hover': { 
            bgcolor: '#16a34a',
            transform: 'scale(1.1)',
            boxShadow: '0 8px 25px rgba(34, 197, 94, 0.4)'
          },
          transition: 'all 0.3s ease',
          boxShadow: '0 4px 20px rgba(34, 197, 94, 0.3)'
        }}
        onClick={() => setShowQuickLog(true)}
      >
        <Add sx={{ fontSize: 28 }} />
      </Fab>

      {/* History Modal */}
      <Dialog
        open={showHistory}
        onClose={() => setShowHistory(false)}
        maxWidth="md"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
        PaperProps={{ 
          sx: { 
            borderRadius: 4,
            bgcolor: '#1a1a1a',
            border: '1px solid rgba(255,255,255,0.08)'
          } 
        }}
      >
        <DialogTitle>
          <Box>
            <Typography variant="h6" fontWeight={700} sx={{ color: 'white' }}>
              Lịch sử ăn uống
            </Typography>
          </Box>
        </DialogTitle>
        
        <DialogContent>
          <Box sx={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Stack alignItems="center" spacing={2}>
              <TrendingUp sx={{ fontSize: 64, color: '#22c55e', opacity: 0.3 }} />
              <Typography variant="h6" sx={{ color: 'white' }}>
                Biểu đồ calo theo ngày
              </Typography>
              <Typography variant="body2" sx={{ color: '#9ca3af' }}>
                Tính năng đang phát triển
              </Typography>
            </Stack>
          </Box>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={() => setShowHistory(false)}>Đóng</Button>
        </DialogActions>
      </Dialog>

      {/* Nutrition Goals Modal */}
      <Dialog
        open={showNutritionGoals}
        onClose={() => setShowNutritionGoals(false)}
        maxWidth="sm"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
        PaperProps={{ 
          sx: { 
            borderRadius: 4,
            bgcolor: '#1a1a1a',
            border: '1px solid rgba(255,255,255,0.08)'
          } 
        }}
      >
        <DialogTitle>
          <Box>
            <Typography variant="h6" fontWeight={700} sx={{ color: 'white' }}>
              Mục tiêu dinh dưỡng
            </Typography>
          </Box>
        </DialogTitle>
        
        <DialogContent>
          <Stack spacing={3}>
            <Box>
              <Typography variant="subtitle1" sx={{ color: 'white', mb: 2 }}>
                Tỷ lệ Protein/Carbs/Fat
              </Typography>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Protein (%)"
                  type="number"
                  defaultValue="30"
                  size="small"
                  sx={{ 
                    flex: 1,
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' }
                    }
                  }}
                />
                <TextField
                  label="Carbs (%)"
                  type="number"
                  defaultValue="40"
                  size="small"
                  sx={{ 
                    flex: 1,
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' }
                    }
                  }}
                />
                <TextField
                  label="Fat (%)"
                  type="number"
                  defaultValue="30"
                  size="small"
                  sx={{ 
                    flex: 1,
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' }
                    }
                  }}
                />
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={() => setShowNutritionGoals(false)}>Hủy</Button>
          <Button variant="contained" sx={{ bgcolor: '#22c55e' }}>Lưu</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
