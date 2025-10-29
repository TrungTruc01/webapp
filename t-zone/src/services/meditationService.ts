// Meditation API service
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5175';

export interface Meditation {
  id: number;
  seqId?: number;
  name: string;
  description: string;
  duration: number;
  level: 'dễ' | 'trung bình' | 'khó';
  type: 'thiền tập trung' | 'thiền thư giãn' | 'thiền hít thở' | 'thiền chánh niệm' | 'thiền yoga';
  status: 'hiển thị' | 'ẩn';
  audioUrl?: string;
  imageUrl?: string;
  createdAt: string;
}

export interface CreateMeditationData {
  name: string;
  description: string;
  duration: number;
  level: 'dễ' | 'trung bình' | 'khó';
  type: 'thiền tập trung' | 'thiền thư giãn' | 'thiền hít thở' | 'thiền chánh niệm' | 'thiền yoga';
  status?: 'hiển thị' | 'ẩn';
  audioUrl?: string;
  imageUrl?: string;
}

export interface UpdateMeditationData extends Partial<CreateMeditationData> {}

export interface MeditationFilters {
  search?: string;
  type?: string;
  level?: string;
  sortBy?: 'name' | 'duration' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  total?: number;
  firebaseSynced?: boolean;
}

class MeditationService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${API_BASE_URL}/api/meditations${endpoint}`;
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
   * Get all meditations with optional filters
   */
  async getAllMeditations(filters: MeditationFilters = {}, useFirebase: boolean = false): Promise<ApiResponse<Meditation[]>> {
    if (useFirebase) {
      return this.request<Meditation[]>('/firebase');
    }
    
    const params = new URLSearchParams();
    
    if (filters.search) params.append('search', filters.search);
    if (filters.type) params.append('type', filters.type);
    if (filters.level) params.append('level', filters.level);
    if (filters.sortBy) params.append('sortBy', filters.sortBy);
    if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);

    const queryString = params.toString();
    const endpoint = queryString ? `?${queryString}` : '';
    
    return this.request<Meditation[]>(endpoint);
  }

  /**
   * Get meditation by ID
   */
  async getMeditationById(id: number): Promise<ApiResponse<Meditation>> {
    return this.request<Meditation>(`/${id}`);
  }

  /**
   * Create new meditation
   */
  async createMeditation(data: CreateMeditationData): Promise<ApiResponse<Meditation>> {
    return this.request<Meditation>('', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Update meditation
   */
  async updateMeditation(id: number, data: UpdateMeditationData): Promise<ApiResponse<Meditation>> {
    return this.request<Meditation>(`/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  /**
   * Delete meditation
   */
  async deleteMeditation(id: number): Promise<ApiResponse<void>> {
    return this.request<void>(`/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Toggle meditation status
   */
  async toggleMeditationStatus(id: number): Promise<ApiResponse<{ status: string }>> {
    return this.request<{ status: string }>(`/${id}/toggle-status`, {
      method: 'PATCH',
    });
  }

  /**
   * Force resync all meditations from MySQL to Firebase
   */
  async syncAllToFirebase(): Promise<ApiResponse<{ message: string }>> {
    return this.request<{ message: string }>(`/firebase/sync-all`, {
      method: 'POST'
    });
  }
}

// Export singleton instance
export const meditationService = new MeditationService();
export default meditationService;
