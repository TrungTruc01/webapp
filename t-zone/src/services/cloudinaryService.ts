/**
 * Cloudinary Service for uploading images and videos
 * Supports direct upload from frontend to Cloudinary
 */

import { getApiBase } from '../utils/apiConfig'

export interface CloudinaryUploadOptions {
  folder?: string
  resourceType?: 'image' | 'video' | 'auto' | 'raw'
  publicId?: string
  overwrite?: boolean
  transformation?: any[]
  tags?: string[]
}

export interface CloudinaryUploadResult {
  public_id: string
  secure_url: string
  url: string
  format: string
  width?: number
  height?: number
  bytes: number
  duration?: number // for videos
  resource_type: string
}

/**
 * Upload file to Cloudinary via backend API
 * This is more secure and doesn't require upload preset
 */
export async function uploadToCloudinary(
  file: File | Blob,
  options: CloudinaryUploadOptions = {}
): Promise<CloudinaryUploadResult> {
  const {
    folder = 'tzone_uploads',
    resourceType = 'auto',
    publicId,
    overwrite = true,
    transformation = [],
    tags = []
  } = options

  // Get API base URL
  const API_BASE = getApiBase()
  
  if (!API_BASE) {
    throw new Error('API_BASE not configured. Cannot upload to Cloudinary.')
  }

  // Get Firebase auth token
  const { getFirebase } = await import('../lib/firebase')
  const { auth } = getFirebase()
  const token = await auth.currentUser?.getIdToken()

  if (!token) {
    throw new Error('User not authenticated. Please login to upload files.')
  }

  // Create form data
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder)
  formData.append('resourceType', resourceType)
  
  if (publicId) {
    formData.append('publicId', publicId)
  }
  
  if (overwrite) {
    formData.append('overwrite', 'true')
  }
  
  // Send transformation as JSON string
  if (transformation.length > 0) {
    formData.append('transformation', JSON.stringify(transformation))
  }
  
  if (tags.length > 0) {
    formData.append('tags', tags.join(','))
  }

  try {
    // Add timeout to prevent hanging requests (120 seconds for large image uploads)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 120000) // 120 seconds = 2 minutes

    try {
      const response = await fetch(`${API_BASE}/api/cloudinary/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData,
        signal: controller.signal
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const error = await response.json().catch(() => ({ success: false, message: 'Upload failed' }))
        const errorMessage = error.message || error.error || `Upload failed: ${response.statusText}`
        console.error('Upload error response:', error)
        throw new Error(errorMessage)
      }

      const result = await response.json()
      
      if (!result.success) {
        throw new Error(result.message || 'Upload failed')
      }

      return {
        public_id: result.public_id,
        secure_url: result.secure_url,
        url: result.url,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        duration: result.duration,
        resource_type: result.resource_type
      } as CloudinaryUploadResult
    } catch (fetchError: any) {
      clearTimeout(timeoutId)
      
      if (fetchError.name === 'AbortError') {
        throw new Error('Upload timeout: Quá trình upload mất quá nhiều thời gian. Vui lòng thử lại với file nhỏ hơn.')
      } else if (fetchError.message?.includes('timeout') || fetchError.message?.includes('TIMED_OUT')) {
        throw new Error('Upload timeout: Kết nối mất quá nhiều thời gian. Vui lòng kiểm tra kết nối mạng và thử lại.')
      }
      throw fetchError
    }
  } catch (error) {
    console.error('Cloudinary upload error:', error)
    throw error
  }
}

/**
 * Upload remote file (by URL) to Cloudinary via backend
 */
export async function uploadRemoteFile(
  sourceUrl: string,
  options: CloudinaryUploadOptions = {}
): Promise<CloudinaryUploadResult> {
  const {
    folder = 'tzone_uploads',
    resourceType = 'auto',
    publicId,
    overwrite = true,
    transformation = [],
    tags = []
  } = options

  if (!sourceUrl) {
    throw new Error('Missing source URL for remote upload.')
  }

  const API_BASE = getApiBase()

  if (!API_BASE) {
    throw new Error('API_BASE not configured. Cannot upload to Cloudinary.')
  }

  const { getFirebase } = await import('../lib/firebase')
  const { auth } = getFirebase()
  const token = await auth.currentUser?.getIdToken()

  if (!token) {
    throw new Error('User not authenticated. Please login to upload files.')
  }

  const payload: Record<string, any> = {
    sourceUrl,
    folder,
    resourceType,
    overwrite
  }

  if (publicId) {
    payload.publicId = publicId
  }

  if (transformation.length > 0) {
    payload.transformation = transformation
  }

  if (tags.length > 0) {
    payload.tags = tags
  }

  try {
    const response = await fetch(`${API_BASE}/api/cloudinary/upload-remote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ success: false, message: 'Upload failed' }))
      const errorMessage = error.message || error.error || `Upload failed: ${response.statusText}`
      throw new Error(errorMessage)
    }

    const result = await response.json()

    if (!result.success) {
      throw new Error(result.message || 'Upload failed')
    }

    return {
      public_id: result.public_id,
      secure_url: result.secure_url,
      url: result.url,
      format: result.format,
      width: result.width,
      height: result.height,
      bytes: result.bytes,
      duration: result.duration,
      resource_type: result.resource_type
    } as CloudinaryUploadResult
  } catch (error) {
    console.error('Cloudinary remote upload error:', error)
    throw error
  }
}

/**
 * Upload image with automatic optimization
 */
export async function uploadImage(
  file: File | Blob,
  folder?: string,
  options?: Omit<CloudinaryUploadOptions, 'resourceType'>
): Promise<CloudinaryUploadResult> {
  return uploadToCloudinary(file, {
    ...options,
    folder: folder || 'tzone_uploads/images',
    resourceType: 'image',
    transformation: [
      { quality: 'auto', fetch_format: 'auto' }
    ]
  })
}

/**
 * Upload video with automatic optimization
 */
export async function uploadVideo(
  file: File | Blob,
  folder?: string,
  options?: Omit<CloudinaryUploadOptions, 'resourceType'>
): Promise<CloudinaryUploadResult> {
  return uploadToCloudinary(file, {
    ...options,
    folder: folder || 'tzone_uploads/videos',
    resourceType: 'video',
    transformation: [
      { quality: 'auto', fetch_format: 'auto' }
    ]
  })
}

/**
 * Upload user avatar
 */
export async function uploadAvatar(
  file: File | Blob,
  userId: string
): Promise<string> {
  // Merge all transformations into one object for Cloudinary
  const result = await uploadImage(file, `user_uploads/${userId}/avatar`, {
    publicId: `avatar_${userId}`,
    overwrite: true,
    transformation: [
      { 
        width: 400, 
        height: 400, 
        crop: 'fill', 
        gravity: 'face',
        quality: 'auto', 
        fetch_format: 'auto' 
      }
    ]
  })
  return result.secure_url
}

/**
 * Upload user cover image
 */
export async function uploadCover(
  file: File | Blob,
  userId: string
): Promise<string> {
  // Merge all transformations into one object for Cloudinary
  const result = await uploadImage(file, `user_uploads/${userId}/cover`, {
    publicId: `cover_${userId}`,
    overwrite: true,
    transformation: [
      { 
        width: 1920, 
        height: 1080, 
        crop: 'fill',
        quality: 'auto', 
        fetch_format: 'auto' 
      }
    ]
  })
  return result.secure_url
}

/**
 * Upload media file (image or video) for media library
 */
export async function uploadMedia(
  file: File | Blob,
  category: string = 'general',
  tags: string[] = []
): Promise<CloudinaryUploadResult> {
  const fileType = file.type.startsWith('video/') ? 'video' : 'image'
  const folder = `tzone_uploads/media/${category}`
  
  if (fileType === 'video') {
    return uploadVideo(file, folder, { tags })
  } else {
    return uploadImage(file, folder, { tags })
  }
}

/**
 * Delete file from Cloudinary
 * Note: This requires backend API call for security (needs api_secret)
 */
export async function deleteFromCloudinary(publicId: string): Promise<void> {
  const API_BASE = getApiBase()
  
  if (!API_BASE) {
    throw new Error('API_BASE not configured. Cannot delete from Cloudinary.')
  }

  try {
    const { getFirebase } = await import('../lib/firebase')
    const { auth } = getFirebase()
    const token = await auth.currentUser?.getIdToken()

    const response = await fetch(`${API_BASE}/api/cloudinary/delete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ publicId })
    })

    if (!response.ok) {
      throw new Error(`Delete failed: ${response.statusText}`)
    }
  } catch (error) {
    console.error('Cloudinary delete error:', error)
    throw error
  }
}

/**
 * Get Cloudinary image URL with transformations
 */
export function getCloudinaryUrl(
  publicId: string,
  transformations?: any[]
): string {
  const cloudName = (import.meta as any)?.env?.VITE_CLOUDINARY_CLOUD_NAME || 'dkzirn7jd'
  const baseUrl = `https://res.cloudinary.com/${cloudName}/image/upload`
  
  if (transformations && transformations.length > 0) {
    const transString = transformations.map(t => {
      if (typeof t === 'string') return t
      return Object.entries(t).map(([k, v]) => `${k}_${v}`).join(',')
    }).join('/')
    return `${baseUrl}/${transString}/${publicId}`
  }
  
  return `${baseUrl}/${publicId}`
}

