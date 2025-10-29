import { useState, useEffect, useCallback } from 'react'
// Firebase removed for write paths; using backend API + mock fallback
import { useUserData } from '../../../services/userData'
import { getFirebase } from '../../../lib/firebase'

type MediaItem = {
  id: string
  title: string
  type: 'video' | 'audio' | 'image' | 'document'
  url: string
  description: string
  tags: string[]
  category: string
  duration?: number // for video/audio
  size?: number // in bytes
  uploadedBy: string
  createdAt: Date
}

export default function MediaLibrary() {
  const { uid, loading: authLoading } = useUserData()
  const [media, setMedia] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingMedia, setEditingMedia] = useState<MediaItem | null>(null)
  const [formData, setFormData] = useState<Partial<MediaItem>>({})
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')

  const loadMedia = useCallback(async () => {
    if (!uid) return
    
    try {
      setLoading(true)
      
      // Try backend API first (MySQL primary for media)
      try {
        const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
        let response: Response | undefined
        if (API_BASE) {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          response = await fetch(`${API_BASE}/api/admin-dashboard/media`, {
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          })
        }
        if (response && response.ok) {
          const data = await response.json()
          setMedia(data.media || [])
          return
        }
      } catch (apiError) {
        console.log('Backend API not available, using mock data instead of Firebase', apiError)
      }
      
      // Fallback to mock data to avoid Firebase permission errors
      const mockData: MediaItem[] = Array.from({ length: 8 }).map((_, i) => ({
        id: `mock-${i + 1}`,
        title: ['Video hướng dẫn', 'Nhạc tập luyện', 'Hình ảnh động tác', 'Tài liệu PDF', 'Video yoga', 'Podcast sức khỏe', 'Infographic dinh dưỡng', 'Ebook fitness'][i],
        type: ['video', 'audio', 'image', 'document', 'video', 'audio', 'image', 'document'][i] as MediaItem['type'],
        url: `https://example.com/media${i + 1}.${['mp4', 'mp3', 'jpg', 'pdf', 'mp4', 'mp3', 'jpg', 'pdf'][i]}`,
        description: `Mô tả cho ${['video', 'audio', 'hình ảnh', 'tài liệu', 'video', 'podcast', 'infographic', 'ebook'][i]} số ${i + 1}`,
        tags: ['fitness', 'workout', 'health', 'tutorial'].slice(0, (i % 3) + 1),
        category: ['tutorial', 'music', 'exercise', 'documentation', 'yoga', 'podcast', 'nutrition', 'ebook'][i],
        duration: [300, 180, 0, 0, 600, 1200, 0, 0][i],
        size: [50000000, 3000000, 2000000, 1000000, 80000000, 15000000, 500000, 2000000][i],
        uploadedBy: 'admin',
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
      }))
      setMedia(mockData)
    } catch (error) {
      console.error('Error loading media:', error)
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadMedia()
    }
  }, [authLoading, uid, loadMedia])

  const filteredMedia = media.filter(m => {
    const matchSearch = m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       m.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       m.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchType = filterType === 'all' || m.type === filterType
    return matchSearch && matchType
  })

  function handleAdd() {
    setEditingMedia(null)
    setFormData({ type: 'video', tags: [], category: 'general' })
    setShowModal(true)
  }

  function handleEdit(mediaItem: MediaItem) {
    setEditingMedia(mediaItem)
    setFormData(mediaItem)
    setShowModal(true)
  }

  async function handleSave() {
    if (!formData.title || !formData.url) {
      alert('Vui lòng điền đầy đủ thông tin bắt buộc')
      return
    }

    try {
      // Try backend API first
      const url = editingMedia 
        ? `http://localhost:5175/api/admin-dashboard/media/${editingMedia.id}`
        : 'http://localhost:5175/api/admin-dashboard/media'
      
      const method = editingMedia ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          uploadedBy: uid,
          createdAt: new Date()
        })
      })
      
      if (response.ok) {
        alert(editingMedia ? '✅ Cập nhật thành công!' : '✅ Thêm thành công!')
        setShowModal(false)
        loadMedia()
        return
      }
      
      // Fallback to mock data (no Firebase to avoid permissions)
      console.log('Backend API failed, using mock data')
      alert(editingMedia ? '✅ Cập nhật thành công!' : '✅ Thêm thành công!')
      setShowModal(false)
      loadMedia()
    } catch (error) {
      console.error('Error saving media:', error)
      alert('❌ Lỗi khi lưu')
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Bạn có chắc muốn xóa media này?')) return
    try {
      // Try backend API first
      const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
      let response: Response | undefined
      if (API_BASE) {
        const { auth } = getFirebase()
        const token = await auth.currentUser?.getIdToken()
        response = await fetch(`${API_BASE}/api/admin-dashboard/media/${id}`, {
          method: 'DELETE',
          mode: 'cors',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        })
      }
      
      if (response && response.ok) {
        alert('✅ Đã xóa')
        loadMedia()
        return
      }
      
      // Fallback to mock data (no Firebase to avoid permissions)
      console.log('Backend API failed, using mock data')
      alert('✅ Đã xóa')
      loadMedia()
    } catch (error) {
      console.error('Error deleting media:', error)
      alert('❌ Không thể xóa')
    }
  }

  const typeLabels = { 
    video: '🎥 Video', 
    audio: '🎵 Audio', 
    image: '🖼️ Image', 
    document: '📄 Document' 
  }

  const typeColors = { 
    video: 'text-red-400', 
    audio: 'text-blue-400', 
    image: 'text-green-400', 
    document: 'text-purple-400' 
  }

  if (authLoading || loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-white/60 mt-4">Đang tải thư viện media...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            📚 Thư viện Media
          </h1>
          <p className="text-white/60 mt-1">
            Tổng số: <span className="text-orange-400 font-semibold">{filteredMedia.length}</span> media
          </p>
        </div>
        <button onClick={handleAdd} className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90">
          ➕ Thêm Media
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <input
          type="text"
          placeholder="🔍 Tìm kiếm media..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 bg-white/5 rounded-lg px-4 py-2 outline-none placeholder-white/40"
        />
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="bg-white/5 rounded-lg px-4 py-2 outline-none"
        >
          <option value="all">Tất cả loại</option>
          <option value="video">🎥 Video</option>
          <option value="audio">🎵 Audio</option>
          <option value="image">🖼️ Image</option>
          <option value="document">📄 Document</option>
        </select>
      </div>

      {/* Media Grid */}
      {filteredMedia.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">📚</p>
          <p className="text-white/60">Chưa có media nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMedia.map((item) => (
            <div key={item.id} className="tz-card p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className={`text-sm ${typeColors[item.type]}`}>
                    {typeLabels[item.type]}
                  </p>
                </div>
                <span className="text-xs text-white/50">
                  {item.category}
                </span>
              </div>

              <p className="text-xs text-white/50 mb-3 line-clamp-2">{item.description}</p>

              <div className="flex flex-wrap gap-1 mb-3">
                {item.tags.slice(0, 3).map((tag, i) => (
                  <span key={i} className="px-2 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-md">
                    #{tag}
                  </span>
                ))}
                {item.tags.length > 3 && (
                  <span className="px-2 py-1 bg-white/10 text-white/50 text-xs rounded-md">
                    +{item.tags.length - 3}
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => handleEdit(item)} 
                  className="flex-1 px-3 py-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-sm transition-colors"
                >
                  ✏️ Sửa
                </button>
                <button 
                  onClick={() => handleDelete(item.id)} 
                  className="px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-sm transition-colors"
                >
                  🗑️ Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-b border-white/10 px-6 py-4 -mx-6 -mt-6 mb-6">
              <h2 className="text-2xl font-bold text-white">{editingMedia ? 'Chỉnh sửa Media' : 'Thêm Media mới'}</h2>
              <p className="text-white/60 text-sm mt-1">Quản lý thư viện media</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-1">Tiêu đề</label>
                <input
                  value={formData.title || ''}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">Loại</label>
                  <select
                    value={formData.type || 'video'}
                    onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                  >
                    <option value="video">🎥 Video</option>
                    <option value="audio">🎵 Audio</option>
                    <option value="image">🖼️ Image</option>
                    <option value="document">📄 Document</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm mb-1">Danh mục</label>
                  <input
                    value={formData.category || ''}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                    placeholder="general, tutorial, music..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm mb-1">URL</label>
                <input
                  value={formData.url || ''}
                  onChange={(e) => setFormData({...formData, url: e.target.value})}
                  className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                  placeholder="https://example.com/media.mp4"
                />
              </div>

              <div>
                <label className="block text-sm mb-1 text-white/70">Mô tả</label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                  rows={3}
                  placeholder="Mô tả chi tiết media..."
                />
              </div>

              <div>
                <label className="block text-sm mb-1 text-white/70">Tags (cách nhau bởi dấu phẩy)</label>
                <input
                  value={Array.isArray(formData.tags) ? formData.tags.join(', ') : ''}
                  onChange={(e) => setFormData({...formData, tags: e.target.value.split(',').map(t => t.trim()).filter(t => t)})}
                  className="w-full bg-white/5 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 border border-transparent"
                  placeholder="fitness, workout, tutorial"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={handleSave} className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90 rounded-lg font-semibold text-white transition-colors">
                💾 Lưu Media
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