import { 
  Box, 
  Container, 
  IconButton, 
  Stack, 
  Typography, 
  Button,
  Dialog,
  DialogContent,
  DialogActions,
  Chip,
  TextField,
  Card,
  CardContent,
  CircularProgress,
  Slide,
  Tabs,
  Tab
} from '@mui/material'
import { 
  ArrowBackIosNew, 
  Search, 
  Add,
  Restaurant,
  Delete,
  PhotoCamera,
  QrCode,
  ExpandMore,
  TrendingUp,
  Chat,
  AutoAwesome,
  Edit,
  Close
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect, useRef, useMemo } from 'react'
import { useNutritionEntries, useAuth, type FoodItem } from '../../hooks/useFirebase'
import { sendAIMessage } from '../../services/aiChat'
// import { useFoodDatabase } from '../../hooks/useFirebase' // Tạm không dùng
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '../../lib/firebase'

// Type definitions
type MealItem = {
  id: number
  sourceId?: string
  name: string
  calories: number
  protein: number
  carbs: number
  fat: number
  quantity: number
  unit: string
}

type NutritionData = {
  date: string
  targetCalories: number
  consumedCalories: number
  remainingCalories: number
  macros: {
    protein: { consumed: number; target: number; unit: string }
    carbs: { consumed: number; target: number; unit: string }
    fat: { consumed: number; target: number; unit: string }
  }
  meals: {
    breakfast: MealItem[]
    lunch: MealItem[]
    dinner: MealItem[]
    snacks: MealItem[]
  }
}

const createEmptyNutritionData = (target: number): NutritionData => ({
  date: new Date().toISOString().split('T')[0],
  targetCalories: target,
  consumedCalories: 0,
  remainingCalories: target,
  macros: {
    protein: { consumed: 0, target: 150, unit: 'g' },
    carbs: { consumed: 0, target: 200, unit: 'g' },
    fat: { consumed: 0, target: 80, unit: 'g' }
  },
  meals: {
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: []
  }
})

export function Nutrition() {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { entries, loading: entriesLoading, addEntry, deleteEntry } = useNutritionEntries()
  // const { foods, searchFoods, loading: foodsLoading } = useFoodDatabase()
  // Tạm thời không dùng hook - sẽ dùng mock data bên dưới
  const foods: FoodItem[] = []
  const foodsLoading = false
  
  // State management
  const [nutritionData, setNutritionData] = useState<NutritionData>(() => createEmptyNutritionData(2000))
  const [showAddMeal, setShowAddMeal] = useState(false)
  const [showQuickLog, setShowQuickLog] = useState(false)
  const [showFoodSearch, setShowFoodSearch] = useState(false)
  const [expandedMeal, setExpandedMeal] = useState('')
  const [selectedMeal, setSelectedMeal] = useState('')
  const [addMealTab, setAddMealTab] = useState(0) // 0: Chọn từ danh sách, 1: Nhập thủ công
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null)
  const [foodQuantity, setFoodQuantity] = useState(1)
  const [showAISuggestion, setShowAISuggestion] = useState(false)
  const hideAiTimerRef = useRef<number | null>(null)
  const [aiSuggestionText, setAiSuggestionText] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const lastApiCallRef = useRef<number>(0)
  const lastNutritionDataRef = useRef<string>('')
  const fetchTimerRef = useRef<number | null>(null)
  const [newFoodItem, setNewFoodItem] = useState({
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    quantity: 1
  })
  const [showNutritionGoals, setShowNutritionGoals] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [expandedCategory, setExpandedCategory] = useState<string>('')
  const [showEditTarget, setShowEditTarget] = useState(false)
  const [tempTargetCalories, setTempTargetCalories] = useState('')
  const [userTargetCalories, setUserTargetCalories] = useState(() => {
    const saved = localStorage.getItem('userTargetCalories')
    return saved ? parseInt(saved) : 2000
  })
  const [todayCaloriesBurned, setTodayCaloriesBurned] = useState(0)

  const getAIModePreference = (): 'friendly' | 'strict' | 'cold' => {
    try {
      const prefs = localStorage.getItem('tz-preferences')
      if (prefs) {
        const parsed = JSON.parse(prefs)
        return parsed.aiMode || 'friendly'
      }
    } catch {}
    return 'friendly'
  }

  const getNutritionToneHint = (mode: 'friendly' | 'strict' | 'cold') => {
    switch (mode) {
      case 'strict':
        return 'Giọng kỷ luật, thẳng thắn, không dùng emoji, đưa yêu cầu rõ ràng.'
      case 'cold':
        return 'Giọng trung lập, dựa số liệu, ngắn gọn và không biểu cảm.'
      default:
        return 'Giọng ấm áp, động viên tích cực, có thể dùng emoji nhẹ nhàng.'
    }
  }

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Calculate nutrition data from Firestore entries
  useEffect(() => {
    if (!isAuthenticated || entriesLoading) return

    // Get today's date
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    // Filter today's entries
    const todayEntries = entries.filter(entry => {
      const entryDate = entry.date instanceof Date ? entry.date : new Date(entry.date)
      entryDate.setHours(0, 0, 0, 0)
      return entryDate.getTime() === today.getTime()
    })

    // Group by meal type
    const mealGroups: NutritionData['meals'] = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snacks: []
    }

    todayEntries.forEach((entry, index) => {
      const entryStringId = typeof entry.id === 'string' ? entry.id : undefined
      const numericId = typeof entry.id === 'number'
        ? entry.id
        : (() => {
            if (entryStringId) {
              const parsed = parseInt(entryStringId.replace(/\D/g, ''), 10)
              if (!isNaN(parsed)) return parsed
            }
            return Number(`${today.getTime()}${index}`)
          })()
      let mealType: string = String(entry.mealType || 'snacks')
      // Normalize meal type to match our type definition
      if (mealType === 'snack') mealType = 'snacks'
      if (!['breakfast', 'lunch', 'dinner', 'snacks'].includes(mealType)) mealType = 'snacks'
      const normalizedMealType = mealType as keyof NutritionData['meals']
      mealGroups[normalizedMealType].push({
        id: numericId,
        sourceId: entryStringId,
        name: entry.foodName || '',
        calories: entry.calories || 0,
        protein: entry.protein || 0,
        carbs: entry.carbs || 0,
        fat: entry.fat || 0,
        quantity: 1,
        unit: 'phần'
      })
    })

    // Calculate totals
    const totalCalories = todayEntries.reduce((sum, e) => sum + (e.calories || 0), 0)
    const totalProtein = todayEntries.reduce((sum, e) => sum + (e.protein || 0), 0)
    const totalCarbs = todayEntries.reduce((sum, e) => sum + (e.carbs || 0), 0)
    const totalFat = todayEntries.reduce((sum, e) => sum + (e.fat || 0), 0)

    // Update nutrition data
    setNutritionData({
      date: today.toISOString().split('T')[0],
      targetCalories: userTargetCalories,
      consumedCalories: totalCalories,
      remainingCalories: userTargetCalories - totalCalories,
      macros: {
        protein: { consumed: totalProtein, target: 150, unit: 'g' },
        carbs: { consumed: totalCarbs, target: 200, unit: 'g' },
        fat: { consumed: totalFat, target: 80, unit: 'g' }
      },
      meals: mealGroups
    })
  }, [entries, entriesLoading, isAuthenticated, userTargetCalories])

  useEffect(() => {
    async function fetchBurnedToday() {
      if (!isAuthenticated || !user?.uid) {
        setTodayCaloriesBurned(0)
        return
      }

      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const todayEnd = new Date()
      todayEnd.setHours(23, 59, 59, 999)
      let total = 0

      try {
        const runningQuery = query(
          collection(db, 'running_sessions'),
          where('userId', '==', user.uid),
          where('isCompleted', '==', true)
        )
        const runningSnapshot = await getDocs(runningQuery)
        runningSnapshot.forEach((doc) => {
          const data = doc.data()
          const ts = (data as any)?.startTime
          const sessionDate = ts?.toDate ? ts.toDate() : (ts ? new Date(ts) : null)
          if (sessionDate && sessionDate >= today && sessionDate <= todayEnd) {
            total += typeof data.calories === 'number' ? data.calories : 0
          }
        })
      } catch (err) {
        console.error('Error fetching running calories:', err)
      }

      try {
        const workoutQuery = query(
          collection(db, 'workout_sessions'),
          where('userId', '==', user.uid),
          where('date', '>=', today)
        )
        const workoutSnapshot = await getDocs(workoutQuery)
        workoutSnapshot.forEach((doc) => {
          const data = doc.data()
          const calories = typeof data.calories === 'number' ? data.calories : 0
          total += calories
        })
      } catch (err) {
        console.error('Error fetching workout calories:', err)
      }

      try {
        const meditationQuery = query(
          collection(db, 'meditation_sessions'),
          where('userId', '==', user.uid),
          where('date', '>=', today)
        )
        const meditationSnapshot = await getDocs(meditationQuery)
        meditationSnapshot.forEach((doc) => {
          const data = doc.data()
          const calories = typeof data.calories === 'number' ? data.calories : 0
          total += calories
        })
      } catch (err) {
        console.error('Error fetching meditation calories:', err)
      }

      setTodayCaloriesBurned(Math.round(total))
    }

    fetchBurnedToday()
  }, [isAuthenticated, user?.uid])

  // Auto-fetch AI nutrition suggestion when data changes (with strict rate limiting)
  useEffect(() => {
    // Don't fetch if not authenticated or still loading entries
    if (!isAuthenticated || entriesLoading) {
      return
    }

    // Create a unique key for current nutrition data state
    const dataKey = `${nutritionData.consumedCalories}-${nutritionData.targetCalories}-${nutritionData.meals.breakfast.length}-${nutritionData.meals.lunch.length}-${nutritionData.meals.dinner.length}-${nutritionData.meals.snacks.length}`
    
    // Skip if we've already fetched for this exact data state
    if (dataKey === lastNutritionDataRef.current) {
      return
    }
    
    // Rate limiting: minimum 30 seconds between API calls (increased to prevent 429)
    const now = Date.now()
    const timeSinceLastCall = now - lastApiCallRef.current
    const MIN_DELAY_MS = 30000 // 30 seconds
    
    // Don't fetch if already loading or showing
    if (aiLoading || showAISuggestion) {
      return
    }
    
    if (timeSinceLastCall < MIN_DELAY_MS && lastApiCallRef.current > 0) {
      // Skip this call - too soon since last request
      console.log(`[AI] Rate limit: skipping request (${Math.round((MIN_DELAY_MS - timeSinceLastCall) / 1000)}s remaining)`)
      return
    }

    const fetchAISuggestion = async () => {
      // Final check before making the call
      const now = Date.now()
      if (now - lastApiCallRef.current < MIN_DELAY_MS && lastApiCallRef.current > 0) {
        console.log('[AI] Rate limit: final check failed, skipping')
        return
      }
      
      // Check again if already loading (race condition protection)
      if (aiLoading) {
        return
      }

      setAiLoading(true)
      lastApiCallRef.current = now
      lastNutritionDataRef.current = dataKey
      
      try {
        // Check if user has consumed any calories
        if (nutritionData.consumedCalories > 0) {
          const aiMode = getAIModePreference()
          const toneHint = getNutritionToneHint(aiMode)
          const progress = nutritionData.targetCalories > 0 
            ? (nutritionData.consumedCalories / nutritionData.targetCalories) * 100 
            : 0
          const prompt = `
Bạn là AI Coach dinh dưỡng của T-Zone. Hãy phân tích dữ liệu hôm nay:
- Calo đã nạp: ${nutritionData.consumedCalories}/${nutritionData.targetCalories} cal (còn lại ${nutritionData.remainingCalories} cal, ~${progress.toFixed(1)}%)
- Protein: ${nutritionData.macros.protein.consumed}/${nutritionData.macros.protein.target} g
- Carbs: ${nutritionData.macros.carbs.consumed}/${nutritionData.macros.carbs.target} g
- Fat: ${nutritionData.macros.fat.consumed}/${nutritionData.macros.fat.target} g
- Bữa sáng: ${nutritionData.meals.breakfast.map((m: MealItem) => m.name).join(', ') || 'chưa ghi'}
- Bữa trưa: ${nutritionData.meals.lunch.map((m: MealItem) => m.name).join(', ') || 'chưa ghi'}
- Bữa tối: ${nutritionData.meals.dinner.map((m: MealItem) => m.name).join(', ') || 'chưa ghi'}
- Ăn vặt: ${nutritionData.meals.snacks.map((m: MealItem) => m.name).join(', ') || 'chưa ghi'}

Giọng điệu yêu cầu: ${toneHint}
Trả lời tiếng Việt, tối đa 3 câu:
1. Đánh giá tiến độ theo % hoặc lượng cal còn thiếu.
2. Gợi ý cụ thể cho bữa ăn kế tiếp (nói rõ nên bổ sung nhóm chất hoặc món gợi ý).
3. Một câu động viên, thân thiện.
          `.trim()

          const response = await sendAIMessage(prompt, 'Dinh dưỡng - tiến độ trong ngày', 'nutrition')
          const aiText = response.message?.text || response.messages?.[0]?.text
          
          if (aiText) {
            setAiSuggestionText(aiText)
            setShowAISuggestion(true)
            if (hideAiTimerRef.current) {
              clearTimeout(hideAiTimerRef.current)
            }
            hideAiTimerRef.current = window.setTimeout(() => {
              setShowAISuggestion(false)
              hideAiTimerRef.current = null
            }, 8000)
          }
        } else {
          const aiMode = getAIModePreference()
          const toneHint = getNutritionToneHint(aiMode)
          const prompt = `
Người dùng chưa ghi nhận bữa ăn nào hôm nay (0/${nutritionData.targetCalories} cal). Bạn là AI dinh dưỡng T-Zone, hãy khuyến khích họ bắt đầu tracking.
Yêu cầu:
- KHÔNG được khen đã đạt mục tiêu.
- Nêu lý do nên ghi lại bữa ăn đầu tiên (ví dụ: giúp AI tư vấn chính xác).
- Gợi ý nhanh một món nhẹ, dễ ghi nhận để bắt đầu.
- 2-3 câu, giọng điệu theo yêu cầu: ${toneHint}
          `.trim()

          const response = await sendAIMessage(prompt, 'Dinh dưỡng - nhắc ghi nhận bữa ăn', 'nutrition')
          const aiText = response.message?.text || response.messages?.[0]?.text
          
          if (aiText) {
            setAiSuggestionText(aiText)
            setShowAISuggestion(true)
            if (hideAiTimerRef.current) {
              clearTimeout(hideAiTimerRef.current)
          }
            hideAiTimerRef.current = window.setTimeout(() => {
              setShowAISuggestion(false)
              hideAiTimerRef.current = null
            }, 8000)
        }
        }
      } catch (error: any) {
        console.error('Failed to fetch AI suggestion:', error)
        // If 429 error, wait longer before retry
        if (error?.status === 429 || error?.message?.includes('429')) {
          console.warn('[AI] Rate limited (429), extending delay to 60s')
          lastApiCallRef.current = now + 30000 // Add extra 30s penalty
        } else {
          // For other errors, reset after shorter delay
          lastApiCallRef.current = now - (MIN_DELAY_MS - 5000) // Allow retry after 5s
        }
        lastNutritionDataRef.current = '' // Allow retry for same data
        // Don't show banner on error - let user interact naturally
        setShowAISuggestion(false)
      } finally {
        setAiLoading(false)
      }
    }

    // Debounce: wait 3 seconds before fetching (increased from 2s)
    const timer = setTimeout(fetchAISuggestion, 3000)
    return () => {
      clearTimeout(timer)
      if (fetchTimerRef.current) {
        clearTimeout(fetchTimerRef.current)
        fetchTimerRef.current = null
      }
      if (hideAiTimerRef.current) {
        clearTimeout(hideAiTimerRef.current)
        hideAiTimerRef.current = null
      }
    }
  }, [nutritionData.consumedCalories, nutritionData.targetCalories, nutritionData.meals.breakfast.length, nutritionData.meals.lunch.length, nutritionData.meals.dinner.length, nutritionData.meals.snacks.length, isAuthenticated, entriesLoading])

  // Get filtered foods based on search query (không dùng nữa - dùng mock data)
  // const filteredFoods = searchQuery ? searchFoods(searchQuery) : foods
  
  // MOCK FOOD DATA (tạm thời cho test - sau này dùng từ Firestore)
  const MOCK_FOOD_DATABASE: FoodItem[] = [
    // BREAKFAST
    { id: '1', name: 'Phở bò', calories: 450, protein: 25, carbs: 65, fat: 10, fiber: 3, servingSize: '1', servingUnit: 'tô', category: 'breakfast', isCommon: true },
    { id: '2', name: 'Bánh mì trứng', calories: 350, protein: 15, carbs: 45, fat: 12, fiber: 2, servingSize: '1', servingUnit: 'cái', category: 'breakfast', isCommon: true },
    { id: '3', name: 'Xôi gà', calories: 380, protein: 20, carbs: 55, fat: 10, fiber: 2, servingSize: '1', servingUnit: 'phần', category: 'breakfast', isCommon: true },
    { id: '4', name: 'Bún bò Huế', calories: 480, protein: 28, carbs: 60, fat: 15, fiber: 3, servingSize: '1', servingUnit: 'tô', category: 'breakfast', isCommon: true },
    { id: '5', name: 'Hủ tiếu', calories: 420, protein: 22, carbs: 58, fat: 12, fiber: 2, servingSize: '1', servingUnit: 'tô', category: 'breakfast', isCommon: true },
    // LUNCH
    { id: '6', name: 'Cơm gà nướng', calories: 550, protein: 35, carbs: 65, fat: 15, fiber: 2, servingSize: '1', servingUnit: 'phần', category: 'lunch', isCommon: true },
    { id: '7', name: 'Cơm tấm sườn', calories: 600, protein: 30, carbs: 70, fat: 20, fiber: 2, servingSize: '1', servingUnit: 'phần', category: 'lunch', isCommon: true },
    { id: '8', name: 'Bún chả', calories: 480, protein: 25, carbs: 55, fat: 18, fiber: 3, servingSize: '1', servingUnit: 'phần', category: 'lunch', isCommon: true },
    { id: '9', name: 'Mì xào giòn', calories: 520, protein: 20, carbs: 65, fat: 22, fiber: 3, servingSize: '1', servingUnit: 'đĩa', category: 'lunch', isCommon: true },
    { id: '10', name: 'Cơm rang', calories: 400, protein: 12, carbs: 60, fat: 14, fiber: 2, servingSize: '1', servingUnit: 'đĩa', category: 'lunch', isCommon: true },
    { id: '11', name: 'Rau xào', calories: 80, protein: 3, carbs: 10, fat: 4, fiber: 4, servingSize: '1', servingUnit: 'đĩa', category: 'lunch', isCommon: true },
    // DINNER
    { id: '12', name: 'Cá hồi nướng', calories: 320, protein: 35, carbs: 0, fat: 20, fiber: 0, servingSize: '150', servingUnit: 'gram', category: 'dinner', isCommon: true },
    { id: '13', name: 'Salad rau củ', calories: 80, protein: 2, carbs: 12, fat: 3, fiber: 5, servingSize: '1', servingUnit: 'đĩa', category: 'dinner', isCommon: true },
    { id: '14', name: 'Súp gà nấm', calories: 180, protein: 18, carbs: 12, fat: 8, fiber: 2, servingSize: '1', servingUnit: 'bát', category: 'dinner', isCommon: true },
    { id: '15', name: 'Đậu hũ xào', calories: 200, protein: 15, carbs: 10, fat: 12, fiber: 3, servingSize: '1', servingUnit: 'đĩa', category: 'dinner', isCommon: true },
    { id: '16', name: 'Thịt bò xào bông cải', calories: 280, protein: 28, carbs: 15, fat: 14, fiber: 4, servingSize: '1', servingUnit: 'đĩa', category: 'dinner', isCommon: true },
    // SNACKS
    { id: '17', name: 'Táo', calories: 95, protein: 0.5, carbs: 25, fat: 0.3, fiber: 4, servingSize: '1', servingUnit: 'quả', category: 'snack', isCommon: true },
    { id: '18', name: 'Chuối', calories: 105, protein: 1.3, carbs: 27, fat: 0.4, fiber: 3, servingSize: '1', servingUnit: 'quả', category: 'snack', isCommon: true },
    { id: '19', name: 'Hạt hạnh nhân', calories: 170, protein: 6, carbs: 6, fat: 15, fiber: 4, servingSize: '30', servingUnit: 'gram', category: 'snack', isCommon: true },
    { id: '20', name: 'Sữa chua Hy Lạp', calories: 100, protein: 10, carbs: 8, fat: 3.5, fiber: 0, servingSize: '150', servingUnit: 'gram', category: 'snack', isCommon: true },
    { id: '21', name: 'Trứng luộc', calories: 70, protein: 6, carbs: 0.6, fat: 5, fiber: 0, servingSize: '1', servingUnit: 'quả', category: 'snack', isCommon: true },
    { id: '22', name: 'Gỏi cuốn', calories: 150, protein: 8, carbs: 22, fat: 3, fiber: 2, servingSize: '2', servingUnit: 'cuốn', category: 'snack', isCommon: true },
    // DRINKS
    { id: '23', name: 'Sữa tươi', calories: 120, protein: 8, carbs: 12, fat: 5, fiber: 0, servingSize: '250', servingUnit: 'ml', category: 'drink', isCommon: true },
    { id: '24', name: 'Cà phê sữa đá', calories: 150, protein: 3, carbs: 25, fat: 4, fiber: 0, servingSize: '1', servingUnit: 'ly', category: 'drink', isCommon: true },
    { id: '25', name: 'Nước cam ép', calories: 110, protein: 1.5, carbs: 26, fat: 0.5, fiber: 0.5, servingSize: '250', servingUnit: 'ml', category: 'drink', isCommon: true },
    { id: '26', name: 'Trà xanh', calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, servingSize: '250', servingUnit: 'ml', category: 'drink', isCommon: true },
    { id: '27', name: 'Sinh tố bơ', calories: 280, protein: 5, carbs: 35, fat: 15, fiber: 7, servingSize: '1', servingUnit: 'ly', category: 'drink', isCommon: true }
  ]
  
  // Dùng mock data nếu foods từ Firestore chưa có
  const foodDatabase = foods.length > 0 ? foods : MOCK_FOOD_DATABASE
  
  // Filter foods by meal type
  const getMealTypeFoods = (mealType: string) => {
    const categoryMap: { [key: string]: string[] } = {
      'breakfast': ['breakfast', 'drink'],
      'lunch': ['lunch', 'drink'],
      'dinner': ['dinner', 'drink'],
      'snacks': ['snack', 'drink']
    }
    const categories = categoryMap[mealType] || []
    return foodDatabase.filter(food => categories.includes(food.category))
  }
  
  const mealTypeFoods = selectedMeal ? getMealTypeFoods(selectedMeal) : []
  const netCalories = nutritionData.consumedCalories - todayCaloriesBurned
  const netLabel = netCalories >= 0 ? 'Calo dư (+)' : 'Calo thiếu (-)'

  const normalizeEntryDate = (value: any) => {
    if (!value) return null
    if (value instanceof Date) return value
    if (typeof value?.toDate === 'function') return value.toDate()
    return new Date(value)
  }

  const historyData = useMemo(() => {
    const days: { label: string; key: string; calories: number }[] = []
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(today.getDate() - i)
      const key = date.toISOString().split('T')[0]
      const label = date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })

      const total = entries.reduce((sum, entry) => {
        const entryDate = normalizeEntryDate(entry.date)
        if (!entryDate) return sum
        entryDate.setHours(0, 0, 0, 0)
        if (entryDate.toISOString().split('T')[0] === key) {
          return sum + (entry.calories || 0)
        }
        return sum
      }, 0)

      days.push({
        label,
        key,
        calories: Math.round(total)
      })
    }

    return days
  }, [entries])

  const renderHistoryTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null
    const item = payload[0]
    return (
      <Stack
        spacing={0.5}
        sx={{
          bgcolor: '#111827',
          borderRadius: 1,
          px: 1.5,
          py: 1,
          border: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Ngày {item.payload.label}
        </Typography>
        <Typography variant="body2" sx={{ color: '#22c55e', fontWeight: 600 }}>
          {item.value} cal
        </Typography>
      </Stack>
    )
  }

  // Handle opening food search from Quick Log
  const handleOpenFoodSearch = (mealType: string) => {
    setSelectedMeal(mealType)
    setShowQuickLog(false)
    setShowFoodSearch(true)
    setSearchQuery('')
    setSelectedFood(null)
  }

  // Handle selecting a food from database
  const handleSelectFood = (food: FoodItem) => {
    setSelectedFood(food)
    setFoodQuantity(1)
  }

  // Handle adding selected food to nutrition
  const handleAddSelectedFood = async () => {
    if (!selectedFood || !selectedMeal) return

    const totalCalories = selectedFood.calories * foodQuantity
    const totalProtein = selectedFood.protein * foodQuantity
    const totalCarbs = selectedFood.carbs * foodQuantity
    const totalFat = selectedFood.fat * foodQuantity

    // Save to Firestore if authenticated
    let createdEntryId: string | undefined
    if (isAuthenticated && user) {
      try {
        const saved = await addEntry({
          foodName: selectedFood.name,
          calories: totalCalories,
          protein: totalProtein,
          carbs: totalCarbs,
          fat: totalFat,
          fiber: (selectedFood.fiber || 0) * foodQuantity,
          servingSize: `${foodQuantity} ${selectedFood.servingUnit}`,
          mealType: selectedMeal as any,
          date: new Date()
        })
        createdEntryId = saved?.id
        console.log('✅ Saved to Firestore successfully!')
      } catch (error) {
        console.error('❌ Error saving to Firestore:', error)
      }
    }

    // Update local state
    const newItem: MealItem = {
      id: Date.now(),
      sourceId: createdEntryId,
      name: selectedFood.name,
      calories: totalCalories,
      protein: totalProtein,
      carbs: totalCarbs,
      fat: totalFat,
      quantity: foodQuantity,
      unit: selectedFood.servingUnit
    }

    setNutritionData(prev => ({
      ...prev,
      meals: {
        ...prev.meals,
        [selectedMeal]: [...prev.meals[selectedMeal as keyof typeof prev.meals], newItem]
      },
      consumedCalories: prev.consumedCalories + totalCalories,
      remainingCalories: prev.targetCalories - (prev.consumedCalories + totalCalories),
      macros: {
        protein: {
          ...prev.macros.protein,
          consumed: prev.macros.protein.consumed + totalProtein
        },
        carbs: {
          ...prev.macros.carbs,
          consumed: prev.macros.carbs.consumed + totalCarbs
        },
        fat: {
          ...prev.macros.fat,
          consumed: prev.macros.fat.consumed + totalFat
        }
      }
    }))

    // Reset and close
    setShowFoodSearch(false)
    setSelectedFood(null)
    setSearchQuery('')
    setFoodQuantity(1)
  }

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
    setAddMealTab(0) // Reset to "Chọn từ danh sách" tab
    setSelectedFood(null)
    setFoodQuantity(1)
    setSearchQuery('')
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
  const handleDeleteFoodItem = async (mealType: keyof NutritionData['meals'], item: MealItem) => {
    setNutritionData(prev => {
      const mealItems = prev.meals[mealType]
      const itemToDelete = mealItems.find(existing => existing.id === item.id)
      const updatedMeals = mealItems.filter(existing => existing.id !== item.id)
      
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

    if (item.sourceId) {
      try {
        await deleteEntry(item.sourceId)
      } catch (error) {
        console.error('❌ Error deleting nutrition entry:', error)
      }
    }
  }

  // Handle edit target calories
  const handleOpenEditTarget = () => {
    setTempTargetCalories(userTargetCalories.toString())
    setShowEditTarget(true)
  }

  const handleSaveTargetCalories = () => {
    const newTarget = parseInt(tempTargetCalories)
    if (newTarget && newTarget > 0 && newTarget <= 10000) {
      setUserTargetCalories(newTarget)
      localStorage.setItem('userTargetCalories', newTarget.toString())
      setShowEditTarget(false)
    }
  }

  // Calculate macro percentages
  const getMacroPercentage = (consumed: number, target: number) => {
    return Math.min(100, (consumed / target) * 100)
  }

  const getCalorieProgress = () => {
    return Math.min(100, (nutritionData.consumedCalories / nutritionData.targetCalories) * 100)
  }

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      width: '100vw',
      background: '#0A0A0A',
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overflow: 'auto'
    }}>
      {/* Header giống Thiền */}
      <Stack 
        direction="row" 
        alignItems="center" 
        spacing={2} 
        sx={{ 
          p: 2.5, 
          background: 'rgba(10, 10, 10, 0.95)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(34, 197, 94, 0.15)',
          position: 'sticky',
          top: 0,
          zIndex: 1000
        }}
      >
        <IconButton 
          onClick={() => navigate(-1)}
          sx={{
            color: '#F0F5F5',
            background: 'rgba(34, 197, 94, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(34, 197, 94, 0.2)',
            borderRadius: '8px',
            width: 40,
            height: 40,
            '&:hover': {
              background: 'rgba(34, 197, 94, 0.2)',
              transform: 'scale(1.05)',
              boxShadow: '0 0 20px rgba(34, 197, 94, 0.3)'
            },
            transition: 'all 0.3s ease'
          }}
        >
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        
        <Typography 
          variant="h5" 
          fontWeight={700} 
          sx={{ 
            flex: 1,
            color: '#F0F5F5',
            fontFamily: 'Poppins, Inter, sans-serif',
            background: 'linear-gradient(135deg, #F0F5F5, #22c55e)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          🍽️ Chế độ ăn
        </Typography>
        
        <IconButton 
          onClick={() => setShowHistory(true)}
          sx={{
            color: '#22c55e',
            background: 'rgba(34, 197, 94, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(34, 197, 94, 0.2)',
            borderRadius: '8px',
            width: 40,
            height: 40,
            '&:hover': {
              background: 'rgba(34, 197, 94, 0.2)',
              transform: 'scale(1.05)',
              boxShadow: '0 0 20px rgba(34, 197, 94, 0.3)'
            },
            transition: 'all 0.3s ease'
          }}
        >
          <TrendingUp />
        </IconButton>
      </Stack>

      {/* AI Nutrition Suggestion Banner */}
      <Slide direction="down" in={showAISuggestion} mountOnEnter unmountOnExit>
        <Box sx={{ 
          px: 2, 
          pt: 2,
          pb: 0
        }}>
          <Card 
            onClick={() => {
              // Click to open full AI chat
              const fab = document.querySelector('[aria-label="ai-bubble"]') as HTMLButtonElement
              if (fab) {
                fab.click()
              }
            }}
            sx={{ 
              borderRadius: 2, 
              background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.2), rgba(16, 185, 129, 0.15))',
              border: '2px solid rgba(34, 197, 94, 0.4)',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              position: 'relative',
              overflow: 'hidden',
              '&:hover': {
                borderColor: '#22c55e',
                transform: 'translateY(-2px)',
                boxShadow: '0 8px 24px rgba(34, 197, 94, 0.3)'
              },
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'radial-gradient(circle at top left, rgba(34, 197, 94, 0.15), transparent 70%)',
                pointerEvents: 'none'
              }
            }}
          >
            <Box sx={{ p: 2.5, position: 'relative', zIndex: 1 }}>
              <Stack direction="row" spacing={2} alignItems="flex-start">
                {/* AI Icon */}
                <Box sx={{ 
                  width: 48, 
                  height: 48, 
                  borderRadius: 2, 
                  bgcolor: 'rgba(34, 197, 94, 0.25)',
                  border: '2px solid rgba(34, 197, 94, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  flexShrink: 0,
                  animation: 'pulse 2s ease-in-out infinite',
                  '@keyframes pulse': {
                    '0%, 100%': { boxShadow: '0 0 0 0 rgba(34, 197, 94, 0.4)' },
                    '50%': { boxShadow: '0 0 0 8px rgba(34, 197, 94, 0)' }
                  }
                }}>
                  <Chat sx={{ fontSize: 24, color: '#22c55e' }} />
                  <AutoAwesome sx={{ 
                    position: 'absolute', 
                    top: -6, 
                    right: -6, 
                    fontSize: 16, 
                    color: '#fbbf24',
                    filter: 'drop-shadow(0 0 4px #fbbf24)'
                  }} />
                </Box>

                {/* Content */}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography 
                    variant="subtitle2" 
                    fontWeight={700} 
                    sx={{ 
                      color: '#22c55e', 
                      fontSize: '0.85rem',
                      mb: 0.5,
                      textTransform: 'uppercase',
                      letterSpacing: 0.5
                    }}
                  >
                    💡 AI Dinh Dưỡng
                  </Typography>
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      color: 'white', 
                      fontSize: '0.95rem',
                      lineHeight: 1.5,
                      fontWeight: 500
                    }}
                  >
                    {aiSuggestionText}
                  </Typography>
                </Box>

                {/* Arrow + Close */}
                <Stack spacing={0.5} alignItems="center">
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowAISuggestion(false)
                    }}
                    sx={{
                      color: 'rgba(255,255,255,0.5)',
                      width: 24,
                      height: 24,
                      '&:hover': {
                        color: 'white',
                        bgcolor: 'rgba(255,255,255,0.1)'
                      }
                    }}
                  >
                    <Typography sx={{ fontSize: '0.9rem' }}>✕</Typography>
                  </IconButton>
                  <Box sx={{ 
                    width: 28, 
                    height: 28, 
                    borderRadius: 1,
                    bgcolor: 'rgba(34, 197, 94, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mt: 0.5
                  }}>
                    <Typography sx={{ color: '#22c55e', fontSize: '1.1rem' }}>→</Typography>
                  </Box>
                </Stack>
              </Stack>
            </Box>
          </Card>
        </Box>
      </Slide>

      <Container maxWidth={false} sx={{ px: 2, py: 2 }}>
        {/* Redesigned Daily Summary Card */}
        <Card sx={{ 
          mb: 2, 
          borderRadius: 1.5, 
          background: 'linear-gradient(135deg, rgba(26, 60, 45, 0.4) 0%, rgba(10, 10, 10, 0.8) 100%)',
          border: '1px solid rgba(34, 197, 94, 0.2)',
          overflow: 'hidden',
          backdropFilter: 'blur(10px)'
        }}>
          <Box sx={{ p: 2.5 }}>
            {/* Header */}
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2.5 }}>
              <Typography variant="h6" fontWeight={700} sx={{ color: 'white', fontSize: '1.1rem' }}>
                Tổng kết ngày
              </Typography>
              <Chip 
                label={`${nutritionData.consumedCalories}/${nutritionData.targetCalories} cal`}
                icon={<Edit sx={{ fontSize: 14, color: 'white !important' }} />}
                onClick={handleOpenEditTarget}
                size="small"
                sx={{ 
                  bgcolor: '#22c55e', 
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  height: 28,
                  cursor: 'pointer',
                  '&:hover': {
                    bgcolor: '#16a34a',
                    transform: 'scale(1.05)'
                  },
                  transition: 'all 0.2s ease',
                  '& .MuiChip-icon': {
                    color: 'white'
                  }
                }}
              />
            </Stack>
            
            {/* Simple Progress Bar */}
            <Box sx={{ mb: 2.5 }}>
              <Box sx={{ 
                position: 'relative',
                height: 8, 
                borderRadius: 1,
                bgcolor: 'rgba(255,255,255,0.08)',
                overflow: 'hidden'
              }}>
                <Box sx={{ 
                  width: `${getCalorieProgress()}%`,
                  height: '100%',
                  bgcolor: '#22c55e',
                  borderRadius: 1,
                  transition: 'all 0.5s ease'
                }} />
              </Box>
              <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem' }}>
                  Đã ăn: {nutritionData.consumedCalories} cal
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem' }}>
                  Mục tiêu: {nutritionData.targetCalories} cal
                </Typography>
              </Stack>
            </Box>

            {/* Compact Stats Grid */}
            <Stack direction="row" spacing={1.5} justifyContent="space-between">
              <Box sx={{ flex: 1, textAlign: 'center' }}>
                <Typography variant="h5" fontWeight={800} sx={{ color: '#22c55e', fontSize: '1.5rem' }}>
                  {nutritionData.consumedCalories}
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem' }}>
                  Đã ăn
                </Typography>
              </Box>
              <Box sx={{ flex: 1, textAlign: 'center' }}>
                <Typography variant="h5" fontWeight={800} sx={{ color: '#f59e0b', fontSize: '1.5rem' }}>
                  {nutritionData.remainingCalories}
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem' }}>
                  Còn lại
                </Typography>
              </Box>
              <Box sx={{ flex: 1, textAlign: 'center' }}>
                <Typography variant="h5" fontWeight={800} sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '1.5rem' }}>
                  {nutritionData.targetCalories}
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem' }}>
                  Mục tiêu
                </Typography>
              </Box>
            </Stack>

            <Box
              sx={{
                mt: 2.5,
                display: 'grid',
                gap: 1.25,
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }
              }}
            >
              {[
                { label: 'Calo nạp', value: `${nutritionData.consumedCalories} cal`, color: '#22c55e' },
                { label: 'Calo tiêu thụ', value: `${todayCaloriesBurned} cal`, color: '#f97316' },
                { label: netLabel, value: `${netCalories > 0 ? '+' : ''}${netCalories} cal`, color: netCalories >= 0 ? '#f97316' : '#10b981' }
              ].map((stat) => (
                <Box
                  key={stat.label}
                  sx={{
                    p: 1.5,
                    borderRadius: 1.5,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.08)'
                  }}
                >
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem' }}>
                    {stat.label}
                  </Typography>
                  <Typography variant="h6" fontWeight={700} sx={{ color: stat.color, mt: 0.5 }}>
                    {stat.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
          
          {/* Divider */}
          <Box sx={{ height: 1, bgcolor: 'rgba(255,255,255,0.08)', mx: 2.5 }} />

          {/* Simplified Macros */}
          <Box sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" fontWeight={600} sx={{ color: 'white', mb: 2, fontSize: '0.9rem' }}>
              Dinh dưỡng đa lượng
            </Typography>
            
            <Stack direction="row" spacing={2} justifyContent="space-between">
              {/* Protein */}
              <Box sx={{ flex: 1, textAlign: 'center' }}>
                <Box sx={{ position: 'relative', display: 'inline-flex', mb: 1 }}>
                  <CircularProgress
                    variant="determinate"
                    value={100}
                    size={60}
                    thickness={4}
                    sx={{ color: 'rgba(34, 197, 94, 0.1)', position: 'absolute' }}
                  />
                  <CircularProgress
                    variant="determinate"
                    value={getMacroPercentage(nutritionData.macros.protein.consumed, nutritionData.macros.protein.target)}
                    size={60}
                    thickness={4}
                    sx={{ color: '#22c55e' }}
                  />
                  <Box sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    bottom: 0,
                    right: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Typography variant="body2" sx={{ color: 'white', fontWeight: 700 }}>
                      {Math.round(getMacroPercentage(nutritionData.macros.protein.consumed, nutritionData.macros.protein.target))}%
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="caption" sx={{ color: 'white', display: 'block', mb: 0.3, fontSize: '0.75rem' }}>
                  Protein
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem' }}>
                  {nutritionData.macros.protein.consumed}g
                </Typography>
              </Box>
              
              {/* Carbs */}
              <Box sx={{ flex: 1, textAlign: 'center' }}>
                <Box sx={{ position: 'relative', display: 'inline-flex', mb: 1 }}>
                  <CircularProgress
                    variant="determinate"
                    value={100}
                    size={60}
                    thickness={4}
                    sx={{ color: 'rgba(245, 158, 11, 0.1)', position: 'absolute' }}
                  />
                  <CircularProgress
                    variant="determinate"
                    value={getMacroPercentage(nutritionData.macros.carbs.consumed, nutritionData.macros.carbs.target)}
                    size={60}
                    thickness={4}
                    sx={{ color: '#f59e0b' }}
                  />
                  <Box sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    bottom: 0,
                    right: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Typography variant="body2" sx={{ color: 'white', fontWeight: 700 }}>
                      {Math.round(getMacroPercentage(nutritionData.macros.carbs.consumed, nutritionData.macros.carbs.target))}%
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="caption" sx={{ color: 'white', display: 'block', mb: 0.3, fontSize: '0.75rem' }}>
                  Carbs
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem' }}>
                  {nutritionData.macros.carbs.consumed}g
                </Typography>
              </Box>
              
              {/* Fat */}
              <Box sx={{ flex: 1, textAlign: 'center' }}>
                <Box sx={{ position: 'relative', display: 'inline-flex', mb: 1 }}>
                  <CircularProgress
                    variant="determinate"
                    value={100}
                    size={60}
                    thickness={4}
                    sx={{ color: 'rgba(239, 68, 68, 0.1)', position: 'absolute' }}
                  />
                  <CircularProgress
                    variant="determinate"
                    value={getMacroPercentage(nutritionData.macros.fat.consumed, nutritionData.macros.fat.target)}
                    size={60}
                    thickness={4}
                    sx={{ color: '#ef4444' }}
                  />
                  <Box sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    bottom: 0,
                    right: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Typography variant="body2" sx={{ color: 'white', fontWeight: 700 }}>
                      {Math.round(getMacroPercentage(nutritionData.macros.fat.consumed, nutritionData.macros.fat.target))}%
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="caption" sx={{ color: 'white', display: 'block', mb: 0.3, fontSize: '0.75rem' }}>
                  Fat
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem' }}>
                  {nutritionData.macros.fat.consumed}g
                </Typography>
              </Box>
            </Stack>

            {/* Compact Remaining Calories */}
            <Box sx={{ 
              mt: 2.5, 
              p: 2, 
              bgcolor: 'rgba(34, 197, 94, 0.1)',
              borderRadius: 1.5,
              border: '1px solid rgba(34, 197, 94, 0.2)',
              textAlign: 'center'
            }}>
              <Typography variant="body2" fontWeight={700} sx={{ color: '#22c55e', fontSize: '0.9rem' }}>
                Còn lại hôm nay: {nutritionData.remainingCalories} kcal
              </Typography>
            </Box>
          </Box>
        </Card>


        {/* Simplified Meals List */}
        <Stack spacing={1.5}>
          {Object.entries(nutritionData.meals).map(([mealType, items]) => {
            const totalCalories = items.reduce((sum, item) => sum + item.calories, 0)
            const mealConfig = {
              breakfast: { 
                name: 'Bữa sáng', 
                emoji: '🍳',
                color: '#22c55e'
              },
              lunch: { 
                name: 'Bữa trưa', 
                emoji: '🍱',
                color: '#22c55e'
              },
              dinner: { 
                name: 'Bữa tối',
                emoji: '🍜',
                color: '#22c55e'
              },
              snacks: { 
                name: 'Đồ ăn vặt',
                emoji: '🍎',
                color: '#22c55e'
              }
            }

            const config = mealConfig[mealType as keyof typeof mealConfig]
            
            return (
              <Card 
                key={mealType}
                sx={{ 
                  borderRadius: 1.5,
                  bgcolor: 'rgba(30, 30, 30, 0.6)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: 'rgba(40, 40, 40, 0.8)',
                    borderColor: 'rgba(34, 197, 94, 0.3)'
                  }
                }}
                onClick={() => setExpandedMeal(expandedMeal === mealType ? '' : mealType)}
              >
                <Box sx={{ p: 2 }}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Stack direction="row" alignItems="center" spacing={1.5}>
                      <Box sx={{ 
                        width: 36, 
                        height: 36, 
                        borderRadius: 1, 
                        bgcolor: 'rgba(34, 197, 94, 0.1)',
                        border: '1px solid rgba(34, 197, 94, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem'
                      }}>
                        {config.emoji}
                      </Box>
                      <Stack spacing={0.3}>
                        <Typography variant="body2" fontWeight={700} sx={{ color: 'white', fontSize: '0.9rem' }}>
                          {config.name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem' }}>
                          {items.length} món • {totalCalories} cal
                        </Typography>
                      </Stack>
                    </Stack>
                    
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Typography variant="h6" fontWeight={700} sx={{ color: '#22c55e', fontSize: '1rem' }}>
                        {totalCalories}
                      </Typography>
                      <IconButton 
                        size="small"
                        sx={{ 
                          color: 'rgba(255,255,255,0.5)',
                          transition: 'transform 0.3s ease',
                          transform: expandedMeal === mealType ? 'rotate(180deg)' : 'rotate(0deg)'
                        }}
                      >
                        <ExpandMore fontSize="small" />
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
                            borderRadius: 1.5,
                            px: 3,
                            py: 1,
                            '&:hover': { bgcolor: '#16a34a' }
                          }}
                        >
                          Thêm món
                        </Button>
                      </Box>
                    ) : (
                      <Box sx={{ px: 2, py: 2 }}>
                        <Stack spacing={1.5}>
                          {items.map((item) => (
                            <Box 
                              key={item.id} 
                              sx={{ 
                                bgcolor: 'rgba(20, 20, 20, 0.8)',
                                borderRadius: 1.5,
                                p: 1.5,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                border: '1px solid rgba(255,255,255,0.05)',
                                transition: 'all 0.2s ease',
                                '&:hover': {
                                  bgcolor: 'rgba(30, 30, 30, 0.9)',
                                  borderColor: 'rgba(34, 197, 94, 0.2)'
                                }
                              }}
                            >
                              <Stack direction="row" alignItems="center" spacing={1.5} flex={1}>
                                <Box sx={{ 
                                  width: 6, 
                                  height: 6, 
                                  borderRadius: '50%', 
                                  bgcolor: '#22c55e',
                                  flexShrink: 0
                                }} />
                                <Stack flex={1}>
                                  <Typography variant="body2" fontWeight={600} sx={{ color: 'white', fontSize: '0.9rem' }}>
                                    {item.name}
                                  </Typography>
                                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem' }}>
                                    {item.quantity} {item.unit}
                                  </Typography>
                                </Stack>
                              </Stack>
                              
                              <Stack direction="row" alignItems="center" spacing={0.5}>
                                <Typography variant="body2" fontWeight={700} sx={{ color: '#22c55e', fontSize: '0.9rem' }}>
                                  {item.calories} cal
                                </Typography>
                                <IconButton 
                                  size="small" 
                                  onClick={() => handleDeleteFoodItem(mealType as keyof NutritionData['meals'], item)}
                                  sx={{ 
                                    color: '#ef4444',
                                    padding: '4px',
                                    '&:hover': { 
                                      bgcolor: 'rgba(239, 68, 68, 0.15)',
                                      transform: 'scale(1.1)'
                                    }
                                  }}
                                >
                                  <Delete sx={{ fontSize: 16 }} />
                                </IconButton>
                              </Stack>
                            </Box>
                          ))}
                          
                          <Button 
                            variant="outlined"
                            startIcon={<Add sx={{ fontSize: 18 }} />}
                            onClick={() => handleAddMeal(mealType)}
                            fullWidth
                            sx={{ 
                              mt: 1,
                              borderColor: 'rgba(34, 197, 94, 0.3)',
                              color: '#22c55e',
                              borderRadius: 1.5,
                              py: 1.2,
                              fontSize: '0.85rem',
                              fontWeight: 600,
                              textTransform: 'none',
                              '&:hover': { 
                                borderColor: '#22c55e',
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
        
        {/* Add Meal Button */}
        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Button
            variant="outlined"
            startIcon={<Add />}
            onClick={() => setShowQuickLog(true)}
            fullWidth
            sx={{
              borderColor: 'rgba(34, 197, 94, 0.3)',
              color: '#22c55e',
              py: 1.5,
              borderRadius: 1.5,
              fontWeight: 600,
              '&:hover': {
                borderColor: '#22c55e',
                bgcolor: 'rgba(34, 197, 94, 0.1)'
              }
            }}
          >
            Thêm bữa ăn
          </Button>
        </Box>
      </Container>

      {/* Add Meal Modal - With Tabs */}
      <Dialog
        open={showAddMeal}
        onClose={() => setShowAddMeal(false)}
        maxWidth="md"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
        PaperProps={{ 
          sx: { 
            borderRadius: 2,
            bgcolor: '#1a1a1a',
            border: '1px solid rgba(255,255,255,0.08)',
            maxWidth: '600px',
            width: '95vw',
            m: 2
          } 
        }}
      >
        <Box sx={{ p: 2, pb: 0 }}>
          <Typography variant="h6" fontWeight={700} sx={{ color: 'white' }}>
            Thêm món ăn - {selectedMeal === 'breakfast' ? 'Bữa sáng' : 
                           selectedMeal === 'lunch' ? 'Bữa trưa' : 
                           selectedMeal === 'dinner' ? 'Bữa tối' : 'Đồ ăn vặt'}
          </Typography>
        </Box>

        {/* Tabs */}
        <Tabs 
          value={addMealTab} 
          onChange={(_, v) => setAddMealTab(v)}
          sx={{
            px: 2,
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            '& .MuiTab-root': {
              color: '#9ca3af',
              fontWeight: 600,
              textTransform: 'none',
              fontSize: '0.9rem',
              '&.Mui-selected': {
                color: '#22c55e'
              }
            },
            '& .MuiTabs-indicator': {
              backgroundColor: '#22c55e'
            }
          }}
        >
          <Tab label="📋 Danh sách" />
          <Tab label="✍️ Nhập món ăn " />
        </Tabs>
        
        <DialogContent sx={{ pt: 2 }}>
          {/* Tab 0: Chọn từ danh sách */}
          {addMealTab === 0 && (
            <Stack spacing={2}>
              {/* Search Bar */}
              <TextField
                fullWidth
                size="small"
                placeholder="Tìm kiếm món ăn..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ color: '#9ca3af', mr: 1, fontSize: 20 }} />,
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    bgcolor: 'rgba(255,255,255,0.05)',
                    borderRadius: 1.5,
                    color: 'white',
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
                    '&:hover fieldset': { borderColor: '#22c55e' },
                    '&.Mui-focused fieldset': { borderColor: '#22c55e' }
                  }
                }}
              />

              {/* Loading */}
              {foodsLoading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                  <CircularProgress size={30} sx={{ color: '#22c55e' }} />
                </Box>
              )}

              {/* Food List - Grouped by Category */}
              {!foodsLoading && (
                <Stack spacing={1} sx={{ maxHeight: '50vh', overflow: 'auto' }}>
                  {searchQuery ? (
                    // Show flat list when searching
                    (foodDatabase.filter(f => 
                      (f.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                       f.category.toLowerCase().includes(searchQuery.toLowerCase())) &&
                      getMealTypeFoods(selectedMeal).some(mf => mf.id === f.id)
                    )).map((food: FoodItem) => (
                      <Card 
                        key={food.id}
                        onClick={() => {
                          setSelectedFood(food)
                          setFoodQuantity(1)
                        }}
                        sx={{ 
                          bgcolor: selectedFood?.id === food.id ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255,255,255,0.03)',
                          border: selectedFood?.id === food.id ? '2px solid #22c55e' : '1px solid rgba(255,255,255,0.08)',
                          borderRadius: 1.5,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          '&:hover': {
                            bgcolor: 'rgba(34, 197, 94, 0.1)',
                            transform: 'translateY(-1px)'
                          }
                        }}
                      >
                        <CardContent sx={{ py: 1.5, px: 2, '&:last-child': { pb: 1.5 } }}>
                          <Stack direction="row" alignItems="center" spacing={1.5}>
                            <Box sx={{ fontSize: '1.1rem' }}>
                              {food.category === 'breakfast' && '🍳'}
                              {food.category === 'lunch' && '🍱'}
                              {food.category === 'dinner' && '🍽️'}
                              {food.category === 'snack' && '🍎'}
                              {food.category === 'drink' && '🥤'}
                            </Box>
                            <Box sx={{ flex: 1 }}>
                              <Typography variant="subtitle2" fontWeight={600} sx={{ color: 'white', fontSize: '0.85rem' }}>
                                {food.name}
                              </Typography>
                              <Typography variant="caption" sx={{ color: '#9ca3af', fontSize: '0.7rem' }}>
                                {food.calories} cal • P: {food.protein}g
                              </Typography>
                            </Box>
                          </Stack>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    // Group by category when not searching
                    (() => {
                      const categories = [
                        { key: 'breakfast', name: 'Bữa sáng', icon: '🍳' },
                        { key: 'lunch', name: 'Bữa trưa', icon: '🍱' },
                        { key: 'dinner', name: 'Bữa tối', icon: '🍽️' },
                        { key: 'snack', name: 'Ăn vặt', icon: '🍎' },
                        { key: 'drink', name: 'Đồ uống', icon: '🥤' }
                      ]
                      
                      return categories.map(category => {
                        const categoryFoods = mealTypeFoods.filter(f => f.category === category.key)
                        if (categoryFoods.length === 0) return null
                        
                        const isExpanded = expandedCategory === category.key
                        
                        return (
                          <Box key={category.key}>
                            {/* Category Header */}
                            <Card
                              onClick={() => setExpandedCategory(isExpanded ? '' : category.key)}
                              sx={{
                                bgcolor: 'rgba(34, 197, 94, 0.08)',
                                border: '1px solid rgba(34, 197, 94, 0.2)',
                                borderRadius: 1.5,
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                '&:hover': {
                                  bgcolor: 'rgba(34, 197, 94, 0.12)',
                                }
                              }}
                            >
                              <CardContent sx={{ py: 1.5, px: 2, '&:last-child': { pb: 1.5 } }}>
                                <Stack direction="row" alignItems="center" justifyContent="space-between">
                                  <Stack direction="row" alignItems="center" spacing={1.5}>
                                    <Box sx={{ fontSize: '1.3rem' }}>{category.icon}</Box>
                                    <Box>
                                      <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#22c55e', fontSize: '0.9rem' }}>
                                        {category.name}
                                      </Typography>
                                      <Typography variant="caption" sx={{ color: '#9ca3af', fontSize: '0.7rem' }}>
                                        {categoryFoods.length} món
                                      </Typography>
                                    </Box>
                                  </Stack>
                                  <ExpandMore 
                                    sx={{ 
                                      color: '#22c55e',
                                      transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                      transition: 'transform 0.3s'
                                    }} 
                                  />
                                </Stack>
                              </CardContent>
                            </Card>

                            {/* Food Items - Collapsible */}
                            {isExpanded && (
                              <Stack spacing={0.5} sx={{ mt: 0.5, ml: 1, pl: 1, borderLeft: '2px solid rgba(34, 197, 94, 0.2)' }}>
                                {categoryFoods.map((food: FoodItem) => (
                                  <Card
                                    key={food.id}
                                    onClick={() => {
                                      setSelectedFood(food)
                                      setFoodQuantity(1)
                                    }}
                                    sx={{
                                      bgcolor: selectedFood?.id === food.id ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255,255,255,0.03)',
                                      border: selectedFood?.id === food.id ? '2px solid #22c55e' : '1px solid rgba(255,255,255,0.05)',
                                      borderRadius: 1,
                                      cursor: 'pointer',
                                      transition: 'all 0.2s',
                                      '&:hover': {
                                        bgcolor: 'rgba(34, 197, 94, 0.1)',
                                        transform: 'translateX(2px)'
                                      }
                                    }}
                                  >
                                    <CardContent sx={{ py: 1, px: 1.5, '&:last-child': { pb: 1 } }}>
                                      <Stack direction="row" alignItems="center" spacing={1.5}>
                                        <Box sx={{ flex: 1 }}>
                                          <Typography variant="subtitle2" fontWeight={600} sx={{ color: 'white', fontSize: '0.85rem' }}>
                                            {food.name}
                                          </Typography>
                                          <Typography variant="caption" sx={{ color: '#9ca3af', fontSize: '0.7rem' }}>
                                            {food.calories} cal • P: {food.protein}g • C: {food.carbs}g • F: {food.fat}g
                                          </Typography>
                                        </Box>
                                      </Stack>
                                    </CardContent>
                                  </Card>
                                ))}
                              </Stack>
                            )}
                          </Box>
                        )
                      })
                    })()
                  )}

                  {/* Empty State */}
                  {mealTypeFoods.length === 0 && (
                    <Box sx={{ textAlign: 'center', py: 3 }}>
                      <Typography variant="body2" sx={{ color: '#9ca3af' }}>
                        Không có món ăn nào
                      </Typography>
                    </Box>
                  )}
                </Stack>
              )}

              {/* Selected Food Info */}
              {selectedFood && (
                <Box sx={{ 
                  p: 2.5, 
                  bgcolor: 'rgba(34, 197, 94, 0.12)',
                  border: '2px solid rgba(34, 197, 94, 0.4)',
                  borderRadius: 2
                }}>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#22c55e', mb: 2 }}>
                    Món đã chọn: {selectedFood.name}
                  </Typography>
                  
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                    <Typography variant="body2" fontWeight={600} sx={{ color: 'white', fontSize: '0.95rem' }}>
                      Số lượng:
                    </Typography>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <IconButton 
                        size="small"
                        onClick={() => setFoodQuantity(Math.max(1, foodQuantity - 1))}
                        sx={{ 
                          bgcolor: 'rgba(34, 197, 94, 0.2)',
                          color: 'white',
                          width: 36,
                          height: 36,
                          fontSize: '1.2rem',
                          fontWeight: 700,
                          '&:hover': { bgcolor: 'rgba(34, 197, 94, 0.3)' }
                        }}
                      >
                        -
                      </IconButton>
                      <Typography variant="h5" fontWeight={700} sx={{ color: '#22c55e', minWidth: 40, textAlign: 'center' }}>
                        {foodQuantity}
                      </Typography>
                      <IconButton 
                        size="small"
                        onClick={() => setFoodQuantity(foodQuantity + 1)}
                        sx={{ 
                          bgcolor: 'rgba(34, 197, 94, 0.2)',
                          color: 'white',
                          width: 36,
                          height: 36,
                          fontSize: '1.2rem',
                          fontWeight: 700,
                          '&:hover': { bgcolor: 'rgba(34, 197, 94, 0.3)' }
                        }}
                      >
                        +
                      </IconButton>
                    </Stack>
                  </Stack>

                  <Box sx={{ 
                    p: 1.5, 
                    bgcolor: 'rgba(0,0,0,0.2)', 
                    borderRadius: 1,
                    border: '1px solid rgba(34, 197, 94, 0.2)'
                  }}>
                    <Typography variant="body2" fontWeight={600} sx={{ color: '#22c55e', mb: 0.5 }}>
                      Tổng dinh dưỡng:
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#e5e7eb' }}>
                      🔥 {selectedFood.calories * foodQuantity} cal • 
                      💪 P: {selectedFood.protein * foodQuantity}g • 
                      🍚 C: {selectedFood.carbs * foodQuantity}g • 
                      🥑 F: {selectedFood.fat * foodQuantity}g
                    </Typography>
                  </Box>
                </Box>
              )}
            </Stack>
          )}

          {/* Tab 1: Nhập thủ công */}
          {addMealTab === 1 && (
            <Stack spacing={2}>
              <TextField
                label="Tên món ăn"
                value={newFoodItem.name}
                onChange={(e) => setNewFoodItem(prev => ({ ...prev, name: e.target.value }))}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    color: 'white',
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                    '&:hover fieldset': { borderColor: '#22c55e' },
                    '&.Mui-focused fieldset': { borderColor: '#22c55e' }
                  },
                  '& .MuiInputLabel-root': { color: '#9ca3af' }
                }}
              />
              
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Calories"
                  type="number"
                  value={newFoodItem.calories}
                  onChange={(e) => setNewFoodItem(prev => ({ ...prev, calories: e.target.value }))}
                  sx={{ 
                    flex: 1,
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                      '&:hover fieldset': { borderColor: '#22c55e' },
                      '&.Mui-focused fieldset': { borderColor: '#22c55e' }
                    },
                    '& .MuiInputLabel-root': { color: '#9ca3af' }
                  }}
                />
                <TextField
                  label="Số lượng"
                  type="number"
                  value={newFoodItem.quantity}
                  onChange={(e) => setNewFoodItem(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                  sx={{ 
                    flex: 1,
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                      '&:hover fieldset': { borderColor: '#22c55e' },
                      '&.Mui-focused fieldset': { borderColor: '#22c55e' }
                    },
                    '& .MuiInputLabel-root': { color: '#9ca3af' }
                  }}
                />
              </Stack>
              
              <Typography variant="subtitle2" sx={{ color: '#9ca3af', pt: 1 }}>
                Dinh dưỡng (tùy chọn)
              </Typography>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Protein (g)"
                  type="number"
                  value={newFoodItem.protein}
                  onChange={(e) => setNewFoodItem(prev => ({ ...prev, protein: e.target.value }))}
                  sx={{ 
                    flex: 1,
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                      '&:hover fieldset': { borderColor: '#22c55e' },
                      '&.Mui-focused fieldset': { borderColor: '#22c55e' }
                    },
                    '& .MuiInputLabel-root': { color: '#9ca3af' }
                  }}
                />
                <TextField
                  label="Carbs (g)"
                  type="number"
                  value={newFoodItem.carbs}
                  onChange={(e) => setNewFoodItem(prev => ({ ...prev, carbs: e.target.value }))}
                  sx={{ 
                    flex: 1,
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                      '&:hover fieldset': { borderColor: '#22c55e' },
                      '&.Mui-focused fieldset': { borderColor: '#22c55e' }
                    },
                    '& .MuiInputLabel-root': { color: '#9ca3af' }
                  }}
                />
                <TextField
                  label="Fat (g)"
                  type="number"
                  value={newFoodItem.fat}
                  onChange={(e) => setNewFoodItem(prev => ({ ...prev, fat: e.target.value }))}
                  sx={{ 
                    flex: 1,
                    '& .MuiOutlinedInput-root': {
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                      '&:hover fieldset': { borderColor: '#22c55e' },
                      '&.Mui-focused fieldset': { borderColor: '#22c55e' }
                    },
                    '& .MuiInputLabel-root': { color: '#9ca3af' }
                  }}
                />
              </Stack>
            </Stack>
          )}
        </DialogContent>
        
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button 
            onClick={() => setShowAddMeal(false)}
            sx={{ color: '#9ca3af' }}
          >
            Hủy
          </Button>
          <Button 
            variant="contained" 
            onClick={addMealTab === 0 ? handleAddSelectedFood : handleSaveFoodItem}
            disabled={addMealTab === 0 ? !selectedFood : !newFoodItem.name || !newFoodItem.calories}
            sx={{
              bgcolor: '#22c55e',
              color: 'white',
              fontWeight: 600,
              '&:hover': { bgcolor: '#16a34a' },
              '&:disabled': { bgcolor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.3)' }
            }}
          >
            Thêm món
          </Button>
        </DialogActions>
      </Dialog>

      {/* Redesigned Quick Log Modal */}
      <Dialog
        open={showQuickLog}
        onClose={() => setShowQuickLog(false)}
        maxWidth="xs"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
        PaperProps={{ 
          sx: { 
            borderRadius: 3,
            bgcolor: '#2a2a2a',
            border: '1px solid rgba(255,255,255,0.1)',
            maxWidth: 320,
            m: 2
          } 
        }}
      >
        <Box sx={{ textAlign: 'center', pt: 3, pb: 1, px: 3 }}>
          <Typography variant="h6" fontWeight={700} sx={{ color: 'white', fontSize: '1.1rem' }}>
            Ghi nhanh
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', mt: 0.5, display: 'block', fontSize: '0.8rem' }}>
            Chọn cách thêm món ăn
          </Typography>
        </Box>
        
        <DialogContent sx={{ px: 2.5, pb: 2, pt: 2 }}>
          <Stack spacing={1.5}>
            {/* Camera Button */}
            <Button
              variant="contained"
              fullWidth
              sx={{ 
                py: 1.8,
                bgcolor: '#22c55e',
                color: 'white',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                boxShadow: 'none',
                display: 'flex',
                gap: 1,
                '&:hover': { 
                  bgcolor: '#16a34a',
                  boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)'
                }
              }}
            >
              <PhotoCamera sx={{ fontSize: 20 }} />
              <Box component="span">📷</Box>
              CHỤP ẢNH MÓN ĂN
            </Button>
            
            {/* Search Button */}
            <Button
              variant="outlined"
              fullWidth
              onClick={() => handleOpenFoodSearch('breakfast')}
              sx={{ 
                py: 1.8,
                borderColor: 'rgba(34, 197, 94, 0.3)',
                borderWidth: 1.5,
                color: '#22c55e',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                display: 'flex',
                gap: 1,
                '&:hover': { 
                  borderColor: '#22c55e',
                  borderWidth: 1.5,
                  bgcolor: 'rgba(34, 197, 94, 0.08)'
                }
              }}
            >
              <Search sx={{ fontSize: 20 }} />
              <Box component="span">🔍</Box>
              TÌM MÓN ĂN
            </Button>
            
            {/* Barcode Button */}
            <Button
              variant="outlined"
              fullWidth
              sx={{ 
                py: 1.8,
                borderColor: 'rgba(34, 197, 94, 0.3)',
                borderWidth: 1.5,
                color: '#22c55e',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                display: 'flex',
                gap: 1,
                '&:hover': { 
                  borderColor: '#22c55e',
                  borderWidth: 1.5,
                  bgcolor: 'rgba(34, 197, 94, 0.08)'
                }
              }}
            >
              <QrCode sx={{ fontSize: 20 }} />
              <Box component="span">📱</Box>
              QUÉT MÃ VẠCH
            </Button>
          </Stack>
        </DialogContent>
        
        <DialogActions sx={{ px: 2.5, pb: 2.5, pt: 0, justifyContent: 'center' }}>
          <Button 
            onClick={() => setShowQuickLog(false)}
            fullWidth
            sx={{ 
              color: 'rgba(255,255,255,0.6)',
              fontWeight: 700,
              fontSize: '0.85rem',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              py: 1.5,
              '&:hover': { 
                bgcolor: 'rgba(255,255,255,0.05)',
                color: 'rgba(255,255,255,0.8)'
              }
            }}
          >
            ĐÓNG
          </Button>
        </DialogActions>
      </Dialog>

      {/* Food Search Modal */}
      <Dialog
        open={showFoodSearch}
        onClose={() => setShowFoodSearch(false)}
        maxWidth="sm"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
        PaperProps={{ 
          sx: { 
            borderRadius: 2,
            bgcolor: '#1a1a1a',
            border: '1px solid rgba(255,255,255,0.08)',
            maxHeight: '90vh'
          } 
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography variant="h6" fontWeight={700} sx={{ color: 'white' }}>
            🔍 Tìm món ăn
          </Typography>
          <Typography variant="caption" sx={{ color: '#9ca3af' }}>
            Chọn món ăn từ database có sẵn
          </Typography>
        </Box>
        
        <DialogContent sx={{ pt: 2 }}>
          {/* Search Bar */}
          <TextField
            fullWidth
            placeholder="Tìm kiếm món ăn..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
            InputProps={{
              startAdornment: <Search sx={{ color: '#9ca3af', mr: 1 }} />,
            }}
            sx={{
              mb: 2,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'rgba(255,255,255,0.05)',
                borderRadius: 1.5,
                color: 'white',
                '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
                '&:hover fieldset': { borderColor: '#22c55e' },
                '&.Mui-focused fieldset': { borderColor: '#22c55e' }
              }
            }}
          />

          {/* Loading State */}
          {foodsLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={40} sx={{ color: '#22c55e' }} />
            </Box>
          )}

          {/* Food List */}
          {!foodsLoading && (
            <Stack spacing={1} sx={{ maxHeight: '50vh', overflow: 'auto' }}>
              {(searchQuery ? 
                foodDatabase.filter(f => 
                  f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  f.category.toLowerCase().includes(searchQuery.toLowerCase())
                )
                : foodDatabase
              ).map((food: FoodItem) => (
                <Card 
                  key={food.id}
                  onClick={() => handleSelectFood(food)}
                  sx={{ 
                    bgcolor: selectedFood?.id === food.id ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255,255,255,0.03)',
                    border: selectedFood?.id === food.id ? '2px solid #22c55e' : '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 1.5,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    '&:hover': {
                      bgcolor: 'rgba(34, 197, 94, 0.1)',
                      transform: 'translateY(-1px)'
                    }
                  }}
                >
                  <CardContent sx={{ py: 1.5, px: 2, '&:last-child': { pb: 1.5 } }}>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      {/* Food Icon */}
                      <Box sx={{ 
                        width: 40, 
                        height: 40, 
                        borderRadius: 1, 
                        bgcolor: 'rgba(34, 197, 94, 0.1)',
                        border: '1px solid rgba(34, 197, 94, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.3rem'
                      }}>
                        {food.category === 'breakfast' && '🍳'}
                        {food.category === 'lunch' && '🍱'}
                        {food.category === 'dinner' && '🍽️'}
                        {food.category === 'snack' && '🍎'}
                        {food.category === 'drink' && '🥤'}
                        {food.category === 'other' && '🍴'}
                      </Box>

                      {/* Food Info */}
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" fontWeight={600} sx={{ color: 'white' }}>
                          {food.name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                          {food.calories} cal • {food.servingSize} {food.servingUnit}
                        </Typography>
                      </Box>

                      {/* Macros Preview */}
                      <Stack direction="row" spacing={0.5}>
                        <Chip 
                          label={`P: ${food.protein}g`} 
                          size="small"
                          sx={{ 
                            bgcolor: 'rgba(59, 130, 246, 0.15)',
                            color: '#60a5fa',
                            fontSize: '0.7rem',
                            height: 20,
                            '& .MuiChip-label': { px: 1 }
                          }}
                        />
                        <Chip 
                          label={`C: ${food.carbs}g`} 
                          size="small"
                          sx={{ 
                            bgcolor: 'rgba(251, 146, 60, 0.15)',
                            color: '#fb923c',
                            fontSize: '0.7rem',
                            height: 20,
                            '& .MuiChip-label': { px: 1 }
                          }}
                        />
                        <Chip 
                          label={`F: ${food.fat}g`} 
                          size="small"
                          sx={{ 
                            bgcolor: 'rgba(236, 72, 153, 0.15)',
                            color: '#ec4899',
                            fontSize: '0.7rem',
                            height: 20,
                            '& .MuiChip-label': { px: 1 }
                          }}
                        />
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              ))}

              {/* Empty State */}
              {foodDatabase.length === 0 && (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body2" sx={{ color: '#9ca3af' }}>
                    Không tìm thấy món ăn nào
                  </Typography>
                </Box>
              )}
            </Stack>
          )}

          {/* Selected Food Details & Quantity */}
          {selectedFood && (
            <Box sx={{ 
              mt: 2, 
              p: 2, 
              bgcolor: 'rgba(34, 197, 94, 0.1)',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              borderRadius: 1.5
            }}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#22c55e', mb: 1 }}>
                Món đã chọn: {selectedFood.name}
              </Typography>
              
              <Stack direction="row" alignItems="center" spacing={2}>
                <Typography variant="body2" sx={{ color: 'white' }}>
                  Số lượng:
                </Typography>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <IconButton 
                    size="small"
                    onClick={() => setFoodQuantity(Math.max(1, foodQuantity - 1))}
                    sx={{ 
                      bgcolor: 'rgba(255,255,255,0.1)',
                      color: 'white',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                    }}
                  >
                    -
                  </IconButton>
                  <Typography variant="h6" sx={{ color: 'white', minWidth: 40, textAlign: 'center' }}>
                    {foodQuantity}
                  </Typography>
                  <IconButton 
                    size="small"
                    onClick={() => setFoodQuantity(foodQuantity + 1)}
                    sx={{ 
                      bgcolor: 'rgba(255,255,255,0.1)',
                      color: 'white',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                    }}
                  >
                    +
                  </IconButton>
                </Stack>
              </Stack>

              <Typography variant="caption" sx={{ color: '#9ca3af', mt: 1, display: 'block' }}>
                Tổng: {selectedFood.calories * foodQuantity} cal • 
                P: {selectedFood.protein * foodQuantity}g • 
                C: {selectedFood.carbs * foodQuantity}g • 
                F: {selectedFood.fat * foodQuantity}g
              </Typography>
            </Box>
          )}
        </DialogContent>
        
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button 
            onClick={() => setShowFoodSearch(false)}
            sx={{ color: '#9ca3af' }}
          >
            Hủy
          </Button>
          <Button 
            onClick={handleAddSelectedFood}
            disabled={!selectedFood}
            variant="contained"
            sx={{ 
              bgcolor: '#22c55e',
              color: 'white',
              fontWeight: 600,
              '&:hover': { bgcolor: '#16a34a' },
              '&:disabled': { bgcolor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.3)' }
            }}
          >
            Thêm món
          </Button>
        </DialogActions>
      </Dialog>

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
            borderRadius: 1.5,
            bgcolor: '#1a1a1a',
            border: '1px solid rgba(255,255,255,0.08)'
          } 
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography variant="h6" fontWeight={700} sx={{ color: 'white' }}>
            Lịch sử ăn uống
          </Typography>
        </Box>
        
        <DialogContent>
          <Stack spacing={2}>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              Lượng calo đã nạp trong 7 ngày gần nhất
              </Typography>
            <Box sx={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={historyData} margin={{ top: 8, right: 8, left: -20, bottom: 8 }}>
                  <defs>
                    <linearGradient id="caloGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4ade80" />
                      <stop offset="100%" stopColor="#22c55e" />
                    </linearGradient>
                    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                      <feGaussianBlur stdDeviation="6" result="coloredBlur" />
                      <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                    tickLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                  />
                  <YAxis
                    tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                    tickLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                    width={55}
                  />
                  <Tooltip content={renderHistoryTooltip} cursor={{ fill: 'rgba(34,197,94,0.08)' }} />
                  <Bar
                    dataKey="calories"
                    fill="url(#caloGradient)"
                    radius={[10, 10, 4, 4]}
                    barSize={28}
                    animationDuration={700}
                    filter="url(#glow)"
                  />
                </BarChart>
              </ResponsiveContainer>
            </Box>
            <Stack direction="row" spacing={2}>
              <Box sx={{ flex: 1, p: 1.25, borderRadius: 1.5, bgcolor: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>Trung bình</Typography>
                <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#22c55e' }}>
                  {historyData.length ? Math.round(historyData.reduce((sum, d) => sum + d.calories, 0) / historyData.length) : 0} cal
              </Typography>
          </Box>
              <Box sx={{ flex: 1, p: 1.25, borderRadius: 1.5, bgcolor: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.2)' }}>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>Ngày cao nhất</Typography>
                <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#f97316' }}>
                  {historyData.length ? Math.max(...historyData.map(d => d.calories)) : 0} cal
                </Typography>
              </Box>
            </Stack>
          </Stack>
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
            borderRadius: 1.5,
            bgcolor: '#1a1a1a',
            border: '1px solid rgba(255,255,255,0.08)'
          } 
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography variant="h6" fontWeight={700} sx={{ color: 'white' }}>
            Mục tiêu dinh dưỡng
          </Typography>
        </Box>
        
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

      {/* Edit Target Calories Dialog */}
      <Dialog
        open={showEditTarget}
        onClose={() => setShowEditTarget(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ 
          sx: { 
            borderRadius: 2,
            bgcolor: '#1a1a1a',
            border: '1px solid rgba(255,255,255,0.08)'
          } 
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h6" fontWeight={700} sx={{ color: 'white' }}>
              Chỉnh mục tiêu calo
            </Typography>
            <IconButton size="small" onClick={() => setShowEditTarget(false)}>
              <Close sx={{ color: 'rgba(255,255,255,0.5)' }} />
            </IconButton>
          </Stack>
          <Typography variant="caption" sx={{ color: '#9ca3af', mt: 0.5 }}>
            Đặt mục tiêu calo hàng ngày của bạn
          </Typography>
        </Box>

        <DialogContent>
          <TextField
            fullWidth
            label="Mục tiêu calo (cal/ngày)"
            type="number"
            value={tempTargetCalories}
            onChange={(e) => setTempTargetCalories(e.target.value)}
            autoFocus
            inputProps={{ min: 800, max: 10000, step: 50 }}
            sx={{
              '& .MuiOutlinedInput-root': {
                color: 'white',
                bgcolor: 'rgba(255,255,255,0.05)',
                borderRadius: 1.5,
                '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
                '&:hover fieldset': { borderColor: '#22c55e' },
                '&.Mui-focused fieldset': { borderColor: '#22c55e' }
              },
              '& .MuiInputLabel-root': {
                color: '#9ca3af',
                '&.Mui-focused': { color: '#22c55e' }
              }
            }}
          />
          <Typography variant="caption" sx={{ color: '#9ca3af', mt: 1, display: 'block' }}>
            💡 Gợi ý: 1800-2200 cal cho người trung bình
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 2, pb: 2 }}>
          <Button 
            onClick={() => setShowEditTarget(false)}
            sx={{ color: '#9ca3af' }}
          >
            Hủy
          </Button>
          <Button 
            onClick={handleSaveTargetCalories}
            variant="contained"
            disabled={!tempTargetCalories || parseInt(tempTargetCalories) <= 0}
            sx={{ 
              bgcolor: '#22c55e',
              '&:hover': { bgcolor: '#16a34a' },
              '&:disabled': { bgcolor: 'rgba(34, 197, 94, 0.3)' }
            }}
          >
            Lưu
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
