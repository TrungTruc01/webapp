import React, { useState, useEffect } from 'react';
import { UserStateService, UserState } from '../services/userState';

interface UserStateIndicatorProps {
  username: string;
  onStateChange?: (state: UserState) => void;
}

export const UserStateIndicator: React.FC<UserStateIndicatorProps> = ({ 
  username, 
  onStateChange 
}) => {
  const [userState, setUserState] = useState<UserState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUserState = async () => {
      try {
        setLoading(true);
        const state = await UserStateService.checkUserState(username);
        setUserState(state);
        onStateChange?.(state);
      } catch (error) {
        console.error('Error checking user state:', error);
      } finally {
        setLoading(false);
      }
    };

    if (username) {
      checkUserState();
    }

    // Đăng ký listener để theo dõi thay đổi
    const unsubscribe = UserStateService.addStateListener((state) => {
      setUserState(state);
      onStateChange?.(state);
    });

    return () => {
      unsubscribe();
    };
  }, [username, onStateChange]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Đang kiểm tra trạng thái...</span>
      </div>
    );
  }

  if (!userState) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-600">Không thể kiểm tra trạng thái user</p>
      </div>
    );
  }

  const getStateColor = () => {
    switch (userState.userState) {
      case 'brand_new':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'active':
        return 'bg-blue-50 border-blue-200 text-blue-800';
      case 'inactive':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  const getStateIcon = () => {
    switch (userState.userState) {
      case 'brand_new':
        return '🆕';
      case 'active':
        return '✅';
      case 'inactive':
        return '⏸️';
      default:
        return '❓';
    }
  };

  const getStateText = () => {
    switch (userState.userState) {
      case 'brand_new':
        return 'User mới';
      case 'active':
        return 'Đang hoạt động';
      case 'inactive':
        return 'Không hoạt động';
      default:
        return 'Không xác định';
    }
  };

  return (
    <div className={`border rounded-lg p-4 ${getStateColor()}`}>
      <div className="flex items-center space-x-2">
        <span className="text-xl">{getStateIcon()}</span>
        <div>
          <h3 className="font-semibold">{getStateText()}</h3>
          <p className="text-sm opacity-75">
            {UserStateService.getUserStateMessage()}
          </p>
        </div>
      </div>
      
      {userState.lastActivityDate && (
        <div className="mt-2 text-xs opacity-75">
          Hoạt động cuối: {new Date(userState.lastActivityDate).toLocaleString('vi-VN')}
        </div>
      )}
      
      {userState.isNewUser && (
        <div className="mt-2">
          <button
            onClick={() => UserStateService.markUserAsEstablished(username)}
            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
          >
            Đánh dấu đã sử dụng
          </button>
        </div>
      )}
    </div>
  );
};

export default UserStateIndicator;
