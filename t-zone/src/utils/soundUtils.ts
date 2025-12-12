/**
 * Utility functions for playing celebration sounds
 */

import { sendAIMessage } from '../services/aiChat'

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

export function isAiVoiceEnabled(): boolean {
  try {
    const prefs = localStorage.getItem('tz-preferences')
    if (prefs) {
      const parsed = JSON.parse(prefs)
      return !!parsed.aiVoiceEnabled
    }
  } catch {}
  return false
}

/**
 * Plays a celebration sound using Web Audio API
 */
export const playCelebrationSound = () => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    
    // Create a sequence of cheerful notes
    const notes = [
      { frequency: 523.25, startTime: 0, duration: 0.15 },      // C5
      { frequency: 659.25, startTime: 0.15, duration: 0.15 },   // E5
      { frequency: 783.99, startTime: 0.3, duration: 0.15 },    // G5
      { frequency: 1046.50, startTime: 0.45, duration: 0.3 },   // C6 (longer)
    ]
    
    const now = audioContext.currentTime
    
    notes.forEach(note => {
      // Create oscillator for the note
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.frequency.value = note.frequency
      oscillator.type = 'sine'
      
      // Envelope for smooth sound
      gainNode.gain.setValueAtTime(0, now + note.startTime)
      gainNode.gain.linearRampToValueAtTime(0.3, now + note.startTime + 0.01)
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + note.startTime + note.duration)
      
      oscillator.start(now + note.startTime)
      oscillator.stop(now + note.startTime + note.duration)
    })
    
    console.log('🎵 Playing celebration sound!')
  } catch (error) {
    console.error('Error playing celebration sound:', error)
  }
}

/**
 * Plays a simple success beep
 */
export const playSuccessBeep = () => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    oscillator.frequency.value = 800
    oscillator.type = 'sine'
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
    
    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.3)
  } catch (error) {
    console.error('Error playing success beep:', error)
  }
}

/**
 * Get a random congratulation message
 */
export const getRandomCongratulation = (): string => {
  const mode = getAIMode()
  const friendlyMessages = [
    '🎉 Tuyệt vời! Bạn đã hoàn thành bài tập!',
    '💪 Xuất sắc! Bạn thật kiên trì!',
    '🌟 Làm tốt lắm! Tiếp tục phát huy nhé!',
    '🔥 Quá đỉnh! Bạn ngày càng mạnh mẽ hơn!',
    '⭐ Một bước tiến tuyệt vời, bạn đang tỏa sáng!',
    '🏆 Xuất sắc! Bạn đang trên đà chinh phục mục tiêu!',
    '💯 Hoàn hảo! Bạn thật tuyệt vời!',
    '🎯 Chính xác! Bạn đang làm rất tốt!',
    '✨ Tuyệt vời! Sức mạnh của bạn đang tăng lên!',
    '🚀 Xuất sắc! Bạn đang bay cao!',
    '💎 Quá tuyệt! Bạn là nhà vô địch!',
    '🌈 Tuyệt vời! Một ngày tràn đầy năng lượng!',
    '⚡ Nhanh như tia chớp! Bạn thật phi thường!',
    '🎊 Chúc mừng! Bạn đã vượt qua thử thách!',
    '🥇 Bạn là số 1! Tiếp tục phát huy!'
  ]

  const strictMessages = [
    '🔥 Hoàn thành rồi, nhưng đừng dừng lại. Tiếp tục giữ nhịp độ này!',
    '💪 Tốt! Giờ hãy nâng mục tiêu lên thêm chút nữa.',
    '⚡ Đạt yêu cầu. Bật chế độ tập trung cho buổi tiếp theo.',
    '🏁 Hoàn thành. Hít thở sâu và chuẩn bị vòng kế tiếp.',
    '🎯 Bạn đã làm được. Giờ hãy thử thêm một hiệp nữa?',
    '📈 Thành tích ổn, nhưng còn nhiều dư địa để bứt phá.',
    '🔁 Lặp lại thành công này trong phiên sau, đừng bỏ lỡ.',
    '🚀 Kết quả tốt, nhưng đừng tự mãn. Tiến lên!',
    '🧠 Kỷ luật chính là sức mạnh. Duy trì nhịp này!',
    '🔥 Không có lý do để chậm lại. Tiếp tục thôi!'
  ]

  const coldMessages = [
    '📊 Phiên tập đã hoàn tất. Dữ liệu đã được ghi nhận.',
    '✅ Hoàn thành buổi tập. Tiếp tục duy trì chuỗi hiệu suất.',
    'ℹ️ Mục tiêu đã đạt trong phiên này. Chuẩn bị cho lần kế tiếp.',
    '📈 Tiến trình cập nhật thành công. Tiếp tục thực thi kế hoạch.',
    '💡 Hoạt động hoàn tất, thông số đã lưu.',
    '🔍 Dữ liệu buổi tập đã đồng bộ. Thực hiện lại khi đến lịch.',
    '🗂️ Phiên tập kết thúc. Giữ ổn định nhịp độ.',
    '🧾 Kết quả ghi nhận. Tiếp tục lịch trình để duy trì chuỗi.',
    '📌 Hoạt động đóng dấu hoàn thành. Sẵn sàng cho bước tiếp theo.',
    '🛰️ Thống kê cập nhật thành công. Giữ độ chính xác trong mỗi phiên.'
  ]

  const list = mode === 'strict' ? strictMessages : mode === 'cold' ? coldMessages : friendlyMessages
  return list[Math.floor(Math.random() * list.length)]
}

/**
 * Speak congratulation message using Text-to-Speech
 */
export const speakCongratulation = (message: string) => {
  try {
    if (!isAiVoiceEnabled()) {
      console.log('🔇 AI voice playback disabled; skipping speech.')
      return
    }

    // Check if browser supports speech synthesis
    if (!('speechSynthesis' in window)) {
      console.warn('Text-to-speech not supported in this browser')
      return
    }

    // Remove emojis from message for cleaner speech
    const cleanMessage = message.replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim()
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel()

    // Small delay to ensure cancel is processed
    setTimeout(() => {
      // Create speech utterance
      const utterance = new SpeechSynthesisUtterance(cleanMessage)
      
      // Configure speech settings
      utterance.lang = 'vi-VN' // Vietnamese
      utterance.rate = 1.0 // Normal speed
      utterance.pitch = 1.2 // Slightly higher pitch for enthusiasm
      utterance.volume = 1.0 // Full volume
      
      // Try to find a Vietnamese voice
      const voices = window.speechSynthesis.getVoices()
      console.log('📢 Available voices:', voices.length)
      
      const vietnameseVoice = voices.find(voice => 
        voice.lang.startsWith('vi') || 
        voice.lang.includes('VN')
      )
      
      if (vietnameseVoice) {
        utterance.voice = vietnameseVoice
        console.log('🇻🇳 Using Vietnamese voice:', vietnameseVoice.name)
      } else {
        // Fallback to any available voice
        const femaleVoice = voices.find(voice => 
          voice.name.toLowerCase().includes('female') ||
          voice.name.toLowerCase().includes('woman') ||
          voice.name.toLowerCase().includes('samantha') ||
          voice.name.toLowerCase().includes('zira')
        )
        if (femaleVoice) {
          utterance.voice = femaleVoice
          console.log('👩 Using female voice:', femaleVoice.name)
        } else if (voices.length > 0) {
          utterance.voice = voices[0]
          console.log('🔊 Using default voice:', voices[0].name)
        }
      }

      // Add event listeners for debugging
      utterance.onstart = () => {
        console.log('🗣️ Speaking:', cleanMessage)
      }

      utterance.onerror = (event) => {
        if (event.error === 'interrupted') {
          console.warn('ℹ️ Speech interrupted (likely due to navigation)', event)
          return
        }
        console.error('❌ Speech error:', event.error, event)
      }

      utterance.onend = () => {
        console.log('✅ Speech finished successfully')
      }

      // Speak the message immediately
      window.speechSynthesis.speak(utterance)
      console.log('🎤 Speech command sent')
    }, 50)
    
  } catch (error) {
    console.error('Error in text-to-speech:', error)
  }
}

/**
 * Load voices (needed for some browsers)
 */
export const loadVoices = (): Promise<void> => {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) {
      resolve()
      return
    }

    const voices = window.speechSynthesis.getVoices()
    if (voices.length > 0) {
      resolve()
      return
    }

    window.speechSynthesis.onvoiceschanged = () => {
      resolve()
    }

    // Timeout after 1 second
    setTimeout(() => resolve(), 1000)
  })
}

/**
 * Generate AI congratulation message based on activity context
 */
export const generateAICongratulation = async (context: {
  activityType: 'workout' | 'running' | 'meditation' | 'challenge'
  duration?: number // in minutes or seconds
  distance?: number // for running, in km
  calories?: number
  exerciseCount?: number
  difficulty?: string
  challengeTitle?: string
  completedChallenges?: number
  totalChallenges?: number
}): Promise<string> => {
  try {
    // Build context description
    let contextDesc = ''
    
    switch (context.activityType) {
      case 'workout':
        contextDesc = `tập luyện`
        if (context.duration) {
          contextDesc += ` trong ${Math.round(context.duration / 60)} phút`
        }
        if (context.exerciseCount) {
          contextDesc += `, hoàn thành ${context.exerciseCount} bài tập`
        }
        if (context.calories) {
          contextDesc += `, đốt cháy ${context.calories} calo`
        }
        if (context.difficulty) {
          contextDesc += `, cấp độ ${context.difficulty}`
        }
        break
        
      case 'running':
        contextDesc = `chạy bộ`
        if (context.distance) {
          contextDesc += ` ${context.distance.toFixed(2)} km`
        }
        if (context.duration) {
          const mins = Math.floor(context.duration / 60)
          contextDesc += ` trong ${mins} phút`
        }
        if (context.calories) {
          contextDesc += `, đốt cháy ${context.calories} calo`
        }
        break
        
      case 'meditation':
        contextDesc = `thiền`
        if (context.duration) {
          contextDesc += ` ${context.duration} phút`
        }
        break
        
      case 'challenge':
        contextDesc = `thử thách`
        if (context.challengeTitle) {
          contextDesc += ` "${context.challengeTitle}"`
        }
        if (context.completedChallenges && context.totalChallenges) {
          contextDesc += ` (${context.completedChallenges}/${context.totalChallenges} thử thách đã hoàn thành)`
        }
        break
    }
    
    // Get AI mode and create appropriate prompt
    const aiMode = getAIMode()
    let prompt = ''
    
    switch (aiMode) {
      case 'friendly':
        prompt = `Tạo một câu khen ngắn gọn, nhiệt tình và tích cực bằng tiếng Việt (tối đa 20 từ) để chúc mừng người dùng vừa hoàn thành ${contextDesc}. Câu khen phải:
- Ngắn gọn, rõ ràng, dễ hiểu
- Nhiệt tình, tích cực, động viên, thân thiện
- Sử dụng giọng điệu ấm áp và vui vẻ
- Phù hợp với văn hóa Việt Nam
- Không dùng emoji (sẽ thêm sau)
- Chỉ trả về 1 câu duy nhất, không giải thích thêm`
        break
      case 'strict':
        prompt = `Tạo một câu khen ngắn gọn, mạnh mẽ và quyết đoán bằng tiếng Việt (tối đa 20 từ) để chúc mừng người dùng vừa hoàn thành ${contextDesc}. Câu khen phải:
- Ngắn gọn, rõ ràng, dễ hiểu
- Tập trung vào kỷ luật và thành tích
- Sử dụng giọng điệu quyết đoán, thách thức để tiếp tục
- Động viên thông qua thách thức và kỷ luật
- Phù hợp với văn hóa Việt Nam
- Không dùng emoji (sẽ thêm sau)
- Chỉ trả về 1 câu duy nhất, không giải thích thêm`
        break
      case 'cold':
        prompt = `Tạo một câu khen ngắn gọn, chuyên nghiệp và khách quan bằng tiếng Việt (tối đa 20 từ) để chúc mừng người dùng vừa hoàn thành ${contextDesc}. Câu khen phải:
- Ngắn gọn, rõ ràng, dễ hiểu
- Tập trung vào dữ liệu và sự kiện
- Sử dụng giọng điệu khách quan, chuyên nghiệp
- Tránh cảm xúc quá mức, trực tiếp và hiệu quả
- Phù hợp với văn hóa Việt Nam
- Không dùng emoji (sẽ thêm sau)
- Chỉ trả về 1 câu duy nhất, không giải thích thêm`
        break
      default:
        prompt = `Tạo một câu khen ngắn gọn, nhiệt tình và tích cực bằng tiếng Việt (tối đa 20 từ) để chúc mừng người dùng vừa hoàn thành ${contextDesc}. Câu khen phải:
- Ngắn gọn, rõ ràng, dễ hiểu
- Nhiệt tình, tích cực, động viên
- Phù hợp với văn hóa Việt Nam
- Không dùng emoji (sẽ thêm sau)
- Chỉ trả về 1 câu duy nhất, không giải thích thêm`
    }

    console.log('🤖 Generating AI congratulation for:', context)
    
    // Call AI service - use 'notification' feature for celebrations
    const response = await sendAIMessage(prompt, undefined, 'notification')
    const aiText = response.message?.text?.trim() || ''
    
    // Check if response is valid (not an error message)
    const isError = aiText.includes('lỗi') || 
                   aiText.includes('Lỗi') || 
                   aiText.includes('không tạo được') || 
                   aiText.includes('Chi tiết:') ||
                   aiText.includes('không thể kết nối') ||
                   aiText.includes('Thiếu') ||
                   aiText.includes('VITE_') ||
                   aiText.length === 0
    
    if (isError) {
      console.warn('❌ AI generation failed, using fallback')
      return getFallbackCongratulation(context.activityType)
    }
    
    // Add emoji based on activity type
    let emoji = '🎉'
    switch (context.activityType) {
      case 'workout':
        emoji = '💪'
        break
      case 'running':
        emoji = '🏃'
        break
      case 'meditation':
        emoji = '🧘'
        break
      case 'challenge':
        emoji = '🏆'
        break
    }
    
    const finalMessage = `${emoji} ${aiText}`
    console.log('✅ AI congratulation generated:', finalMessage)
    
    return finalMessage
    
  } catch (error) {
    console.error('Error generating AI congratulation:', error)
    return getFallbackCongratulation(context.activityType)
  }
}

/**
 * Get fallback congratulation message when AI fails
 */
const getFallbackCongratulation = (activityType: 'workout' | 'running' | 'meditation' | 'challenge'): string => {
  const mode = getAIMode()
  const friendly = {
    workout: [
      '💪 Tuyệt vời! Bạn đã hoàn thành bài tập!',
      '🔥 Xuất sắc! Bạn thật kiên trì!',
      '⭐ Làm tốt lắm! Tiếp tục phát huy nhé!',
      '🎯 Bạn đang tiến bộ rõ rệt, cố lên!',
      '🌈 Ngập tràn năng lượng! Giữ nhịp nhé!'
    ],
    running: [
      '🏃 Tuyệt vời! Bạn đã hoàn thành buổi chạy!',
      '🔥 Xuất sắc! Bạn ngày càng nhanh hơn!',
      '⭐ Pace hôm nay rất ổn, tiếp tục nhé!'
    ],
    challenge: [
      '🏆 Chúc mừng! Bạn đã hoàn thành thử thách!',
      '🎉 Tuyệt vời! Bạn đang tiến bộ rất tốt!',
      '⭐ Xuất sắc! Tiếp tục chinh phục nhé!',
      '⚡ Tuyệt vời! Sức bền của bạn đang tăng lên!'
    ],
    meditation: [
      '🧘 Tuyệt vời! Tâm trí bạn thật tĩnh lặng!',
      '✨ Xuất sắc! Bạn đã tìm được sự bình yên!',
      '🌟 Tuyệt vời! Năng lượng tích cực tràn đầy!'
    ]
  }
  
  const strict = {
    workout: [
      '🔥 Phiên tập hoàn thành. Đừng xả hơi quá lâu.',
      '💪 Tốt! Chuẩn bị tăng độ khó ở buổi kế tiếp.',
      '⚡ Giữ kỷ luật này, không cho phép chùn bước.'
    ],
    running: [
      '🏃 Phiên chạy kết thúc. Giữ pace này cho lần sau.',
      '🔥 Đạt mục tiêu chạy. Nghỉ ngắn rồi nâng thêm km.',
      '⚡ Đừng thư giãn quá lâu, lặp lại thành tích vào ngày mai.'
    ],
    challenge: [
      '🏆 Thử thách hoàn thành. Chọn mục tiêu mới ngay.',
      '⚔️ Xong thử thách, tăng mức khó tiếp theo.',
      '📈 Chuỗi thử thách phải tiếp tục, đừng ngắt đoạn.'
    ],
    meditation: [
      '🧘 Phiên thiền xong. Nhắc bản thân duy trì chuỗi hằng ngày.',
      '⌛ Thời gian tĩnh tâm hoàn tất. Đặt báo thức cho phiên tiếp.',
      '🎯 Tập trung tốt. Đừng bỏ mất hơi thở chánh niệm cả ngày.'
    ]
  }

  const cold = {
    workout: [
      '📊 Phiên tập đã ghi nhận. Tiếp tục duy trì lịch.',
      '✅ Hoạt động hoàn thành. Dữ liệu đã cập nhật.',
      'ℹ️ Bài tập kết thúc. Kiểm tra tải trước buổi sau.'
    ],
    running: [
      '📈 Buổi chạy ghi nhận thành công. Theo dõi pace trên dashboard.',
      '🛰️ Dữ liệu quãng đường đã lưu. Lên lịch chạy tiếp theo.',
      '✅ Phiên chạy hoàn tất. Giữ chu kỳ luyện tập ổn định.'
    ],
    challenge: [
      '📊 Thử thách đánh dấu hoàn thành. Xem lộ trình tiếp theo.',
      '🧾 Dữ liệu thử thách đã cập nhật. Tiếp tục chuỗi.',
      'ℹ️ Mục tiêu thử thách hoàn tất. Chuẩn bị nhiệm vụ mới.'
    ],
    meditation: [
      '📘 Phiên thiền ghi nhận. Duy trì tần suất hiện tại.',
      '🧾 Thời gian thiền đã cập nhật. Theo dõi độ đều đặn.',
      'ℹ️ Thiền hoàn tất. Giữ lịch trình để ổn định.'
    ]
  }

  const pools = mode === 'strict' ? strict : mode === 'cold' ? cold : friendly
  const list = pools[activityType] || pools.workout
  return list[Math.floor(Math.random() * list.length)]
}

