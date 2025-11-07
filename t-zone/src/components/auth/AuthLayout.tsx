import { Link } from 'react-router-dom'
import { ReactNode } from 'react'

type AuthLayoutProps = {
  title: string
  subtitle?: string
  children: ReactNode
  bottomText?: ReactNode
}

export function AuthLayout({ title, subtitle, children, bottomText }: AuthLayoutProps) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[color:var(--tz-bg,_#0b0f13)]">
      {/* Left illustration panel */}
      <div className="relative hidden lg:block">
        <img
          src="/icon-512.png"
          alt="T-Zone illustration"
          className="absolute inset-0 w-full h-full object-cover opacity-10"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-tz-brandBlue/60 via-transparent to-black/40" />
        <div className="absolute top-6 left-6 flex items-center gap-3">
          <img src="/logo/logo.jpeg" alt="T-Zone" className="h-10 w-10" />
          <span className="text-white font-semibold tracking-wide">T-Zone</span>
        </div>
        <div className="absolute bottom-8 left-8 text-white/80 max-w-md">
          <p className="text-sm">Be consistent. Be powerful. Be T-Zone.</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden flex items-center justify-center gap-3">
            <img src="/logo/logo.jpeg" alt="T-Zone" className="h-10 w-10" />
            <span className="text-white font-semibold tracking-wide">T-Zone</span>
          </div>
          <h1 className="text-2xl font-bold text-white">{title}</h1>
          {subtitle ? (
            <p className="text-white/70 mt-2">{subtitle}</p>
          ) : null}
          <div className="mt-8">{children}</div>
          {bottomText ? (
            <div className="mt-6 text-center text-sm text-white/80">{bottomText}</div>
          ) : null}
          <div className="mt-8 text-center text-xs text-white/50">
            <Link to="/" className="hover:text-white">Quay lại trang chủ</Link>
          </div>
        </div>
      </div>
    </div>
  )
}


