import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from './AuthLayout'
import { getFirebase } from '../../lib/firebase'
import { sendPasswordResetEmail, signInWithPhoneNumber } from 'firebase/auth'
import { getRecaptchaVerifier, resetRecaptcha } from '../../services/recaptcha'
import { normalizePhoneVN } from '../../services/phone'
import { collection, getDocs, limit, query, where } from 'firebase/firestore'

export function ForgotPassword() {
  const [identifier, setIdentifier] = useState('') // email or phone
  const [step, setStep] = useState<'choose' | 'sms_code' | 'set_new'>('choose')
  const [serverErr, setServerErr] = useState('')
  const [smsCode, setSmsCode] = useState('')
  const [verificationId, setVerificationId] = useState<import('firebase/auth').ConfirmationResult | null>(null)
  const [emailForReset, setEmailForReset] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    // container đảm bảo trong recaptcha service
    return () => { resetRecaptcha() }
  }, [])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setServerErr('')
    try {
      const { auth, db } = getFirebase()
      const isEmail = /@/.test(identifier)
      const isPhone = /^\d{6,10}$/.test(identifier)
      if (!isEmail && !isPhone) {
        setServerErr('Nhập email hoặc số điện thoại hợp lệ')
        return
      }

      if (isEmail) {
        await sendPasswordResetEmail(auth, identifier)
        setEmailForReset(identifier)
        alert('Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư!')
        navigate('/login')
        return
      }

      // Phone flow: tìm email tương ứng để sau này đặt lại
      const q = query(collection(db, 'users'), where('phone', '==', identifier), limit(1))
      const snap = await getDocs(q)
      if (snap.empty) {
        setServerErr('Không tìm thấy tài khoản với số điện thoại này')
        return
      }
      const email = String(snap.docs[0].get('email') || '')
      setEmailForReset(email)

      // Gửi mã SMS
      const verifier = await getRecaptchaVerifier(auth)
      const { e164 } = normalizePhoneVN(identifier)
      const confirmation = await signInWithPhoneNumber(auth, e164, verifier)
      setVerificationId(confirmation)
      setStep('sms_code')
    } catch (err: any) {
      setServerErr('Không thể gửi xác thực. Vui lòng thử lại sau.')
    }
  }

  async function onVerifyCode(e: React.FormEvent) {
    e.preventDefault()
    if (!verificationId) return
    try {
      await verificationId.confirm(smsCode)
      setStep('set_new')
    } catch {
      setServerErr('Mã SMS không chính xác')
    }
  }

  return (
    <AuthLayout
      title={step === 'choose' ? 'Quên mật khẩu' : step === 'sms_code' ? 'Nhập mã SMS' : 'Đặt lại mật khẩu'}
      subtitle={step === 'choose' ? 'Nhập email hoặc số điện thoại đã đăng ký.' : ''}
      bottomText={<span>Nhớ mật khẩu? <Link to="/login" className="text-tz-brandOrange hover:underline">Đăng nhập</Link></span>}
    >
      {step === 'choose' && (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email hoặc Số điện thoại</label>
            <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border border-white/10 bg-tz-card/60`}>
              <input value={identifier} onChange={(e)=>setIdentifier(e.target.value)} type="text" className="bg-transparent outline-none flex-1 text-white placeholder-white/40" placeholder="you@example.com hoặc 0912345678" />
            </div>
          </div>
          {serverErr ? <p className="text-red-500 text-sm">{serverErr}</p> : null}
          <button type="submit" className="btn-primary">Tiếp tục</button>
          <div id="recaptcha-container" />
        </form>
      )}

      {step === 'sms_code' && (
        <form onSubmit={onVerifyCode} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Mã xác thực SMS</label>
            <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border border-white/10 bg-tz-card/60`}>
              <input value={smsCode} onChange={(e)=>setSmsCode(e.target.value)} type="text" className="bg-transparent outline-none flex-1 text-white placeholder-white/40" placeholder="Nhập mã 6 số" />
            </div>
          </div>
          {serverErr ? <p className="text-red-500 text-sm">{serverErr}</p> : null}
          <button type="submit" className="btn-primary">Xác nhận</button>
        </form>
      )}

      {step === 'set_new' && (
        <div className="space-y-2 text-white/80">
          <p>Mã xác thực hợp lệ cho số này. Hãy vào email đã liên kết ({emailForReset}) để đặt lại mật khẩu an toàn.</p>
          <button className="btn-primary" onClick={()=>navigate('/login')}>Quay lại đăng nhập</button>
        </div>
      )}
    </AuthLayout>
  )
}


