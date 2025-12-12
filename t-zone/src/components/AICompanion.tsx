import { useEffect, useMemo, useRef, useState } from 'react'
import { Box } from '@mui/material'
import { motion, AnimatePresence } from 'framer-motion'
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useUserData } from '../services/userData.tsx'
import { sendAIMessage } from '../services/aiChat'
import { isAiVoiceEnabled } from '../utils/soundUtils'

// Get AI mode from user preferences
function getAIMode(): 'friendly' | 'strict' | 'cold' {
  try {
    const prefs = localStorage.getItem('tz-preferences')
    if (prefs) {
      const parsed = JSON.parse(prefs)
      return parsed.aiMode || 'friendly'
    }
  } catch {}
  return 'friendly'
}

type CompanionMessage = {
  type: 'khen' | 'nhacnho' | 'goiy'
  message: string
  context?: string
}

const SPEAK_COOLDOWN_MS = 30_000

function speakVi(text: string) {
  try {
    if (!isAiVoiceEnabled()) {
      console.log('🔇 AI voice disabled, skipping AI Companion speech')
      return
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = 'vi-VN'
    utter.rate = 1
    utter.pitch = 1
    // Prefer a Vietnamese voice if available
    const voices = window.speechSynthesis.getVoices()
    const vi = voices.find(v => /vi|Vietnam/i.test(String(v.lang)))
    if (vi) utter.voice = vi
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utter)
  } catch {}
}

function buildMessageFromStats(stats: any, userDoc: any): CompanionMessage | null {
  const streak = Number(stats?.currentStreak || 0)
  const weeklyPercent = Number(stats?.weeklyPercentage || 0)
  const lastActiveDays = Number(stats?.daysSinceLastActivity || 0)
  const isNew = !!userDoc?.isNew

  if (isNew) {
    return { type: 'khen', message: 'Chào mừng bạn! Cùng bắt đầu hành trình rèn luyện nhé 🏃‍♂️', context: 'dashboard' }
  }
  if (streak >= 5) {
    return { type: 'khen', message: 'Tuyệt vời! Bạn đang duy trì thói quen rất tốt 💪', context: 'dashboard' }
  }
  if (lastActiveDays >= 3) {
    return { type: 'nhacnho', message: 'Đã vài ngày rồi bạn chưa tập, cùng quay lại nhé 🔥', context: 'dashboard' }
  }
  if (weeklyPercent >= 100) {
    return { type: 'khen', message: 'Xin chúc mừng! Bạn đã hoàn thành mục tiêu tuần này 🎉', context: 'dashboard' }
  }
  // Default friendly suggestion
  return { type: 'goiy', message: 'Hôm nay thử đặt mục tiêu thêm 500m xem sao 🌤️', context: 'dashboard' }
}

export default function AICompanion() {
  const { uid } = useUserData()
  const [bubble, setBubble] = useState<CompanionMessage | null>(null)
  const lastSpokenRef = useRef<number>(0)

  // Fetch minimal user data and stats
  useEffect(() => {
    let mounted = true
    async function run() {
      if (!uid) return
      try {
        const [statsSnap, userSnap] = await Promise.all([
          getDoc(doc(db, 'user_stats', uid)),
          getDoc(doc(db, 'users', uid))
        ])
        const stats = statsSnap.exists() ? statsSnap.data() : {}
        const userDoc = userSnap.exists() ? userSnap.data() : {}
        let msg = buildMessageFromStats(stats, userDoc)
        if (!mounted || !msg) return

        const now = Date.now()
        const fromStorage = Number(localStorage.getItem('tz-ai-last-speak') || '0')
        const last = Math.max(lastSpokenRef.current, fromStorage)
        if (now - last < SPEAK_COOLDOWN_MS) return

        // Try AI personalized suggestion; fallback to rule-based
        try {
          const compact = {
            streak: Number(stats?.currentStreak || 0),
            weeklyPercent: Number(stats?.weeklyPercentage || 0),
            lastActiveDays: Number(stats?.daysSinceLastActivity || 0),
            goals: stats?.goals || {},
            name: userDoc?.displayName || userDoc?.name || ''
          }
          
          // Get AI mode and create appropriate prompt
          const aiMode = getAIMode()
          let prompt = ''
          
          switch (aiMode) {
            case 'friendly':
              prompt = `Tạo một câu ngắn (tối đa 28 từ), lịch sự, tích cực và thân thiện bằng tiếng Việt, phù hợp cho bóng thoại khen/nhắc nhở trong app sức khỏe. Sử dụng giọng điệu ấm áp, động viên và vui vẻ. Dựa trên dữ liệu: ${JSON.stringify(compact)}. Không dùng ký tự lạ, chỉ trả về câu văn.`
              break
            case 'strict':
              prompt = `Tạo một câu ngắn (tối đa 28 từ), mạnh mẽ và quyết đoán bằng tiếng Việt, phù hợp cho bóng thoại khen/nhắc nhở trong app sức khỏe. Tập trung vào kỷ luật, thách thức và động lực mạnh mẽ. Sử dụng giọng điệu quyết đoán. Dựa trên dữ liệu: ${JSON.stringify(compact)}. Không dùng ký tự lạ, chỉ trả về câu văn.`
              break
            case 'cold':
              prompt = `Tạo một câu ngắn (tối đa 28 từ), chuyên nghiệp và khách quan bằng tiếng Việt, phù hợp cho bóng thoại khen/nhắc nhở trong app sức khỏe. Tập trung vào dữ liệu và sự kiện, tránh cảm xúc quá mức. Sử dụng giọng điệu trực tiếp và hiệu quả. Dựa trên dữ liệu: ${JSON.stringify(compact)}. Không dùng ký tự lạ, chỉ trả về câu văn.`
              break
            default:
              prompt = `Tạo một câu ngắn (tối đa 28 từ), lịch sự và tích cực bằng tiếng Việt, phù hợp cho bóng thoại khen/nhắc nhở trong app sức khỏe. Dựa trên dữ liệu: ${JSON.stringify(compact)}. Không dùng ký tự lạ, chỉ trả về câu văn.`
          }
          
          const ai = await sendAIMessage(prompt, undefined, 'reminder')
          const last = (ai.messages && ai.messages.length ? ai.messages : [ai.message]).slice(-1)[0]
          const aiText = last?.text?.trim() || ''
          // Chỉ sử dụng nếu không phải là thông báo lỗi
          const isError = aiText.includes('lỗi') || 
                         aiText.includes('Lỗi') || 
                         aiText.includes('không tạo được') || 
                         aiText.includes('Chi tiết:') ||
                         aiText.includes('không thể kết nối') ||
                         aiText.includes('Thiếu') ||
                         aiText.includes('VITE_')
          if (aiText && !isError) {
            msg = { ...msg, message: aiText }
          }
        } catch {}

        // Persist to Firestore first
        await addDoc(collection(db, 'ai_feedback'), {
          userId: uid,
          timestamp: serverTimestamp(),
          type: msg.type,
          message: msg.message,
          context: msg.context || 'dashboard',
          autoGenerated: true,
          read: false
        })

        // Show bubble and speak
        setBubble(msg)
        speakVi(msg.message)
        lastSpokenRef.current = now
        try { localStorage.setItem('tz-ai-last-speak', String(now)) } catch {}

        // Auto hide after a few seconds
        setTimeout(() => { if (mounted) setBubble(null) }, 4000)
      } catch (e) {
        // Silent fail in UI; do not disrupt app flow
        // console.warn('[AICompanion] failed', e)
      }
    }
    run()
    return () => { mounted = false }
  }, [uid])

  const variants = useMemo(() => ({
    initial: { opacity: 0, y: 20, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: 20, scale: 0.98 }
  }), [])

  return (
    <AnimatePresence>
      {bubble ? (
        <Box sx={{ 
          position: 'fixed', 
          top: 20, 
          left: '50%', 
          transform: 'translateX(-50%)',
          zIndex: 1300,
          width: 'auto',
          maxWidth: '95%',
          minWidth: '300px'
        }}>
          <motion.div
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            variants={variants}
            className="flex items-center gap-3 bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-4 py-3 shadow-2xl"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500/60 to-teal-500/40 border border-emerald-400/40 flex items-center justify-center text-lg">
              🤖
            </div>
            <div className="text-sm text-white max-w-[72ch]">
              {bubble.message}
            </div>
          </motion.div>
        </Box>
      ) : null}
    </AnimatePresence>
  )
}


