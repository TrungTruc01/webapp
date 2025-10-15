import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'

export function LineMini({ data, color = '#16a34a' }: { data: { name: string; value: number }[]; color?: string }) {
  return (
    <div className="h-28">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <XAxis dataKey="name" hide />
          <YAxis hide domain={[0, 'dataMax + 10']} />
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function BarMini({ data, color = '#16a34a' }: { data: { name: string; value: number }[]; color?: string }) {
  return (
    <div className="h-32">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
          <XAxis dataKey="name" hide />
          <YAxis hide domain={[0, 'dataMax + 10']} />
          <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function PieRatio({ data, colors }: { data: { name: string; value: number }[]; colors: string[] }) {
  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={52} outerRadius={78} startAngle={90} endAngle={-270} stroke="none">
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ProgressRing({ percent, color = '#16a34a' }: { percent: number; color?: string }) {
  const data = [
    { value: percent },
    { value: 100 - percent },
  ]
  return (
    <div className="relative w-32 h-32">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" startAngle={90} endAngle={-270} innerRadius={48} outerRadius={64} stroke="none">
            <Cell fill={color} />
            <Cell fill="rgba(255,255,255,0.08)" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <div className="text-2xl font-extrabold" style={{ color }}>{percent}%</div>
          <div className="text-xs text-white/60">Mục tiêu hôm nay</div>
        </div>
      </div>
    </div>
  )
}


