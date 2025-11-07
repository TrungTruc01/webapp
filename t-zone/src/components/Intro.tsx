import { useEffect, useRef, useState } from 'react'

type IntroProps = {
  onFinish: () => void
}

export default function Intro({ onFinish }: IntroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [canShow, setCanShow] = useState(false)

  useEffect(() => {
    const seen = typeof window !== 'undefined' ? localStorage.getItem('tz-intro-seen') : '1'
    setCanShow(!seen)
  }, [])

  useEffect(() => {
    if (canShow && videoRef.current) {
      videoRef.current.play().catch(() => {
        // Autoplay might be blocked; user can tap to play or skip
      })
    }
  }, [canShow])

  if (!canShow) return null

  const finish = () => {
    try { localStorage.setItem('tz-intro-seen', '1') } catch {}
    onFinish()
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center">
      <video
        ref={videoRef}
        src="/logo/intro.mp4"
        className="w-full h-full object-contain"
        autoPlay
        muted
        playsInline
        onEnded={finish}
      />
      <button
        onClick={finish}
        className="absolute top-4 right-4 px-3 py-1.5 rounded-md bg-white/10 text-white text-sm hover:bg-white/20"
      >
        Bỏ qua
      </button>
    </div>
  )
}


