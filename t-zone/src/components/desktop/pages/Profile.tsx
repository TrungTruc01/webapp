import { ProfileCard } from '../components/ProfileCard'
import { useUserData } from '../../../services/userData.tsx'
import { getFirebase } from '../../../lib/firebase'
import { signOut } from 'firebase/auth'

const history = [
  { label: 'Tổng buổi tập', value: 128 },
  { label: 'Huy hiệu đạt được', value: 12 },
  { label: 'Quãng đường tích lũy', value: '356 km' },
]

export default function Profile() {
  const { data, uid } = useUserData()
  const fullName = data?.fullName || 'T-Zone User'
  const email = data?.email || 'user@example.com'
  const role = (data as any)?.role || 'user'

  async function onLogout() {
    const { auth } = getFirebase()
    await signOut(auth)
    window.location.replace('/login')
  }

  return (
    <div className="space-y-4">
      <ProfileCard name={fullName} email={email} />

      <div className="tz-card p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-sm text-white/70 mb-2">Thông tin cơ bản</div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>Họ tên: <span className="text-white/80">{fullName}</span></div>
            <div>Email: <span className="text-white/80">{email}</span></div>
            <div>Giới tính: <span className="text-white/80">{data?.gender || 'other'}</span></div>
            <div>Quyền: <span className="text-white/80">{role}</span></div>
            <div>Mục tiêu: <span className="text-white/80">Tăng sức bền</span></div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Chỉnh sửa hồ sơ</button>
            <button onClick={onLogout} className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Đăng xuất</button>
          </div>
        </div>
        <div>
          <div className="text-sm text-white/70 mb-2">Lịch sử hoạt động</div>
          <div className="grid grid-cols-3 gap-2">
            {history.map((h) => (
              <div key={h.label} className="tz-card p-3 text-center">
                <div className="text-2xl font-bold">{h.value}</div>
                <div className="text-xs text-white/60">{h.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}


