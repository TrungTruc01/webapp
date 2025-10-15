import { NavLink } from 'react-router-dom'

const MENU: { label: string; path: string; icon: string }[] = [
  { label: 'Dashboard', path: '/admin', icon: '📊' },
  { label: 'Users', path: '/admin/users', icon: '👥' },
  { label: 'Activities', path: '/admin/activities', icon: '🏃' },
  { label: 'Nutrition', path: '/admin/nutrition', icon: '🍎' },
  { label: 'Meditation', path: '/admin/meditation', icon: '🧘' },
  { label: 'Reports', path: '/admin/reports', icon: '📈' },
  { label: 'Settings', path: '/admin/settings', icon: '⚙️' },
]

export function SidebarAdmin() {
  return (
    <aside className="hidden lg:block w-64 shrink-0">
      <div className="sticky top-4 tz-card p-4">
        <div className="text-xl font-extrabold bg-gradient-to-r from-[#ff6a00] to-[#1e3a8a] bg-clip-text text-transparent">T‑Zone Admin</div>
        <nav className="mt-3">
          <ul className="space-y-1 text-sm">
            {MENU.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-md hover:bg-white/5 transition ${isActive ? 'bg-white/5 text-white' : 'text-white/80'}`
                  }
                  end={item.path === '/admin'}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </aside>
  )
}


