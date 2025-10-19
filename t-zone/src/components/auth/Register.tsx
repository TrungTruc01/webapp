import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from './AuthLayout'
import { signUpWithEmail } from '../../services/firebaseAuth'

export function Register() {
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [accept, setAccept] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverErr, setServerErr] = useState<string>('')
  const [serverMsg, setServerMsg] = useState<string>('')
  const [errors, setErrors] = useState<{ fullName?: string; username?: string; email?: string; phone?: string; password?: string; confirm?: string; accept?: string }>({})
  const navigate = useNavigate()

  function validate() {
    const next: typeof errors = {}
    if (!fullName) next.fullName = 'Vui lòng nhập họ tên'
    if (!username) next.username = 'Vui lòng nhập tên người dùng'
    if (username && !/^[a-zA-Z0-9_]{3,30}$/.test(username)) next.username = 'Chỉ chữ, số, _ và 3-30 ký tự'
    if (!email) next.email = 'Vui lòng nhập email'
    // Chính sách mật khẩu: tối thiểu 6 ký tự, có hoa, thường, số, ký tự đặc biệt
    const strongPwd = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{6,}$/
    if (!strongPwd.test(password)) next.password = 'Tối thiểu 6 ký tự, gồm hoa, thường, số và ký tự đặc biệt'
    if (phone && !/^\d{1,10}$/.test(phone)) next.phone = 'Chỉ nhập số, tối đa 10 chữ số'
    if (confirm !== password) next.confirm = 'Mật khẩu xác nhận không khớp'
    if (!accept) next.accept = 'Bạn cần đồng ý Điều khoản & Chính sách'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    setServerErr('')
    setServerMsg('')
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          username,
          email,
          phone,
          password,
          gender: 'other',
          accept
        })
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data && data.errors) {
          // Map field errors từ backend sang UI
          setErrors((prev) => ({ ...prev, 
            fullName: data.errors.full_name || prev.fullName,
            username: data.errors.username || prev.username,
            email: data.errors.email || prev.email,
            phone: data.errors.phone || prev.phone,
            password: data.errors.password || prev.password,
            accept: data.errors.accept || prev.accept,
          }))
        }
        setServerErr((data && (data.message || data.error)) || 'Đăng ký thất bại')
        return
      }

      try {
        await signUpWithEmail({ fullName, email, password, phone, gender: 'other', acceptedTerms: accept, username: data?.username || username })
      } catch (e) {
        // Không chặn luồng nếu Firebase fail; chỉ thông báo nhẹ
        console.warn('Firebase signup failed', e)
      }

      setServerMsg('Đăng ký thành công')
      // Điều hướng nhẹ sau khi hiển thị thông báo
      setTimeout(() => navigate('/setup-goals'), 500)
    } catch (err) {
      setServerErr('Không thể kết nối máy chủ')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Tạo tài khoản T-Zone ✨"
      subtitle="Bắt đầu hành trình tập luyện của riêng bạn."
      bottomText={
        <span>
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-tz-brandOrange hover:underline">Đăng nhập ngay</Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" autoComplete="on">
        <div>
          <label className="block text-sm mb-1">Họ tên</label>
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${errors.fullName ? 'border-red-500' : 'border-white/10'} bg-tz-card/60`}>
            <span className="text-white/60">👤</span>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              type="text"
              autoComplete="name"
              className="bg-transparent outline-none flex-1 text-white placeholder-white/40"
              placeholder="Nguyễn Văn A"
            />
          </div>
          {errors.fullName ? <p className="text-red-500 text-xs mt-1">{errors.fullName}</p> : null}
        </div>

        <div>
          <label className="block text-sm mb-1">Tên người dùng</label>
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${errors.username ? 'border-red-500' : 'border-white/10'} bg-tz-card/60`}>
            <span className="text-white/60">🏷️</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              type="text"
              autoComplete="username"
              className="bg-transparent outline-none flex-1 text-white placeholder-white/40"
              placeholder="user_name"
            />
          </div>
          {errors.username ? <p className="text-red-500 text-xs mt-1">{errors.username}</p> : null}
        </div>

        <div>
          <label className="block text-sm mb-1">Email</label>
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${errors.email ? 'border-red-500' : 'border-white/10'} bg-tz-card/60`}>
            <span className="text-white/60">📧</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              className="bg-transparent outline-none flex-1 text-white placeholder-white/40"
              placeholder="you@gmail.com"
            />
          </div>
          {errors.email ? <p className="text-red-500 text-xs mt-1">{errors.email}</p> : null}
        </div>

        <div>
          <label className="block text-sm mb-1">Số điện thoại</label>
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${errors.phone ? 'border-red-500' : 'border-white/10'} bg-tz-card/60`}>
            <span className="text-white/60">📱</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              autoComplete="tel"
              className="bg-transparent outline-none flex-1 text-white placeholder-white/40"
              placeholder="+84 912 345 678"
            />
          </div>
          {errors.phone ? <p className="text-red-500 text-xs mt-1">{errors.phone}</p> : null}
        </div>

        <div>
          <label className="block text-sm mb-1">Mật khẩu</label>
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${errors.password ? 'border-red-500' : 'border-white/10'} bg-tz-card/60`}>
            <span className="text-white/60">🔒</span>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              className="bg-transparent outline-none flex-1 text-white placeholder-white/40"
              placeholder="••••••••"
            />
            <button type="button" onClick={() => setShowPw((v) => !v)} className="text-white/60 hover:text-white">
              {showPw ? '🙈' : '👁️'}
            </button>
          </div>
          {errors.password ? <p className="text-red-500 text-xs mt-1">{errors.password}</p> : null}
        </div>

        <div>
          <label className="block text-sm mb-1">Xác nhận mật khẩu</label>
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${errors.confirm ? 'border-red-500' : 'border-white/10'} bg-tz-card/60`}>
            <span className="text-white/60">✅</span>
            <input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              className="bg-transparent outline-none flex-1 text-white placeholder-white/40"
              placeholder="••••••••"
            />
          </div>
          {errors.confirm ? <p className="text-red-500 text-xs mt-1">{errors.confirm}</p> : null}
        </div>

        <div className="flex items-start gap-3 text-sm">
          <input id="accept" type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-1 accent-tz-brandOrange" />
          <label htmlFor="accept" className="text-white/80">
            Tôi đồng ý với <a className="text-tz-brandOrange hover:underline" href="#">Điều khoản</a> & <a className="text-tz-brandOrange hover:underline" href="#">Chính sách bảo mật</a>.
          </label>
        </div>
        {errors.accept ? <p className="text-red-500 text-xs -mt-2">{errors.accept}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary"
        >
          {loading ? 'Đang tạo tài khoản…' : 'Đăng ký'}
        </button>

        {serverErr ? <p className="text-red-500 text-sm mt-2">{serverErr}</p> : null}
        {serverMsg ? <p className="text-green-500 text-sm mt-2">{serverMsg}</p> : null}

        {loading ? (
          <div className="flex justify-center mt-2">
            <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        ) : null}

        <div className="flex items-center gap-4 my-4">
          <div className="h-px bg-white/10 flex-1" />
          <span className="text-xs text-white/50">Hoặc đăng ký nhanh với</span>
          <div className="h-px bg-white/10 flex-1" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button type="button" aria-label="Đăng ký với Google" className="tz-card py-2 hover:bg-white/5 flex items-center justify-center">
            {/* Google icon */}
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
              <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.677 31.657 29.223 35 24 35c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.84 1.154 7.957 3.043l5.657-5.657C34.676 5.053 29.582 3 24 3 12.955 3 4 11.955 4 23s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.651-.389-3.917"/>
              <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.464 16.108 18.878 13 24 13c3.059 0 5.84 1.154 7.957 3.043l5.657-5.657C34.676 5.053 29.582 3 24 3C16.318 3 9.656 7.337 6.306 14.691"/>
              <path fill="#4CAF50" d="M24 43c5.166 0 9.861-1.977 13.409-5.204l-6.19-5.238C29.153 34.488 26.715 35 24 35c-5.201 0-9.642-3.317-11.289-7.946l-6.53 5.029C9.495 38.556 16.227 43 24 43"/>
              <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-1.007 2.86-3.102 5.241-5.894 6.558l.001.001l6.19 5.238C33.273 40.16 40 36 40 24c0-1.341-.138-2.651-.389-3.917"/>
            </svg>
          </button>
          <button type="button" aria-label="Đăng ký với Facebook" className="tz-card py-2 hover:bg-white/5 flex items-center justify-center">
            {/* Facebook icon */}
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path fill="#1877F2" d="M24 12.073C24 5.406 18.627 0 12 0S0 5.406 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.356c0-3.018 1.792-4.688 4.533-4.688c1.312 0 2.686.235 2.686.235v2.953h-1.513c-1.49 0-1.954.927-1.954 1.875v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073"/>
              <path fill="#fff" d="M16.671 15.563l.532-3.49h-3.328v-2.25c0-.948.464-1.875 1.954-1.875h1.513V4.994s-1.374-.235-2.686-.235c-2.741 0-4.533 1.67-4.533 4.688v2.718H7.078v3.49h3.047V24a12.09 12.09 0 003.75 0v-8.437h2.796z"/>
            </svg>
          </button>
        </div>
      </form>
    </AuthLayout>
  )
}


