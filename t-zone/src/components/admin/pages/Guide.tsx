import { useState, useEffect, useCallback } from 'react'
// Firebase removed from Guide admin write paths; using backend API + mock fallback
import { toast } from '../../../utils/toast'
import { useUserData } from '../../../services/userData'
import { getFirebase } from '../../../lib/firebase'

type Guide = {
  id: string
  title: string
  description: string
  category: 'getting-started' | 'workout' | 'nutrition' | 'meditation' | 'features' | 'faq'
  content: string
  videoUrl?: string
  imageUrl?: string
  tags: string[]
  order: number
  isPublished: boolean
  views: number
  createdAt: Date
  updatedAt: Date
}

const categoryLabels = {
  'getting-started': '🚀 Bắt đầu',
  'workout': '💪 Tập luyện',
  'nutrition': '🥗 Dinh dưỡng',
  'meditation': '🧘 Thiền',
  'features': '✨ Tính năng',
  'faq': '❓ FAQ'
}

export default function Guide() {
  const { uid, loading: authLoading } = useUserData()
  const [guides, setGuides] = useState<Guide[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [showModal, setShowModal] = useState(false)
  const [editingGuide, setEditingGuide] = useState<Guide | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'getting-started' as Guide['category'],
    content: '',
    videoUrl: '',
    imageUrl: '',
    tags: '',
    order: 0,
    isPublished: true
  })

  const loadGuides = useCallback(async () => {
    if (!uid) return
    
    try {
      setLoading(true)
      console.log('Loading guides...')
      
      // Try backend API first (MySQL primary for guides)
      try {
        console.log('Trying backend API...')
        const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
        let response: Response | undefined
        if (API_BASE) {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          response = await fetch(`${API_BASE}/api/admin-dashboard/guides`, {
            method: 'GET',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          })
        }
        if (response) {
          console.log('Backend API response status:', response.status)
        }
        if (response && response.ok) {
          const data = await response.json()
          console.log('Backend API data received:', data.guides?.length || 0, 'guides')
          // Ensure dates are properly formatted
          const formattedGuides: Guide[] = (data.guides || []).map((guide: any) => ({
            ...guide,
            createdAt: guide.createdAt ? new Date(guide.createdAt) : new Date(),
            updatedAt: guide.updatedAt ? new Date(guide.updatedAt) : new Date(),
            order: typeof guide.order === 'number' ? guide.order : 0,
            views: typeof guide.views === 'number' ? guide.views : 0,
            isPublished: typeof guide.isPublished === 'boolean' ? guide.isPublished : true
          }))
          setGuides(formattedGuides.sort((a: Guide, b: Guide) => a.order - b.order))
          return
        } else if (response) {
          console.log(`Backend API returned ${response.status}, falling back to mock data`)
          const errorText = await response.text()
          console.log('Backend API error response:', errorText)
        }
      } catch (apiError) {
        console.log('Backend API not available, falling back to mock data:', apiError)
      }
      
      // Fallback to mock data instead of Firebase
      console.log('Backend API failed, using mock data...')
      const mockData: Guide[] = Array.from({ length: 8 }).map((_, i) => ({
        id: `mock-${i}`,
        title: ['Hướng dẫn bắt đầu', 'Tập luyện hiệu quả', 'Dinh dưỡng cân bằng', 'Thiền định cơ bản', 'Tính năng nâng cao', 'Câu hỏi thường gặp', 'Lịch trình tập', 'Mục tiêu cá nhân'][i],
        description: ['Hướng dẫn chi tiết cho người mới bắt đầu', 'Các bài tập phù hợp với mọi trình độ', 'Chế độ ăn uống lành mạnh', 'Kỹ thuật thiền cơ bản', 'Khám phá các tính năng', 'Giải đáp thắc mắc', 'Lập kế hoạch tập luyện', 'Đặt mục tiêu phù hợp'][i],
        category: ['getting-started', 'workout', 'nutrition', 'meditation', 'features', 'faq', 'workout', 'getting-started'][i] as Guide['category'],
        content: `Nội dung hướng dẫn chi tiết cho ${['người mới', 'tập luyện', 'dinh dưỡng', 'thiền', 'tính năng', 'FAQ', 'lịch trình', 'mục tiêu'][i]}`,
        videoUrl: `https://example.com/video${i + 1}`,
        imageUrl: `https://example.com/image${i + 1}.jpg`,
        tags: ['hướng dẫn', 'cơ bản', 'nâng cao'].slice(0, (i % 3) + 1),
        order: i,
        isPublished: true,
        views: Math.floor(Math.random() * 1000),
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)
      }))
      setGuides(mockData)
    } catch (error) {
      console.error('Error loading guides:', error)
      toast.error('Không thể tải hướng dẫn')
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadGuides()
    }
  }, [authLoading, uid, loadGuides])

  const filteredGuides = guides.filter(g => {
    const matchSearch = g.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       g.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       g.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchCategory = filterCategory === 'all' || g.category === filterCategory
    return matchSearch && matchCategory
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const guideData = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        content: formData.content,
        videoUrl: formData.videoUrl,
        imageUrl: formData.imageUrl,
        tags: formData.tags.split(',').map(s => s.trim()).filter(Boolean),
        order: Number(formData.order),
        isPublished: formData.isPublished,
        views: 0,
        updatedAt: new Date()
      }

      // Use backend API for create/update (no Firebase)
      const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
      const url = editingGuide 
        ? `${API_BASE}/api/admin-dashboard/guides/${editingGuide.id}`
        : `${API_BASE}/api/admin-dashboard/guides`
      const method = editingGuide ? 'PUT' : 'POST'
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(guideData) })
      if (!res.ok) throw new Error('Failed to save guide')
      toast.success(editingGuide ? '✅ Đã cập nhật hướng dẫn' : '✅ Đã thêm hướng dẫn mới')

      setShowModal(false)
      resetForm()
      loadGuides()
    } catch (error) {
      console.error('Error saving guide:', error)
      toast.error('❌ Không thể lưu hướng dẫn')
    }
  }

  const handleEdit = (guide: Guide) => {
    setEditingGuide(guide)
    setFormData({
      title: guide.title,
      description: guide.description,
      category: guide.category,
      content: guide.content,
      videoUrl: guide.videoUrl || '',
      imageUrl: guide.imageUrl || '',
      tags: guide.tags.join(', '),
      order: guide.order,
      isPublished: guide.isPublished
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa hướng dẫn này?')) return
    
    try {
      const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
      const { auth } = getFirebase()
      const token = await auth.currentUser?.getIdToken()
      const res = await fetch(`${API_BASE}/api/admin-dashboard/guides/${id}`, { method: 'DELETE', headers: token ? { Authorization: `Bearer ${token}` } : undefined })
      if (!res.ok) throw new Error('Failed to delete guide')
      toast.success('✅ Đã xóa hướng dẫn')
      loadGuides()
    } catch (error) {
      console.error('Error deleting guide:', error)
      toast.error('❌ Không thể xóa hướng dẫn')
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: 'getting-started',
      content: '',
      videoUrl: '',
      imageUrl: '',
      tags: '',
      order: guides.length,
      isPublished: true
    })
    setEditingGuide(null)
  }

  if (authLoading || loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-white/60 mt-4">Đang tải hướng dẫn...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            🧭 Quản lý Hướng dẫn
          </h1>
          <p className="text-white/60 mt-1">
            Tổng số: <span className="text-orange-400 font-semibold">{guides.length}</span> hướng dẫn
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true) }}
          className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 rounded-lg font-semibold text-white shadow-lg transition-all flex items-center gap-2"
        >
          <span className="text-xl">➕</span>
          Thêm hướng dẫn mới
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Object.entries(categoryLabels).map(([cat, label]) => (
          <div key={cat} className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4">
            <div className="text-center">
              <p className="text-white/60 text-xs">{label}</p>
              <p className="text-2xl font-bold text-white mt-1">
                {guides.filter(g => g.category === cat).length}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input
          type="text"
          placeholder="🔍 Tìm kiếm hướng dẫn..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
        />
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
        >
          <option value="all">📋 Tất cả danh mục</option>
          {Object.entries(categoryLabels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {/* Guides List */}
      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredGuides.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">🔍</p>
          <p className="text-white/60">Không tìm thấy hướng dẫn nào</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredGuides.map((guide) => (
            <div
              key={guide.id}
              className={`bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden hover:border-blue-500/30 transition-all ${!guide.isPublished && 'opacity-60'}`}
            >
              <div className="p-5">
                <div className="flex items-start gap-4">
                  {/* Order Number */}
                  <div className="shrink-0 w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center border border-blue-500/30">
                    <span className="text-xl font-bold text-white">#{guide.order}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-xl text-white">{guide.title}</h3>
                          {!guide.isPublished && (
                            <span className="px-2 py-0.5 bg-red-500/20 text-red-300 text-xs rounded-md">
                              ⏸️ Chưa xuất bản
                            </span>
                          )}
                        </div>
                        <p className="text-white/70 text-sm">{guide.description}</p>
                      </div>
                      <span className="px-3 py-1 bg-white/10 rounded-lg text-white/80 text-sm shrink-0">
                        {categoryLabels[guide.category]}
                      </span>
                    </div>

                    {/* Tags & Stats */}
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex flex-wrap gap-1.5">
                        {guide.tags.slice(0, 5).map((tag, i) => (
                          <span key={i} className="px-2 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-md">
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-white/60">
                        {guide.videoUrl && <span>🎥 Video</span>}
                        {guide.imageUrl && <span>🖼️ Ảnh</span>}
                        <span>👁️ {guide.views || 0} lượt xem</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => handleEdit(guide)}
                        className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-lg transition-colors text-sm font-medium"
                      >
                        ✏️ Sửa
                      </button>
                      <button
                        onClick={() => handleDelete(guide.id)}
                        className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg transition-colors text-sm font-medium"
                      >
                        🗑️ Xóa
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border-b border-white/10 p-6 backdrop-blur-sm">
              <h2 className="text-2xl font-bold text-white">
                {editingGuide ? '✏️ Chỉnh sửa hướng dẫn' : '➕ Thêm hướng dẫn mới'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Tiêu đề *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Mô tả ngắn *</label>
                <textarea
                  required
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Danh mục *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value as any})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
                  >
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Thứ tự hiển thị *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.order}
                    onChange={(e) => setFormData({...formData, order: Number(e.target.value)})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Nội dung chi tiết *</label>
                <textarea
                  required
                  rows={8}
                  value={formData.content}
                  onChange={(e) => setFormData({...formData, content: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 resize-none font-mono text-sm"
                  placeholder="Nội dung hướng dẫn chi tiết (hỗ trợ Markdown)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Tags (cách nhau bởi dấu phẩy)</label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({...formData, tags: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
                  placeholder="VD: beginner, workout, tutorial"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">URL Video</label>
                  <input
                    type="url"
                    value={formData.videoUrl}
                    onChange={(e) => setFormData({...formData, videoUrl: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">URL Hình ảnh</label>
                  <input
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({...formData, imageUrl: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 p-4 bg-white/5 rounded-lg border border-white/10">
                <input
                  type="checkbox"
                  id="isPublished"
                  checked={formData.isPublished}
                  onChange={(e) => setFormData({...formData, isPublished: e.target.checked})}
                  className="w-5 h-5 accent-green-500"
                />
                <label htmlFor="isPublished" className="text-white cursor-pointer">
                  ✅ Xuất bản hướng dẫn này
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm() }}
                  className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold text-white transition-colors"
                >
                  ❌ Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 rounded-lg font-semibold text-white shadow-lg transition-all"
                >
                  {editingGuide ? '✅ Cập nhật' : '➕ Thêm mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

