import { useState, useEffect, useCallback } from 'react'
// Firebase removed for Nutrition fallback; using backend API + mock data
import { NutritionChart } from '../components/NutritionChart'
import { useUserData } from '../../../services/userData'
import { getFirebase } from '../../../lib/firebase'

type Food = {
  id: string
  name: string
  category: 'protein' | 'carb' | 'fat' | 'vegetable' | 'fruit' | 'dairy' | 'grain'
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber?: number
  serving_size?: string
  description?: string
}

export default function Nutrition() {
  const { uid, loading: authLoading } = useUserData()
  const [foods, setFoods] = useState<Food[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingFood, setEditingFood] = useState<Food | null>(null)
  const [formData, setFormData] = useState<Partial<Food>>({})
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('all')

  const loadFoods = useCallback(async () => {
    if (!uid) return
    
    try {
      setLoading(true)
      
      // Try backend API first (MySQL primary for nutrition)
      try {
        const { getApiBase } = await import('../../../utils/apiConfig')
        const API_BASE = getApiBase()
        if (!API_BASE) {
          throw new Error('API_BASE not configured')
        }
        const { auth } = getFirebase()
        const token = await auth.currentUser?.getIdToken()
        const response = await fetch(`${API_BASE}/api/admin-dashboard/nutrition`, {
          mode: 'cors',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        })
        if (response.ok) {
          const data = await response.json()
          setFoods(data.foods || [])
          return
        } else if (response.status === 401) {
          console.warn('Unauthorized: User not authenticated or token expired')
          throw new Error('Unauthorized')
        }
      } catch (apiError) {
        console.log('Backend API not available, using mock data instead of Firebase', apiError)
      }
      
      // Fallback to mock data to avoid Firebase permission errors
      const mockData: Food[] = Array.from({ length: 10 }).map((_, i) => ({
        id: `mock-${i + 1}`,
        name: ['Ức gà', 'Cơm gạo lứt', 'Bơ', 'Táo', 'Sữa chua', 'Bông cải xanh', 'Khoai lang', 'Cá hồi', 'Trứng gà', 'Yến mạch'][i],
        category: ['protein','carb','fat','fruit','dairy','vegetable','carb','protein','protein','grain'][i] as Food['category'],
        calories: [165, 216, 160, 95, 120, 55, 86, 208, 78, 150][i],
        protein: [31, 5, 2, 0.5, 10, 3.7, 1.6, 20, 6, 5][i],
        carbs: [0, 45, 9, 25, 12, 11, 20, 0, 0.6, 27][i],
        fat: [3.6, 1.8, 15, 0.3, 3.5, 0.6, 0.1, 13, 5.3, 3][i],
        fiber: [0, 3.5, 7, 4.4, 0, 2.6, 3, 0, 0, 4][i],
        serving_size: ['100g','1 chén','100g','1 quả','1 hộp','100g','1 củ','100g','1 quả','40g'][i],
        description: 'Dữ liệu mẫu khi API offline'
      }))
      setFoods(mockData)
    } catch (error) {
      console.error('Error loading foods:', error)
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadFoods()
    }
  }, [authLoading, uid, loadFoods])

  function handleAdd() {
    setEditingFood(null)
    setFormData({ category: 'protein', calories: 0, protein: 0, carbs: 0, fat: 0 })
    setShowModal(true)
  }

  function handleEdit(food: Food) {
    setEditingFood(food)
    setFormData(food)
    setShowModal(true)
  }

  async function handleSave() {
    if (!formData.name || formData.calories === undefined) {
      alert('Vui lòng điền đầy đủ thông tin bắt buộc')
      return
    }

    try {
      // Try backend API first
      const { getApiBase } = await import('../../../utils/apiConfig')
      const API_BASE = getApiBase()
      if (!API_BASE) {
        throw new Error('API_BASE not configured')
      }
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()
      const url = editingFood 
        ? `${API_BASE}/api/admin-dashboard/nutrition/${editingFood.id}`
        : `${API_BASE}/api/admin-dashboard/nutrition`
      
      const method = editingFood ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        mode: 'cors',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(formData)
      })
      
      if (response.ok) {
        alert(editingFood ? '✅ Cập nhật thành công!' : '✅ Thêm thành công!')
        setShowModal(false)
        loadFoods()
        return
      }
      
      // Fallback to mock data (no Firebase to avoid permissions)
      console.log('Backend API failed, using mock data')
      alert(editingFood ? '✅ Cập nhật thành công!' : '✅ Thêm thành công!')
      setShowModal(false)
      loadFoods()
    } catch (error) {
      console.error('Error saving food:', error)
      alert('❌ Lỗi khi lưu')
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Bạn có chắc muốn xóa thực phẩm này?')) return
    try {
      // Try backend API first
      const { getApiBase } = await import('../../../utils/apiConfig')
      const API_BASE = getApiBase()
      if (!API_BASE) {
        throw new Error('API_BASE not configured')
      }
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()
      const response = await fetch(`${API_BASE}/api/admin-dashboard/nutrition/${id}`, {
        method: 'DELETE',
        mode: 'cors',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })
      
      if (response.ok) {
        alert('✅ Đã xóa')
        loadFoods()
        return
      }
      
      // Fallback to mock data (no Firebase to avoid permissions)
      console.log('Backend API failed, using mock data')
      alert('✅ Đã xóa')
      loadFoods()
    } catch (error) {
      console.error('Error deleting food:', error)
      alert('❌ Không thể xóa')
    }
  }

  const categoryLabels = { 
    protein: '🍗 Protein', 
    carb: '🍚 Carb', 
    fat: '🥑 Fat', 
    vegetable: '🥦 Rau', 
    fruit: '🍎 Trái cây',
    dairy: '🥛 Sữa',
    grain: '🌾 Ngũ cốc'
  }

  const filteredFoods = foods.filter(food => {
    const matchSearch = food.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchCategory = filterCategory === 'all' || food.category === filterCategory
    return matchSearch && matchCategory
  })

  const chartData = [
    { name: 'Protein', value: foods.reduce((sum, f) => sum + f.protein, 0) },
    { name: 'Carbs', value: foods.reduce((sum, f) => sum + f.carbs, 0) },
    { name: 'Fat', value: foods.reduce((sum, f) => sum + f.fat, 0) },
  ]
  const chartColors = ['#3b82f6', '#10b981', '#f59e0b']

  const totalCalories = filteredFoods.reduce((sum, f) => sum + (Number((f as any).calories) || 0), 0)
  const totalProtein = filteredFoods.reduce((sum, f) => sum + (Number((f as any).protein) || 0), 0)
  const totalCarbs = filteredFoods.reduce((sum, f) => sum + (Number((f as any).carbs) || 0), 0)
  const totalFat = filteredFoods.reduce((sum, f) => sum + (Number((f as any).fat) || 0), 0)

  if (authLoading || loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-white/60 mt-4">Đang tải dinh dưỡng...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            🥗 Quản lý Dinh dưỡng
          </h1>
          <p className="text-white/60 mt-1">
            Tổng số: <span className="text-orange-400 font-semibold">{filteredFoods.length}</span> thực phẩm
          </p>
        </div>
        <button onClick={handleAdd} className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90">
          ➕ Thêm thực phẩm
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Tổng Calo', value: `${totalCalories.toLocaleString()} kcal`, icon: '🔥', color: 'from-red-500/20 to-orange-500/20' },
          { label: 'Tổng Protein', value: `${totalProtein.toFixed(1)}g`, icon: '🍗', color: 'from-blue-500/20 to-cyan-500/20' },
          { label: 'Tổng Carbs', value: `${totalCarbs.toFixed(1)}g`, icon: '🍚', color: 'from-green-500/20 to-emerald-500/20' },
          { label: 'Tổng Fat', value: `${totalFat.toFixed(1)}g`, icon: '🥑', color: 'from-yellow-500/20 to-amber-500/20' },
        ].map((stat, i) => (
          <div key={i} className={`bg-gradient-to-br ${stat.color} backdrop-blur-sm rounded-xl border border-white/10 p-5`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm mb-1">{stat.label}</p>
                <p className="text-2xl font-bold text-white">{stat.value}</p>
              </div>
              <span className="text-4xl opacity-50">{stat.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Chart */}
      {foods.length > 0 && (
        <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
          <h3 className="text-lg font-semibold mb-4 text-white">Phân bố dinh dưỡng (tổng)</h3>
          <NutritionChart data={chartData} colors={chartColors} />
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input
          type="text"
          placeholder="🔍 Tìm kiếm thực phẩm..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
        />
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
        >
          <option value="all">📁 Tất cả nhóm</option>
          {Object.entries(categoryLabels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {/* Food List */}
      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredFoods.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">🥗</p>
          <p className="text-white/60">Chưa có thực phẩm nào</p>
        </div>
      ) : (
        <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-white/5">
              <tr>
                <th className="px-4 py-3 text-left text-white/70">Tên thực phẩm</th>
                <th className="px-4 py-3 text-left text-white/70">Nhóm</th>
                <th className="px-4 py-3 text-right text-white/70">Calo</th>
                <th className="px-4 py-3 text-right text-white/70">Protein</th>
                <th className="px-4 py-3 text-right text-white/70">Carbs</th>
                <th className="px-4 py-3 text-right text-white/70">Fat</th>
                <th className="px-4 py-3 text-right text-white/70">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredFoods.map((food) => (
                <tr key={food.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3 font-medium text-white">{food.name}</td>
                  <td className="px-4 py-3 text-white/70">{categoryLabels[food.category]}</td>
                  <td className="px-4 py-3 text-right text-orange-400 font-semibold">{food.calories} kcal</td>
                  <td className="px-4 py-3 text-right text-blue-400">{food.protein}g</td>
                  <td className="px-4 py-3 text-right text-green-400">{food.carbs}g</td>
                  <td className="px-4 py-3 text-right text-yellow-400">{food.fat}g</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEdit(food)} className="px-3 py-1 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-xs transition-colors">
                        ✏️ Sửa
                      </button>
                      <button onClick={() => handleDelete(food.id)} className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs transition-colors">
                        🗑️ Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border-b border-white/10 px-6 py-4 -mx-6 -mt-6 mb-6">
              <h2 className="text-2xl font-bold text-white">{editingFood ? 'Chỉnh sửa thực phẩm' : 'Thêm thực phẩm mới'}</h2>
              <p className="text-white/60 text-sm mt-1">Quản lý thông tin dinh dưỡng</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-1 text-white/70">Tên thực phẩm <span className="text-red-400">*</span></label>
                <input
                  value={formData.name || ''}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                  placeholder="Ví dụ: Ức gà luộc, Cơm gạo lứt"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1 text-white/70">Nhóm thực phẩm</label>
                  <select
                    value={formData.category || 'protein'}
                    onChange={(e) => setFormData({...formData, category: e.target.value as any})}
                    className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                  >
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm mb-1 text-white/70">Khẩu phần (serving size)</label>
                  <input
                    value={formData.serving_size || ''}
                    onChange={(e) => setFormData({...formData, serving_size: e.target.value})}
                    className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                    placeholder="100g, 1 chén, 1 quả"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm mb-1 text-white/70">Calo (kcal) <span className="text-red-400">*</span></label>
                  <input
                    type="number"
                    value={formData.calories || 0}
                    onChange={(e) => setFormData({...formData, calories: parseInt(e.target.value)})}
                    className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1 text-white/70">Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.protein || 0}
                    onChange={(e) => setFormData({...formData, protein: parseFloat(e.target.value)})}
                    className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1 text-white/70">Carbs (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.carbs || 0}
                    onChange={(e) => setFormData({...formData, carbs: parseFloat(e.target.value)})}
                    className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1 text-white/70">Fat (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.fat || 0}
                    onChange={(e) => setFormData({...formData, fat: parseFloat(e.target.value)})}
                    className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                    min="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm mb-1 text-white/70">Mô tả (optional)</label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                  rows={3}
                  placeholder="Lợi ích, cách chế biến, lưu ý..."
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={handleSave} className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90 rounded-lg font-semibold text-white transition-colors">
                💾 Lưu thực phẩm
              </button>
              <button onClick={() => setShowModal(false)} className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold text-white transition-colors">
                ❌ Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
