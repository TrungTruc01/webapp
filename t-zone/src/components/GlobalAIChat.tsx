import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Box, Fab, IconButton, Snackbar, Typography, Slide } from '@mui/material'
import ChatIcon from '@mui/icons-material/Chat'
import CloseIcon from '@mui/icons-material/Close'
import RemoveIcon from '@mui/icons-material/Remove'
import AIChat from './mobile/AIChat'

type GlobalAIChatProps = {
  activeContext?: string
}

const GlobalAIChat: React.FC<GlobalAIChatProps> = ({ activeContext }) => {
  const [open, setOpen] = useState<boolean>(() => {
    try { return window.localStorage.getItem('ai_chat_open') === '1' } catch { return false }
  })
  const [toast, setToast] = useState<{ open: boolean, text: string }>({ open: false, text: '' })
  const [blocked, setBlocked] = useState<boolean>(false)

  useEffect(() => {
    try { window.localStorage.setItem('ai_chat_open', open ? '1' : '0') } catch {}
  }, [open])

  // Hide chat bubble while survey modal is open (to avoid covering actions)
  useEffect(() => {
    const check = () => {
      if (typeof document === 'undefined') return
      const hasSurvey = !!document.querySelector('[data-survey-modal="true"]')
      const hideAttr = document.body?.dataset?.hideAiChat === '1'
      const shouldBlock = hasSurvey || hideAttr
      setBlocked(shouldBlock)
      if (shouldBlock && open) setOpen(false)
    }
    check()
    if (typeof MutationObserver === 'undefined' || !document.body) return
    const observer = new MutationObserver(() => check())
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-hide-ai-chat'] })
    return () => observer.disconnect()
  }, [open])

  const handleAIReply = useCallback((text: string) => {
    if (!open) setToast({ open: true, text })
  }, [open])

  // Lock background scroll when chat is open
  useEffect(() => {
    const previous = document.body.style.overflow
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = previous || ''
    }
    return () => { document.body.style.overflow = previous || '' }
  }, [open])
  const bubbleSx = useMemo(() => ({
    position: 'fixed' as const,
    right: 16,
    bottom: 80,
    zIndex: 9999
  }), [])

  const panelSx = useMemo(() => ({
    width: { xs: 360, sm: 380 },
    height: { xs: '70vh', sm: 560 },
    borderRadius: 3,
    border: '1px solid rgba(255,255,255,0.12)',
    boxShadow: '0 16px 60px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(255,255,255,0.04)',
    background: 'linear-gradient(160deg, rgba(15,15,15,0.8), rgba(18,18,18,0.88))',
    backdropFilter: 'blur(10px)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    position: 'absolute' as const,
    bottom: 75,
    right: 8,
    zIndex: 10000,
    transform: 'translateZ(0)'
  }), [])

  return (
    <>
      {/* Invisible overlay to block background scroll/touch when open */}
      {open && !blocked && (
        <Box sx={{ position: 'fixed', inset: 0, zIndex: 9998 }} />
      )}
      {/* Fixed container at bottom-right */}
      {!blocked && (
      <Box sx={bubbleSx}>
        {/* Chat panel */}
        <Slide direction="up" in={open} mountOnEnter unmountOnExit>
          <Box onWheel={(e)=>e.stopPropagation()} onTouchMove={(e)=>e.stopPropagation()} sx={{
            ...panelSx,
            isolation: 'isolate', // Create new stacking context
            willChange: 'transform', // Optimize for animations
            pointerEvents: 'auto', // Ensure panel can receive clicks
            visibility: 'visible', // Force visibility
          }}>
            {/* Panel header */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1.5, py: 1, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 24, height: 24, borderRadius: '50%', background: 'radial-gradient(circle at 30% 30%, #00ffc8, #8a2be2)', boxShadow: '0 0 8px #00ffc8' }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'white' }}>AI Huấn Luyện Viên</Typography>
                <Typography variant="caption" sx={{ color: '#00ffc8' }}>🟢 Trực tuyến</Typography>
              </Box>
              <Box>
                <IconButton size="small" onClick={() => setOpen(false)} aria-label="minimize" sx={{ color: 'white', mr: 0.5 }}>
                  <RemoveIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" onClick={() => setOpen(false)} aria-label="close" sx={{ color: 'white' }}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>
            <Box sx={{ flex: 1, minHeight: 0 }}>
              <AIChat onAIReply={handleAIReply} activeContext={activeContext} />
            </Box>
          </Box>
        </Slide>

        {/* Floating bubble */}
        <Fab
          aria-label="ai-bubble"
          onClick={(e) => { e.stopPropagation(); setOpen((v) => !v) }}
          sx={{
            width: 65, height: 65,
            minHeight: 65,
            borderRadius: '50%',
            background: open ? '#ef4444' : 'linear-gradient(135deg, #00ffc8, #8a2be2)',
            boxShadow: open ? '0 0 0 6px rgba(239,68,68,0.15), 0 12px 30px rgba(0,0,0,0.45)' : '0 0 0 6px rgba(0,255,200,0.12), 0 12px 30px rgba(0,0,0,0.45)',
            '&:hover': { transform: 'scale(1.05)', background: open ? '#dc2626' : 'linear-gradient(135deg, #00e6b4, #7a24d8)' },
            transition: 'transform 200ms ease, background 200ms ease, box-shadow 200ms ease'
          }}
        >
          {open ? <CloseIcon sx={{ color: '#121212' }} /> : <ChatIcon sx={{ color: '#121212' }} />}
        </Fab>
      </Box>
      )}

      <Snackbar
        open={toast.open}
        autoHideDuration={3000}
        onClose={() => setToast({ open: false, text: '' })}
        message={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', background: '#00ffc8', boxShadow: '0 0 8px #00ffc8' }} />
            <Typography variant="body2">AI đã phản hồi: {toast.text.length > 60 ? toast.text.slice(0, 60) + '…' : toast.text}</Typography>
          </Box>
        }
      />
    </>
  )
}

export default GlobalAIChat


