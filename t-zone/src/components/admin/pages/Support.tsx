import { useState, useEffect, useCallback } from 'react'
import { toast } from '../../../utils/toast'
import { useUserData } from '../../../services/userData'
import { getFirebase } from '../../../lib/firebase'
import { collection, getDocs, updateDoc, deleteDoc, doc, serverTimestamp, query, where } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { createNotification } from '../../../services/notificationService'

type SupportTicket = {
  id: string
  docId?: string
  source?: 'api' | 'firestore' | 'mock'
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

const env = (import.meta as any)?.env ?? {}
const resolveDefaultApiBase = () => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:5175'
    }
    return ''
  }
  return ''
}
const API_BASE = env?.VITE_API_BASE || resolveDefaultApiBase()
const ENABLE_ADMIN_API = String(env?.VITE_ENABLE_ADMIN_API ?? 'false').toLowerCase() === 'true'

// Helper to check if API is available
const isApiAvailable = async (): Promise<boolean> => {
  if (!API_BASE || !ENABLE_ADMIN_API) return false
  try {
    const { auth } = getFirebase()
    const token = await auth.currentUser?.getIdToken()
    // Use existing endpoint to check API availability
    const response = await fetch(`${API_BASE}/api/admin-dashboard/overview`, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      mode: 'cors',
      signal: AbortSignal.timeout(3000) // 3 second timeout
    })
    // 200, 401 = API is available (401 means auth issue, but API works)
    // 500, 502, 503, 504 = Server error, API might be down or having issues
    // Other errors = Network/connection issues
    if (response.ok || response.status === 401) {
      return true
    }
    if (response.status >= 500) {
      console.warn(`[Support] API returned ${response.status}, server may be having issues`)
      return false
    }
    return false
  } catch (error) {
    console.warn('[Support] API health check failed:', error)
    return false
  }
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
        let response: Response | undefined
        if (API_BASE && ENABLE_ADMIN_API) {
          const apiAvailable = await isApiAvailable()
          if (apiAvailable) {
            const { auth } = getFirebase()
            const token = await auth.currentUser?.getIdToken()
            response = await fetch(`${API_BASE}/api/admin-dashboard/support-tickets`, {
              mode: 'cors',
              headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            })
            if (!response.ok) {
              console.warn('[Support] API returned error:', response.status, response.statusText)
              response = undefined // Fall through to Firestore
            }
          } else {
            console.info('[Support] API not available, using Firestore fallback')
          }
        } else if (!ENABLE_ADMIN_API) {
          console.info('[Support] Admin API disabled; using Firestore')
        }
        if (response && response.ok) {
          const data = await response.json()
          const apiTickets = data.tickets || []
          console.log('[Support] Backend API returned', apiTickets.length, 'tickets')

          if (Array.isArray(apiTickets) && apiTickets.length > 0) {
            const rows: SupportTicket[] = apiTickets.map((t: any) => ({
              id: `api:${t.id ?? crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`,
              docId: String(t.id || ''),
              source: 'api',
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
            setLoading(false)
            return
          }
          console.log('[Support] API empty, falling back to Firestore')
        }
      } catch (apiError) {
        console.log('[Support] Backend API not available, falling back to Firestore', apiError)
      }

      // Fallback to Firebase support_tickets collection
      const { auth } = getFirebase()
      if (!auth.currentUser || auth.currentUser.isAnonymous) {
        console.log('[Support] No authenticated admin user, returning empty tickets list')
        setTickets([])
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

      const collectionNames = ['support_tickets', 'support', 'tickets', 'user_support', 'help_tickets']
      const allDocs: Array<{ id: string; data: any }> = []

      for (const collName of collectionNames) {
        try {
          const snap = await getDocs(collection(db, collName))
          snap.docs.forEach(docSnap => {
            allDocs.push({ id: docSnap.id, data: docSnap.data() })
          })
          if (snap.size > 0) {
            console.log(`[Support] Found ${snap.size} documents in '${collName}'`)
          }
        } catch (err: any) {
          if (err?.code !== 'permission-denied') {
            console.warn(`[Support] Could not read collection '${collName}':`, err?.message || err)
          }
        }
      }

      if (allDocs.length === 0) {
        console.log('[Support] No tickets found in Firestore collections')
        setTickets([])
        setLoading(false)
        return
      }

      const firestoreTickets: SupportTicket[] = allDocs
        .map(({ id, data }) => {
          try {
            const ticket: SupportTicket = {
              id: `firestore:${id}`,
              docId: id,
              source: 'firestore' as const,
              userId: String(data.userId ?? data.uid ?? data.user_id ?? ''),
              username: String(data.username || data.userName || data.name || 'user'),
              userEmail: String(data.userEmail || data.email || data.user_email || ''),
              subject: String(data.subject || data.title || data.topic || 'Yêu cầu hỗ trợ'),
              message: String(data.message || data.content || data.body || data.text || ''),
              category: (data.category || data.type || 'other') as SupportTicket['category'],
              priority: (data.priority || data.level || 'medium') as SupportTicket['priority'],
              status: (data.status || data.state || 'new') as SupportTicket['status'],
              response: data.response ? String(data.response) : undefined,
              respondedBy: data.respondedBy ? String(data.respondedBy) : (data.responder ? String(data.responder) : undefined),
              respondedAt: data.respondedAt ? toDate(data.respondedAt) : undefined,
              createdAt: toDate(data.createdAt || data.created_at || data.timestamp || data.dateCreated),
              updatedAt: toDate(data.updatedAt || data.updated_at || data.modifiedAt || data.createdAt || new Date()),
            }
            return ticket
          } catch (err) {
            console.warn(`[Support] Failed to normalize ticket ${id}:`, err)
            return null
          }
        })
        .filter((t): t is SupportTicket => t !== null && t.docId !== undefined)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

      console.log('[Support] Loaded', firestoreTickets.length, 'tickets from Firestore')
      setTickets(firestoreTickets)
    } catch (error) {
      console.error('[Support] Error loading tickets:', error)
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

  const findUserIdByEmail = useCallback(async (email?: string | null) => {
    if (!email) return null
    try {
      const normalizedEmail = email.trim().toLowerCase()
      if (!normalizedEmail) return null
      const { db } = getFirebase()
      const usersRef = collection(db, 'users')
      const emailQuery = query(usersRef, where('email', '==', normalizedEmail))
      const snapshot = await getDocs(emailQuery)
      if (!snapshot.empty) {
        const docSnap = snapshot.docs[0]
        const data = docSnap.data() as { uid?: string }
        return data?.uid || docSnap.id
      }
    } catch (error) {
      console.warn('[Support] Could not resolve user by email:', error)
    }
    return null
  }, [])

  const notifyUserResponse = useCallback(async (ticket: SupportTicket, responseBody: string) => {
    try {
      const userId = ticket.userId || await findUserIdByEmail(ticket.userEmail)
      if (!userId) {
        console.warn('[Support] Missing userId for notification')
        return
      }

      await createNotification({
        userId,
        type: 'system',
        title: 'Phản hồi hỗ trợ',
        body: `Yêu cầu "${ticket.subject}" đã được phản hồi. Nội dung: ${responseBody}`,
        priority: 'normal',
        read: false,
        data: {
          ticketId: ticket.docId || ticket.id,
          subject: ticket.subject,
          route: '/support'
        }
      })
    } catch (error) {
      console.warn('[Support] Unable to send notification:', error)
    }
  }, [findUserIdByEmail])

  const handleRespond = (ticket: SupportTicket) => {
    setSelectedTicket(ticket)
    setResponseText(ticket.response || '')
    setShowModal(true)
  }

  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedTicket) return

    try {
      let respondedViaApi = false

      if (API_BASE && ENABLE_ADMIN_API && selectedTicket.source === 'api') {
        const apiAvailable = await isApiAvailable()
        if (apiAvailable) {
          try {
            const { auth } = getFirebase()
            const token = await auth.currentUser?.getIdToken()
            const response = await fetch(`${API_BASE}/api/admin-dashboard/support-tickets/${selectedTicket.docId || selectedTicket.id}/respond`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              mode: 'cors',
              body: JSON.stringify({
                response: responseText,
                respondedBy: 'admin',
                status: 'resolved'
              })
            })
            if (response.ok) {
              respondedViaApi = true
              console.log('[Support] Response sent via backend API')
            } else {
              console.warn('[Support] API returned error:', response.status, response.statusText)
            }
          } catch (apiError) {
            console.warn('[Support] API respond failed, falling back to Firestore', apiError)
          }
        } else {
          console.info('[Support] API not available, using Firestore fallback')
        }
      }

      if (!respondedViaApi) {
        if (!selectedTicket.docId) {
          throw new Error('Không thể xác định yêu cầu hỗ trợ để cập nhật')
        }
        const { auth } = getFirebase()
        if (!auth.currentUser || auth.currentUser.isAnonymous) {
          throw new Error('Bạn cần đăng nhập admin để phản hồi')
        }
        await updateDoc(doc(db, 'support_tickets', selectedTicket.docId), {
          response: responseText,
          respondedBy: auth.currentUser.email || auth.currentUser.uid || 'admin',
          respondedAt: serverTimestamp(),
          status: 'resolved',
          updatedAt: serverTimestamp()
        })
      }

      await notifyUserResponse(selectedTicket, responseText)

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

  const handleUpdateStatus = async (ticket: SupportTicket, newStatus: SupportTicket['status']) => {
    try {
      let updatedViaApi = false

      if (API_BASE && ENABLE_ADMIN_API && ticket.source === 'api') {
        const apiAvailable = await isApiAvailable()
        if (apiAvailable) {
          try {
            const { auth } = getFirebase()
            const token = await auth.currentUser?.getIdToken()
            const response = await fetch(`${API_BASE}/api/admin-dashboard/support-tickets/${ticket.docId || ticket.id}/status`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              mode: 'cors',
              body: JSON.stringify({ status: newStatus })
            })
            if (response.ok) {
              updatedViaApi = true
              console.log('[Support] Status updated via backend API')
            } else {
              console.warn('[Support] API returned error:', response.status, response.statusText)
            }
          } catch (apiError) {
            console.warn('[Support] API update ticket status failed, falling back to Firestore', apiError)
          }
        } else {
          console.info('[Support] API not available, using Firestore fallback')
        }
      }

      if (!updatedViaApi) {
        if (!ticket.docId) {
          throw new Error('Không thể xác định yêu cầu hỗ trợ để cập nhật')
        }
        await updateDoc(doc(db, 'support_tickets', ticket.docId), {
          status: newStatus,
          updatedAt: serverTimestamp()
        })
      }
      
      toast.success('✅ Đã cập nhật trạng thái')
      loadTickets()
    } catch (error) {
      console.error('Error updating status:', error)
      toast.error('❌ Không thể cập nhật')
    }
  }

  const handleDelete = async (ticket: SupportTicket) => {
    if (!confirm('Bạn có chắc muốn xóa yêu cầu này?')) return
    
    try {
      let deletedViaApi = false

      if (API_BASE && ENABLE_ADMIN_API && ticket.source === 'api') {
        const apiAvailable = await isApiAvailable()
        if (apiAvailable) {
          try {
            const { auth } = getFirebase()
            const token = await auth.currentUser?.getIdToken()
            const response = await fetch(`${API_BASE}/api/admin-dashboard/support-tickets/${ticket.docId || ticket.id}`, {
              method: 'DELETE',
              headers: token ? { Authorization: `Bearer ${token}` } : undefined,
              mode: 'cors'
            })
            if (response.ok) {
              deletedViaApi = true
              console.log('[Support] Ticket deleted via backend API')
            } else {
              console.warn('[Support] API returned error:', response.status, response.statusText)
            }
          } catch (apiError) {
            console.warn('[Support] API delete ticket failed, falling back to Firestore', apiError)
          }
        } else {
          console.info('[Support] API not available, using Firestore fallback')
        }
      }

      if (!deletedViaApi) {
        if (!ticket.docId) {
          throw new Error('Không thể xác định yêu cầu hỗ trợ để xóa')
        }
        await deleteDoc(doc(db, 'support_tickets', ticket.docId))
      }
      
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
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <p className="text-white/60 text-sm whitespace-nowrap">{stat.label}</p>
                <span className="text-2xl opacity-60">{stat.icon}</span>
              </div>
              <p className="text-2xl font-bold text-white">{stat.count}</p>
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
                        onClick={() => handleUpdateStatus(ticket, 'in-progress')}
                          className="px-3 py-1.5 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 rounded-lg transition-colors text-sm"
                        >
                          ⏳ Đang xử lý
                        </button>
                      )}
                      {ticket.status !== 'resolved' && (
                        <button
                        onClick={() => handleUpdateStatus(ticket, 'resolved')}
                          className="px-3 py-1.5 bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-colors text-sm"
                        >
                          ✅ Đã giải quyết
                        </button>
                      )}
                      {ticket.status !== 'closed' && (
                        <button
                        onClick={() => handleUpdateStatus(ticket, 'closed')}
                          className="px-3 py-1.5 bg-gray-500/20 hover:bg-gray-500/30 text-gray-300 rounded-lg transition-colors text-sm"
                        >
                          🔒 Đóng
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(ticket)}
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

