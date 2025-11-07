import { useState, useEffect, useCallback } from 'react'
import { useUserData } from '../../../services/userData'
import { getFirebase } from '../../../lib/firebase'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { uploadMedia } from '../../../services/cloudinaryService'

type MediaItem = {
  id: string
  docId?: string
  source?: 'api' | 'firestore' | 'mock'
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
  const [uploading, setUploading] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)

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
          const apiMedia = data.media || []
          console.log('[MediaLibrary] Backend API returned', apiMedia.length, 'items')

          if (Array.isArray(apiMedia) && apiMedia.length > 0) {
            const formatted: MediaItem[] = apiMedia.map((item: any) => ({
            id: String(item.id ?? item.mediaId ?? crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)),
            docId: String(item.id ?? item.mediaId ?? ''),
            source: 'api',
            title: item.title || 'Media',
            type: (item.type as MediaItem['type']) || 'video',
            url: item.url || '',
            description: item.description || '',
            tags: Array.isArray(item.tags) ? item.tags : [],
            category: item.category || 'general',
            duration: typeof item.duration === 'number' ? item.duration : undefined,
            size: typeof item.size === 'number' ? item.size : undefined,
            uploadedBy: item.uploadedBy || item.createdBy || 'admin',
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }))
            setMedia(formatted)
            setLoading(false)
            return
          }
          console.log('[MediaLibrary] API empty, falling back to Firestore')
        }
      } catch (apiError) {
        console.log('Backend API not available, falling back to Firebase', apiError)
      }
      
      const { auth } = getFirebase()
      if (!auth.currentUser || auth.currentUser.isAnonymous) {
        setMedia([])
        setLoading(false)
        return
      }

      const toDate = (value: any): Date => {
        if (!value) return new Date()
        if (value instanceof Date) {
          return Number.isNaN(value.getTime()) ? new Date() : value
        }
        if (typeof value === 'number') {
          const date = new Date(value)
          return Number.isNaN(date.getTime()) ? new Date() : date
        }
        if (typeof value === 'string') {
          const parsed = new Date(value)
          return Number.isNaN(parsed.getTime()) ? new Date() : parsed
        }
        if (value?.toDate) {
          try {
            const date = value.toDate()
            return Number.isNaN(date.getTime()) ? new Date() : date
          } catch {
            return new Date()
          }
        }
        return new Date()
      }

      const collectionNames = ['media_library', 'media', 'media_items', 'library_media']
      const allDocs: Array<{ id: string; data: any }> = []

      for (const collName of collectionNames) {
        try {
          const snapshot = await getDocs(collection(db, collName))
          snapshot.docs.forEach(docSnap => {
            allDocs.push({ id: docSnap.id, data: docSnap.data() })
          })
          if (snapshot.size > 0) {
            console.log(`[MediaLibrary] Found ${snapshot.size} documents in '${collName}'`)
          }
        } catch (err: any) {
          if (err?.code !== 'permission-denied') {
            console.warn(`[MediaLibrary] Could not read collection '${collName}':`, err?.message || err)
          }
        }
      }

      if (allDocs.length === 0) {
        console.log('[MediaLibrary] No media documents found in Firestore collections')
        setMedia([])
        setLoading(false)
        return
      }

      const firestoreMedia: MediaItem[] = allDocs
        .map(({ id, data }) => {
          try {
            const item: MediaItem = {
              id,
              docId: id,
              source: 'firestore' as const,
              title: String(data.title || data.name || 'Media'),
              type: (data.type || data.mediaType || 'video') as MediaItem['type'],
              url: String(data.url || data.link || data.path || ''),
              description: String(data.description || data.desc || ''),
              tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
              category: String(data.category || data.folder || 'general'),
              duration: typeof data.duration === 'number' ? data.duration : (typeof data.duration === 'string' ? parseFloat(data.duration) : undefined),
              size: typeof data.size === 'number' ? data.size : (typeof data.size === 'string' ? parseFloat(data.size) : undefined),
              uploadedBy: String(data.uploadedBy || data.createdBy || auth.currentUser?.email || auth.currentUser?.uid || 'admin'),
              createdAt: toDate(data.createdAt || data.created_at || data.timestamp)
            }
            return item
          } catch (err) {
            console.warn(`[MediaLibrary] Failed to normalize media ${id}:`, err)
            return null
          }
        })
        .filter((item): item is MediaItem => item !== null && item.docId !== undefined)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

      console.log('[MediaLibrary] Loaded', firestoreMedia.length, 'media items from Firestore')
      setMedia(firestoreMedia)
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
    if (!formData.title) {
      alert('Vui lòng điền tiêu đề')
      return
    }

    if (!uploadFile && !formData.url) {
      alert('Vui lòng chọn file để upload hoặc nhập URL')
      return
    }

    try {
      setUploading(true)
      let finalUrl = formData.url

      // Upload file to Cloudinary if file is selected
      if (uploadFile) {
        try {
          setUploadProgress(10)
          const category = formData.category || 'general'
          const tags = Array.isArray(formData.tags) ? formData.tags : []
          const result = await uploadMedia(uploadFile, category, tags)
          finalUrl = result.secure_url
          setUploadProgress(100)
          
          // Update formData with uploaded file info
          setFormData({
            ...formData,
            url: finalUrl,
            size: result.bytes,
            duration: result.duration
          })
        } catch (uploadError) {
          console.error('Upload error:', uploadError)
          alert('❌ Lỗi khi upload file: ' + (uploadError instanceof Error ? uploadError.message : 'Unknown error'))
          setUploading(false)
          return
        }
      }

      if (!finalUrl) {
        alert('Vui lòng cung cấp URL hoặc file để upload')
        setUploading(false)
        return
      }

      const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
      let savedViaApi = false
      if (API_BASE) {
        try {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          const url = editingMedia 
            ? `${API_BASE}/api/admin-dashboard/media/${editingMedia.id}`
            : `${API_BASE}/api/admin-dashboard/media`
          const method = editingMedia ? 'PUT' : 'POST'
          const response = await fetch(url, {
            method,
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              ...formData,
              url: finalUrl,
              uploadedBy: uid,
              createdAt: new Date()
            })
          })
          if (response.ok) {
            savedViaApi = true
          }
        } catch (apiError) {
          console.warn('API save media failed, falling back to Firestore', apiError)
        }
      }

      if (!savedViaApi) {
        const { auth } = getFirebase()
        if (!auth.currentUser || auth.currentUser.isAnonymous) {
          throw new Error('Bạn cần đăng nhập admin để lưu media')
        }

        const tags = Array.isArray(formData.tags) ? formData.tags : []
        if (editingMedia) {
          if (!editingMedia.docId) {
            throw new Error('Không thể cập nhật media này vì thiếu docId Firestore')
          }
          await updateDoc(doc(db, 'media_library', editingMedia.docId), {
            title: formData.title,
            type: formData.type,
            url: formData.url,
            description: formData.description || '',
            tags,
            category: formData.category || 'general',
            duration: formData.duration ?? null,
            size: formData.size ?? null,
            uploadedBy: editingMedia.uploadedBy || auth.currentUser.email || auth.currentUser.uid,
            updatedAt: serverTimestamp()
          })
        } else {
          await addDoc(collection(db, 'media_library'), {
            title: formData.title,
            type: formData.type || 'video',
            url: formData.url,
            description: formData.description || '',
            tags,
            category: formData.category || 'general',
            duration: formData.duration ?? null,
            size: formData.size ?? null,
            uploadedBy: auth.currentUser.email || auth.currentUser.uid || uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          })
        }
      }

      alert(editingMedia ? '✅ Cập nhật thành công!' : '✅ Thêm thành công!')
      setShowModal(false)
      setUploadFile(null)
      setUploadProgress(0)
      loadMedia()
    } catch (error) {
      console.error('Error saving media:', error)
      alert('❌ Lỗi khi lưu')
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Bạn có chắc muốn xóa media này?')) return
    try {
      const item = media.find(m => m.id === id)
      const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
      let deletedViaApi = false
      if (API_BASE) {
        try {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          const response = await fetch(`${API_BASE}/api/admin-dashboard/media/${id}`, {
            method: 'DELETE',
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          })
          if (response && response.ok) {
            deletedViaApi = true
          }
        } catch (apiError) {
          console.warn('API delete media failed, falling back to Firestore', apiError)
        }
      }

      if (!deletedViaApi) {
        if (!item?.docId) {
          throw new Error('Không thể xóa media này vì thiếu docId Firestore')
        }
        await deleteDoc(doc(db, 'media_library', item.docId))
      }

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
                <label className="block text-sm mb-1">Upload File hoặc URL</label>
                <div className="space-y-2">
                  <input
                    type="file"
                    accept="image/*,video/*,audio/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        setUploadFile(file)
                        setFormData({...formData, url: '', type: file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'image'})
                      }
                    }}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none file:mr-4 file:py-1 file:px-2 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-500 file:text-white hover:file:bg-blue-600"
                  />
                  {uploadFile && (
                    <div className="text-xs text-white/60">
                      📎 {uploadFile.name} ({(uploadFile.size / 1024 / 1024).toFixed(2)} MB)
                    </div>
                  )}
                  <div className="text-xs text-white/40">hoặc</div>
                  <input
                    type="text"
                    value={formData.url || ''}
                    onChange={(e) => {
                      setFormData({...formData, url: e.target.value})
                      setUploadFile(null)
                    }}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                    placeholder="https://example.com/media.mp4"
                  />
                </div>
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

            {uploading && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-white/70">Đang upload...</span>
                  <span className="text-white/70">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-orange-500 to-blue-800 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}
            <div className="flex gap-3 mt-6">
              <button 
                onClick={handleSave} 
                disabled={uploading}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90 rounded-lg font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? '⏳ Đang upload...' : '💾 Lưu Media'}
              </button>
              <button 
                onClick={() => {
                  setShowModal(false)
                  setUploadFile(null)
                  setUploadProgress(0)
                }} 
                disabled={uploading}
                className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ❌ Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}