import { Box, Stack, Typography } from '@mui/material'
import { ChevronRight } from '@mui/icons-material'
import { useMemo, useRef, useState } from 'react'

type Activity = 'run' | 'walk'

interface RunDashboardProps {
  activity: Activity
  goalKm: number
  distanceKm: number
  elapsedSec: number
  bpm?: number | null
  onTogglePause?: () => void
  isPaused?: boolean
  onStop?: () => void
}

// Simple ring using SVG circles
function ProgressRing({ size, stroke, progress }: { size: number, stroke: number, progress: number }) {
  const radius = useMemo(() => (size - stroke) / 2, [size, stroke])
  const circumference = useMemo(() => 2 * Math.PI * radius, [radius])
  // const offset = useMemo(() => circumference - (progress / 100) * circumference, [progress, circumference])

  const half = circumference / 2
  const capExtra = stroke * 12
  const totalDash = half + capExtra
  const semiOffset = totalDash - (progress / 100) * totalDash
  const startAngle = -225 // center the semi-ring so both ends are equal

  return (
    <Box sx={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size}>
        {/* Background semi-ring */}
        <circle
          stroke="rgba(255,255,255,0.22)"
          fill="transparent"
          strokeWidth={stroke}
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{ transform: `rotate(${startAngle}deg)`, transformOrigin: '50% 50%' }}
          strokeDasharray={`${totalDash} ${circumference}`}
          strokeDashoffset={0}
          strokeLinecap="round"
        />
        {/* Progress semi-ring */}
        <circle
          stroke="#3b82f6"
          fill="transparent"
          strokeLinecap="round"
          strokeWidth={stroke}
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{ transform: `rotate(${startAngle}deg)`, transformOrigin: '50% 50%' }}
          strokeDasharray={`${totalDash} ${circumference}`}
          strokeDashoffset={semiOffset}
        />
      </svg>
    </Box>
  )
}

export function RunDashboard({ activity, goalKm, distanceKm, elapsedSec, onTogglePause, isPaused, onStop }: RunDashboardProps) {
  const CALORIES_PER_KM = 60 // ước tính: 1 km ~ 60 kcal

  const percentage = useMemo(() => {
    if (goalKm <= 0) return 0
    return Math.max(0, Math.min(100, Math.round((distanceKm / goalKm) * 100)))
  }, [goalKm, distanceKm])

  const calories = useMemo(() => {
    if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 0
    return Math.round(distanceKm * CALORIES_PER_KM)
  }, [distanceKm, CALORIES_PER_KM])

  const timeLabel = useMemo(() => {
    const s = Math.max(0, Math.floor(elapsedSec))
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    const hh = String(h).padStart(2, '0')
    const mm = String(m).padStart(2, '0')
    const ss = String(sec).padStart(2, '0')
    return `${hh}:${mm}:${ss}`
  }, [elapsedSec])

  return (
    <Box sx={{ color: '#fff' }}>
      {/* Ring */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', pt: 1, pb: 1, mt: 0 }}>
        <Box sx={{ position: 'relative' }}>
          <ProgressRing size={160} stroke={10} progress={percentage} />
          <Stack alignItems="center" justifyContent="center" sx={{ position: 'absolute', inset: 0 }}>
            <Typography sx={{ color: '#9CA3AF', fontWeight: 700, mb: 1 }}>{activity === 'run' ? 'CHẠY BỘ' : 'ĐI BỘ'}</Typography>
            <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: 36 }}>{percentage} %</Typography>
            <Typography sx={{ color: '#D1D5DB', mt: 1 }}>của {goalKm.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km</Typography>
          </Stack>
        </Box>
      </Box>

      {/* Time below ring */}
      <Stack alignItems="center" spacing={0.5} sx={{ color: '#fff', mb: 1.5 }}>
        <Typography sx={{ fontSize: 22, fontWeight: 800 }}>{timeLabel}</Typography>
        <Typography sx={{ color: '#D1D5DB', fontSize: 12 }}>Thời gian</Typography>
      </Stack>

      {/* Steps, Km, Calories */}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2, color: '#fff', mb: 1.5 }}>
        <Stack alignItems="center" spacing={0.25}>
          <Typography sx={{ fontSize: 24, fontWeight: 900 }}>-</Typography>
          <Typography sx={{ color: '#D1D5DB', fontSize: 12 }}>Bước</Typography>
        </Stack>
        <Stack alignItems="center" spacing={0.25}>
          <Typography sx={{ fontSize: 24, fontWeight: 900 }}>{distanceKm.toFixed(2)}</Typography>
          <Typography sx={{ color: '#D1D5DB', fontSize: 12 }}>km</Typography>
        </Stack>
        <Stack alignItems="center" spacing={0.25}>
          <Typography sx={{ fontSize: 24, fontWeight: 900 }}>{calories}</Typography>
          <Typography sx={{ color: '#D1D5DB', fontSize: 12 }}>kcal (≈ 60/k m)</Typography>
        </Stack>
      </Box>

      {/* Music row removed as requested */}

      {/* Controls */}
      {!isPaused ? (
        <SwipeRightCTA label={'Tạm dừng | Dừng lại'} onComplete={onTogglePause} />
      ) : (
        <Box sx={{ px: 1, pb: 4 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <Box
              onClick={onStop}
              sx={{
                height: 48,
                borderRadius: '12px',
                background: '#ef4444',
                color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 800, cursor: 'pointer', userSelect: 'none'
              }}
            >
              Dừng lại
            </Box>
            <Box
              onClick={onTogglePause}
              sx={{
                height: 48,
                borderRadius: '12px',
                background: '#22c55e',
                color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 800, cursor: 'pointer', userSelect: 'none'
              }}
            >
              Tiếp tục
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  )
}

export default RunDashboard

function SwipeRightCTA({ label, onComplete }: { label: string, onComplete?: () => void }) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const startXRef = useRef<number>(0)
  const [offset, setOffset] = useState(0)
  const [isSwiping, setIsSwiping] = useState(false)


  const onStart = (x: number) => {
    setIsSwiping(true)
    startXRef.current = x
  }
  const onMove = (x: number) => {
    if (!isSwiping) return
    const delta = Math.max(0, x - startXRef.current)
    const width = trackRef.current?.clientWidth ?? 1
    const max = width - 56 // knob size + padding
    setOffset(Math.min(delta, max))
  }
  const onEnd = () => {
    if (!isSwiping) return
    setIsSwiping(false)
    const width = trackRef.current?.clientWidth ?? 1
    if (offset > width * 0.6) {
      onComplete?.()
    }
    // slight delay then reset for visual feedback
    setTimeout(() => setOffset(0), 150)
  }

  return (
    <Box sx={{ px: 1, pb: 4 }}>
      <Box
        ref={trackRef}
        sx={{
          position: 'relative',
          height: 56,
          borderRadius: '16px',
          background: '#22c55e',
          boxShadow: '0 10px 24px rgba(34,197,94,0.45)',
          overflow: 'hidden',
          touchAction: 'none',
          userSelect: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontWeight: 900
        }}
        onMouseDown={(e)=> onStart(e.clientX)}
        onMouseMove={(e)=> onMove(e.clientX)}
        onMouseUp={onEnd}
        onMouseLeave={onEnd}
        onTouchStart={(e)=> onStart(e.touches[0].clientX)}
        onTouchMove={(e)=> onMove(e.touches[0].clientX)}
        onTouchEnd={onEnd}
      >
        <Typography sx={{ pointerEvents: 'none', fontSize: 16, textAlign: 'center' }}>{label}
          {!label.includes('Vuốt') && (
            <>
              <br />
              <Typography component="span" sx={{ fontSize: 12, opacity: 0.9 }}>Vuốt sang phải</Typography>
            </>
          )}
        </Typography>
        {/* moving knob */}
        <Box
          sx={{
            position: 'absolute', left: 8 + offset, top: '50%', transform: 'translateY(-50%)',
            width: 40, height: 40, borderRadius: '12px', background: 'rgba(0,0,0,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.25)'
          }}
        >
          <ChevronRight />
        </Box>
        {/* right static arrow */}
        <Box sx={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', opacity: 0.9 }}>
          <ChevronRight />
        </Box>
      </Box>
    </Box>
  )
}


