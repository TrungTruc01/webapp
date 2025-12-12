import { useEffect, useRef, useState } from 'react'
import { Box, IconButton, InputBase, CircularProgress, Typography } from '@mui/material'
import SendIcon from '@mui/icons-material/Send'
import MicNoneIcon from '@mui/icons-material/MicNone'
import { sendAIMessage, type AIMessage } from '../../services/aiChat'
import { useUserData } from '../../services/userData'
import { getFirebase } from '../../lib/firebase'
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'

type AIChatProps = {
  onAIReply?: (text: string) => void
  activeContext?: string
}

const CONTEXT_HINTS: Record<string, string> = {
  'Trang chủ - tổng quan cá nhân': 'Trang chủ: ưu tiên dữ liệu tổng quan trong ngày, lời nhắc và mục tiêu.',
  'Luyện tập - bài tập hiện tại': 'Luyện tập: tập trung vào lịch tập, bài tập đang mở và hiệu suất vận động.',
  'Thử thách - nhiệm vụ và sự kiện': 'Thử thách: chú trọng sự kiện, nhiệm vụ, phần thưởng và xếp hạng.',
  'Báo cáo - số liệu thống kê': 'Báo cáo: ưu tiên số liệu thống kê, xu hướng tập luyện và phân tích tiến độ.',
  'Cá nhân - hồ sơ người dùng': 'Cá nhân: bám sát hồ sơ, thông tin sức khỏe và sở thích người dùng.'
}

export default function AIChat({ onAIReply, activeContext }: AIChatProps) {
  const { auth, db } = getFirebase()
  const { data: userData, username } = useUserData()
  
  // Get AI mode from user preferences and sync to localStorage
  useEffect(() => {
    if (userData?.preferences && (userData.preferences as any).aiMode) {
      try {
        const currentPrefs = JSON.parse(localStorage.getItem('tz-preferences') || '{}')
        localStorage.setItem('tz-preferences', JSON.stringify({
          ...currentPrefs,
          aiMode: (userData.preferences as any).aiMode
        }))
      } catch {}
    }
  }, [userData?.preferences])
  const [messages, setMessages] = useState<AIMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [typing, setTyping] = useState(false)
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid || null)
  const [chatDocId, setChatDocId] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const [isAtBottom, setIsAtBottom] = useState(true)
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef<any>(null)
  const [interimTranscript, setInterimTranscript] = useState('')

  // Track auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setUid(user?.uid ?? null)
    })
    return () => unsub()
  }, [auth])

  // Ensure we are authenticated: auto anonymous sign-in if no user
  useEffect(() => {
    if (!uid) {
      void signInAnonymously(auth).catch(() => {})
    }
  }, [uid, auth])

  // Load chat history: prefer ai_username format as the document ID
  useEffect(() => {
    // Wait until we have uid to avoid creating duplicate streams
    if (!uid) return
    // Also wait for username/userData to be ready to ensure we use the correct ID format
    // Try multiple identifiers so we can read legacy docs that were stored by different formats
    // Priority: ai_username > ai_id > uid > other legacy formats
    const candidateIds = [
      username ? `ai_${username}` : null,
      userData?.ai_id?.trim() || null,
      uid || null,
      username || null,
      uid ? `u_${uid.slice(-8)}` : null
    ].filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i) as string[]

    // If we're waiting for username but it's not ready yet, wait a bit more
    if (candidateIds.length === 0 || (username && !candidateIds.includes(`ai_${username}`))) {
      console.log('⏳ Waiting for username/userData to be ready...', { uid, username, hasUserData: !!userData })
      return
    }

    console.log('🔍 Loading AI chat with candidates:', candidateIds)
    
    const loadChatHistory = async () => {
      let chosenId: string | null = null
      let loadedData: any = null
      let permissionErr: any = null
      let permissionLogged = false
      
      for (const candidate of candidateIds) {
        try {
          const ref = doc(db, 'ai_chat', candidate)
          const snap = await getDoc(ref)
          if (snap.exists()) {
            chosenId = candidate
            loadedData = snap.data()
            break
          }
        } catch (err: any) {
          if (err?.code === 'permission-denied' || err?.message?.includes('permissions')) {
            permissionErr = permissionErr || err
            // Only log permission warnings once, and skip warning if candidate is not the uid (expected deny)
            if (!permissionLogged && candidate === uid) {
              console.warn('AIChat permission while reading candidate', candidate, err)
              permissionLogged = true
            }
            continue
          }
          throw err
        }
      }

      // If no document found by docId, try querying by userId to find existing documents
      if (!loadedData && uid) {
        try {
          const q = query(collection(db, 'ai_chat'), where('userId', '==', uid))
          const res = await getDocs(q)
          if (!res.empty) {
            // Use the first document found
            const firstDoc = res.docs[0]
            chosenId = firstDoc.id
            loadedData = firstDoc.data()
            console.log('📋 Found existing chat document by userId query:', chosenId, 'messages:', loadedData.messages?.length || 0)
          }
        } catch (queryErr) {
          console.warn('Could not query ai_chat by userId:', queryErr)
        }
      }

      // Prefer ai_username format as the document ID
      const targetId = (username ? `ai_${username}` : null) || chosenId || uid || candidateIds[0] || null
      setChatDocId(targetId)

      if (loadedData && chosenId) {
        setMessages((loadedData.messages || []) as AIMessage[])
        console.log('✅ AIChat history loaded from', chosenId, 'messages:', loadedData.messages?.length || 0)

        // Migrate legacy doc to ai_username format for consistent ID format
        if (targetId && targetId !== chosenId) {
          try {
            await setDoc(doc(db, 'ai_chat', targetId), {
              ...loadedData,
              userId: uid || loadedData.userId || null,
              aiUsername: username || loadedData.aiUsername || null,
              migratedFrom: chosenId,
              updatedAt: new Date().toISOString()
            }, { merge: true })
            console.log('🔄 Migrated AI chat to targetId', targetId)
            // Delete old document after successful migration
            try {
              await deleteDoc(doc(db, 'ai_chat', chosenId))
              console.log('🗑️ Deleted old chat document:', chosenId)
            } catch (delErr) {
              console.warn('Could not delete old chat document:', delErr)
            }
          } catch (migrateErr) {
            console.warn('Could not migrate AI chat doc', migrateErr)
          }
        }

        // Cleanup duplicate docs for this userId (best effort)
        if (uid) {
          try {
            const q = query(collection(db, 'ai_chat'), where('userId', '==', uid))
            const res = await getDocs(q)
            const deletions: Promise<void>[] = []
            res.forEach((d) => {
              if (d.id !== targetId) {
                deletions.push(deleteDoc(doc(db, 'ai_chat', d.id)))
              }
            })
            await Promise.allSettled(deletions)
            if (deletions.length > 0) {
              console.log('🧹 Cleaned up', deletions.length, 'duplicate chat documents')
            }
          } catch {}
        }
        return
      }

      // No data found: check one more time if document exists before creating new one
      // This handles race conditions where username becomes available after initial check
      let finalCheckData = null
      let finalCheckId = null
      if (targetId && username) {
        try {
          const finalRef = doc(db, 'ai_chat', targetId)
          const finalSnap = await getDoc(finalRef)
          if (finalSnap.exists()) {
            finalCheckData = finalSnap.data()
            finalCheckId = targetId
            console.log('✅ Found chat document on final check:', targetId, 'messages:', finalCheckData.messages?.length || 0)
          }
        } catch (finalErr) {
          console.warn('Final check for chat document failed:', finalErr)
        }
      }

      if (finalCheckData && finalCheckId) {
        setMessages((finalCheckData.messages || []) as AIMessage[])
        return
      }

      // No data found: create a fresh doc with ai_username format
      const welcomeMessage: AIMessage = {
        sender: 'ai',
        text: 'Xin chào 👋! Tôi là AI Coach của bạn. Hôm nay bạn muốn tôi giúp gì nào?',
        type: 'text',
        timestamp: new Date().toISOString()
      }

      try {
        if (!targetId) {
          console.warn('⚠️ Cannot create chat document: missing targetId', { uid, username, candidateIds })
          setMessages([])
          return
        }
        const ref = doc(db, 'ai_chat', targetId)
        await setDoc(ref, {
          messages: [welcomeMessage],
          userId: uid || null,
          aiUsername: username || null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }, { merge: true })
        setMessages([welcomeMessage])
        console.log('✅ Created new AI chat document with welcome message under', targetId)
      } catch (err: any) {
        console.warn('AIChat load/create error', err)
        if (permissionErr) {
          console.warn('⚠️ Encountered permission errors while reading legacy docs; user may need updated Firestore rules')
        }
        setMessages([])
      }
    }
    
    loadChatHistory()
  }, [uid, username, userData?.ai_id, db])

  // Show welcome message if no history (fallback only)
  useEffect(() => {
    if (messages.length === 0 && userData?.ai_id) {
      console.log('⚠️ No messages loaded, showing fallback welcome message')
      setMessages([
        { sender: 'ai', text: 'Xin chào 👋! Tôi là AI Coach của bạn. Hôm nay bạn muốn tôi giúp gì nào?', type: 'text', timestamp: new Date().toISOString() }
      ])
    }
  }, [messages.length, userData?.ai_id])

  // Track scroll position (to avoid forcing scroll while user reads history)
  useEffect(() => {
    const el = listRef.current
    if (!el) return
    const onScroll = () => {
      const threshold = 40
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - threshold
      setIsAtBottom(atBottom)
    }
    el.addEventListener('scroll', onScroll)
    onScroll()
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  const contextHint = activeContext ? (CONTEXT_HINTS[activeContext] || activeContext) : undefined

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window === 'undefined') return
    
    // Check for browser support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      console.warn('Speech Recognition not supported in this browser')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'vi-VN' // Vietnamese language

    recognition.onstart = () => {
      setIsListening(true)
      setInterimTranscript('')
      console.log('🎤 Voice recognition started')
    }

    recognition.onresult = (event: any) => {
      let interim = ''
      let final = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          final += transcript
        } else {
          interim += transcript
        }
      }

      setInterimTranscript(interim)
      if (final.trim()) {
        setInput(prev => {
          const newValue = prev ? `${prev} ${final.trim()}` : final.trim()
          return newValue
        })
        setInterimTranscript('')
        // Auto stop recognition after getting final result
        setTimeout(() => {
          if (recognitionRef.current) {
            try {
              recognitionRef.current.stop()
            } catch {}
          }
        }, 100)
      }
    }

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error)
      setIsListening(false)
      setInterimTranscript('')
      
      if (event.error === 'no-speech') {
        console.log('No speech detected')
      } else if (event.error === 'not-allowed') {
        alert('Vui lòng cho phép quyền microphone để sử dụng tính năng voice')
      }
    }

    recognition.onend = () => {
      setIsListening(false)
      setInterimTranscript('')
      console.log('🎤 Voice recognition ended')
    }

    recognitionRef.current = recognition

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {}
      }
    }
  }, [])

  const handleVoiceToggle = () => {
    if (!recognitionRef.current) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      if (!SpeechRecognition) {
        alert('Trình duyệt của bạn không hỗ trợ nhận diện giọng nói. Vui lòng sử dụng Chrome, Edge hoặc Safari.')
        return
      }
      return
    }

    if (isListening) {
      try {
        recognitionRef.current.stop()
        setIsListening(false)
        setInterimTranscript('')
      } catch (error) {
        console.error('Error stopping recognition:', error)
        setIsListening(false)
        setInterimTranscript('')
      }
    } else {
      try {
        // Clear input if starting new recognition
        if (!input.trim()) {
          setInput('')
        }
        recognitionRef.current.start()
      } catch (error: any) {
        console.error('Error starting recognition:', error)
        setIsListening(false)
        if (error.message?.includes('already started')) {
          // Recognition already running, just update state
          setIsListening(true)
        } else {
          alert('Không thể bắt đầu nhận diện giọng nói. Vui lòng kiểm tra quyền microphone.')
        }
      }
    }
  }

  // Smart auto-scroll on new messages only if already near bottom
  useEffect(() => {
    if (!listRef.current) return
    if (!isAtBottom) return
    const el = listRef.current
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, isAtBottom])

  async function handleSend(text?: string) {
    const value = (text ?? input).trim()
    if (!value || loading) return
    if (!uid) {
      console.warn('AIChat: No authenticated user; skipping save until auth is ready')
      return
    }
    setInput('')
    setTyping(true)
    setLoading(true)
    
    // Use resolved chatDocId (prefer ai_username format)
    const chatId = chatDocId || (username ? `ai_${username}` : null) || uid || null
    
    try {
      const userMsg: AIMessage = { sender: 'user', text: value, type: 'text', timestamp: new Date().toISOString() }
      setMessages((prev) => [...prev, userMsg])

      // Save user message immediately to Firestore
      if (chatId) {
        try {
          const ref = doc(db, 'ai_chat', chatId)
          await setDoc(ref, {
            messages: [...messages, userMsg],
            userId: uid,
            updatedAt: new Date().toISOString()
          }, { merge: true })
          console.log('💾 Saved user message to Firestore')
        } catch (saveUserErr) {
          console.warn('Failed to save user message:', saveUserErr)
        }
      }

      const res = await sendAIMessage(value, contextHint)
      const delta = res.messages && res.messages.length > 0 ? res.messages : (res.message ? [res.message] : [])
      setMessages((prev) => [...prev, ...delta])

      // Append AI reply to Firestore
      if (chatId) {
        try {
          const ref = doc(db, 'ai_chat', chatId)
          await setDoc(ref, {
            messages: [...messages, userMsg, ...delta],
            userId: uid,
            updatedAt: new Date().toISOString()
          }, { merge: true })
          console.log('💾 Saved AI reply to Firestore')
        } catch (saveErr) {
          console.warn('Failed to save AI reply:', saveErr)
        }
      }

      const last = delta[delta.length - 1]
      if (last && last.sender === 'ai' && last.text) {
        onAIReply?.(last.text)
      }
    } catch (e) {
      console.error('Send message error:', e)
    } finally {
      setTyping(false)
      setLoading(false)
    }
  }

  return (
    <Box sx={{
      display: 'flex', flexDirection: 'column', alignItems: 'stretch',
      height: '100%', width: '100%', m: 0,
      color: 'white', boxSizing: 'border-box', overflowX: 'hidden', position: 'relative',
      background: 'linear-gradient(160deg, #0f0f0f, #121212)'
    }}>
      {/* Messages */}
      <Box ref={listRef} onWheel={(e)=>e.stopPropagation()} onTouchMove={(e)=>e.stopPropagation()} sx={{ 
        flex: 1, 
        minHeight: 0,
        height: '100%',
        overflowY: 'auto', 
        overflowX: 'hidden', 
        py: 2, 
        px: 2,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        scrollBehavior: 'smooth',
        overscrollBehaviorY: 'contain',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y'
      }}>
        {messages.map((m, idx) => (
          <Box key={idx} sx={{ 
            display: 'flex', 
            justifyContent: m.sender === 'user' ? 'flex-end' : 'flex-start',
            alignItems: 'flex-start'
          }}>
            <Box sx={{
              maxWidth: '95%',
              p: 1.5,
              borderRadius: 3,
              bgcolor: m.sender === 'user' 
                ? 'rgba(0,255,200,0.15)' 
                : 'rgba(255,255,255,0.08)',
              border: m.sender === 'user' 
                ? '1px solid rgba(0,255,200,0.3)' 
                : '1px solid rgba(255,255,255,0.1)',
              backdropFilter: 'blur(8px)',
              boxShadow: m.sender === 'user' 
                ? '0 0 12px rgba(0,255,200,0.2)' 
                : '0 0 8px rgba(0,0,0,0.1)'
            }}>
              <Typography variant="body2" sx={{ 
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                lineHeight: 1.4
              }}>
                {m.text}
              </Typography>
            </Box>
          </Box>
        ))}
        
        {typing && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
            <Box sx={{ 
              p: 1.5, 
              borderRadius: 3, 
              bgcolor: 'rgba(255,255,255,0.08)', 
              border: '1px solid rgba(255,255,255,0.1)',
              display: 'flex', 
              alignItems: 'center', 
              gap: 0.5 
            }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'white', opacity: 0.6, animation: 'blink 1.2s infinite 0ms' }} />
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'white', opacity: 0.6, animation: 'blink 1.2s infinite 150ms' }} />
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'white', opacity: 0.6, animation: 'blink 1.2s infinite 300ms' }} />
              <Box sx={{ display: 'none', '@keyframes blink': { '0%': { opacity: 0.2 }, '50%': { opacity: 1 }, '100%': { opacity: 0.2 } } }} />
            </Box>
          </Box>
        )}
      </Box>

      {/* Input */}
      <Box sx={{ 
        width: '100%', 
        position: 'sticky', 
        bottom: 0, 
        backdropFilter: 'blur(8px)', 
        borderTop: '1px solid rgba(255,255,255,0.08)',
        p: 1.5
      }}>
        <Box sx={{ 
          width: '100%', 
          display: 'flex', 
          flexDirection: 'column',
          gap: 0.5
        }}>
          {interimTranscript && (
            <Box sx={{
              px: 1.5,
              py: 0.5,
              bgcolor: 'rgba(0, 255, 200, 0.2)',
              border: '1px solid rgba(0, 255, 200, 0.4)',
              borderRadius: 2,
              fontSize: '12px',
              color: '#00ffc8',
              maxWidth: '100%',
              wordBreak: 'break-word',
              alignSelf: 'flex-start'
            }}>
              🎤 {interimTranscript}
            </Box>
          )}
        <Box sx={{ 
          width: '100%', 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1
        }}>
          <Box sx={{ 
            flex: 1, 
            display: 'flex', 
            alignItems: 'center', 
            bgcolor: 'rgba(255,255,255,0.06)', 
              border: isListening ? '1px solid rgba(239, 68, 68, 0.5)' : '1px solid rgba(255,255,255,0.12)', 
            borderRadius: 999, 
            px: 1.5,
              py: 0.5,
              transition: 'all 0.3s ease'
          }}>
            <InputBase
                placeholder={isListening ? "Đang nghe..." : "Nhập tin nhắn..."}
              value={input}
                onChange={(e) => {
                  if (!isListening) {
                    setInput(e.target.value)
                  }
                }}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter' && !isListening) {
                    handleSend()
                  }
                }}
                sx={{ 
                  color: 'white', 
                  flex: 1
                }}
            />
              <IconButton 
                size="small" 
                onClick={handleVoiceToggle}
                sx={{ 
                  color: isListening ? '#ef4444' : 'white',
                  animation: isListening ? 'pulse 1.5s infinite' : 'none',
                  '@keyframes pulse': {
                    '0%, 100%': { opacity: 1 },
                    '50%': { opacity: 0.5 }
                  }
                }} 
                aria-label="voice"
              >
              <MicNoneIcon fontSize="small" />
            </IconButton>
          </Box>
          <IconButton 
            onClick={() => handleSend()} 
            disabled={loading} 
            sx={{ 
              background: 'linear-gradient(135deg, #00ffc8, #8a2be2)', 
              '&:hover': { background: 'linear-gradient(135deg, #00e6b4, #7a24d8)' },
              '&:disabled': { background: 'rgba(255,255,255,0.1)' }
            }} 
            aria-label="send"
          >
            {loading ? <CircularProgress size={18} sx={{ color: '#121212' }} /> : <SendIcon sx={{ color: '#121212' }} />}
          </IconButton>
          </Box>
        </Box>
      </Box>
      {/* Scroll to bottom helper */}
      {!isAtBottom && (
        <Box sx={{ position: 'absolute', right: 16, bottom: 76 }}>
          <IconButton size="small" onClick={() => {
            const el = listRef.current
            if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
          }} aria-label="scroll-bottom" sx={{ bgcolor: 'rgba(0,0,0,0.5)', color: 'white', '&:hover': { bgcolor: 'rgba(0,0,0,0.6)' } }}>
            ↓
          </IconButton>
        </Box>
      )}
    </Box>
  )
}


