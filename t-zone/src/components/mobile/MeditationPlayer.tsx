import { 
  Box, 
  IconButton, 
  Stack, 
  Typography,
  Slider,
  CircularProgress
} from '@mui/material'
import { 
  ArrowBackIosNew,
  Pause,
  PlayArrow,
  SkipNext,
  SkipPrevious,
  Favorite,
  FavoriteBorder,
  Share
} from '@mui/icons-material'
import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { extractVideoId } from '../../utils/youtubeUtils'

interface MeditationPlayerProps {
  meditation: {
    id: string | number
    title?: string
    name?: string
    audioUrl?: string
    youtubeUrl?: string
    imageUrl?: string
    thumbnail?: string
    duration?: number | string
    description?: string
    category?: string
  }
  onBack: () => void
  onComplete?: () => void
}

// Convert Google Drive URL to direct download link
const convertGoogleDriveUrl = (url: string): string => {
  if (!url || typeof url !== 'string') return url
  
  // Check if it's a Google Drive URL
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  if (driveMatch && driveMatch[1]) {
    const fileId = driveMatch[1]
    // Convert to direct download URL
    return `https://drive.google.com/uc?export=download&id=${fileId}`
  }
  
  // Check for Google Drive share link format
  const shareMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/)
  if (shareMatch && shareMatch[1]) {
    const fileId = shareMatch[1]
    return `https://drive.google.com/uc?export=download&id=${fileId}`
  }
  
  return url
}

export function MeditationPlayer({ meditation, onBack, onComplete }: MeditationPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const youtubeIframeRef = useRef<HTMLDivElement>(null)
  const youtubePlayerRef = useRef<any>(null)
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef<number | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [meditationDuration, setMeditationDuration] = useState(0) // Duration in seconds from meditation.duration
  const [isFavorite, setIsFavorite] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isYouTube, setIsYouTube] = useState(false)
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null)

  // Format time helper
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // Calculate meditation duration from meditation.duration (in minutes)
  useEffect(() => {
    const durationMinutes = typeof meditation.duration === 'number' 
      ? meditation.duration 
      : typeof meditation.duration === 'string' 
        ? parseInt(meditation.duration, 10) 
        : 10 // default 10 minutes
    
    const durationSeconds = durationMinutes * 60
    setMeditationDuration(durationSeconds)
    setDuration(durationSeconds) // Set as initial duration for display
    console.log('⏱️ Meditation duration set to:', durationMinutes, 'minutes (', durationSeconds, 'seconds)')
  }, [meditation.duration])

  // Check if audioUrl or youtubeUrl is YouTube
  useEffect(() => {
    const urlToCheck = meditation.audioUrl || meditation.youtubeUrl
    if (!urlToCheck) {
      setIsYouTube(false)
      setYoutubeVideoId(null)
      return
    }

    const videoId = extractVideoId(urlToCheck)
    if (videoId) {
      setIsYouTube(true)
      setYoutubeVideoId(videoId)
    } else {
      setIsYouTube(false)
      setYoutubeVideoId(null)
    }
  }, [meditation.audioUrl, meditation.youtubeUrl])

  // Timer to track meditation duration and auto-complete
  useEffect(() => {
    if (!isPlaying || meditationDuration === 0) {
      // Clear timer when paused or no duration
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
      startTimeRef.current = null
      return
    }

    // Start timer when playing
    if (!startTimeRef.current) {
      startTimeRef.current = Date.now() - (currentTime * 1000) // Account for current time
    }

    timerIntervalRef.current = setInterval(() => {
      if (!startTimeRef.current) return

      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
      const newCurrentTime = Math.min(elapsed, meditationDuration)
      
      setCurrentTime(newCurrentTime)

      // Auto-complete when time is up
      if (newCurrentTime >= meditationDuration) {
        console.log('⏰ Meditation duration completed!')
        // Stop timer
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current)
          timerIntervalRef.current = null
        }
        startTimeRef.current = null
        
        // Stop playback
        setIsPlaying(false)
        if (isYouTube && youtubePlayerRef.current) {
          try {
            youtubePlayerRef.current.pauseVideo()
          } catch (error) {
            console.error('Error pausing YouTube video:', error)
          }
        } else if (audioRef.current) {
          audioRef.current.pause()
        }
        
        // Complete meditation
        if (onComplete) {
          onComplete()
        }
      }
    }, 1000)

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
    }
  }, [isPlaying, meditationDuration, currentTime, isYouTube, onComplete])

  // Initialize YouTube IFrame API
  useEffect(() => {
    if (!isYouTube || !youtubeVideoId) return

    let isMounted = true

    // Function to initialize YouTube player
    const initYouTubePlayer = () => {
      if (!youtubeIframeRef.current || !youtubeVideoId || !isMounted) return
      
      // Destroy existing player if any
      if (youtubePlayerRef.current) {
        try {
          youtubePlayerRef.current.destroy()
        } catch (error) {
          // Ignore errors
        }
      }

      try {
        youtubePlayerRef.current = new window.YT.Player(youtubeIframeRef.current, {
          videoId: youtubeVideoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            modestbranding: 1,
            rel: 0,
            showinfo: 0,
            mute: 0, // Unmute for audio - IMPORTANT!
            enablejsapi: 1,
            playsinline: 1,
            fs: 0,
            cc_load_policy: 0,
            iv_load_policy: 3,
            origin: window.location.origin
          },
          events: {
            onReady: (event: any) => {
              if (!isMounted) return
              try {
                const videoDuration = event.target.getDuration()
                // Don't override meditation duration, just log video duration
                console.log('✅ YouTube player ready, video duration:', videoDuration, 'meditation duration:', meditationDuration)
                setIsLoading(false)
                // Ensure video is unmuted, volume is set, and paused initially
                event.target.setVolume(100)
                event.target.unMute()
                event.target.pauseVideo()
                console.log('✅ YouTube player ready, muted:', event.target.isMuted(), 'volume:', event.target.getVolume())
              } catch (error) {
                console.error('Error getting duration:', error)
                setIsLoading(false)
              }
            },
            onStateChange: (event: any) => {
              if (!isMounted) return
              // YT.PlayerState.PLAYING = 1
              // YT.PlayerState.PAUSED = 2
              // YT.PlayerState.ENDED = 0
              // YT.PlayerState.BUFFERING = 3
              // YT.PlayerState.CUED = 5
              if (event.data === 1) {
                // Video is playing - ensure it's unmuted and volume is set
                try {
                  event.target.setVolume(100)
                  if (event.target.isMuted()) {
                    event.target.unMute()
                    console.log('🔊 Unmuted YouTube video')
                  }
                  console.log('▶️ YouTube video playing - muted:', event.target.isMuted(), 'volume:', event.target.getVolume())
                } catch (error) {
                  console.error('Error setting audio:', error)
                }
                setIsPlaying(true)
              } else if (event.data === 2) {
                setIsPlaying(false)
                console.log('⏸️ YouTube video paused')
              } else if (event.data === 0) {
                setIsPlaying(false)
                setCurrentTime(0)
                console.log('⏹️ YouTube video ended')
                if (onComplete) {
                  onComplete()
                }
              }
            },
            onError: (event: any) => {
              console.error('❌ YouTube player error:', event.data)
              setIsLoading(false)
            }
          }
        })
      } catch (error) {
        console.error('Error creating YouTube player:', error)
        setIsLoading(false)
      }
    }

    // Load YouTube IFrame API if not already loaded
    if (!window.YT) {
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      const firstScriptTag = document.getElementsByTagName('script')[0]
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag)

      window.onYouTubeIframeAPIReady = () => {
        if (isMounted) {
          initYouTubePlayer()
        }
      }
    } else {
      // API already loaded, create player directly
      // Small delay to ensure iframe is ready
      setTimeout(() => {
        if (isMounted) {
          initYouTubePlayer()
        }
      }, 100)
    }

    // Note: Current time is now managed by the meditation timer, not YouTube player time
    // This ensures meditation completes based on meditation.duration, not video length

    return () => {
      isMounted = false
      if (youtubePlayerRef.current) {
        try {
          youtubePlayerRef.current.destroy()
        } catch (error) {
          // Ignore errors
        }
        youtubePlayerRef.current = null
      }
    }
  }, [isYouTube, youtubeVideoId, meditationDuration])

  // Initialize audio (for non-YouTube URLs)
  useEffect(() => {
    if (isYouTube || !audioRef.current || !meditation.audioUrl) {
      // If no audioUrl and not YouTube, set loading to false
      if (!isYouTube && !meditation.audioUrl) {
        setIsLoading(false)
      }
      return
    }

    const audio = audioRef.current

    const handleLoadedMetadata = () => {
      // Don't override meditation duration, just use it for display if no meditation duration
      if (meditationDuration === 0) {
        setDuration(audio.duration)
      }
      setIsLoading(false)
    }

    // Note: Current time is now managed by the meditation timer
    // Audio time update is not used to avoid conflicts with meditation duration

    const handleEnded = () => {
      // Audio ended - but meditation timer will handle completion
      // Only complete if meditation duration is not set (use audio duration)
      if (meditationDuration === 0) {
        setIsPlaying(false)
        setCurrentTime(0)
        if (onComplete) {
          onComplete()
        }
      }
    }

    const handleError = (event: Event) => {
      const error = event.target as HTMLAudioElement
      const errorMessage = error.error 
        ? `Error code: ${error.error?.code || 'unknown'}` 
        : 'Unknown error'
      
      const isGoogleDrive = meditation.audioUrl?.includes('drive.google.com') || false
      const convertedUrl = (isGoogleDrive && meditation.audioUrl) ? convertGoogleDriveUrl(meditation.audioUrl) : meditation.audioUrl
      
      console.error('Error loading audio:', {
        originalUrl: meditation.audioUrl,
        convertedUrl: isGoogleDrive ? convertedUrl : undefined,
        error: errorMessage,
        networkState: error.networkState,
        readyState: error.readyState,
        isGoogleDrive
      })
      
      setIsLoading(false)
      
      // Network state 3 = NETWORK_NO_SOURCE means no source could be loaded
      if (error.networkState === 3) {
        if (isGoogleDrive) {
          console.warn('⚠️ Google Drive URL không thể phát trực tiếp do CORS. Vui lòng:')
          console.warn('1. Chuyển file sang Cloudinary hoặc storage khác')
          console.warn('2. Hoặc sử dụng YouTube URL thay thế')
          console.warn('3. Hoặc đảm bảo file Google Drive được chia sẻ công khai và sử dụng direct link')
        } else {
          console.warn('Audio source could not be loaded. URL may be invalid or inaccessible.')
        }
        // Don't show alert - let user try to play, timer will still work
      }
    }

    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    // Removed timeupdate listener - using meditation timer instead
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('error', handleError)

    // Convert Google Drive URL to direct download link if needed
    const audioUrl = convertGoogleDriveUrl(meditation.audioUrl)
    
    // Load audio
    audio.src = audioUrl
    audio.load()

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      // Removed timeupdate listener
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('error', handleError)
    }
  }, [meditation.audioUrl, isYouTube, meditationDuration, onComplete])

  // Play/Pause handler
  const togglePlayPause = async () => {
    if (isYouTube && youtubePlayerRef.current) {
      try {
        if (isPlaying) {
          youtubePlayerRef.current.pauseVideo()
          // Reset timer when paused
          startTimeRef.current = null
        } else {
          // Ensure volume is set and unmute before playing
          youtubePlayerRef.current.setVolume(100)
          youtubePlayerRef.current.unMute()
          console.log('🔊 Setting volume to 100 and unmuting before play')
          // Small delay to ensure unmute is processed
          setTimeout(() => {
            if (youtubePlayerRef.current) {
              youtubePlayerRef.current.playVideo()
              console.log('▶️ Playing video, muted:', youtubePlayerRef.current.isMuted(), 'volume:', youtubePlayerRef.current.getVolume())
            }
          }, 100)
        }
      } catch (error) {
        console.error('Error controlling YouTube video:', error)
      }
      return
    }

    if (!audioRef.current) return

    try {
      if (isPlaying) {
        audioRef.current.pause()
      } else {
        await audioRef.current.play()
      }
      setIsPlaying(!isPlaying)
    } catch (error) {
      console.error('Error playing audio:', error)
      alert('Không thể phát âm thanh. Vui lòng thử lại.')
    }
  }

  const clampTime = (value: number) => {
    const upperBound = meditationDuration || duration || 0
    if (upperBound <= 0) return 0
    return Math.max(0, Math.min(value, upperBound))
  }

  const applySeekTime = (seconds: number) => {
    const clamped = clampTime(seconds)
    setCurrentTime(clamped)

    if (isPlaying) {
      startTimeRef.current = Date.now() - clamped * 1000
    } else {
      startTimeRef.current = null
    }
  }

  // Seek handler
  const handleSeek = (_event: Event, newValue: number | number[]) => {
    const seekTime = Array.isArray(newValue) ? newValue[0] : newValue
    const clamped = clampTime(seekTime)
    
    if (isYouTube && youtubePlayerRef.current) {
      try {
        youtubePlayerRef.current.seekTo(clamped, true)
        applySeekTime(clamped)
      } catch (error) {
        console.error('Error seeking YouTube video:', error)
      }
      return
    }

    if (!audioRef.current) return
    audioRef.current.currentTime = clamped
    applySeekTime(clamped)
  }

  // Skip backward 10 seconds
  const handleSkipBackward = () => {
    const newTime = clampTime(currentTime - 10)

    if (isYouTube && youtubePlayerRef.current) {
      try {
        youtubePlayerRef.current.seekTo(newTime, true)
        applySeekTime(newTime)
      } catch (error) {
        console.error('Error seeking YouTube video:', error)
      }
      return
    }

    if (!audioRef.current) return
    audioRef.current.currentTime = newTime
    applySeekTime(newTime)
  }

  // Skip forward 10 seconds
  const handleSkipForward = () => {
    const newTime = clampTime(currentTime + 10)

    if (isYouTube && youtubePlayerRef.current) {
      try {
        youtubePlayerRef.current.seekTo(newTime, true)
        applySeekTime(newTime)
      } catch (error) {
        console.error('Error seeking YouTube video:', error)
      }
      return
    }

    if (!audioRef.current) return
    audioRef.current.currentTime = newTime
    applySeekTime(newTime)
  }

  // Toggle favorite
  const handleToggleFavorite = () => {
    setIsFavorite(!isFavorite)
    // TODO: Save to Firebase user favorites
  }

  // Share handler
  const handleShare = async () => {
    const meditationTitle = meditation.title || meditation.name || 'Bài thiền'
    if (navigator.share) {
      try {
        await navigator.share({
          title: meditationTitle,
          text: `Đang nghe: ${meditationTitle}`,
          url: window.location.href
        })
      } catch (error) {
        console.log('Error sharing:', error)
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href)
      alert('Đã sao chép link vào clipboard!')
    }
  }

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      width: '100vw',
      background: 'linear-gradient(135deg, #2A2A2A 0%, #1A1A1A 100%)',
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overflow: 'auto',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Header */}
      <Stack 
        direction="row" 
        alignItems="center" 
        spacing={2} 
        sx={{ 
          p: 2,
          position: 'relative',
          zIndex: 1
        }}
      >
        <IconButton 
          onClick={onBack}
          sx={{
            color: '#F0F5F5',
            '&:hover': {
              background: 'rgba(255, 255, 255, 0.1)'
            }
          }}
        >
          <ArrowBackIosNew fontSize="small" />
        </IconButton>
        <Typography 
          variant="h6" 
          fontWeight={600} 
          sx={{ 
            flex: 1,
            color: '#F0F5F5',
            textAlign: 'center',
            fontFamily: 'Poppins, Inter, sans-serif'
          }}
        >
          {meditation.title || meditation.name || 'Pháp Thiền Thức Tỉnh'}
        </Typography>
        <Box sx={{ width: 40 }} /> {/* Spacer for centering */}
      </Stack>

      {/* Main Content */}
      <Box sx={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center',
        px: 3,
        py: 4
      }}>
        {/* Circular Graphic with Image */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          style={{
            width: '280px',
            height: '280px',
            borderRadius: '50%',
            border: '3px solid #B8E986',
            boxShadow: '0 0 40px rgba(184, 233, 134, 0.5)',
            position: 'relative',
            marginBottom: '24px',
            overflow: 'hidden'
          }}
        >
          {(meditation.imageUrl || meditation.thumbnail) ? (
            <Box
              component="img"
              src={meditation.imageUrl || meditation.thumbnail}
              alt={meditation.title || meditation.name || 'Meditation'}
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                borderRadius: '50%'
              }}
            />
          ) : (
            <Box sx={{
              width: '100%',
              height: '100%',
              background: 'radial-gradient(circle at 30% 50%, rgba(255, 215, 0, 0.3) 0%, rgba(0, 0, 0, 0.8) 70%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Typography sx={{ color: '#F0F5F5', fontSize: '48px' }}>🧘</Typography>
            </Box>
          )}
        </motion.div>

        {/* Description/Category Text Below Circle */}
        <Typography 
          variant="body1" 
          sx={{ 
            color: '#F0F5F5',
            fontSize: '16px',
            fontWeight: 500,
            textAlign: 'center',
            mb: 4,
            px: 2,
            maxWidth: '300px'
          }}
        >
          {meditation.description || meditation.category || 'Hướng dẫn thiền'}
        </Typography>

        {/* Action Icons */}
        <Stack direction="row" spacing={3} sx={{ mb: 4, justifyContent: 'center', alignItems: 'center' }}>
          <IconButton
            onClick={handleToggleFavorite}
            sx={{
              color: isFavorite ? '#FF6B6B' : '#F0F5F5',
              padding: 1,
              background: 'transparent',
              '&:hover': {
                background: 'transparent',
                opacity: 0.8
              }
            }}
          >
            {isFavorite ? <Favorite /> : <FavoriteBorder />}
          </IconButton>
          <IconButton
            onClick={handleShare}
            sx={{
              color: '#F0F5F5',
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: '50%',
              padding: 1.5,
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.2)'
              }
            }}
          >
            <Share />
          </IconButton>
        </Stack>

        {/* Audio Progress Bar */}
        <Box sx={{ width: '100%', maxWidth: '400px', px: 2, mb: 3 }}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <Typography 
              variant="caption" 
              sx={{ 
                color: '#F0F5F5',
                minWidth: '45px',
                fontFamily: 'monospace',
                fontSize: '14px'
              }}
            >
              {formatTime(currentTime)}
            </Typography>
            <Slider
              value={currentTime}
              max={duration || 100}
              onChange={handleSeek}
              sx={{
                flex: 1,
                color: '#B8E986',
                '& .MuiSlider-thumb': {
                  width: 16,
                  height: 16,
                  background: '#F0F5F5',
                  boxShadow: '0 0 8px rgba(240, 245, 245, 0.5)',
                  '&:hover': {
                    boxShadow: '0 0 12px rgba(240, 245, 245, 0.8)'
                  }
                },
                '& .MuiSlider-track': {
                  height: 4,
                  background: '#B8E986'
                },
                '& .MuiSlider-rail': {
                  height: 4,
                  background: 'rgba(255, 255, 255, 0.2)'
                }
              }}
            />
            <Typography 
              variant="caption" 
              sx={{ 
                color: '#F0F5F5',
                minWidth: '45px',
                fontFamily: 'monospace',
                fontSize: '14px',
                textAlign: 'right'
              }}
            >
              {formatTime(duration)}
            </Typography>
          </Stack>
        </Box>

        {/* Playback Controls */}
        <Stack direction="row" alignItems="center" spacing={3} sx={{ mb: 4 }}>
          <IconButton
            onClick={handleSkipBackward}
            sx={{
              color: '#F0F5F5',
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.1)'
              }
            }}
          >
            <SkipPrevious />
          </IconButton>
          <IconButton
            onClick={togglePlayPause}
            disabled={isLoading || (!meditation.audioUrl && !isYouTube)}
            sx={{
              color: '#F0F5F5',
              background: 'rgba(255, 255, 255, 0.15)',
              width: 64,
              height: 64,
              borderRadius: '50%',
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.25)'
              },
              '&:disabled': {
                opacity: 0.5
              }
            }}
          >
            {isLoading ? (
              <CircularProgress size={24} sx={{ color: '#F0F5F5' }} />
            ) : isPlaying ? (
              <Pause sx={{ fontSize: 32 }} />
            ) : (
              <PlayArrow sx={{ fontSize: 32 }} />
            )}
          </IconButton>
          <IconButton
            onClick={handleSkipForward}
            sx={{
              color: '#F0F5F5',
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.1)'
              }
            }}
          >
            <SkipNext />
          </IconButton>
        </Stack>
      </Box>

      {/* Hidden Audio Element (for non-YouTube URLs) */}
      {!isYouTube && (
        <audio
          ref={audioRef}
          preload="metadata"
          style={{ display: 'none' }}
        />
      )}

      {/* Hidden YouTube IFrame (for YouTube URLs) - Must be empty for YouTube Player API */}
      {isYouTube && youtubeVideoId && (
        <div
          ref={youtubeIframeRef}
          style={{
            position: 'absolute',
            width: '1px',
            height: '1px',
            opacity: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
            zIndex: -1
          }}
        />
      )}
    </Box>
  )
}

// Extend Window interface for YouTube IFrame API
declare global {
  interface Window {
    YT: any
    onYouTubeIframeAPIReady: () => void
  }
}

