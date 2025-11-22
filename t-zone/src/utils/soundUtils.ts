/**
 * Utility functions for playing celebration sounds
 */

import { sendAIMessage } from '../services/aiChat'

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
  const congratulations = [
    '🎉 Tuyệt vời! Bạn đã hoàn thành bài tập!',
    '💪 Xuất sắc! Bạn thật kiên trì!',
    '🌟 Làm tốt lắm! Tiếp tục phát huy nhé!',
    '🔥 Quá đỉnh! Bạn ngày càng mạnh mẽ hơn!',
    '⭐ Tuyệt vời! Một bước tiến tuyệt vời!',
    '🏆 Xuất sắc! Bạn đang trên đà chinh phục mục tiêu!',
    '💯 Hoàn hảo! Bạn thật tuyệt vời!',
    '🎯 Chính xác! Bạn đang làm rất tốt!',
    '✨ Tuyệt vời! Sức mạnh của bạn đang tăng lên!',
    '🚀 Xuất sắc! Bạn đang bay cao!',
    '💎 Quá tuyệt! Bạn là nhà vô địch!',
    '🌈 Tuyệt vời! Một ngày tràn đầy năng lượng!',
    '⚡ Nhanh như tia chớp! Bạn thật phi thường!',
    '🎊 Chúc mừng! Bạn đã vượt qua thử thách!',
    '🥇 Bạn là số 1! Tiếp tục phát huy!',
  ]
  
  return congratulations[Math.floor(Math.random() * congratulations.length)]
}

/**
 * Speak congratulation message using Text-to-Speech
 */
export const speakCongratulation = (message: string) => {
  try {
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
    
    // Create AI prompt
    const prompt = `Tạo một câu khen ngắn gọn, nhiệt tình và tích cực bằng tiếng Việt (tối đa 20 từ) để chúc mừng người dùng vừa hoàn thành ${contextDesc}. Câu khen phải:
- Ngắn gọn, rõ ràng, dễ hiểu
- Nhiệt tình, tích cực, động viên
- Phù hợp với văn hóa Việt Nam
- Không dùng emoji (sẽ thêm sau)
- Chỉ trả về 1 câu duy nhất, không giải thích thêm`

    console.log('🤖 Generating AI congratulation for:', context)
    
    // Call AI service
    const response = await sendAIMessage(prompt)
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
  const fallbacks = {
    workout: [
      '💪 Tuyệt vời! Bạn đã hoàn thành bài tập!',
      '🔥 Xuất sắc! Bạn thật kiên trì!',
      '⭐ Làm tốt lắm! Tiếp tục phát huy nhé!',
    ],
    running: [
      '🏃 Tuyệt vời! Bạn đã hoàn thành buổi chạy!',
      '🔥 Xuất sắc! Bạn ngày càng nhanh hơn!',
    ],
    challenge: [
      '🏆 Chúc mừng! Bạn đã hoàn thành thử thách!',
      '🎉 Tuyệt vời! Bạn đang tiến bộ rất tốt!',
      '⭐ Xuất sắc! Tiếp tục chinh phục nhé!',
      '⚡ Tuyệt vời! Sức bền của bạn đang tăng lên!',
    ],
    meditation: [
      '🧘 Tuyệt vời! Tâm trí bạn thật tĩnh lặng!',
      '✨ Xuất sắc! Bạn đã tìm được sự bình yên!',
      '🌟 Tuyệt vời! Năng lượng tích cực tràn đầy!',
    ]
  }
  
  const messages = fallbacks[activityType]
  return messages[Math.floor(Math.random() * messages.length)]
}

