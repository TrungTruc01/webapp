/**
 * User State Service
 * Xử lý trạng thái user và hiển thị giao diện phù hợp
 */

import { getApiBase } from '../utils/apiConfig'

export interface UserState {
  isNewUser: boolean;
  hasActivity: boolean;
  lastActivityDate: string | null;
  userState: 'brand_new' | 'inactive' | 'active';
}

export class UserStateService {
  private static userState: UserState | null = null;
  private static listeners: Array<(state: UserState) => void> = [];

  /**
   * Kiểm tra trạng thái user từ backend
   */
  static async checkUserState(username: string): Promise<UserState> {
    try {
      const API_BASE = getApiBase()
      if (!API_BASE) {
        throw new Error('API_BASE not configured')
      }
      const response = await fetch(`${API_BASE}/api/auth/user-state/${username}`);
      const data = await response.json();
      
      if (response.ok) {
        this.userState = {
          isNewUser: data.isNewUser,
          hasActivity: data.hasActivity,
          lastActivityDate: data.lastActivityDate,
          userState: data.userState
        };
        
        // Thông báo cho các listener
        this.notifyListeners(this.userState);
        
        return this.userState;
      } else {
        throw new Error(data.message || 'Failed to check user state');
      }
    } catch (error) {
      console.error('Error checking user state:', error);
      // Trả về state mặc định
      const defaultState: UserState = {
        isNewUser: true,
        hasActivity: false,
        lastActivityDate: null,
        userState: 'brand_new'
      };
      this.userState = defaultState;
      return defaultState;
    }
  }

  /**
   * Cập nhật hoạt động user
   */
  static async updateUserActivity(username: string, activityType: string): Promise<void> {
    try {
      const API_BASE = getApiBase()
      if (!API_BASE) {
        throw new Error('API_BASE not configured')
      }
      const response = await fetch(`${API_BASE}/api/auth/update-activity`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username,
          activityType
        })
      });

      if (response.ok) {
        // Refresh user state sau khi cập nhật hoạt động
        await this.checkUserState(username);
      } else {
        const data = await response.json();
        throw new Error(data.message || 'Failed to update user activity');
      }
    } catch (error) {
      console.error('Error updating user activity:', error);
    }
  }

  /**
   * Đánh dấu user không còn là user mới
   */
  static async markUserAsEstablished(username: string): Promise<void> {
    try {
      const API_BASE = getApiBase()
      if (!API_BASE) {
        throw new Error('API_BASE not configured')
      }
      const response = await fetch(`${API_BASE}/api/auth/mark-established`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username })
      });

      if (response.ok) {
        // Refresh user state
        await this.checkUserState(username);
      } else {
        const data = await response.json();
        throw new Error(data.message || 'Failed to mark user as established');
      }
    } catch (error) {
      console.error('Error marking user as established:', error);
    }
  }

  /**
   * Lấy trạng thái user hiện tại
   */
  static getCurrentUserState(): UserState | null {
    return this.userState;
  }

  /**
   * Đăng ký listener để theo dõi thay đổi user state
   */
  static addStateListener(listener: (state: UserState) => void): () => void {
    this.listeners.push(listener);
    
    // Trả về function để unsubscribe
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Thông báo cho tất cả listeners
   */
  private static notifyListeners(state: UserState): void {
    this.listeners.forEach(listener => {
      try {
        listener(state);
      } catch (error) {
        console.error('Error in user state listener:', error);
      }
    });
  }

  /**
   * Kiểm tra user có cần hiển thị onboarding không
   */
  static shouldShowOnboarding(): boolean {
    return this.userState?.userState === 'brand_new';
  }

  /**
   * Kiểm tra user có cần hiển thị welcome screen không
   */
  static shouldShowWelcomeScreen(): boolean {
    return this.userState?.isNewUser === true;
  }

  /**
   * Kiểm tra user có hoạt động gần đây không
   */
  static hasRecentActivity(): boolean {
    return this.userState?.hasActivity === true;
  }

  /**
   * Lấy thông báo phù hợp với trạng thái user
   */
  static getUserStateMessage(): string {
    if (!this.userState) return 'Đang kiểm tra trạng thái...';

    switch (this.userState.userState) {
      case 'brand_new':
        return 'Chào mừng bạn đến với T-Zone! Hãy bắt đầu hành trình sức khỏe của bạn.';
      case 'inactive':
        return 'Chào mừng bạn trở lại! Hãy tiếp tục hành trình sức khỏe của bạn.';
      case 'active':
        return `Chào mừng bạn trở lại! Lần hoạt động cuối: ${this.formatDate(this.userState.lastActivityDate)}`;
      default:
        return 'Chào mừng bạn đến với T-Zone!';
    }
  }

  /**
   * Format ngày tháng
   */
  private static formatDate(dateString: string | null): string {
    if (!dateString) return 'Chưa có';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Không xác định';
    }
  }

  /**
   * Reset user state
   */
  static resetUserState(): void {
    this.userState = null;
    this.listeners = [];
  }
}
