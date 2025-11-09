/**
 * API Configuration Utility
 * Centralized function to get API base URL from environment variables
 */

/**
 * Get API base URL from environment variables
 * Priority:
 * 1. VITE_API_BASE (from .env file)
 * 2. VITE_API_URL (fallback, deprecated)
 * 3. localhost:5175 (only in development mode)
 * 4. Empty string (production without config)
 */
export function getApiBase(): string {
  // Try VITE_API_BASE first (recommended)
  const apiBase = (import.meta as any)?.env?.VITE_API_BASE as string | undefined;
  if (apiBase) {
    return apiBase;
  }

  // Fallback to VITE_API_URL (deprecated)
  const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (apiUrl) {
    return apiUrl;
  }

  // Only use localhost in development mode
  if (import.meta.env.DEV) {
    return 'http://localhost:5175';
  }

  // Production without config - return empty string
  // This will cause API calls to fail, which is better than calling wrong endpoint
  return '';
}

/**
 * Check if API base is configured
 */
export function isApiConfigured(): boolean {
  return getApiBase() !== '';
}

/**
 * Cached backend availability check
 * Checks backend health and caches the result to avoid repeated console errors
 */
let backendAvailabilityCache: {
  isAvailable: boolean | null;
  lastChecked: number;
} = {
  isAvailable: null,
  lastChecked: 0,
};

const CACHE_DURATION = 60000; // Cache for 60 seconds

/**
 * Check if backend is available (with caching to reduce console errors)
 */
export async function isBackendAvailable(): Promise<boolean> {
  const API_BASE = getApiBase();
  if (!API_BASE) {
    return false;
  }

  const now = Date.now();
  
  // Return cached result if still valid
  if (
    backendAvailabilityCache.isAvailable !== null &&
    now - backendAvailabilityCache.lastChecked < CACHE_DURATION
  ) {
    return backendAvailabilityCache.isAvailable;
  }

  // Perform health check (errors are caught silently)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1000); // 1 second timeout
    
    const response = await fetch(`${API_BASE}/health`, {
      signal: controller.signal,
      mode: 'cors',
    });
    
    clearTimeout(timeoutId);
    const isAvailable = response.ok;
    
    // Cache the result
    backendAvailabilityCache = {
      isAvailable,
      lastChecked: now,
    };
    
    return isAvailable;
  } catch {
    // Backend is not available
    backendAvailabilityCache = {
      isAvailable: false,
      lastChecked: now,
    };
    return false;
  }
}

/**
 * Clear the backend availability cache (useful for testing or when backend status changes)
 */
export function clearBackendAvailabilityCache(): void {
  backendAvailabilityCache = {
    isAvailable: null,
    lastChecked: 0,
  };
}

