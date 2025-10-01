import { useMemo, useState } from 'react'
import { Pie, PieChart, Cell, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'

const RING_COLORS = ['#16a34a', 'rgba(255,255,255,0.08)']

function ProgressRing({ percent }: { percent: number }) {
	const data = useMemo(() => [{ value: percent }, { value: 100 - percent }], [percent])
	return (
		<div className="tz-card p-4 flex items-center gap-4">
			<div className="relative w-28 h-28">
				<PieChart width={112} height={112}>
					<Pie data={data} dataKey="value" startAngle={90} endAngle={-270} innerRadius={36} outerRadius={54} stroke="none">
						{data.map((_, i) => (<Cell key={i} fill={RING_COLORS[i]} />))}
					</Pie>
				</PieChart>
				<div className="absolute inset-0 grid place-items-center">
					<div className="text-center">
						<div className="text-2xl font-extrabold text-tz-green">{percent}%</div>
						<div className="text-xs text-white/60">Mục tiêu hôm nay</div>
					</div>
				</div>
			</div>
			<div>
				<div className="text-sm text-white/70">Tiến độ tập luyện</div>
				<div className="text-base">Hoàn thành {percent}% mục tiêu ngày</div>
			</div>
		</div>
	)
}

function MiniCard({ title, value, icon }: { title: string; value: string; icon: string }) {
	return (
		<div className="tz-card p-4">
			<div className="flex items-center justify-between">
				<div>
					<div className="text-xs text-white/60">{title}</div>
					<div className="text-xl font-bold">{value}</div>
				</div>
				<div className="text-2xl">{icon}</div>
			</div>
		</div>
	)
}

function QuickStart() {
	return (
		<div className="tz-card p-4">
			<div className="flex items-center justify-between gap-3">
				<div>
					<div className="text-sm text-white/70">Bắt đầu nhanh</div>
					<button className="mt-2 bg-tz-green hover:bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded-lg">Bắt đầu Hoạt động</button>
				</div>
				<div className="grid grid-cols-4 gap-2 text-center">
					<button className="bg-white/5 hover:bg-white/10 rounded-md px-3 py-2 text-sm">🏃</button>
					<button className="bg-white/5 hover:bg-white/10 rounded-md px-3 py-2 text-sm">🧘</button>
					<button className="bg-white/5 hover:bg-white/10 rounded-md px-3 py-2 text-sm">🏋️</button>
					<button className="bg-white/5 hover:bg-white/10 rounded-md px-3 py-2 text-sm">🍎</button>
				</div>
			</div>
		</div>
	)
}

function NextSchedule() {
	return (
		<div className="tz-card p-4">
			<div className="text-sm text-white/70 mb-1">Lịch tập nhanh</div>
			<div className="text-base">Hôm nay, 18:30 – Chạy nhẹ 3km 🏃</div>
		</div>
	)
}

function AIHint() {
	return (
		<div className="tz-card p-4">
			<div className="text-sm text-white/70 mb-1">Gợi ý cá nhân (AI)</div>
			<div className="text-base">Bạn còn thiếu 1.200 bước để hoàn thành mục tiêu hôm nay 🎯</div>
		</div>
	)
}

function MiniChallenge() {
	return (
		<div className="tz-card p-4">
			<div className="text-sm text-white/70 mb-1">Mini Challenge</div>
			<div className="text-base">Hoàn thành 20 phút thiền liên tục hôm nay 🧘</div>
		</div>
	)
}

function Sidebar() {
	const menu = ['Hoạt động', 'Thiền', 'Tập luyện', 'Chế độ ăn']
	return (
		<aside className="hidden lg:block w-60 shrink-0">
			<div className="sticky top-4 tz-card p-3">
				<div className="text-sm font-semibold mb-2">T-Zone</div>
				<ul className="space-y-1 text-sm">
					{menu.map((m) => (
						<li key={m}>
							<a className="block px-3 py-2 rounded-md hover:bg-white/5" href="#">{m}</a>
						</li>
					))}
				</ul>
			</div>
		</aside>
	)
}

function UtilitiesDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
	const utils = ['🏆 Thử thách', '📊 Báo cáo chi tiết', '📈 Xếp hạng', '⌚ Smartwatch']
	return (
		<div className={`fixed inset-0 z-40 ${open ? '' : 'pointer-events-none'}`}>
			<div className={`absolute inset-0 bg-black/50 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
			<div className={`absolute right-0 top-0 h-full w-80 max-w-full bg-[#11161c] border-l border-white/10 transition-transform ${open ? 'translate-x-0' : 'translate-x-full'}`}>
				<div className="p-4 font-semibold">Tiện ích</div>
				<ul className="px-2 pb-4 space-y-1">
					{utils.map((u) => (
						<li key={u}><a className="block px-3 py-2 rounded-md hover:bg-white/5" href="#">{u}</a></li>
					))}
				</ul>
			</div>
		</div>
	)
}

function MiniTrend({ title, data }: { title: string; data: { name: string; value: number }[] }) {
	return (
		<div className="tz-card p-4">
			<div className="text-sm text-white/70 mb-2">{title}</div>
			<div className="h-28">
				<ResponsiveContainer width="100%" height="100%">
					<LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
						<XAxis dataKey="name" hide />
						<YAxis hide domain={[0, 'dataMax + 10']} />
						<Line type="monotone" dataKey="value" stroke="#16a34a" strokeWidth={2} dot={false} />
					</LineChart>
				</ResponsiveContainer>
			</div>
		</div>
	)
}

export function Dashboard() {
	const [open, setOpen] = useState(false)
	const dataWeek = [
		{ name: 'T2', value: 32 }, { name: 'T3', value: 41 }, { name: 'T4', value: 28 }, { name: 'T5', value: 36 }, { name: 'T6', value: 48 }, { name: 'T7', value: 52 }, { name: 'CN', value: 40 },
	]
	const dataMonth = Array.from({ length: 12 }).map((_, i) => ({ name: String(i + 1), value: Math.round(20 + Math.random() * 40) }))

	return (
		<div className="tz-section py-6">
			<UtilitiesDrawer open={open} onClose={() => setOpen(false)} />
			<div className="flex gap-6">
				<Sidebar />
				<main className="flex-1 grid gap-4">
					<div className="flex items-center justify-between">
						<div className="text-lg font-semibold">Dashboard</div>
						<button onClick={() => setOpen(true)} className="bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-md text-sm">Mở Tiện ích</button>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
						<ProgressRing percent={72} />
						<div className="grid grid-cols-2 gap-4">
							<MiniCard title="Số bước" value="6,980" icon="👣" />
							<MiniCard title="Quãng đường" value="4.6 km" icon="🏃" />
							<MiniCard title="Calo đã đốt" value="354 kcal" icon="🔥" />
							<MiniCard title="Nhịp tim" value="80 bpm" icon="❤️" />
						</div>
						<QuickStart />
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
						<MiniTrend title="Xu hướng tuần" data={dataWeek} />
						<MiniTrend title="Xu hướng tháng" data={dataMonth} />
						<NextSchedule />
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
						<AIHint />
						<MiniChallenge />
					</div>
				</main>
			</div>
		</div>
	)
}
