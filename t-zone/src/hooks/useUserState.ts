import { useState, useEffect, useCallback } from 'react';
import { UserStateService, UserState } from '../services/userState';

export const useUserState = (username: string) => {
  const [userState, setUserState] = useState<UserState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkUserState = useCallback(async () => {
    if (!username) return;
    
    try {
      setLoading(true);
      setError(null);
      const state = await UserStateService.checkUserState(username);
      setUserState(state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [username]);

  const updateActivity = useCallback(async (activityType: string) => {
    if (!username) return;
    
    try {
      await UserStateService.updateUserActivity(username, activityType);
      // State sẽ được cập nhật tự động qua listener
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update activity');
    }
  }, [username]);

  const markAsEstablished = useCallback(async () => {
    if (!username) return;
    
    try {
      await UserStateService.markUserAsEstablished(username);
      // State sẽ được cập nhật tự động qua listener
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark as established');
    }
  }, [username]);

  useEffect(() => {
    checkUserState();

    // Đăng ký listener để theo dõi thay đổi
    const unsubscribe = UserStateService.addStateListener((state) => {
      setUserState(state);
    });

    return () => {
      unsubscribe();
    };
  }, [checkUserState]);

  return {
    userState,
    loading,
    error,
    checkUserState,
    updateActivity,
    markAsEstablished,
    // Helper methods
    isNewUser: userState?.isNewUser ?? false,
    hasActivity: userState?.hasActivity ?? false,
    userStateType: userState?.userState ?? 'brand_new',
    shouldShowOnboarding: UserStateService.shouldShowOnboarding(),
    shouldShowWelcomeScreen: UserStateService.shouldShowWelcomeScreen(),
    getUserStateMessage: UserStateService.getUserStateMessage(),
  };
};
