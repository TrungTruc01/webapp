import { useState } from 'react'
import { useUserData } from '../../../services/userData'
import { useNavigate } from 'react-router-dom'
import { getFirebase } from '../../../lib/firebase'

export function TopBar({ title, onSearch }: { title?: string; onSearch?: (query: string) => void }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [showUserMenu, setShowUserMenu] = useState(false)
  const { data } = useUserData()
  const navigate = useNavigate()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (onSearch) onSearch(searchQuery)
  }

  const handleLogout = async () => {
    const { auth } = getFirebase()
    await auth.signOut()
    navigate('/login')
  }

  return (
    <div className="tz-card p-3 flex items-center justify-between sticky top-0 z-10">
      <div>
        <div className="text-lg font-semibold">{title || 'Admin Dashboard'}</div>
        <div className="text-xs text-white/50">Quản lý hệ thống T-Zone</div>
      </div>
      
      <div className="flex items-center gap-3">
        {/* Search */}
        <form onSubmit={handleSearch} className="hidden md:block">
          <input 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-white/5 rounded-lg px-3 py-1.5 outline-none placeholder-white/40 text-sm w-64 focus:bg-white/10 transition" 
            placeholder="Tìm kiếm..." 
          />
        </form>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg hover:bg-white/5 transition">
          <span className="text-xl">🔔</span>
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>

        {/* User Menu */}
        <div className="relative">
          <button 
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-white/5 transition"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-blue-800 flex items-center justify-center text-sm font-bold">
              {data?.fullName?.charAt(0) || 'A'}
            </div>
            <div className="hidden lg:block text-left">
              <div className="text-sm font-medium">{data?.fullName || 'Administrator'}</div>
              <div className="text-xs text-white/50">Admin</div>
            </div>
            <span className="text-white/50">▼</span>
          </button>

          {showUserMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)}></div>
              <div className="absolute right-0 mt-2 w-48 tz-card p-2 z-20">
                <button 
                  onClick={() => { navigate('/admin/settings'); setShowUserMenu(false) }}
                  className="w-full text-left px-3 py-2 rounded-md hover:bg-white/5 text-sm"
                >
                  ⚙️ Cài đặt
                </button>
                <button 
                  onClick={() => { navigate('/profile'); setShowUserMenu(false) }}
                  className="w-full text-left px-3 py-2 rounded-md hover:bg-white/5 text-sm"
                >
                  👤 Hồ sơ
                </button>
                <hr className="my-2 border-white/10" />
                <button 
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-md hover:bg-red-500/20 text-sm text-red-400"
                >
                  🚪 Đăng xuất
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}


