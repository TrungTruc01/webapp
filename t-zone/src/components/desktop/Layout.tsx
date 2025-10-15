import { PropsWithChildren } from 'react'
import { Sidebar } from './Sidebar'
import { InsightsPanel } from './InsightsPanel'
import { SearchBar } from './components/SearchBar'

export function Layout({ title, children }: PropsWithChildren<{ title?: string }>) {
  return (
    <div className="tz-section py-6">
      <div className="flex gap-6">
        <Sidebar />
        <main className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="text-lg font-semibold">{title}</div>
            <div className="w-80 hidden md:block"><SearchBar /></div>
          </div>
          {children}
        </main>
        <InsightsPanel />
      </div>
    </div>
  )
}


