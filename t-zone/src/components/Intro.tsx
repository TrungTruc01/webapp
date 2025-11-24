import { useEffect, useState } from 'react'

type IntroProps = {
  onFinish: () => void
}

export default function Intro({ onFinish }: IntroProps) {
  const [canShow, setCanShow] = useState(false)

  useEffect(() => {
    const seen = typeof window !== 'undefined' ? localStorage.getItem('tz-intro-seen') : '1'
    setCanShow(!seen)
  }, [])

  // Auto-finish after 2 seconds - always define hook, but only run if canShow
  useEffect(() => {
    if (!canShow) return
    
    const timer = setTimeout(() => {
      try { localStorage.setItem('tz-intro-seen', '1') } catch {}
      onFinish()
    }, 2000)
    return () => clearTimeout(timer)
  }, [canShow, onFinish])

  if (!canShow) return null

  const finish = () => {
    try { localStorage.setItem('tz-intro-seen', '1') } catch {}
    onFinish()
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center">
      <div className="flex flex-col items-center justify-center">
        <img
          src="/logo/logo.jpeg"
          alt="T-Zone"
          className="w-32 h-32 object-contain animate-pulse"
        />
      </div>
      <button
        onClick={finish}
        className="absolute top-4 right-4 px-3 py-1.5 rounded-md bg-white/10 text-white text-sm hover:bg-white/20"
      >
        Bỏ qua
      </button>
    </div>
  )
}


