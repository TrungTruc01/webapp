import { Outlet } from 'react-router-dom'
import { SidebarAdmin } from './SidebarAdmin'
import { TopBar } from './TopBar'

export function LayoutAdmin({ title }: { title?: string }) {
  return (
    <div className="tz-section py-6">
      <div className="flex gap-6">
        <SidebarAdmin />
        <main className="flex-1 min-w-0">
          <TopBar title={title} />
          <div className="mt-4"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}


