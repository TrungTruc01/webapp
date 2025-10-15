import { ResponsiveContainer, XAxis, YAxis, BarChart, Bar, AreaChart, Area } from 'recharts'

export function LineArea({ data, color = '#16a34a' }: { data: { name: string; value: number }[]; color?: string }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} />
          <YAxis stroke="rgba(255,255,255,0.3)" tickLine={false} axisLine={false} />
          <defs>
            <linearGradient id="a" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill="url(#a)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function BarStack({ data, color = '#FF6B35' }: { data: { name: string; value: number }[]; color?: string }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} />
          <YAxis stroke="rgba(255,255,255,0.3)" tickLine={false} axisLine={false} />
          <Bar dataKey="value" fill={color} radius={[8,8,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}


