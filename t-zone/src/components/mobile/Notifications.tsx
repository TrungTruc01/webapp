import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Typography, IconButton, Paper, Stack, Badge, ClickAwayListener, Tooltip, Popover } from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import { motion, AnimatePresence } from 'framer-motion'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead'
import CloseIcon from '@mui/icons-material/Close'
import { useNotifications } from '../../hooks/useFirebase'
import SvgIcon, { SvgIconProps } from '@mui/material/SvgIcon'

const DoubleCheckIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} viewBox="0 0 24 24">
    <path
      d="M4 12.5l3.2 3.2L11 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10 13l3.2 3.2L20 9"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </SvgIcon>
)

type UiNotification = {
  id: string
  type: string
  icon: string
  title: string
  description: string
  time: string
  isRead: boolean
}

export function Notifications() {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null)
  const [detailAnchorEl, setDetailAnchorEl] = useState<HTMLElement | null>(null)
  const { notifications: fbNotifications, loading, markAsRead, deleteNotification } = useNotifications(20)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const uiNotifications: UiNotification[] = useMemo(() => {
    const iconForType = (type?: string) => {
      switch ((type || '').toLowerCase()) {
        case 'challenge': return '🏆'
        case 'workout': return '💪'
        case 'running': return '🏃'
        case 'meditation': return '🧘'
        case 'nutrition': return '🥗'
        case 'progress': return '🎯'
        case 'health': return '🔔'
        default: return '🔔'
      }
    }
    const timeAgo = (d?: Date) => {
      if (!d) return ''
      let diff = Math.floor((Date.now() - d.getTime()) / 1000)
      if (diff < 0) diff = 0
      if (diff < 60) return `${diff}s trước`
      const m = Math.floor(diff / 60)
      if (m < 60) return `${m} phút trước`
      const h = Math.floor(m / 60)
      if (h < 24) return `${h} giờ trước`
      const day = Math.floor(h / 24)
      return `${day} ngày trước`
    }
    return (fbNotifications || []).map((n: any) => ({
      id: n.id,
      type: n.type || 'general',
      icon: iconForType(n.type),
      title: n.title || 'Thông báo',
      description: n.message || n.description || '',
      time: timeAgo(n.createdAt),
      isRead: !!n.read || !!n.isRead
    }))
  }, [fbNotifications])

  const unreadCount = uiNotifications.filter(n => !n.isRead).length
  const selectedNotification = useMemo(
    () => uiNotifications.find(n => n.id === selectedNotificationId) || null,
    [selectedNotificationId, uiNotifications]
  )

  const markAllAsRead = async () => {
    const unread = (fbNotifications || []).filter((n: any) => !n.read && !n.isRead)
    await Promise.all(unread.map((n: any) => markAsRead(n.id)))
    setSelectedNotificationId(null)
    setDetailAnchorEl(null)
  }

  const handleNotificationClick = async (notification: UiNotification) => {
    if (!notification.isRead) {
      await markAsRead(notification.id)
    }
    setSelectedNotificationId(notification.id)
    setDetailAnchorEl(dropdownRef.current)
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteNotification(id)
      if (selectedNotificationId === id) {
        setSelectedNotificationId(null)
        setDetailAnchorEl(null)
      }
    } catch (err) {
      console.error('Failed to delete notification', err)
    }
  }

  return (
    <ClickAwayListener onClickAway={() => {
      setIsOpen(false)
      setSelectedNotificationId(null)
      setDetailAnchorEl(null)
    }}>
      <Box
        ref={dropdownRef}
        sx={{
          position: 'relative',
          display: 'inline-block'
        }}
      >
        <IconButton 
          color="inherit" 
          onClick={(e) => {
            e.stopPropagation()
            setIsOpen(!isOpen)
          }}
          sx={{
            position: 'relative',
            '&:hover': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)'
            }
          }}
        >
          <Badge 
            badgeContent={unreadCount} 
            color="error"
            sx={{
              '& .MuiBadge-badge': {
                backgroundColor: '#22c55e',
                color: 'white',
                fontSize: '0.75rem',
                fontWeight: 600,
                minWidth: '18px',
                height: '18px'
              }
            }}
          >
            <NotificationsNoneIcon />
          </Badge>
        </IconButton>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '8px',
                zIndex: 1300
              }}
            >
              <Paper
                elevation={8}
                sx={{
                  width: 320,
                  maxHeight: 400,
                  backgroundColor: '#1a1a1a',
                  borderRadius: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  overflow: 'hidden',
                  position: 'relative',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: '-8px',
                    right: '20px',
                    width: '16px',
                    height: '16px',
                    backgroundColor: '#1a1a1a',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderBottom: 'none',
                    borderRight: 'none',
                    transform: 'rotate(45deg)',
                    zIndex: 1
                  }
                }}
              >
                {/* Header */}
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{
                    p: 2,
                    borderBottom: '1px solid #2d2d2d',
                    gap: 1,
                  }}
                >
                  <Box>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        color: 'white', 
                        fontWeight: 600,
                        fontSize: '1.1rem'
                      }}
                    >
                      Thông báo
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: 'rgba(255,255,255,0.5)' }}
                    >
                      Tổng {uiNotifications.length} thông báo
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1}>
                    <Tooltip title="Xem tất cả thông báo">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setIsOpen(false)
                          navigate('/notifications')
                        }}
                        sx={{
                          color: '#fff',
                          border: '1px solid rgba(255,255,255,0.3)',
                          borderRadius: 2,
                          width: 36,
                          height: 36,
                          '&:hover': {
                            borderColor: '#fff',
                            backgroundColor: 'rgba(255,255,255,0.08)'
                          }
                        }}
                      >
                        <DoubleCheckIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {unreadCount > 0 && (
                      <Tooltip title="Đọc tất cả thông báo">
                        <IconButton
                          size="small"
                          onClick={markAllAsRead}
                          sx={{
                            color: '#22c55e',
                            border: '1px solid rgba(34,197,94,0.4)',
                            borderRadius: 2,
                            width: 36,
                            height: 36,
                            '&:hover': {
                              color: '#fff',
                              backgroundColor: 'rgba(34,197,94,0.15)',
                              borderColor: '#22c55e'
                            }
                          }}
                        >
                          <MarkEmailReadIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                </Stack>

                {/* Notifications List */}
                <Box sx={{ maxHeight: 300, overflowY: 'auto' }}>
                  {loading ? (
                    <Box sx={{ p: 4, textAlign: 'center', color: '#888' }}>
                      <Typography variant="body2">Đang tải...</Typography>
                    </Box>
                  ) : uiNotifications.length === 0 ? (
                    <Box
                      sx={{
                        p: 4,
                        textAlign: 'center',
                        color: '#888'
                      }}
                    >
                      <Typography sx={{ fontSize: '2rem', mb: 1 }}>💤</Typography>
                      <Typography variant="body2">
                        Bạn chưa có thông báo nào
                      </Typography>
                    </Box>
                  ) : (
                    <Stack spacing={0}>
                      {uiNotifications.map((notification, index) => (
                        <Box
                          key={notification.id}
                          onClick={() => handleNotificationClick(notification)}
                          sx={{
                            p: 2,
                            cursor: 'pointer',
                            borderBottom: index < uiNotifications.length - 1 ? '1px solid #2d2d2d' : 'none',
                            backgroundColor: selectedNotification?.id === notification.id
                              ? 'rgba(94, 234, 212, 0.12)'
                              : notification.isRead
                                ? 'transparent'
                                : 'rgba(34, 197, 94, 0.1)',
                            transition: 'all 0.2s ease',
                            position: 'relative',
                            '&:hover': {
                              backgroundColor: 'rgba(255, 255, 255, 0.05)'
                            }
                          }}
                        >
                          <Stack direction="row" spacing={2} alignItems="flex-start">
                            {/* Icon */}
                            <Box
                              sx={{
                                width: 40,
                                height: 40,
                                borderRadius: '50%',
                                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.2rem',
                                flexShrink: 0
                              }}
                            >
                              {notification.icon}
                            </Box>

                            {/* Content */}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                  <Typography
                                    variant="subtitle2"
                                    sx={{
                                      color: 'white',
                                      fontWeight: 600,
                                      fontSize: '0.9rem',
                                      mb: 0.5,
                                      lineHeight: 1.3
                                    }}
                                  >
                                    {notification.title}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    sx={{
                                      color: '#aaa',
                                      fontSize: '0.8rem',
                                      lineHeight: 1.4,
                                      display: '-webkit-box',
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden'
                                    }}
                                  >
                                    {notification.description}
                                  </Typography>
                                </Box>
                                
                                {/* Time */}
                                <Stack direction="row" alignItems="center" spacing={1}>
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      color: '#666',
                                      fontSize: '0.7rem',
                                      whiteSpace: 'nowrap'
                                    }}
                                  >
                                    {notification.time}
                                  </Typography>
                                  <IconButton
                                    size="small"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleDelete(notification.id)
                                    }}
                                    sx={{
                                      color: 'rgba(255,255,255,0.4)',
                                      '&:hover': { color: '#f87171', backgroundColor: 'rgba(248,113,113,0.1)' }
                                    }}
                                  >
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </Stack>
                              </Stack>
                            </Box>

                            {/* Unread indicator */}
                            {!notification.isRead && (
                              <Box
                                sx={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  backgroundColor: '#22c55e',
                                  flexShrink: 0,
                                  mt: 1
                                }}
                              />
                            )}
                          </Stack>

                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>
              </Paper>
            </motion.div>
          )}
        </AnimatePresence>

        <Popover
          open={Boolean(selectedNotification)}
          anchorEl={detailAnchorEl}
          onClose={() => {
            setSelectedNotificationId(null)
            setDetailAnchorEl(null)
          }}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          disableRestoreFocus
          PaperProps={{
            sx: {
              width: 300,
              px: 2,
              py: 2,
              mt: 20,
              backgroundColor: '#1b1b1b',
              borderRadius: 2,
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#fff'
            }
          }}
        >
          {selectedNotification && (
            <Stack spacing={1.5}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {selectedNotification.title}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => {
                    setSelectedNotificationId(null)
                    setDetailAnchorEl(null)
                  }}
                  sx={{ color: 'rgba(255,255,255,0.6)', '&:hover': { color: '#fff' } }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Stack>
              <Typography variant="body2" sx={{ color: '#ddd', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                {selectedNotification.description || 'Không có nội dung chi tiết'}
              </Typography>
              <Stack direction="row" spacing={2} sx={{ color: '#888' }}>
                <Typography variant="caption">Loại: {selectedNotification.type}</Typography>
                <Typography variant="caption">{selectedNotification.time}</Typography>
              </Stack>
            </Stack>
          )}
        </Popover>
      </Box>
    </ClickAwayListener>
  )
}
