import { useState, useEffect, useCallback } from 'react'
import { toast } from '../../../utils/toast'
import { useUserData } from '../../../services/userData'
import { getFirebase } from '../../../lib/firebase'

type Notification = {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'announcement' | 'update'
  target: 'all' | 'active' | 'inactive' | 'specific'
  targetUsers?: string[]
  link?: string
  icon: string
  sentAt: Date
  sentBy: string
  readCount: number
  totalSent: number
}

const typeLabels = {
  info: '💡 Thông tin',
  success: '✅ Thành công',
  warning: '⚠️ Cảnh báo',
  announcement: '📢 Thông báo',
  update: '🔔 Cập nhật'
}

const typeColors = {
  info: 'from-blue-500/20 to-cyan-500/20',
  success: 'from-green-500/20 to-emerald-500/20',
  warning: 'from-yellow-500/20 to-orange-500/20',
  announcement: 'from-purple-500/20 to-pink-500/20',
  update: 'from-indigo-500/20 to-blue-500/20'
}

export default function Notifications() {
  const { uid, loading: authLoading } = useUserData()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'info' as Notification['type'],
    target: 'all' as Notification['target'],
    link: '',
    icon: '🔔'
  })

  const loadNotifications = useCallback(async () => {
    if (!uid) return

    try {
      setLoading(true)
      // Try backend API first (MySQL primary for notifications)
      try {
        const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
        let response: Response | undefined
        if (API_BASE) {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          response = await fetch(`${API_BASE}/api/admin-dashboard/notifications`, {
            method: 'GET',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          })
        }
        if (response && response.ok) {
          const data = await response.json()
          const formatted: Notification[] = (data.notifications || []).map((n: any) => ({
            id: String((n.id ?? '')),
            title: n.title || '',
            message: n.message || '',
            type: (n.type as Notification['type']) || 'info',
            target: (n.target as Notification['target']) || 'all',
            targetUsers: Array.isArray(n.targetUsers) ? n.targetUsers : undefined,
            link: n.link || undefined,
            icon: n.icon || '🔔',
            sentAt: n.sentAt ? new Date(n.sentAt) : new Date(),
            sentBy: n.sentBy || 'admin',
            readCount: typeof n.readCount === 'number' ? n.readCount : 0,
            totalSent: typeof n.totalSent === 'number' ? n.totalSent : 0,
          }))
          setNotifications(formatted.sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime()))
          return
        }
      } catch (apiError) {
        console.log('Backend API not available, falling back to mock data', apiError)
      }

      // Fallback to mock data instead of Firebase (avoid permissions errors)
      const mock: Notification[] = Array.from({ length: 6 }).map((_, i) => ({
        id: `mock-${i}`,
        title: ['Cập nhật hệ thống', 'Tính năng mới', 'Bảo trì', 'Khuyến nghị tập luyện', 'Mẹo dinh dưỡng', 'Nhắc nhở thiền'][i],
        message: ['Hệ thống đã được nâng cấp', 'Đã thêm tính năng quản lý thử thách', 'Bảo trì lúc 23:00', 'Duy trì chạy 3 lần/tuần', 'Uống đủ nước mỗi ngày', 'Thiền 10 phút mỗi sáng'][i],
        type: ['update', 'announcement', 'warning', 'success', 'info', 'info'][i] as Notification['type'],
        target: 'all',
        icon: ['🔔','✨','🛠️','🏃','🥗','🧘'][i],
        sentAt: new Date(Date.now() - i * 3600_000),
        sentBy: 'admin',
        readCount: Math.floor(Math.random() * 100),
        totalSent: 100,
      }))
      setNotifications(mock)
    } catch (error) {
      console.error('Error loading notifications:', error)
      toast.error('Không thể tải thông báo')
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadNotifications()
    }
  }, [authLoading, uid, loadNotifications])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!confirm(`Bạn có chắc muốn gửi thông báo đến ${formData.target === 'all' ? 'TẤT CẢ người dùng' : 'nhóm người dùng'}?`)) {
      return
    }

    try {
      const res = await fetch('http://localhost:5175/api/admin-dashboard/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          message: formData.message,
          type: formData.type,
          target: formData.target,
          link: formData.link,
          icon: formData.icon
        })
      })
      if (!res.ok) throw new Error('Failed to send notification')

      toast.success('✅ Đã gửi thông báo thành công!')
      setShowModal(false)
      resetForm()
      loadNotifications()
    } catch (error) {
      console.error('Error sending notification:', error)
      toast.error('❌ Không thể gửi thông báo')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa thông báo này?')) return
    
    try {
      const res = await fetch(`http://localhost:5175/api/admin-dashboard/notifications/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete notification')
      toast.success('✅ Đã xóa thông báo')
      loadNotifications()
    } catch (error) {
      console.error('Error deleting notification:', error)
      toast.error('❌ Không thể xóa thông báo')
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      message: '',
      type: 'info',
      target: 'all',
      link: '',
      icon: '🔔'
    })
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            🔔 Gửi Thông báo
          </h1>
          <p className="text-white/60 mt-1">
            Đã gửi: <span className="text-orange-400 font-semibold">{notifications.length}</span> thông báo
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true) }}
          className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg font-semibold text-white shadow-lg transition-all flex items-center gap-2"
        >
          <span className="text-xl">📨</span>
          Gửi thông báo mới
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {Object.entries(typeLabels).map(([type, label]) => (
          <div key={type} className={`bg-gradient-to-br ${typeColors[type as Notification['type']]} backdrop-blur-sm rounded-xl border border-white/10 p-4`}>
            <div className="text-center">
              <p className="text-white/60 text-xs">{label}</p>
              <p className="text-2xl font-bold text-white mt-1">
                {notifications.filter(n => n.type === type).length}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">📭</p>
          <p className="text-white/60">Chưa có thông báo nào được gửi</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map(notif => (
            <div
              key={notif.id}
              className={`bg-gradient-to-br ${typeColors[notif.type]} backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden hover:border-purple-500/30 transition-all`}
            >
              <div className="p-5">
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className="shrink-0 w-14 h-14 rounded-lg bg-white/10 flex items-center justify-center border border-white/20">
                    <span className="text-3xl">{notif.icon}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-lg text-white">{notif.title}</h3>
                          <span className="px-2 py-0.5 bg-white/10 rounded text-xs text-white/70">
                            {typeLabels[notif.type]}
                          </span>
                        </div>
                        <p className="text-white/80">{notif.message}</p>
                      </div>
                    </div>

                    {/* Stats & Actions */}
                    <div className="flex items-center justify-between gap-4 pt-2">
                      <div className="flex items-center gap-4 text-sm text-white/60">
                        <span>📅 {notif.sentAt.toLocaleString('vi-VN')}</span>
                        <span>👤 {notif.sentBy}</span>
                        <span>📊 {notif.readCount}/{notif.totalSent} đã đọc</span>
                        {notif.link && <span>🔗 Có link</span>}
                      </div>
                      <button
                        onClick={() => handleDelete(notif.id)}
                        className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg transition-colors text-sm"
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

      {/* Send Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 max-w-2xl w-full">
            <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-b border-white/10 p-6">
              <h2 className="text-2xl font-bold text-white">📨 Gửi thông báo mới</h2>
            </div>

            <form onSubmit={handleSend} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Tiêu đề *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                  placeholder="VD: Cập nhật tính năng mới"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Nội dung *</label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({...formData, message: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50 resize-none"
                  placeholder="Nội dung thông báo chi tiết..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Loại thông báo *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                  >
                    {Object.entries(typeLabels).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Đối tượng *</label>
                  <select
                    value={formData.target}
                    onChange={(e) => setFormData({...formData, target: e.target.value as any})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                  >
                    <option value="all">👥 Tất cả người dùng</option>
                    <option value="active">✅ Người dùng hoạt động</option>
                    <option value="inactive">⏸️ Người dùng không hoạt động</option>
                    <option value="specific">🎯 Người dùng cụ thể</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Icon/Emoji *</label>
                  <input
                    type="text"
                    required
                    value={formData.icon}
                    onChange={(e) => setFormData({...formData, icon: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                    placeholder="🔔"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Link (tùy chọn)</label>
                  <input
                    type="url"
                    value={formData.link}
                    onChange={(e) => setFormData({...formData, link: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-purple-500/50"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <span className="text-xl">⚠️</span>
                  <div className="text-sm text-yellow-300">
                    <strong>Lưu ý:</strong> Thông báo sẽ được gửi đến{' '}
                    <strong>
                      {formData.target === 'all' ? 'TẤT CẢ người dùng' :
                       formData.target === 'active' ? 'người dùng ĐANG HOẠT ĐỘNG' :
                       formData.target === 'inactive' ? 'người dùng KHÔNG HOẠT ĐỘNG' :
                       'người dùng CỤ THỂ'}
                    </strong>. Vui lòng kiểm tra kỹ trước khi gửi.
                  </div>
                </div>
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
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg font-semibold text-white shadow-lg transition-all"
                >
                  📨 Gửi ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

