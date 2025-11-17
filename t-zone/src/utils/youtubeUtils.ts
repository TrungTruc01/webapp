/**
 * Utility functions for extracting YouTube video chapters and information
 */
import { getApiBase } from './apiConfig'

export interface YouTubeChapter {
  title: string
  startTime: number // in seconds
  endTime?: number // in seconds
}

export interface YouTubeVideoInfo {
  videoId: string
  title: string
  description: string
  duration?: number
  chapters: YouTubeChapter[]
}

export interface PipedAudioStream {
  url: string
  bitrate?: number
  codec?: string
  format?: string
  mimeType?: string
  audioTrackType?: string
  quality?: string
}

export interface PipedStreamsResponse {
  audioStreams?: PipedAudioStream[]
}

/**
 * Extract video ID from YouTube URL
 */
export function extractVideoId(url: string): string | null {
  if (!url) return null

  // Handle various YouTube URL formats
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([^&\n?#\/]+)/,
    /youtube\.com\/watch\?.*v=([^&\n?#]+)/
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match && match[1]) {
      return match[1]
    }
  }

  return null
}

/**
 * Parse time string (HH:MM:SS or MM:SS or SS) to seconds
 */
function parseTimeToSeconds(timeStr: string): number {
  const cleaned = timeStr.trim()
  const parts = cleaned.split(':').map(Number)
  
  if (parts.length === 1) {
    // Just seconds
    return parts[0] || 0
  } else if (parts.length === 2) {
    // MM:SS
    return (parts[0] || 0) * 60 + (parts[1] || 0)
  } else if (parts.length === 3) {
    // HH:MM:SS
    return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0)
  }
  
  return 0
}

/**
 * Extract chapters from YouTube video description
 * Supports formats like:
 * - 0:00 Chapter 1
 * - 00:00:00 Chapter 1
 * - 1:23 - Chapter Name
 * - Chapter 1 (0:00)
 * - 0:00:00 - Chapter Name
 */
export function parseChaptersFromDescription(description: string): YouTubeChapter[] {
  const chapters: YouTubeChapter[] = []
  
  if (!description) return chapters

  // Multiple patterns to match different timestamp formats
  const patterns = [
    // Pattern 1: 0:00 Chapter Name or 00:00:00 Chapter Name (time at start)
    /^(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:[-–—•]\s*)?(.+?)(?:\s*\(.*?\))?$/gm,
    
    // Pattern 2: Chapter Name - 0:00 (time at end)
    /^(.+?)\s*[-–—•]\s*(\d{1,2}:\d{2}(?::\d{2})?)$/gm,
    
    // Pattern 3: Chapter Name (0:00) (time in parentheses)
    /^(.+?)\s*\((\d{1,2}:\d{2}(?::\d{2})?)\)$/gm,
    
    // Pattern 4: 0:00 Chapter Name (with optional leading number/dot)
    /^(?:\d+[\.\)]\s*)?(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:[-–—•]\s*)?(.+?)$/gm
  ]

  const lines = description.split('\n')
  const foundTimes = new Set<number>() // To avoid duplicates
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line.length < 3) continue

    for (const pattern of patterns) {
      pattern.lastIndex = 0 // Reset regex
      const match = pattern.exec(line)
      
      if (match) {
        let startTime: number
        let title: string
        
        // Determine which group is time and which is title
        if (match[1] && match[1].includes(':')) {
          // Time is in first group
          startTime = parseTimeToSeconds(match[1])
          title = (match[2] || match[3] || '').trim()
        } else if (match[2] && match[2].includes(':')) {
          // Time is in second group
          startTime = parseTimeToSeconds(match[2])
          title = (match[1] || '').trim()
        } else {
          continue
        }
      
        // Clean up title - remove extra spaces, parentheses with time, etc.
        title = title
          .replace(/\s*\([\d:]+\)\s*/g, '') // Remove time in parentheses
          .replace(/\s*[-–—•]\s*[\d:]+\s*$/g, '') // Remove time at end
          .trim()
        
        // Validate
        if (title && title.length > 0 && startTime >= 0 && !foundTimes.has(startTime)) {
          chapters.push({ title, startTime })
          foundTimes.add(startTime)
          break // Found a match, move to next line
        }
      }
    }
  }

  // Sort by start time
  chapters.sort((a, b) => a.startTime - b.startTime)

  // Remove duplicates (same start time)
  const uniqueChapters: YouTubeChapter[] = []
  const seenTimes = new Set<number>()
  for (const chapter of chapters) {
    if (!seenTimes.has(chapter.startTime)) {
      uniqueChapters.push(chapter)
      seenTimes.add(chapter.startTime)
    }
  }

  // Calculate end times (next chapter's start time)
  for (let i = 0; i < uniqueChapters.length; i++) {
    if (i < uniqueChapters.length - 1) {
      uniqueChapters[i].endTime = uniqueChapters[i + 1].startTime
    }
  }

  return uniqueChapters
}

/**
 * Get YouTube video thumbnail URL
 * YouTube provides thumbnails in multiple sizes
 */
export function getYouTubeThumbnail(videoId: string, quality: 'default' | 'medium' | 'high' | 'maxres' = 'high'): string {
  if (!videoId) return ''
  
  // YouTube thumbnail URL format: https://img.youtube.com/vi/{VIDEO_ID}/{QUALITY}default.jpg
  const qualityMap = {
    default: 'default',
    medium: 'mqdefault',
    high: 'hqdefault',
    maxres: 'maxresdefault'
  }
  
  return `https://img.youtube.com/vi/${videoId}/${qualityMap[quality]}.jpg`
}

/**
 * Fetch YouTube video duration from video page
 */
async function fetchYouTubeDuration(videoId: string): Promise<number | null> {
  try {
    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`
    const proxyUrls = [
      `https://api.allorigins.win/get?url=${encodeURIComponent(videoUrl)}`,
      `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(videoUrl)}`,
      `https://r.jina.ai/https://www.youtube.com/watch?v=${videoId}`
    ]
    
    for (const proxyUrl of proxyUrls) {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 5000)
        
        let response: Response | null = null
        try {
          response = await fetch(proxyUrl, {
            signal: controller.signal,
            headers: { 'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' },
            mode: 'cors',
            credentials: 'omit'
          })
        } catch {
          clearTimeout(timeoutId)
          continue
        }
        
        clearTimeout(timeoutId)
        if (!response || !response.ok) continue
        
        let html = ''
        try {
          if (proxyUrl.includes('allorigins.win')) {
            const data = await response.json()
            html = data.contents || ''
          } else {
            html = await response.text()
          }
        } catch {
          continue
        }
        
        if (!html || html.length < 100) continue
        
        // Try to extract duration from various patterns in HTML
        const durationPatterns = [
          /"lengthSeconds":\s*"(\d+)"/i,
          /"lengthSeconds":\s*(\d+)/i,
          /"approxDurationMs":\s*"(\d+)"/i,
          /"approxDurationMs":\s*(\d+)/i,
          /"videoDetails":\s*\{[^}]*"lengthSeconds":\s*"(\d+)"/i,
          /"videoDetails":\s*\{[^}]*"lengthSeconds":\s*(\d+)/i
        ]
        
        for (const pattern of durationPatterns) {
          const match = html.match(pattern)
          if (match && match[1]) {
            const seconds = parseInt(match[1], 10)
            if (!isNaN(seconds) && seconds > 0) {
              return seconds
            }
          }
        }
        
        // Try to find in ytInitialPlayerResponse
        const playerResponseMatch = html.match(/"lengthSeconds":\s*"?(\d+)"?/i)
        if (playerResponseMatch && playerResponseMatch[1]) {
          const seconds = parseInt(playerResponseMatch[1], 10)
          if (!isNaN(seconds) && seconds > 0) {
            return seconds
          }
        }
        
        break // Got HTML but no duration found
      } catch {
        continue
      }
    }
    
    return null
  } catch (error) {
    console.debug('Could not fetch YouTube duration:', error)
    return null
  }
}

/**
 * Fetch YouTube video information using oEmbed API
 * This is a public API that doesn't require authentication
 */
export async function fetchYouTubeVideoInfo(videoId: string): Promise<Partial<YouTubeVideoInfo>> {
  try {
    // Use oEmbed API to get basic video info
    const oEmbedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
    
    const response = await fetch(oEmbedUrl)
    if (!response.ok) {
      throw new Error('Failed to fetch video info')
    }

    const data = await response.json()
    
    // Try to get duration from video page
    const durationSeconds = await fetchYouTubeDuration(videoId)
    
    return {
      videoId,
      title: data.title || '',
      description: '', // oEmbed doesn't provide description
      duration: durationSeconds || undefined
    }
  } catch (error) {
    console.error('Error fetching YouTube video info:', error)
    return {
      videoId,
      title: '',
      description: ''
    }
  }
}

/**
 * Fetch direct audio stream URL via Piped API
 * Returns highest bitrate stream available
 */
export async function fetchYouTubeAudioStream(videoId: string): Promise<string> {
  if (!videoId) {
    throw new Error('Missing video ID')
  }

  const API_BASE = getApiBase()

  if (!API_BASE) {
    throw new Error('API base URL is not configured')
  }

  const { getFirebase } = await import('../lib/firebase')
  const { auth } = getFirebase()
  const token = await auth.currentUser?.getIdToken()

  if (!token) {
    throw new Error('Bạn cần đăng nhập để tải âm thanh từ YouTube.')
  }

  const response = await fetch(`${API_BASE}/api/youtube/audio-stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ videoId })
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Không thể lấy audio stream từ YouTube' }))
    throw new Error(error.message || 'Không thể lấy audio stream từ YouTube')
  }

  const result = await response.json()

  if (!result.success || !result.audioStreamUrl) {
    throw new Error(result.message || 'Không tìm thấy audio stream hợp lệ')
  }

  return result.audioStreamUrl as string
}

/**
 * Fetch YouTube video page to extract chapters
 * Uses multiple methods to get chapters
 * 
 * IMPORTANT: CORS errors in browser console are EXPECTED and SAFE TO IGNORE.
 * - Browser will log CORS errors when proxies fail - this is normal browser behavior
 * - These errors cannot be completely suppressed (they come from browser's network layer)
 * - Code handles all errors gracefully and continues to work normally
 * - If all proxies fail, function returns empty array and user can add exercises manually
 * 
 * The function tries multiple proxies and continues even if some fail.
 */
export async function fetchYouTubeChapters(videoId: string): Promise<YouTubeChapter[]> {
  try {
    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`
    
    // Method 1: Try to get chapters from YouTube's structured data via proxy
    // YouTube embeds chapter information in the page
    // Try multiple proxy services as fallback
    // NOTE: These proxies often fail due to CORS/rate limiting - this is EXPECTED
    // Network errors in console are from browser's DevTools and cannot be suppressed
    // They are SAFE TO IGNORE - code handles them gracefully
    const proxyUrls = [
      `https://api.allorigins.win/get?url=${encodeURIComponent(videoUrl)}`,
      `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(videoUrl)}`,
      `https://r.jina.ai/https://www.youtube.com/watch?v=${videoId}`,
      `https://cors-anywhere.herokuapp.com/${videoUrl}` // May not work, but try
    ]
    
    for (const proxyUrl of proxyUrls) {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout (reduced to fail faster)
        
        // Wrap fetch in try-catch to catch network errors early
        // Note: CORS errors will still appear in browser console (this is browser behavior)
        // but we handle them gracefully and continue to next proxy
        let response: Response | null = null
        try {
          response = await fetch(proxyUrl, {
            signal: controller.signal,
            headers: {
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
            },
            // Add mode to handle CORS more gracefully
            mode: 'cors',
            credentials: 'omit'
          })
        } catch (fetchError: any) {
          // Catch network errors (CORS, ERR_HTTP2_PROTOCOL_ERROR, ERR_QUIC_PROTOCOL_ERROR, etc.)
          // These are expected due to CORS/network issues and should be silently ignored
          // Browser will still log CORS errors in console - this is normal and can be ignored
          clearTimeout(timeoutId)
          continue // Silently skip to next proxy
        }
        
        clearTimeout(timeoutId)
        
        if (!response || !response.ok) {
          // Silently skip failed proxies (403, etc. are common)
          continue
        }
        
        let html = ''
        try {
          if (proxyUrl.includes('allorigins.win')) {
            const data = await response.json()
            html = data.contents || ''
          } else if (proxyUrl.includes('codetabs.com')) {
            html = await response.text()
          } else {
            html = await response.text()
          }
        } catch (parseError) {
          // Silently skip parsing errors
          continue
        }
        
        if (!html || html.length < 100) {
          // Silently skip if HTML is too short
          continue
        }
        
        // Method 1a: Extract from YouTube's chapter JSON in page
        // YouTube stores chapters in ytInitialData or ytInitialPlayerResponse
        const ytDataPatterns = [
          /"chapters":\s*(\[[^\]]+\])/i,
          /"chapterRenderer":\s*\{[^}]*"title":\s*\{[^}]*"simpleText":\s*"([^"]+)"/gi,
          /ytInitialData["\s]*[:=]["\s]*({.+?});/s
        ]
        
        for (const pattern of ytDataPatterns) {
          const match = html.match(pattern)
          if (match) {
            try {
              // Try to parse as JSON
              if (match[1] && match[1].startsWith('[')) {
                const chapters = JSON.parse(match[1])
                if (Array.isArray(chapters) && chapters.length > 0) {
                  return chapters.map((ch: any) => ({
                    title: ch.title?.simpleText || ch.title || '',
                    startTime: ch.startTimeSeconds || ch.startTime || 0
                  })).filter((ch: YouTubeChapter) => ch.title && ch.startTime >= 0)
                }
              }
            } catch (e) {
              // Continue to next method
            }
          }
        }
        
        // Method 1b: Extract description from page
        const descriptionPatterns = [
          /"shortDescription":"([^"]+)"/i,
          /"description":"([^"]+)"/i,
          /<meta\s+name="description"\s+content="([^"]+)"/i
        ]
        
        for (const pattern of descriptionPatterns) {
          const match = html.match(pattern)
          if (match && match[1]) {
            let description = match[1]
              .replace(/\\n/g, '\n')
              .replace(/\\"/g, '"')
              .replace(/\\u([0-9a-fA-F]{4})/g, (_, code) => String.fromCharCode(parseInt(code, 16)))
            
            const chapters = parseChaptersFromDescription(description)
            if (chapters.length > 0) {
              return chapters
            }
          }
        }
        
        // Method 1c: Look for chapter markers in HTML
        const chapterMarkers = html.matchAll(/"chapterRenderer"[^}]*"title"[^}]*"simpleText":"([^"]+)"[^}]*"startTimeSeconds":(\d+)/gi)
        const foundChapters: YouTubeChapter[] = []
        for (const marker of chapterMarkers) {
          foundChapters.push({
            title: marker[1],
            startTime: parseInt(marker[2], 10)
          })
        }
        if (foundChapters.length > 0) {
          // Sort and calculate end times
          foundChapters.sort((a, b) => a.startTime - b.startTime)
          for (let i = 0; i < foundChapters.length; i++) {
            if (i < foundChapters.length - 1) {
              foundChapters[i].endTime = foundChapters[i + 1].startTime
            }
          }
          return foundChapters
        }
        
        // If we got HTML but no chapters, break to avoid trying other proxies
        break
      } catch (proxyError: any) {
        // Silently continue to next proxy if this one fails
        // Network errors (ERR_QUIC_PROTOCOL_ERROR, 403, etc.) are common and expected
        // Only log if it's not a network/abort error
        if (proxyError.name !== 'AbortError' && 
            !proxyError.message?.includes('Failed to fetch') &&
            !proxyError.message?.includes('ERR_')) {
          // Only log unexpected errors
          console.debug(`Proxy failed (expected):`, proxyError.name || 'Network error')
        }
        continue
      }
    }
    
    // If all proxies failed, return empty array silently
    // This is expected behavior due to CORS restrictions
    // User can manually add chapters or paste description
    return []
  } catch (error) {
    // Only log unexpected errors, not network/CORS errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      // Network error - expected, don't log
      return []
    }
    console.error('Unexpected error fetching YouTube chapters:', error)
    return []
  }
}

/**
 * Main function to extract chapters from YouTube URL
 * Combines all methods to get the best result
 */
export async function extractYouTubeChapters(url: string): Promise<{
  videoId: string | null
  title: string
  chapters: YouTubeChapter[]
  error?: string
}> {
  const videoId = extractVideoId(url)
  
  if (!videoId) {
    return {
      videoId: null,
      title: '',
      chapters: [],
      error: 'Không thể lấy Video ID từ URL'
    }
  }

  try {
    // Get basic video info
    const videoInfo = await fetchYouTubeVideoInfo(videoId)
    
    // Try to get chapters
    let chapters = await fetchYouTubeChapters(videoId)
    
    // If no chapters found, return empty array
    // User can manually add exercises
    
    return {
      videoId,
      title: videoInfo.title || 'Video YouTube',
      chapters: chapters.length > 0 ? chapters : [],
      error: chapters.length === 0 ? 'Không tìm thấy chapters trong video. Bạn có thể thêm bài tập thủ công.' : undefined
    }
  } catch (error) {
    console.error('Error extracting YouTube chapters:', error)
    return {
      videoId,
      title: '',
      chapters: [],
      error: 'Có lỗi xảy ra khi lấy thông tin video'
    }
  }
}

/**
 * Convert YouTube chapters to exercise format
 * Duration is calculated based on time difference between exercises minus transition time
 */
export function convertChaptersToExercises(
  chapters: YouTubeChapter[],
  baseVideoUrl: string,
  transitionTime: number = 5 // 5 seconds transition between exercises
): Array<{ 
  name: string
  duration?: number // Duration in minutes
  videoUrl?: string
  startTime?: number // Start time in seconds
}> {
  if (!chapters || chapters.length === 0) return []
  
  return chapters.map((chapter, index) => {
    // Calculate duration based on time difference to next exercise
    let durationSeconds: number | undefined
    
    if (index < chapters.length - 1) {
      // Has next exercise: duration = (next startTime - current startTime - transitionTime)
      const nextChapter = chapters[index + 1]
      const timeBetween = nextChapter.startTime - chapter.startTime
      durationSeconds = Math.max(0, timeBetween - transitionTime) // Subtract 5 seconds transition
    } else {
      // Last exercise: use endTime if available, otherwise estimate 30 seconds
      if (chapter.endTime) {
        durationSeconds = Math.max(0, chapter.endTime - chapter.startTime - transitionTime)
      } else {
        // Default to 30 seconds for last exercise if no endTime
        durationSeconds = 30
      }
    }
    
    // Convert to minutes (rounded)
    const durationMinutes = durationSeconds > 0 ? Math.round(durationSeconds / 60 * 10) / 10 : undefined // Round to 1 decimal
    
    // Create video URL with start time
    const videoUrlWithTime = `${baseVideoUrl}&t=${Math.floor(chapter.startTime)}s`
    
    return {
      name: chapter.title,
      duration: durationMinutes && durationMinutes > 0 ? durationMinutes : undefined,
      videoUrl: videoUrlWithTime,
      startTime: chapter.startTime // Include start time in seconds
    }
  })
}

/**
 * Detect exercise category from title and description
 */
export function detectCategory(title: string, description: string): 'cardio' | 'strength' | 'yoga' | 'flexibility' | 'sports' {
  const text = `${title} ${description}`.toLowerCase()
  
  // Yoga keywords
  if (text.match(/\b(yoga|thiền|meditation|stretch|giãn cơ|tư thế)\b/i)) {
    return 'yoga'
  }
  
  // Flexibility keywords
  if (text.match(/\b(flexibility|linh hoạt|giãn|stretching|uốn dẻo)\b/i)) {
    return 'flexibility'
  }
  
  // Cardio keywords
  if (text.match(/\b(cardio|chạy|running|nhảy|jump|aerobic|hiit|cardio|tim mạch)\b/i)) {
    return 'cardio'
  }
  
  // Strength keywords
  if (text.match(/\b(strength|sức mạnh|tạ|weight|dumbbell|gym|tập tạ|nâng tạ|push|pull|squat|deadlift)\b/i)) {
    return 'strength'
  }
  
  // Sports keywords
  if (text.match(/\b(sports|thể thao|bóng|football|basketball|tennis|swimming|bơi)\b/i)) {
    return 'sports'
  }
  
  // Default to cardio
  return 'cardio'
}

/**
 * Detect difficulty from title and description
 */
export function detectDifficulty(title: string, description: string): 'beginner' | 'intermediate' | 'advanced' {
  const text = `${title} ${description}`.toLowerCase()
  
  // Advanced keywords
  if (text.match(/\b(advanced|nâng cao|chuyên nghiệp|pro|expert|khó|hard|intense)\b/i)) {
    return 'advanced'
  }
  
  // Intermediate keywords
  if (text.match(/\b(intermediate|trung bình|medium|vừa|moderate)\b/i)) {
    return 'intermediate'
  }
  
  // Default to beginner
  return 'beginner'
}

/**
 * Extract description from YouTube video (first few sentences or paragraphs)
 */
export function extractDescription(text: string, maxLength: number = 200): string {
  if (!text) return ''
  
  // Remove timestamps and chapter markers
  let cleaned = text
    .replace(/\d{1,2}:\d{2}(?::\d{2})?\s*[-–—•]?\s*/g, '') // Remove timestamps
    .replace(/\([\d:]+\)/g, '') // Remove time in parentheses
    .trim()
  
  // Split by newlines and get first meaningful paragraph
  const paragraphs = cleaned.split(/\n+/).filter(p => p.trim().length > 20)
  
  if (paragraphs.length > 0) {
    let description = paragraphs[0]
    
    // If first paragraph is too short, add more
    if (description.length < 50 && paragraphs.length > 1) {
      description = paragraphs.slice(0, 2).join(' ')
    }
    
    // Truncate if too long
    if (description.length > maxLength) {
      description = description.substring(0, maxLength).trim() + '...'
    }
    
    return description
  }
  
  // Fallback: just truncate the text
  if (cleaned.length > maxLength) {
    return cleaned.substring(0, maxLength).trim() + '...'
  }
  
  return cleaned
}

