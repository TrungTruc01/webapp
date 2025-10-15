export function DashboardCard({ title, value, icon, footer }: { title: string; value: string; icon?: string; footer?: string }) {
  return (
    <div className="tz-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-white/60">{title}</div>
          <div className="text-2xl font-bold leading-tight">{value}</div>
          {footer && <div className="text-xs text-white/50 mt-1">{footer}</div>}
        </div>
        {icon && <div className="text-2xl">{icon}</div>}
      </div>
    </div>
  )
}


