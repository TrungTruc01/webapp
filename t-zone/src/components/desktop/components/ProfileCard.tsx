export function ProfileCard({ name, email, avatarUrl }: { name: string; email?: string; avatarUrl?: string }) {
  return (
    <div className="tz-card p-4 flex items-center gap-4">
      <div className="w-12 h-12 rounded-full bg-white/10 overflow-hidden grid place-items-center text-lg font-semibold">
        {avatarUrl ? <img src={avatarUrl} alt={name} className="w-full h-full object-cover" /> : name?.[0] || 'U'}
      </div>
      <div className="min-w-0">
        <div className="font-bold truncate">{name}</div>
        {email && <div className="text-sm text-white/60 truncate">{email}</div>}
      </div>
    </div>
  )
}


