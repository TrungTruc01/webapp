import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

export function NutritionChart({ data, colors }: { data: { name: string; value: number }[]; colors: string[] }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={60} outerRadius={86} startAngle={90} endAngle={-270} stroke="none">
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}


