import { useState, useEffect, useCallback } from 'react'
import { getFirebase } from '../../../lib/firebase'
import { collection, getDocs, doc, deleteDoc, setDoc } from 'firebase/firestore'
import { useUserData } from '../../../services/userData'

type User = {
  id: string
  collection: 'users' | 'admin'
  username: string
  fullName: string
  email: string
  phone?: string | null
  gender?: 'male' | 'female' | 'other'
  role?: 'user' | 'admin'
  acceptedTerms?: boolean
  createdAt?: string
}

export default function Users() {
  const { uid, loading: authLoading } = useUserData()
  const [users, setUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [formData, setFormData] = useState<Partial<User>>({})

  useEffect(() => {
    // Filter users based on search
    if (searchQuery) {
      const filtered = users.filter(u => 
        u.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.username?.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setFilteredUsers(filtered)
    } else {
      setFilteredUsers(users)
    }
  }, [searchQuery, users])

  const loadUsers = useCallback(async () => {
    if (!uid) return
    
    try {
      setLoading(true)
      
      // Try backend API first (MySQL primary for users)
      try {
        const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
        let response: Response | undefined
        if (API_BASE) {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          response = await fetch(`${API_BASE}/api/admin-dashboard/users`, {
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          })
        }
        if (response && response.ok) {
          const data = await response.json()
          if (Array.isArray(data.users) && data.users.length > 0) {
            setUsers(data.users)
            setFilteredUsers(data.users)
            return
          }
          console.log('Admin users API empty, using Firestore fallback')
        }
      } catch (apiError) {
        console.log('Backend API not available, falling back to Firebase')
      }
      
      // Fallback to Firebase
      const { db } = getFirebase()
      const usersSnap = await getDocs(collection(db, 'users'))
      const adminsSnap = await getDocs(collection(db, 'admin'))
      
      const allUsers: User[] = []
      
      usersSnap.docs.forEach(doc => {
        const data = doc.data() as any
        const createdAtRaw = data.createdAt
        const createdAt = createdAtRaw?.toDate ? createdAtRaw.toDate().toISOString() : (createdAtRaw ? new Date(createdAtRaw).toISOString() : undefined)
        allUsers.push({
          id: doc.id,
          collection: 'users',
          username: data.username || doc.id,
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone,
          gender: data.gender,
          role: data.role || 'user',
          acceptedTerms: data.acceptedTerms,
          createdAt
        })
      })
      
      adminsSnap.docs.forEach(doc => {
        const data = doc.data() as any
        const createdAtRaw = data.createdAt
        const createdAt = createdAtRaw?.toDate ? createdAtRaw.toDate().toISOString() : (createdAtRaw ? new Date(createdAtRaw).toISOString() : undefined)
        allUsers.push({
          id: doc.id,
          collection: 'admin',
          username: data.username || doc.id,
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone,
          gender: data.gender,
          role: 'admin',
          acceptedTerms: data.acceptedTerms,
          createdAt
        })
      })
      
      setUsers(allUsers)
      setFilteredUsers(allUsers)
    } catch (error) {
      console.error('Error loading users:', error)
      alert('Lỗi khi tải danh sách người dùng')
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && uid) {
      loadUsers()
    }
  }, [authLoading, uid, loadUsers])

  function handleEdit(user: User) {
    setEditingUser(user)
    setFormData(user)
    setShowModal(true)
  }

  function handleAdd() {
    setEditingUser(null)
    setFormData({})
    setShowModal(true)
  }

  async function handleSave() {
    try {
      const { db } = getFirebase()
      
      if (!formData.username || !formData.email || !formData.fullName) {
        alert('Vui lòng điền đầy đủ thông tin')
        return
      }

      const targetCollection = (formData.role === 'admin' ? 'admin' : 'users') as 'users' | 'admin'
      let userRef

      if (editingUser) {
        const originalCollection = editingUser.collection
        if (originalCollection !== targetCollection) {
          // Move document between collections when role changes
          await deleteDoc(doc(db, originalCollection, editingUser.id))
          userRef = doc(db, targetCollection, formData.username)
        } else {
          userRef = doc(db, originalCollection, editingUser.id)
        }
      } else {
        userRef = doc(db, targetCollection, formData.username)
      }

      const dataToSave: any = {
        username: formData.username,
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone || null,
        gender: formData.gender || 'other',
        role: formData.role || 'user',
        acceptedTerms: formData.acceptedTerms !== false,
        updatedAt: new Date().toISOString()
      }

      // Add createdAt only for new users
      if (!editingUser) {
        dataToSave.createdAt = new Date().toISOString()
      }

      await setDoc(userRef, dataToSave, { merge: true })

      setShowModal(false)
      loadUsers()
      alert(editingUser ? 'Cập nhật thành công!' : 'Thêm người dùng thành công!')
    } catch (error) {
      console.error('Error saving user:', error)
      alert('Lỗi khi lưu người dùng')
    }
  }

  async function handleDelete(user: User) {
    if (!confirm(`Bạn có chắc muốn xóa ${user.fullName}?`)) return

    try {
      const { db } = getFirebase()
      const userCollection = user.role === 'admin' ? 'admin' : 'users'
      await deleteDoc(doc(db, userCollection, user.username))
      
      loadUsers()
      alert('Xóa thành công!')
    } catch (error) {
      console.error('Error deleting user:', error)
      alert('Lỗi khi xóa người dùng')
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Quản lý người dùng</h2>
          <p className="text-sm text-white/50">Tổng số: {users.length} người dùng</p>
        </div>
        <button
          onClick={handleAdd}
          className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90 font-medium"
        >
          ➕ Thêm người dùng
        </button>
      </div>

      {/* Search & Filter */}
      <div className="tz-card p-4">
        <div className="flex gap-3">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-white/5 rounded-lg px-4 py-2 outline-none placeholder-white/40"
            placeholder="🔍 Tìm kiếm theo tên, email, username..."
          />
          <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15">
            Lọc
          </button>
          <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15">
            📊 Xuất CSV
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="tz-card overflow-hidden">
        {authLoading || loading ? (
          <div className="p-12 text-center text-white/50">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            <p className="mt-2">Đang tải người dùng...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/5">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-white/60">Username</th>
                  <th className="px-4 py-3 text-left font-medium text-white/60">Họ tên</th>
                  <th className="px-4 py-3 text-left font-medium text-white/60">Email</th>
                  <th className="px-4 py-3 text-left font-medium text-white/60">Số điện thoại</th>
                  <th className="px-4 py-3 text-left font-medium text-white/60">Ngày đăng ký</th>
                  <th className="px-4 py-3 text-left font-medium text-white/60">Role</th>
                  <th className="px-4 py-3 text-center font-medium text-white/60">Giới tính</th>
                  <th className="px-4 py-3 text-right font-medium text-white/60">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-white/5 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-blue-800 flex items-center justify-center text-xs font-bold">
                          {user.fullName?.[0] || 'U'}
                        </div>
                        <span className="font-medium">{user.username}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">{user.fullName}</td>
                    <td className="px-4 py-3 text-white/70">{user.email}</td>
                    <td className="px-4 py-3 text-white/70">{user.phone || '-'}</td>
                    <td className="px-4 py-3 text-white/70">
                      {user.createdAt ? (
                        new Date(user.createdAt).toLocaleDateString('vi-VN', { 
                          year: 'numeric', 
                          month: '2-digit', 
                          day: '2-digit' 
                        })
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3">
                      {user.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 text-red-300 text-xs font-semibold">
                          <span className="text-base">👑</span>
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border border-blue-500/30 text-blue-300 text-xs font-semibold">
                          <span className="text-base">👤</span>
                          User
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center justify-center px-2 py-1 rounded-md text-xs ${
                        user.gender === 'male' ? 'bg-blue-500/20 text-blue-300' :
                        user.gender === 'female' ? 'bg-pink-500/20 text-pink-300' :
                        'bg-purple-500/20 text-purple-300'
                      }`}>
                        {user.gender === 'male' ? '♂️ Nam' : user.gender === 'female' ? '♀️ Nữ' : '⚧ Khác'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="p-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 transition"
                          title="Chỉnh sửa"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 transition"
                          title="Xóa"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredUsers.length === 0 && (
              <div className="p-12 text-center text-white/50">
                Không tìm thấy người dùng nào
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Add/Edit */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="tz-card p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">
              {editingUser ? 'Chỉnh sửa người dùng' : 'Thêm người dùng mới'}
            </h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">Username</label>
                  <input
                    value={formData.username || ''}
                    onChange={(e) => setFormData({...formData, username: e.target.value})}
                    disabled={!!editingUser}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none disabled:opacity-50"
                    placeholder="username123"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1">Họ tên</label>
                  <input
                    value={formData.fullName || ''}
                    onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                    placeholder="Nguyễn Văn A"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                  placeholder="user@example.com"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">Số điện thoại</label>
                  <input
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                    placeholder="0912345678"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1">Giới tính</label>
                  <select
                    value={formData.gender || 'other'}
                    onChange={(e) => setFormData({...formData, gender: e.target.value as any})}
                    className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                  >
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                    <option value="other">Khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm mb-1">Vai trò</label>
                <select
                  value={formData.role || 'user'}
                  onChange={(e) => setFormData({...formData, role: e.target.value as any})}
                  className="w-full bg-white/5 rounded-lg px-3 py-2 outline-none"
                >
                  <option value="user">👤 User - Người dùng thường</option>
                  <option value="admin">👑 Admin - Quản trị viên</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleSave}
                className="flex-1 px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-blue-800 hover:opacity-90 font-medium"
              >
                💾 Lưu
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
