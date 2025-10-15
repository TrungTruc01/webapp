export function NotificationPanel({ items }: { items: string[] }) {
  return (
    <div className="tz-card p-4">
      <div className="text-sm text-white/70 mb-1">Thông báo hệ thống</div>
      <ul className="text-sm space-y-1">
        {items.map((t, i) => (
          <li className="text-white/80" key={i}>• {t}</li>
        ))}
      </ul>
    </div>
  )
}


