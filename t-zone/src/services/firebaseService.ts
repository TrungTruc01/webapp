/**
 * Firebase Service - Service chính để tương tác với Firebase
 * Cung cấp các method để CRUD dữ liệu trong Firestore
 */

import { db, auth } from '../lib/firebase'
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  updateDoc, 
  doc, 
  orderBy,
  limit,
  getDoc,
  getDocsFromServer
} from 'firebase/firestore'
import { User } from 'firebase/auth'

// ==================== INTERFACES ====================

export interface Challenge {
  id: string
  title: string
  description: string
  type: 'running' | 'meditation' | 'workout' | 'nutrition' | 'general'
  targetValue: number
  targetUnit: string
  duration: number
  difficulty: 'easy' | 'medium' | 'hard'
  reward?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface UserChallenge {
  id?: string
  userId: string
  challengeId: string
  joinedAt: Date
  status: 'active' | 'completed' | 'failed'
  progress: number
  currentValue: number
  lastUpdated: Date
}

export interface UserProfile {
  uid: string
  username: string
  fullName?: string
  email?: string
  phone?: string | null
  gender?: 'male' | 'female' | 'other'
  acceptedTerms?: boolean
  height?: number
  weight?: number
  age?: number
  targetWeight?: number
  fitnessGoal?: string
  activityLevel?: string
  preferences?: Record<string, unknown>
  role?: 'user' | 'admin'
  createdAt: Date
  updatedAt: Date
}

export interface ActivityLog {
  id?: string
  userId: string
  type: 'running' | 'meditation' | 'workout' | 'nutrition' | 'other'
  title: string
  date: Date
  duration?: number
  distance?: number
  calories?: number
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  target: number
  unit: string
  reward?: string
  createdAt: Date
}

export interface UserAchievement {
  id?: string
  userId: string
  achievementId: string
  achievedAt: Date
  progress: number
  isUnlocked: boolean
}

export interface MeditationSession {
  id?: string
  userId: string
  meditationId: string
  title: string
  date: Date
  duration: number
  completedDuration: number
  rating?: number
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface NutritionEntry {
  id?: string
  userId: string
  foodName: string
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  servingSize: string
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  date: Date
  createdAt: Date
  updatedAt: Date
}

export interface WorkoutSession {
  id?: string
  userId: string
  workoutType: string
  exercises: Array<{
    name: string
    sets: number
    reps: number
    weight: number
    duration: number
  }>
  totalDuration: number
  calories: number
  notes: string
  date: Date
  createdAt: Date
  updatedAt: Date
}

export interface Notification {
  id?: string
  userId: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  isRead: boolean
  createdAt: Date
}

export interface MeditationItem {
  id?: string
  title: string
  duration: number
  level: string
  description?: string
  tags?: string[]
  thumbnail?: string
  audioUrl?: string
  category?: string
  rating?: number
  reviews?: number
  status?: 'hiển thị' | 'ẩn'
  createdAt?: Date
  updatedAt?: Date
}

export interface ExerciseItem {
  id?: string
  title: string
  duration: number
  difficulty: string
  category: string
  calories?: number
  thumbnail?: string
  description?: string
  exercises?: Array<{ name: string; sets?: number; reps?: number; rest?: number; weight?: number; duration?: number }>
  rating?: number
}

// ==================== FIREBASE SERVICE CLASS ====================

class FirebaseService {
  // Authentication methods
  getCurrentUser(): User | null {
    return auth.currentUser
  }

  // Challenge methods
  async getChallenges(): Promise<Challenge[]> {
    const snapshot = await getDocs(collection(db, 'challenges'))
    const challenges = snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    } as Challenge))
    
    // Filter active challenges and sort by createdAt in descending order
    return challenges
      .filter(challenge => challenge.isActive === true)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }

  async getUserChallenges(userId: string): Promise<UserChallenge[]> {
    const q = query(
      collection(db, 'user_challenges'), 
      where('userId', '==', userId)
    )
    const snapshot = await getDocs(q)
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      joinedAt: doc.data().joinedAt?.toDate() || new Date(),
      lastUpdated: doc.data().lastUpdated?.toDate() || new Date()
    } as UserChallenge))
  }

  async joinChallenge(userId: string, challengeId: string): Promise<UserChallenge> {
    const newChallenge: Omit<UserChallenge, 'id'> = {
      userId,
      challengeId,
      joinedAt: new Date(),
      status: 'active',
      progress: 0,
      currentValue: 0,
      lastUpdated: new Date(),
    }
    const docRef = await addDoc(collection(db, 'user_challenges'), newChallenge)
    return { ...newChallenge, id: docRef.id }
  }

  async updateChallengeProgress(userChallengeId: string, progress: number, currentValue: number): Promise<void> {
    const userChallengeRef = doc(db, 'user_challenges', userChallengeId)
    await updateDoc(userChallengeRef, {
      progress,
      currentValue,
      lastUpdated: new Date(),
      status: progress >= 100 ? 'completed' : 'active',
    })
  }

  // User Profile methods
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    const userRef = doc(db, 'users', userId)
    const docSnap = await getDoc(userRef)
    if (docSnap.exists()) {
      const data = docSnap.data()
      return { 
        uid: userId,
        username: data.username || userId,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as UserProfile
    }
    return null
  }

  async updateUserProfile(userId: string, data: Partial<UserProfile>): Promise<void> {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, { 
      ...data, 
      updatedAt: new Date() 
    })
  }

  // Activity Logs methods
  async getActivityLogs(userId: string, limitCount: number = 10): Promise<ActivityLog[]> {
    const q = query(
      collection(db, 'activity_logs'),
      where('userId', '==', userId),
      limit(limitCount)
    )
    const snapshot = await getDocs(q)
    const logs = snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      date: doc.data().date?.toDate() || new Date(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    } as ActivityLog))
    
    // Sort by date in descending order and limit
    return logs.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, limitCount)
  }

  async addActivityLog(data: Omit<ActivityLog, 'id' | 'createdAt' | 'updatedAt'>): Promise<ActivityLog> {
    const newLog = { 
      ...data, 
      createdAt: new Date(), 
      updatedAt: new Date() 
    }
    const docRef = await addDoc(collection(db, 'activity_logs'), newLog)
    return { ...newLog, id: docRef.id }
  }

  // Achievement methods
  async getAchievements(): Promise<Achievement[]> {
    const q = query(
      collection(db, 'achievements'), 
      orderBy('createdAt', 'asc')
    )
    const snapshot = await getDocs(q)
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date()
    } as Achievement))
  }

  async getUserAchievements(userId: string): Promise<UserAchievement[]> {
    const q = query(
      collection(db, 'user_achievements'), 
      where('userId', '==', userId)
    )
    const snapshot = await getDocs(q)
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      achievedAt: doc.data().achievedAt?.toDate() || new Date()
    } as UserAchievement))
  }

  // Meditation Session methods
  async getMeditations(): Promise<MeditationItem[]> {
    const snapshot = await getDocs(collection(db, 'meditations'))
    const items = snapshot.docs.map(doc => {
      const data: any = doc.data()
      const normalizeDate = (v: any) => (v && typeof v.toDate === 'function') ? v.toDate() : (v instanceof Date ? v : undefined)
      return {
        id: doc.id,
        ...data,
        createdAt: normalizeDate(data.createdAt),
        updatedAt: normalizeDate(data.updatedAt),
      } as MeditationItem
    })
    return items.filter(i => i.status !== 'ẩn')
  }

  async getExercises(): Promise<ExerciseItem[]> {
    const snapshot = await getDocs(collection(db, 'exercises'))
    return snapshot.docs.map(d => {
      const data: any = d.data()
      return {
        id: d.id,
        title: String(data.title || data.name || 'Bài tập'),
        duration: Number(data.duration || 0),
        difficulty: String(data.difficulty || 'Cơ bản'),
        category: String(data.category || 'General'),
        calories: typeof data.calories === 'number' ? data.calories : undefined,
        thumbnail: data.thumbnail || data.imageUrl,
        description: data.description || '',
        exercises: Array.isArray(data.exercises) ? data.exercises : [],
        rating: typeof data.rating === 'number' ? data.rating : undefined,
      } as ExerciseItem
    })
  }

  async getMeditationSessions(userId: string, limitCount: number = 10): Promise<MeditationSession[]> {
    const q = query(
      collection(db, 'meditation_sessions'),
      where('userId', '==', userId),
      limit(limitCount)
    )
    const snapshot = await getDocs(q)
    const sessions = snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      date: doc.data().date?.toDate() || new Date(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    } as MeditationSession))
    
    // Sort by date in descending order and limit
    return sessions.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, limitCount)
  }

  async addMeditationSession(data: Omit<MeditationSession, 'id' | 'createdAt' | 'updatedAt'>): Promise<MeditationSession> {
    const newSession = { 
      ...data, 
      createdAt: new Date(), 
      updatedAt: new Date() 
    }
    const docRef = await addDoc(collection(db, 'meditation_sessions'), newSession)
    return { ...newSession, id: docRef.id }
  }

  // Nutrition Entry methods
  async getNutritionEntries(userId: string, limitCount: number = 10): Promise<NutritionEntry[]> {
    const q = query(
      collection(db, 'nutrition_entries'),
      where('userId', '==', userId),
      limit(limitCount)
    )
    const snapshot = await getDocs(q)
    const entries = snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      date: doc.data().date?.toDate() || new Date(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    } as NutritionEntry))
    
    // Sort by date in descending order and limit
    return entries.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, limitCount)
  }

  async addNutritionEntry(data: Omit<NutritionEntry, 'id' | 'createdAt' | 'updatedAt'>): Promise<NutritionEntry> {
    const newEntry = { 
      ...data, 
      createdAt: new Date(), 
      updatedAt: new Date() 
    }
    const docRef = await addDoc(collection(db, 'nutrition_entries'), newEntry)
    return { ...newEntry, id: docRef.id }
  }

  // Workout Session methods
  async getWorkoutSessions(userId: string, limitCount: number = 10): Promise<WorkoutSession[]> {
    const q = query(
      collection(db, 'workout_sessions'),
      where('userId', '==', userId),
      limit(limitCount)
    )
    const snapshot = await getDocs(q)
    const sessions = snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      date: doc.data().date?.toDate() || new Date(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    } as WorkoutSession))
    
    // Sort by date in descending order and limit
    return sessions.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, limitCount)
  }

  async addWorkoutSession(data: Omit<WorkoutSession, 'id' | 'createdAt' | 'updatedAt'>): Promise<WorkoutSession> {
    const newSession = { 
      ...data, 
      createdAt: new Date(), 
      updatedAt: new Date() 
    }
    const docRef = await addDoc(collection(db, 'workout_sessions'), newSession)
    return { ...newSession, id: docRef.id }
  }

  // Notification methods
  async getNotifications(userId: string, limitCount: number = 10): Promise<Notification[]> {
    // Prefer server reads. Some queries require a composite index; if missing, gracefully fallback.
    try {
      const qIndexed = query(
        collection(db, 'notifications'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      )
      const snapshot = await getDocsFromServer(qIndexed)
      return snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date()
      } as Notification))
    } catch (err: any) {
      // Missing composite index or other precondition: fall back without orderBy then sort client-side
      const isIndexMissing = (err && (err.code === 'failed-precondition' || String(err.message || '').includes('index')))
      if (!isIndexMissing) throw err
      const qNoIndex = query(
        collection(db, 'notifications'),
        where('userId', '==', userId),
        limit(limitCount)
      )
      const snapshot = await getDocsFromServer(qNoIndex)
      const items = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date()
      } as Notification))
      return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limitCount)
    }
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    const notificationRef = doc(db, 'notifications', notificationId)
    await updateDoc(notificationRef, { isRead: true })
  }

  // User Stats methods
  async getUserStats(userId: string): Promise<any> {
    // Get aggregated stats from various collections
    const [activityLogs, userChallenges, achievements] = await Promise.all([
      this.getActivityLogs(userId, 100),
      this.getUserChallenges(userId),
      this.getUserAchievements(userId)
    ])

    const totalActivities = activityLogs.length
    const totalDuration = activityLogs.reduce((sum, log) => sum + (log.duration || 0), 0)
    const totalCalories = activityLogs.reduce((sum, log) => sum + (log.calories || 0), 0)
    const completedChallenges = userChallenges.filter(uc => uc.status === 'completed').length
    const unlockedAchievements = achievements.filter(a => a.isUnlocked).length

    return {
      totalActivities,
      totalDuration,
      totalCalories,
      completedChallenges,
      unlockedAchievements,
      lastActivity: activityLogs[0]?.date || null
    }
  }
}

// Export singleton instance
export const firebaseService = new FirebaseService()
export default firebaseService