export function StatCard({ 
  label, 
  value, 
  hint, 
  icon, 
  trend, 
  trendValue,
  color = 'blue'
}: { 
  label: string; 
  value: string | number; 
  hint?: string;
  icon?: string;
  trend?: 'up' | 'down';
  trendValue?: string;
  color?: 'blue' | 'green' | 'orange' | 'purple' | 'red';
}) {
  const colorClasses = {
    blue: 'from-blue-500/20 to-blue-800/20 border-blue-500/30',
    green: 'from-green-500/20 to-green-800/20 border-green-500/30',
    orange: 'from-orange-500/20 to-orange-800/20 border-orange-500/30',
    purple: 'from-purple-500/20 to-purple-800/20 border-purple-500/30',
    red: 'from-red-500/20 to-red-800/20 border-red-500/30',
  }

  return (
    <div className={`tz-card p-4 bg-gradient-to-br ${colorClasses[color]} border hover:scale-105 transition-transform`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="text-xs text-white/60 uppercase tracking-wide font-medium">{label}</div>
          <div className="text-3xl font-bold mt-2">{value}</div>
          {hint && <div className="text-xs text-white/50 mt-1">{hint}</div>}
        </div>
        {icon && (
          <div className="text-3xl opacity-40">{icon}</div>
        )}
      </div>
      {trend && trendValue && (
        <div className="mt-3 flex items-center gap-1 text-xs">
          <span className={trend === 'up' ? 'text-green-400' : 'text-red-400'}>
            {trend === 'up' ? '↗' : '↘'} {trendValue}
          </span>
          <span className="text-white/50">so với tuần trước</span>
        </div>
      )}
    </div>
  )
}


