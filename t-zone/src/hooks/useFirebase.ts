/**
 * Firebase Hooks - React hooks để sử dụng Firebase services
 * Cung cấp các hooks tiện lợi cho các component mobile
 */

import { useState, useEffect, useCallback } from 'react'
import { onAuthStateChanged, User, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut, sendPasswordResetEmail, updateProfile as firebaseUpdateProfile } from 'firebase/auth'
import { getFirebase } from '../lib/firebase'
import firebaseService, { 
  UserProfile, 
  ActivityLog, 
  Challenge, 
  UserChallenge, 
  Achievement, 
  UserAchievement,
  MeditationSession, 
  NutritionEntry, 
  WorkoutSession, 
  Notification, 
  MeditationItem,
  ExerciseItem,
  FoodItem
} from '../services/firebaseService'

// Re-export FoodItem type for consumers
export type { FoodItem } from '../services/firebaseService'

// ==================== AUTHENTICATION HOOKS ====================

export function useAuth() {
  const { auth } = getFirebase()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user)
      setLoading(false)
    })

    return unsubscribe
  }, [auth])

  const signIn = useCallback(async (email: string, password: string) => {
    return await signInWithEmailAndPassword(auth, email, password)
  }, [auth])

  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    const userCred = await createUserWithEmailAndPassword(auth, email, password)
    await firebaseUpdateProfile(userCred.user, { displayName })
    return userCred.user
  }, [auth])

  const signOut = useCallback(async () => {
    return await firebaseSignOut(auth)
  }, [auth])

  const resetPassword = useCallback(async (email: string) => {
    return await sendPasswordResetEmail(auth, email)
  }, [auth])

  return {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    isAuthenticated: !!user
  }
}

// ==================== USER PROFILE HOOKS ====================

export function useUserProfile() {
  const { user, isAuthenticated } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProfile = async () => {
      if (!isAuthenticated || !user) {
        setProfile(null)
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        const fetchedProfile = await firebaseService.getUserProfile(user.uid)
        setProfile(fetchedProfile)
      } catch (err) {
        setError('Failed to fetch user profile')
        console.error('Error fetching user profile:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [isAuthenticated, user])

  const updateProfile = useCallback(async (data: Partial<UserProfile>) => {
    if (!user) throw new Error('User not authenticated')
    try {
      await firebaseService.updateUserProfile(user.uid, data)
      setProfile(prev => prev ? { ...prev, ...data, updatedAt: new Date() } : null)
    } catch (err) {
      console.error('Error updating user profile:', err)
      throw err
    }
  }, [user])

  return { profile, loading, error, updateProfile }
}

// ==================== CHALLENGES HOOKS ====================

export const useChallenges = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Wait for auth to finish loading first
    if (authLoading) {
      setLoading(true);
      return;
    }
    
    const fetchChallenges = async () => {
      // Only fetch if authenticated
      if (!isAuthenticated || !user) {
        setChallenges([]);
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        const fetchedChallenges = await firebaseService.getChallenges();
        setChallenges(fetchedChallenges);
        setError(null);
      } catch (err) {
        setError('Failed to fetch challenges');
        console.error('Error fetching challenges:', err);
        setChallenges([]);
      } finally {
        setLoading(false);
      }
    };
    fetchChallenges();
  }, [isAuthenticated, user, authLoading]);

  return { challenges, loading, error };
};

export const useUserChallenges = () => {
  const { user, isAuthenticated } = useAuth();
  const [userChallenges, setUserChallenges] = useState<UserChallenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe: any;
    const listen = async () => {
      if (!isAuthenticated || !user) {
        setUserChallenges([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        // Prefer realtime from consolidated user_challenge_state/chan_{username}
        const { db } = await import('../lib/firebase');
        const { doc, onSnapshot, getDoc, collection, query, where, getDocs, limit } = await import('firebase/firestore');
        
        // Get username from uid
        let username = user.uid;
        try {
          const usersRef = collection(db, 'users');
          const q = query(usersRef, where('uid', '==', user.uid), limit(1));
          const snapshot = await getDocs(q);
          if (!snapshot.empty) {
            username = snapshot.docs[0].id; // Document ID is username
          } else {
            // Fallback: try to use uid as username if document doesn't exist
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
              username = user.uid; // uid is the document ID (username)
            }
          }
        } catch (err) {
          console.warn('Could not get username, using uid:', err);
        }
        
        const docId = username.startsWith('chan_') ? username : `chan_${username}`;
        const ref: any = doc(db as any, 'user_challenge_state', docId);
        unsubscribe = onSnapshot(ref, (snap: any) => {
          if (!snap.exists()) { setUserChallenges([]); setLoading(false); return; }
          const state: any = snap.data() || {};
          const entries = state.entries || {};
          const list = Object.values(entries).map((e: any) => ({
            id: e.id, userId: e.userId, challengeId: e.challengeId,
            joinedAt: (e.joinedAt?.toDate ? e.joinedAt.toDate() : new Date(e.joinedAt)),
            status: e.status, progress: e.progress, currentValue: e.currentValue,
            lastUpdated: (e.lastUpdated?.toDate ? e.lastUpdated.toDate() : new Date(e.lastUpdated)),
            points: e.points || 0, score: state.totalScore || 0,
          }));
          list.sort((a: any, b: any) => b.joinedAt.getTime() - a.joinedAt.getTime());
          setUserChallenges(list as any);
          setLoading(false);
        }, (err: any) => {
          console.error('user_challenge_state realtime error', err);
          setLoading(false);
        });
      } catch (err) {
        setError('Failed to listen user challenges');
        console.error('Error listening user challenges:', err);
        setLoading(false);
      }
    };
    listen();
    return () => { if (typeof unsubscribe === 'function') unsubscribe(); };
  }, [isAuthenticated, user]);

  const joinChallenge = useCallback(async (challengeId: string) => {
    if (!user) throw new Error('User not authenticated');
    try {
      const newChallenge = await firebaseService.joinChallenge(user.uid, challengeId);
      setUserChallenges(prev => [...prev, newChallenge]);
    } catch (err) {
      console.error('Error joining challenge:', err);
      throw err;
    }
  }, [user]);

  const updateProgress = useCallback(async (userChallengeId: string, progress: number, currentValue: number, points?: number) => {
    try {
      await firebaseService.updateChallengeProgress(userChallengeId, progress, currentValue, points);
      setUserChallenges(prev => prev.map(uc => uc.id === userChallengeId ? { ...uc, progress, currentValue, status: progress >= 100 ? 'completed' : 'active', lastUpdated: new Date(), points: points || uc.points || 0 } : uc));
    } catch (err) {
      console.error('Error updating challenge progress:', err);
      throw err;
    }
  }, []);

  const leaveChallenge = useCallback(async (challengeId: string) => {
    if (!user) throw new Error('User not authenticated');
    try {
      await firebaseService.leaveChallenge(user.uid, challengeId);
      setUserChallenges(prev => prev.filter(uc => uc.challengeId !== challengeId));
    } catch (err) {
      console.error('Error leaving challenge:', err);
      throw err;
    }
  }, [user]);

  return { userChallenges, loading, error, joinChallenge, updateProgress, leaveChallenge };
};

// ==================== ACTIVITY LOGS HOOKS ====================

export const useActivityLogs = (limitCount: number = 10) => {
  const { user, isAuthenticated } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchActivityLogs = async () => {
      if (!isAuthenticated || !user) {
        setLogs([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const fetchedLogs = await firebaseService.getActivityLogs(user.uid, limitCount);
        setLogs(fetchedLogs);
      } catch (err) {
        setError('Failed to fetch activity logs');
        console.error('Error fetching activity logs:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchActivityLogs();
  }, [isAuthenticated, user, limitCount]);

  const addActivityLog = useCallback(async (data: Omit<ActivityLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    if (!user) throw new Error('User not authenticated');
    try {
      const newLog = await firebaseService.addActivityLog({ ...data, userId: user.uid });
      setLogs(prev => [newLog, ...prev]);
    } catch (err) {
      console.error('Error adding activity log:', err);
      throw err;
    }
  }, [user]);

  return { logs, loading, error, addActivityLog };
};

// ==================== ACHIEVEMENTS HOOKS ====================

export const useAchievements = () => {
  const { user, isAuthenticated } = useAuth();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const fetchedAchievements = await firebaseService.getAchievements();
        setAchievements(fetchedAchievements);

        if (isAuthenticated && user) {
          const fetchedUserAchievements = await firebaseService.getUserAchievements(user.uid);
          setUserAchievements(fetchedUserAchievements);
        } else {
          setUserAchievements([]);
        }
      } catch (err) {
        setError('Failed to fetch achievements data');
        console.error('Error fetching achievements data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isAuthenticated, user]);

  return { achievements, userAchievements, loading, error };
};

// ==================== MEDITATION SESSIONS HOOKS ====================

export const useMeditationSessions = (limitCount: number = 10) => {
  const { user, isAuthenticated } = useAuth();
  const [sessions, setSessions] = useState<MeditationSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSessions = async () => {
      if (!isAuthenticated || !user) {
        setSessions([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const fetchedSessions = await firebaseService.getMeditationSessions(user.uid, limitCount);
        setSessions(fetchedSessions);
      } catch (err) {
        setError('Failed to fetch meditation sessions');
        console.error('Error fetching meditation sessions:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSessions();
  }, [isAuthenticated, user, limitCount]);

  const addSession = useCallback(async (data: Omit<MeditationSession, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    if (!user) throw new Error('User not authenticated');
    try {
      const newSession = await firebaseService.addMeditationSession({ ...data, userId: user.uid });
      setSessions(prev => [newSession, ...prev]);
    } catch (err) {
      console.error('Error adding meditation session:', err);
      throw err;
    }
  }, [user]);

  return { sessions, loading, error, addSession };
};

// ==================== MEDITATIONS (CATALOG) HOOK ====================

export const useMeditations = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [items, setItems] = useState<MeditationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Wait for auth to finish loading first
    if (authLoading) {
      setLoading(true);
      return;
    }
    
    const load = async () => {
      // Only fetch if authenticated
      if (!isAuthenticated || !user) {
        setItems([]);
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true)
        const list = await firebaseService.getMeditations()
        setItems(list)
        setError(null)
      } catch (err) {
        setError('Không tải được danh sách thiền')
        console.error('getMeditations error:', err)
        setItems([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [isAuthenticated, user, authLoading])

  return { items, loading, error }
}

// ==================== EXERCISES (WORKOUT CATALOG) HOOK ====================
export const useExercises = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [items, setItems] = useState<ExerciseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Wait for auth to finish loading first
    if (authLoading) {
      setLoading(true);
      return;
    }
    
    const load = async () => {
      // Only fetch if authenticated
      if (!isAuthenticated || !user) {
        setItems([]);
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true)
        const list = await firebaseService.getExercises()
        setItems(list)
        setError(null)
      } catch (err) {
        setError('Không tải được danh sách bài tập')
        console.error('getExercises error:', err)
        setItems([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [isAuthenticated, user, authLoading])

  return { items, loading, error }
}

// ==================== USER WORKOUTS (linked to challenges) ====================
export const useUserWorkouts = () => {
  const { user, isAuthenticated } = useAuth()
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      if (!isAuthenticated || !user) {
        setItems([])
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        const list = await firebaseService.getUserWorkouts(user.uid)
        setItems(list)
      } catch (err) {
        setError('Không tải được workouts gắn với thử thách')
        console.error('getUserWorkouts error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [isAuthenticated, user])

  return { items, loading, error }
}

// ==================== NUTRITION ENTRIES HOOKS ====================

export const useNutritionEntries = (limitCount: number = 10) => {
  const { user, isAuthenticated } = useAuth();
  const [entries, setEntries] = useState<NutritionEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEntries = async () => {
      if (!isAuthenticated || !user) {
        setEntries([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const fetchedEntries = await firebaseService.getNutritionEntries(user.uid, limitCount);
        setEntries(fetchedEntries);
      } catch (err) {
        setError('Failed to fetch nutrition entries');
        console.error('Error fetching nutrition entries:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEntries();
  }, [isAuthenticated, user, limitCount]);

  const addEntry = useCallback(async (data: Omit<NutritionEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    if (!user) throw new Error('User not authenticated');
    try {
      const newEntry = await firebaseService.addNutritionEntry({ ...data, userId: user.uid });
      setEntries(prev => [newEntry, ...prev]);
      return newEntry;
    } catch (err) {
      console.error('Error adding nutrition entry:', err);
      throw err;
    }
  }, [user]);

  const deleteEntry = useCallback(async (entryId: string) => {
    try {
      await firebaseService.deleteNutritionEntry(entryId);
      setEntries(prev => prev.filter(entry => entry.id !== entryId));
    } catch (err) {
      console.error('Error deleting nutrition entry:', err);
      throw err;
    }
  }, []);

  return { entries, loading, error, addEntry, deleteEntry };
};

// ==================== WORKOUT SESSIONS HOOKS ====================

export const useWorkoutSessions = (limitCount: number = 10) => {
  const { user, isAuthenticated } = useAuth();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSessions = async () => {
      if (!isAuthenticated || !user) {
        setSessions([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const fetchedSessions = await firebaseService.getWorkoutSessions(user.uid, limitCount);
        setSessions(fetchedSessions);
      } catch (err) {
        setError('Failed to fetch workout sessions');
        console.error('Error fetching workout sessions:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSessions();
  }, [isAuthenticated, user, limitCount]);

  const addSession = useCallback(async (data: Omit<WorkoutSession, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    if (!user) throw new Error('User not authenticated');
    try {
      const newSession = await firebaseService.addWorkoutSession({ ...data, userId: user.uid });
      setSessions(prev => [newSession, ...prev]);
    } catch (err) {
      console.error('Error adding workout session:', err);
      throw err;
    }
  }, [user]);

  return { sessions, loading, error, addSession };
};

// ==================== USER STATS HOOKS (for Reports) ====================

export const useUserStats = (limitCount: number = 30) => {
  const { user, isAuthenticated } = useAuth();
  const [stats, setStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      if (!isAuthenticated || !user) {
        setStats([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const fetchedStats = await firebaseService.getUserStats(user.uid);
        setStats(fetchedStats);
      } catch (err) {
        setError('Failed to fetch user stats');
        console.error('Error fetching user stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [isAuthenticated, user, limitCount]);

  return { stats, loading, error };
};

// ==================== NOTIFICATIONS HOOKS ====================

export const useNotifications = (limitCount: number = 10) => {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = firebaseService.subscribeToNotifications(
      user.uid,
      limitCount,
      (items) => {
        setNotifications(
          items.sort(
            (a, b) =>
              b.createdAt.getTime() - a.createdAt.getTime()
          ),
        );
        setLoading(false);
      },
      (err) => {
        console.error('Real-time notifications listener error:', err);
        setError('Failed to subscribe to notifications');
        setLoading(false);
      }
    );

    return () => {
      unsubscribe?.();
    };
  }, [isAuthenticated, user, limitCount]);

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await firebaseService.markNotificationAsRead(notificationId);
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, read: true } : n));
    } catch (err) {
      console.error('Error marking notification as read:', err);
      throw err;
    }
  }, []);

  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      await firebaseService.deleteNotification(notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
    } catch (err) {
      console.error('Error deleting notification:', err);
      throw err;
    }
  }, []);

  return { notifications, loading, error, markAsRead, deleteNotification };
};

// ==================== FOOD DATABASE HOOKS ====================
// NOTE: Currently using MOCK_FOOD_DATABASE in Nutrition component

export const useFoodDatabase = () => {
  const [foods, setFoods] = useState<FoodItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error] = useState<string | null>(null) // No setter needed - using mock data

  useEffect(() => {
    // Using mock data - not fetching from Firestore
    setFoods([])
    setLoading(false)
  }, [])

  const searchFoods = useCallback((query: string) => {
    if (!query.trim()) return foods
    const lowerQuery = query.toLowerCase()
    return foods.filter(food => 
      food.name.toLowerCase().includes(lowerQuery) ||
      food.category.toLowerCase().includes(lowerQuery)
    )
  }, [foods])

  return { foods, loading, error, searchFoods }
}