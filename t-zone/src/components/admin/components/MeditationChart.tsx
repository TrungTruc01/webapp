import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts'

export function MeditationChart({ data, color = '#16a34a' }: { data: { name: string; value: number }[]; color?: string }) {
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


