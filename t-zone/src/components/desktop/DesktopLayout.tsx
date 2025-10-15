import { PropsWithChildren } from 'react'
import { Outlet } from 'react-router-dom'
import { InsightsPanel } from './InsightsPanel'
import { Sidebar } from './Sidebar'

export function DesktopLayout({ children }: PropsWithChildren) {
  return (
    <div className="tz-section py-6">
      <div className="flex gap-6">
        <Sidebar />
        <main className="flex-1 min-w-0">
          {children ?? <Outlet />}
        </main>
        <InsightsPanel />
      </div>
    </div>
  )
}


