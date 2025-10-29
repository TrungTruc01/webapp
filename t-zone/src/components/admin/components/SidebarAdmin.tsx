import { NavLink } from 'react-router-dom'

const MENU_SECTIONS = [
  {
    title: 'Tổng quan',
    items: [
      { label: 'Trang chủ', path: '/admin', icon: '🏠' },
      { label: 'Thống kê', path: '/admin/reports', icon: '📊' },
    ]
  },
  {
    title: 'Quản lý Nội dung',
    items: [
      { label: 'Người dùng', path: '/admin/users', icon: '👥' },
      { label: 'Bài tập', path: '/admin/exercises', icon: '🏋️' },
      { label: 'Khám phá', path: '/admin/explore', icon: '⚡' },
      { label: 'Hoạt động', path: '/admin/activities', icon: '🏃' },
      { label: 'Dinh dưỡng', path: '/admin/nutrition', icon: '🥗' },
      { label: 'Thiền', path: '/admin/meditation', icon: '🧘' },
      { label: 'Thư viện Media', path: '/admin/media', icon: '🎬' },
    ]
  },
  {
    title: 'Tương tác',
    items: [
      { label: 'Thử thách', path: '/admin/challenges', icon: '🎯' },
      { label: 'Thành tích', path: '/admin/achievements', icon: '🏅' },
      { label: 'Xếp hạng', path: '/admin/ranking', icon: '🏆' },
    ]
  },
  {
    title: 'Hỗ trợ',
    items: [
      { label: 'Hướng dẫn', path: '/admin/guide', icon: '🧭' },
      { label: 'Thông báo', path: '/admin/notifications', icon: '🔔' },
      { label: 'Hỗ trợ', path: '/admin/support', icon: '💬' },
    ]
  },
  {
    title: 'Hệ thống',
    items: [
      { label: 'Cài đặt', path: '/admin/settings', icon: '⚙️' },
    ]
  }
]

export function SidebarAdmin() {
  return (
    <aside className="hidden lg:block w-64 shrink-0">
      <div className="sticky top-4 space-y-3">
        {/* Logo */}
        <div className="tz-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-blue-800 flex items-center justify-center text-xl font-bold">
              T
            </div>
            <div>
              <div className="text-lg font-extrabold bg-gradient-to-r from-[#ff6a00] to-[#1e3a8a] bg-clip-text text-transparent">
                T-Zone
              </div>
              <div className="text-xs text-white/50">Admin Panel</div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="tz-card p-3">
          <nav className="space-y-4">
            {MENU_SECTIONS.map((section) => (
              <div key={section.title}>
                <div className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 px-3">
                  {section.title}
                </div>
                <ul className="space-y-1">
                  {section.items.map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition group ${
                            isActive ? 'bg-gradient-to-r from-orange-500/20 to-blue-800/20 text-white border-l-2 border-orange-500' : 'text-white/70'
                          }`
                        }
                        end={item.path === '/admin'}
                      >
                        <span className="text-lg group-hover:scale-110 transition">{item.icon}</span>
                        <span className="text-sm font-medium">{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Quick Stats */}
        <div className="tz-card p-3">
          <div className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">
            Hôm nay
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-white/60">Người dùng mới</span>
              <span className="font-semibold text-green-400">+24</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-white/60">Hoạt động</span>
              <span className="font-semibold text-blue-400">1,234</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-white/60">Đang online</span>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                <span className="font-semibold">156</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}


