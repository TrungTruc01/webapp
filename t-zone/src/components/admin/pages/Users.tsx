import { useState, useEffect, useCallback } from 'react'
import { getFirebase } from '../../../lib/firebase'
import { collection, getDocs, doc, deleteDoc, setDoc, getDoc } from 'firebase/firestore'
import { useUserData } from '../../../services/userData'
import { slugifyFullname, ensureUniqueUserId } from '../../../utils/userIdUtils'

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
  const env = (import.meta as any)?.env ?? {}
  const API_BASE = env?.VITE_API_BASE || (window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
  const ENABLE_ADMIN_API = String(env?.VITE_ENABLE_ADMIN_API ?? 'false').toLowerCase() === 'true'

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
      
      // Load users directly from Firebase Firestore
      console.log('🔥 Loading users from Firestore...')
      const { db, auth } = getFirebase()
      const currentUser = auth.currentUser
      
      if (!currentUser) {
        console.error('❌ No authenticated user found')
        throw new Error('Bạn cần đăng nhập để xem danh sách người dùng')
      }
      
      console.log('👤 Current user:', { uid: currentUser.uid, email: currentUser.email })
      
      try {
        const usersSnap = await getDocs(collection(db, 'users'))
        console.log('✅ Loaded users collection:', usersSnap.size, 'documents')
        
        const regularUsers: User[] = []
        
        usersSnap.docs.forEach(doc => {
          try {
            const data = doc.data() as any
            const createdAtRaw = data.createdAt
            const createdAt = createdAtRaw?.toDate ? createdAtRaw.toDate().toISOString() : (createdAtRaw ? new Date(createdAtRaw).toISOString() : undefined)
            const roleValue = (data.role || 'user').toString().toLowerCase()
            
            if (roleValue === 'admin') {
              console.log('⚠️ Skipping admin account in users collection:', doc.id)
              return
            }
            
            regularUsers.push({
              id: doc.id,
              collection: 'users',
              username: data.username || doc.id,
              fullName: data.fullName || '',
              email: data.email || '',
              phone: data.phone,
              gender: data.gender,
              role: 'user',
              acceptedTerms: data.acceptedTerms,
              createdAt
            })
          } catch (docErr) {
            console.warn('⚠️ Error processing user document:', doc.id, docErr)
          }
        })
        
        console.log('✅ Total users loaded (excluding admin):', regularUsers.length)
        setUsers(regularUsers)
        setFilteredUsers(regularUsers)
      } catch (firestoreError: any) {
        console.error('❌ Firestore error:', firestoreError)
        const errorCode = firestoreError?.code || 'unknown'
        const errorMessage = firestoreError?.message || 'Lỗi không xác định'
        
        if (errorCode === 'permission-denied') {
          throw new Error('Không có quyền truy cập. Vui lòng kiểm tra Firestore rules hoặc đăng nhập lại.')
        } else if (errorCode === 'unavailable') {
          throw new Error('Firestore không khả dụng. Vui lòng kiểm tra kết nối mạng.')
        } else {
          throw new Error(`Lỗi khi tải dữ liệu: ${errorMessage}`)
        }
      }
    } catch (error: any) {
      console.error('❌ Error loading users:', error)
      const errorMessage = error?.message || 'Lỗi khi tải danh sách người dùng'
      alert(`Lỗi: ${errorMessage}`)
      // Set empty array on error so UI doesn't show loading forever
      setUsers([])
      setFilteredUsers([])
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
      const { db, auth } = getFirebase()
      
      if (!auth.currentUser) {
        alert('Bạn cần đăng nhập để thực hiện thao tác này')
        return
      }
      
      if (!formData.username || !formData.email || !formData.fullName) {
        alert('Vui lòng điền đầy đủ thông tin')
        return
      }

      console.log('💾 Saving user:', formData)
      const targetCollection = (formData.role === 'admin' ? 'admin' : 'users') as 'users' | 'admin'
      let userRef
      let userId: string

      if (editingUser) {
        const originalCollection = editingUser.collection
        // Generate user ID from fullname
        const baseUserId = slugifyFullname(formData.fullName)
        userId = await ensureUniqueUserId(
          baseUserId,
          async (id: string) => {
            const checkRef = doc(db, targetCollection, id)
            const checkSnap = await getDoc(checkRef)
            // If checking the same user being edited, don't consider it as existing
            if (checkSnap.exists() && checkSnap.id === editingUser.id) {
              return false
            }
            return checkSnap.exists()
          }
        )

        if (originalCollection !== targetCollection) {
          // Move document between collections when role changes
          console.log(`🔄 Moving user from ${originalCollection} to ${targetCollection}`)
          await deleteDoc(doc(db, originalCollection, editingUser.id))
          userRef = doc(db, targetCollection, userId)
        } else if (editingUser.id !== userId) {
          // If user ID changed (fullname changed), move to new document
          console.log(`🔄 Moving user to new ID: ${editingUser.id} -> ${userId}`)
          const oldRef = doc(db, originalCollection, editingUser.id)
          const oldSnap = await getDoc(oldRef)
          if (oldSnap.exists()) {
            const oldData = oldSnap.data()
            await setDoc(doc(db, targetCollection, userId), oldData)
            await deleteDoc(oldRef)
          }
          userRef = doc(db, targetCollection, userId)
        } else {
          userRef = doc(db, originalCollection, editingUser.id)
        }
      } else {
        // Generate user ID from fullname for new user
        const baseUserId = slugifyFullname(formData.fullName)
        userId = await ensureUniqueUserId(
          baseUserId,
          async (id: string) => {
            const checkRef = doc(db, targetCollection, id)
            const checkSnap = await getDoc(checkRef)
            return checkSnap.exists()
          }
        )
        userRef = doc(db, targetCollection, userId)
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

      console.log('💾 Saving to:', userRef.path, dataToSave)
      await setDoc(userRef, dataToSave, { merge: true })
      console.log('✅ User saved successfully')

      setShowModal(false)
      await loadUsers()
      alert(editingUser ? 'Cập nhật thành công!' : 'Thêm người dùng thành công!')
    } catch (error: any) {
      console.error('❌ Error saving user:', error)
      const errorCode = error?.code || 'unknown'
      const errorMessage = error?.message || 'Lỗi không xác định'
      
      if (errorCode === 'permission-denied') {
        alert('Không có quyền lưu. Vui lòng kiểm tra Firestore rules.')
      } else {
        alert(`Lỗi khi lưu người dùng: ${errorMessage}`)
      }
    }
  }

  async function handleDelete(user: User) {
    if (!confirm(`Bạn có chắc muốn xóa ${user.fullName}?`)) return

    try {
      const { db, auth } = getFirebase()
      
      if (!auth.currentUser) {
        alert('Bạn cần đăng nhập để thực hiện thao tác này')
        return
      }
      
      let deletedViaApi = false

      if (API_BASE && ENABLE_ADMIN_API) {
        try {
          const token = await auth.currentUser.getIdToken()
          const response = await fetch(`${API_BASE}/api/admin-dashboard/users/${user.id}`, {
            method: 'DELETE',
            mode: 'cors',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify({
              email: user.email || null,
              authUid: undefined
            })
          })

          if (!response.ok) {
            const payload = await response.json().catch(() => null)
            throw new Error(payload?.error || `Status ${response.status}`)
          }

          deletedViaApi = true
          console.log('✅ User deleted via Admin API')
        } catch (apiError) {
          console.warn('⚠️ Admin API delete failed, falling back to Firestore cleanup', apiError)
        }
      }

      if (!deletedViaApi) {
        const userCollection = user.role === 'admin' ? 'admin' : 'users'
        const userRef = doc(db, userCollection, user.id || user.username)
        
        console.log('🗑️ Deleting user:', userRef.path)
        await deleteDoc(userRef)
        console.log('✅ User deleted from Firestore')
      }
      
      await loadUsers()
      alert('Xóa thành công!')
    } catch (error: any) {
      console.error('❌ Error deleting user:', error)
      const errorCode = error?.code || 'unknown'
      const errorMessage = error?.message || 'Lỗi không xác định'
      
      if (errorCode === 'permission-denied') {
        alert('Không có quyền xóa. Vui lòng kiểm tra Firestore rules.')
      } else {
        alert(`Lỗi khi xóa người dùng: ${errorMessage}`)
      }
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Quản lý người dùng</h2>
          <p className="text-sm text-white/50">Tổng số: {filteredUsers.length} người dùng</p>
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
