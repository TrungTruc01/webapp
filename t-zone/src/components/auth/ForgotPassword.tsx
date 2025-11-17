import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sendPasswordResetEmail } from 'firebase/auth'
import { getFirebase } from '../../lib/firebase'
import { AuthLayout } from './AuthLayout'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [success, setSuccess] = useState<string>('')

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email) {
      setError('Vui lòng nhập email')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Email không hợp lệ')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')
    
    try {
      const { auth } = getFirebase()
      await sendPasswordResetEmail(auth, email)
      setSuccess('Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư của bạn.')
      setEmail('')
    } catch (err: any) {
      const code: string = err?.code || ''
      let msg = 'Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại.'
      if (code === 'auth/user-not-found') msg = 'Email này chưa được đăng ký.'
      else if (code === 'auth/invalid-email') msg = 'Email không hợp lệ.'
      else if (code === 'auth/too-many-requests') msg = 'Quá nhiều yêu cầu. Vui lòng thử lại sau.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Quên mật khẩu? 🔑"
      subtitle="Nhập email của bạn để nhận liên kết đặt lại mật khẩu."
      bottomText={
        <span>
          Nhớ lại mật khẩu?{' '}
          <Link to="/login" className="text-tz-brandOrange hover:underline">Đăng nhập ngay</Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm mb-1">Email</label>
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${error ? 'border-red-500' : 'border-white/10'} bg-tz-card/60`}>
            <span className="text-white/60">📧</span>
            <input
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError('')
              }}
              type="email"
              autoComplete="email"
              className="bg-transparent outline-none flex-1 text-white placeholder-white/40"
              placeholder="you@example.com"
            />
          </div>
          {error ? <p className="text-red-500 text-xs mt-1">{error}</p> : null}
          {success ? <p className="text-green-500 text-xs mt-1">{success}</p> : null}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary"
        >
          {loading ? 'Đang gửi...' : 'Gửi email đặt lại mật khẩu'}
        </button>

        {loading ? (
          <div className="flex justify-center mt-2">
            <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        ) : null}

        <div className="text-center text-sm text-white/60 mt-4">
          <p>Bạn sẽ nhận được email với hướng dẫn đặt lại mật khẩu trong vài phút.</p>
        </div>
      </form>
    </AuthLayout>
  )
}
