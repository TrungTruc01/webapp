import { useState, useEffect, useCallback } from 'react'
// Firebase removed from Support admin; using backend API + mock fallback
import { toast } from '../../../utils/toast'
import { useUserData } from '../../../services/userData'
import { getFirebase } from '../../../lib/firebase'

type SupportTicket = {
  id: string
  userId: string
  username: string
  userEmail: string
  subject: string
  message: string
  category: 'bug' | 'feature' | 'account' | 'payment' | 'other'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'new' | 'in-progress' | 'waiting' | 'resolved' | 'closed'
  response?: string
  respondedBy?: string
  respondedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const categoryLabels = {
  bug: '🐛 Báo lỗi',
  feature: '✨ Yêu cầu tính năng',
  account: '👤 Tài khoản',
  payment: '💳 Thanh toán',
  other: '📝 Khác'
}

const priorityLabels = {
  low: '🟢 Thấp',
  medium: '🟡 Trung bình',
  high: '🔴 Cao',
  urgent: '🚨 Khẩn cấp'
}

const statusLabels = {
  new: '🆕 Mới',
  'in-progress': '⏳ Đang xử lý',
  waiting: '⏸️ Chờ phản hồi',
  resolved: '✅ Đã giải quyết',
  closed: '🔒 Đã đóng'
}

const priorityColors = {
  low: 'from-green-500/20 to-emerald-500/20',
  medium: 'from-yellow-500/20 to-orange-500/20',
  high: 'from-red-500/20 to-pink-500/20',
  urgent: 'from-purple-500/20 to-red-600/20'
}

export default function Support() {
  const { uid, loading: authLoading } = useUserData()
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterPriority, setFilterPriority] = useState<string>('all')
  const [showModal, setShowModal] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null)
  const [responseText, setResponseText] = useState('')

  const loadTickets = useCallback(async () => {
    if (!uid) return

    try {
      setLoading(true)
      // Try backend API first (MySQL primary)
      try {
        const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
        let response: Response | undefined
        if (API_BASE) {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          response = await fetch(`${API_BASE}/api/admin-dashboard/support-tickets`, {
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          })
        }
        if (response && response.ok) {
          const data = await response.json()
          const rows: SupportTicket[] = (data.tickets || []).map((t: any) => ({
            id: String(t.id || ''),
            userId: String(t.userId || ''),
            username: t.username || 'user',
            userEmail: t.userEmail || '',
            subject: t.subject || '',
            message: t.message || '',
            category: t.category || 'other',
            priority: t.priority || 'medium',
            status: t.status || 'new',
            response: t.response || undefined,
            respondedBy: t.respondedBy || undefined,
            respondedAt: t.respondedAt ? new Date(t.respondedAt) : undefined,
            createdAt: t.createdAt ? new Date(t.createdAt) : new Date(),
            updatedAt: t.updatedAt ? new Date(t.updatedAt) : new Date(),
          }))
          setTickets(rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()))
          return
        }
      } catch (apiError) {
        console.log('Backend not available, using mock')
      }

      // Fallback to mock data instead of Firebase
      const mock: SupportTicket[] = Array.from({ length: 8 }).map((_, i) => ({
        id: `mock-${i}`,
        userId: `user-${i}`,
        username: ['Nguyễn Văn A','Trần Thị B','Lê Văn C','Phạm Thị D'][i%4],
        userEmail: `user${i}@example.com`,
        subject: ['Lỗi đăng nhập','Đề xuất tính năng','Vấn đề thanh toán','Hỗ trợ tài khoản'][i%4],
        message: 'Nội dung chi tiết người dùng gửi hỗ trợ...',
        category: ['account','feature','payment','other'][i%4] as SupportTicket['category'],
        priority: ['low','medium','high','urgent'][i%4] as SupportTicket['priority'],
        status: ['new','in-progress','waiting','resolved'][i%4] as SupportTicket['status'],
        createdAt: new Date(Date.now() - i * 7200_000),
        updatedAt: new Date(),
      }))
      setTickets(mock)
    } catch (error) {
      console.error('Error loading tickets:', error)
      toast.error('Không thể tải dữ liệu hỗ trợ')
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadTickets()
    }
  }, [authLoading, uid, loadTickets])

  const filteredTickets = tickets.filter(t => {
    const matchSearch = t.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       t.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       t.username.toLowerCase().includes(searchTerm.toLowerCase())
    const matchStatus = filterStatus === 'all' || t.status === filterStatus
    const matchPriority = filterPriority === 'all' || t.priority === filterPriority
    return matchSearch && matchStatus && matchPriority
  })

  const handleRespond = (ticket: SupportTicket) => {
    setSelectedTicket(ticket)
    setResponseText(ticket.response || '')
    setShowModal(true)
  }

  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedTicket) return

    try {
      // Use backend API for responding to tickets
      const response = await fetch(`http://localhost:5175/api/admin-dashboard/support-tickets/${selectedTicket.id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          response: responseText,
          respondedBy: 'admin',
          status: 'resolved'
        })
      })
      
      if (!response.ok) throw new Error('Failed to respond to ticket')

      toast.success('✅ Đã gửi phản hồi')
      setShowModal(false)
      setSelectedTicket(null)
      setResponseText('')
      loadTickets()
    } catch (error) {
      console.error('Error responding:', error)
      toast.error('❌ Không thể gửi phản hồi')
    }
  }

  const handleUpdateStatus = async (ticketId: string, newStatus: SupportTicket['status']) => {
    try {
      // Use backend API for updating ticket status
      const response = await fetch(`http://localhost:5175/api/admin-dashboard/support-tickets/${ticketId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      
      if (!response.ok) throw new Error('Failed to update ticket status')
      
      toast.success('✅ Đã cập nhật trạng thái')
      loadTickets()
    } catch (error) {
      console.error('Error updating status:', error)
      toast.error('❌ Không thể cập nhật')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa yêu cầu này?')) return
    
    try {
      // Use backend API for deleting tickets
      const response = await fetch(`http://localhost:5175/api/admin-dashboard/support-tickets/${id}`, {
        method: 'DELETE'
      })
      
      if (!response.ok) throw new Error('Failed to delete ticket')
      
      toast.success('✅ Đã xóa yêu cầu')
      loadTickets()
    } catch (error) {
      console.error('Error deleting ticket:', error)
      toast.error('❌ Không thể xóa')
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          💬 Hỗ trợ Người dùng
        </h1>
        <p className="text-white/60 mt-1">
          Tổng số: <span className="text-orange-400 font-semibold">{tickets.length}</span> yêu cầu
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Mới', count: tickets.filter(t => t.status === 'new').length, icon: '🆕', color: 'blue' },
          { label: 'Đang xử lý', count: tickets.filter(t => t.status === 'in-progress').length, icon: '⏳', color: 'yellow' },
          { label: 'Đã giải quyết', count: tickets.filter(t => t.status === 'resolved').length, icon: '✅', color: 'green' },
          { label: 'Khẩn cấp', count: tickets.filter(t => t.priority === 'urgent').length, icon: '🚨', color: 'red' },
          { label: 'Tỷ lệ giải quyết', count: `${tickets.length > 0 ? Math.round((tickets.filter(t => t.status === 'resolved').length / tickets.length) * 100) : 0}%`, icon: '📊', color: 'purple' },
        ].map((stat, i) => (
          <div key={i} className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm">{stat.label}</p>
                <p className="text-2xl font-bold text-white mt-1">{stat.count}</p>
              </div>
              <span className="text-4xl opacity-50">{stat.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <input
          type="text"
          placeholder="🔍 Tìm kiếm yêu cầu..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
        >
          <option value="all">📋 Tất cả trạng thái</option>
          {Object.entries(statusLabels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50"
        >
          <option value="all">🎯 Tất cả mức độ</option>
          {Object.entries(priorityLabels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {/* Tickets List */}
      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">🎉</p>
          <p className="text-white/60">Không có yêu cầu hỗ trợ nào</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTickets.map(ticket => (
            <div
              key={ticket.id}
              className={`bg-gradient-to-br ${priorityColors[ticket.priority]} backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden hover:border-blue-500/30 transition-all`}
            >
              <div className="p-5">
                <div className="flex items-start gap-4">
                  {/* Priority Badge */}
                  <div className="shrink-0 w-14 h-14 rounded-lg bg-white/10 flex flex-col items-center justify-center border border-white/20">
                    <span className="text-2xl">{ticket.priority === 'urgent' ? '🚨' : ticket.priority === 'high' ? '🔴' : ticket.priority === 'medium' ? '🟡' : '🟢'}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-lg text-white">{ticket.subject}</h3>
                          <span className="px-2 py-0.5 bg-white/10 rounded text-xs text-white/70">
                            {categoryLabels[ticket.category]}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            ticket.status === 'new' ? 'bg-blue-500/20 text-blue-300' :
                            ticket.status === 'in-progress' ? 'bg-yellow-500/20 text-yellow-300' :
                            ticket.status === 'resolved' ? 'bg-green-500/20 text-green-300' :
                            'bg-gray-500/20 text-gray-400'
                          }`}>
                            {statusLabels[ticket.status]}
                          </span>
                        </div>
                        <p className="text-white/80 text-sm mb-2">{ticket.message}</p>
                        <div className="flex items-center gap-3 text-sm text-white/60">
                          <span>👤 {ticket.username}</span>
                          <span>📧 {ticket.userEmail}</span>
                          <span>📅 {ticket.createdAt.toLocaleString('vi-VN')}</span>
                        </div>
                      </div>
                    </div>

                    {/* Response */}
                    {ticket.response && (
                      <div className="bg-white/10 rounded-lg p-3 border border-white/20">
                        <div className="text-xs text-white/50 mb-1">💬 Phản hồi:</div>
                        <p className="text-white/90 text-sm">{ticket.response}</p>
                        {ticket.respondedAt && (
                          <div className="text-xs text-white/50 mt-2">
                            Phản hồi bởi {ticket.respondedBy} - {ticket.respondedAt.toLocaleString('vi-VN')}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 pt-2 flex-wrap">
                      <button
                        onClick={() => handleRespond(ticket)}
                        className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-lg transition-colors text-sm"
                      >
                        💬 Phản hồi
                      </button>
                      {ticket.status !== 'in-progress' && (
                        <button
                          onClick={() => handleUpdateStatus(ticket.id, 'in-progress')}
                          className="px-3 py-1.5 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 rounded-lg transition-colors text-sm"
                        >
                          ⏳ Đang xử lý
                        </button>
                      )}
                      {ticket.status !== 'resolved' && (
                        <button
                          onClick={() => handleUpdateStatus(ticket.id, 'resolved')}
                          className="px-3 py-1.5 bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-colors text-sm"
                        >
                          ✅ Đã giải quyết
                        </button>
                      )}
                      {ticket.status !== 'closed' && (
                        <button
                          onClick={() => handleUpdateStatus(ticket.id, 'closed')}
                          className="px-3 py-1.5 bg-gray-500/20 hover:bg-gray-500/30 text-gray-300 rounded-lg transition-colors text-sm"
                        >
                          🔒 Đóng
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(ticket.id)}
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

      {/* Response Modal */}
      {showModal && selectedTicket && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 border-b border-white/10 p-6">
              <h2 className="text-2xl font-bold text-white">💬 Phản hồi yêu cầu</h2>
              <p className="text-white/60 text-sm mt-1">{selectedTicket.subject}</p>
            </div>

            <form onSubmit={handleSubmitResponse} className="p-6 space-y-4">
              {/* Original Message */}
              <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                <div className="text-xs text-white/50 mb-2">📝 Yêu cầu gốc:</div>
                <p className="text-white/80">{selectedTicket.message}</p>
                <div className="flex items-center gap-3 text-xs text-white/50 mt-2">
                  <span>👤 {selectedTicket.username}</span>
                  <span>📧 {selectedTicket.userEmail}</span>
                </div>
              </div>

              {/* Response Text */}
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">Phản hồi của bạn *</label>
                <textarea
                  required
                  rows={6}
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500/50 resize-none"
                  placeholder="Nhập phản hồi cho người dùng..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setSelectedTicket(null); setResponseText('') }}
                  className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold text-white transition-colors"
                >
                  ❌ Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 rounded-lg font-semibold text-white shadow-lg transition-all"
                >
                  📨 Gửi phản hồi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

