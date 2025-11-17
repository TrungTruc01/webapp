/**
 * Frontend utility for uploading YouTube audio to Supabase Storage via backend API
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5175/api';

/**
 * Download audio from YouTube and upload to Supabase Storage
 * @param youtubeUrl - YouTube video URL
 * @param bucketName - Supabase bucket name (default: 'audio')
 * @param folder - Folder path in bucket (default: 'meditations')
 * @param authToken - Firebase auth token for authentication
 * @returns Upload result with URL and metadata
 */
export async function downloadAndUploadYouTubeAudio(
  youtubeUrl: string,
  options?: {
    bucketName?: string;
    folder?: string;
    authToken?: string;
  }
): Promise<{
  success: boolean;
  url?: string;
  path?: string;
  title?: string;
  duration?: number;
  videoId?: string;
  message?: string;
  error?: string;
}> {
  try {
    const { bucketName = 'audio', folder = 'meditations', authToken } = options || {};

    // Get auth token if not provided
    let token = authToken;
    if (!token && typeof window !== 'undefined') {
      // Try to get from Firebase Auth
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      if (auth.currentUser) {
        token = await auth.currentUser.getIdToken();
      }
    }

    if (!token) {
      throw new Error('Authentication required. Please log in.');
    }

    const response = await fetch(`${API_BASE_URL}/youtube/download-and-upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        youtubeUrl,
        bucketName,
        folder,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || data.error || 'Failed to download and upload audio');
    }

    return data;
  } catch (error) {
    console.error('Error downloading and uploading YouTube audio:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get YouTube video info without downloading
 * @param youtubeUrl - YouTube video URL
 * @param authToken - Firebase auth token
 * @returns Video info
 */
export async function getYouTubeVideoInfo(
  youtubeUrl: string,
  authToken?: string
): Promise<{
  success: boolean;
  videoId?: string;
  title?: string;
  description?: string;
  duration?: number;
  thumbnail?: string;
  uploader?: string;
  error?: string;
}> {
  try {
    let token = authToken;
    if (!token && typeof window !== 'undefined') {
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      if (auth.currentUser) {
        token = await auth.currentUser.getIdToken();
      }
    }

    if (!token) {
      throw new Error('Authentication required. Please log in.');
    }

    const response = await fetch(`${API_BASE_URL}/youtube/info`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ youtubeUrl }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || data.error || 'Failed to get video info');
    }

    return data;
  } catch (error) {
    console.error('Error getting YouTube video info:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Upload file directly to Supabase Storage from frontend
 * Note: This requires proper RLS policies in Supabase
 * @param file - File to upload
 * @param bucketName - Supabase bucket name
 * @param storagePath - Path in storage
 * @param supabaseUrl - Supabase project URL
 * @param supabaseAnonKey - Supabase anon key
 * @returns Upload result
 */
export async function uploadFileToSupabaseDirect(
  file: File,
  bucketName: string,
  storagePath: string,
  supabaseUrl: string,
  supabaseAnonKey: string
): Promise<{
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
}> {
  try {
    // Import Supabase client
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // Upload file
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(storagePath, file, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: true,
      });

    if (error) {
      throw new Error(`Supabase upload error: ${error.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(storagePath);

    return {
      success: true,
      url: urlData.publicUrl,
      path: data.path,
    };
  } catch (error) {
    console.error('Error uploading file to Supabase:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

