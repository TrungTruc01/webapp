type User = {
  id: string
  avatar?: string
  name: string
  email: string
  age: number
  gender: 'male' | 'female' | 'other'
  goal: string
  status: 'active' | 'inactive'
}

export function UserTable({ users }: { users: User[] }) {
  return (
    <div className="tz-card p-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2">
        <input className="bg-white/5 rounded-lg px-3 py-1.5 outline-none placeholder-white/40 text-sm flex-1" placeholder="Tìm người dùng…" />
        <button className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Lọc</button>
        <button className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Xuất CSV</button>
      </div>
      <div className="divide-y divide-white/5 text-sm">
        <div className="px-4 py-2 grid grid-cols-6 text-white/60">
          <div className="col-span-2">Họ tên</div>
          <div>Email</div>
          <div>Tuổi</div>
          <div>Mục tiêu</div>
          <div>Trạng thái</div>
        </div>
        {users.map((u) => (
          <div key={u.id} className="px-4 py-3 grid grid-cols-6 items-center">
            <div className="col-span-2 flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-white/10 grid place-items-center overflow-hidden">
                {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : u.name[0]}
              </div>
              <div className="truncate">{u.name}</div>
            </div>
            <div className="truncate">{u.email}</div>
            <div>{u.age}</div>
            <div className="truncate">{u.goal}</div>
            <div>
              <span className={`px-2 py-0.5 rounded-full text-xs ${u.status==='active'?'bg-emerald-500/20 text-emerald-300':'bg-white/10 text-white/70'}`}>{u.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}


