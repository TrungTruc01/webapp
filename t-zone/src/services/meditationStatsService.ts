// Meditation Statistics API service
import { getApiBase } from '../utils/apiConfig'

const API_BASE_URL = getApiBase() || 'http://localhost:5175';

export interface WeeklyStats {
  name: string;
  value: number;
}

export interface MeditationSuggestion {
  text: string;
  type?: 'notification' | 'reminder' | 'recommendation';
}

export interface OverallStats {
  totalSessions: number;
  totalMinutes: number;
  activeUsers: number;
  todaySessions: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

class MeditationStatsService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${API_BASE_URL}/api/meditation-stats${endpoint}`;
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  /**
   * Get weekly meditation statistics
   */
  async getWeeklyStats(startDate?: string, endDate?: string): Promise<ApiResponse<WeeklyStats[]>> {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    const queryString = params.toString();
    const endpoint = queryString ? `/weekly?${queryString}` : '/weekly';
    
    return this.request<WeeklyStats[]>(endpoint);
  }

  /**
   * Get users with longest meditation streaks
   */
  async getLongestStreaks(limit: number = 3): Promise<ApiResponse<string[]>> {
    return this.request<string[]>(`/streaks?limit=${limit}`);
  }

  /**
   * Get meditation suggestions
   */
  async getSuggestions(): Promise<ApiResponse<string[]>> {
    return this.request<string[]>('/suggestions');
  }

  /**
   * Get overall meditation statistics
   */
  async getOverallStats(): Promise<ApiResponse<OverallStats>> {
    return this.request<OverallStats>('/overall');
  }
}

// Export singleton instance
export const meditationStatsService = new MeditationStatsService();
export default meditationStatsService;
