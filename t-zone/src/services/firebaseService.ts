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
  setDoc,
  updateDoc, 
  doc, 
  orderBy,
  limit,
  getDoc,
  getDocsFromServer
} from 'firebase/firestore'
import { User } from 'firebase/auth'
import { sendAIMessage } from './aiChat'

// ==================== INTERFACES ====================

export interface Challenge {
  id: string
  title: string
  description: string
  type: 'running' | 'meditation' | 'workout' | 'nutrition' | 'general' | 'cardio'
  targetValue: number
  targetUnit: string
  duration: number
  difficulty: 'easy' | 'medium' | 'hard'
  reward?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  // Optional explicit progress mode to override heuristics: 'days' | 'minutes' | 'calories' | 'count' | 'distance'
  progressMode?: string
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
  points?: number // Điểm số đạt được từ thử thách
  score?: number // Tổng điểm của người dùng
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
  steps?: number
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
  videoUrl?: string
  exercises?: Array<{ name: string; sets?: number; reps?: number; rest?: number; weight?: number; duration?: number; videoUrl?: string }>
  rating?: number
}

export interface UserWorkout {
  id?: string
  userId: string
  challengeId: string
  title: string
  description?: string
  category: string
  difficulty: string
  duration: number
  calories?: number
  progress?: number
  targetValue?: number
  targetUnit?: string
  createdAt: Date
  updatedAt: Date
}

// Food item interface for nutrition tracking
export interface FoodItem {
  id: string
  name: string
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber?: number
  servingSize: string
  servingUnit: string
  category: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'drink' | 'other'
  description?: string
  isCommon?: boolean
  createdAt?: Date
  updatedAt?: Date
}

// ==================== FIREBASE SERVICE CLASS ====================

class FirebaseService {
  // Authentication methods
  getCurrentUser(): User | null {
    return auth.currentUser
  }

  // Deprecated helper (kept for compatibility in other modules)
  // For challenge state we always use uid as document id.
  // private async resolveUserDocId(uid: string): Promise<string> { return uid }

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
    // Source of joined state: consolidated top-level doc user_challenge_state/{uid}
    const ref = doc(db, 'user_challenge_state', userId)
    const snap = await getDoc(ref)
    if (!snap.exists()) return []
    const state: any = snap.data() || {}
        const entries = state.entries || {}
    const list: UserChallenge[] = Object.values(entries).map((e: any) => ({
          id: e.id,
          userId: e.userId,
          challengeId: e.challengeId,
      joinedAt: typeof e.joinedAt?.toDate === 'function' ? e.joinedAt.toDate() : new Date(e.joinedAt),
          status: e.status,
          progress: e.progress,
          currentValue: e.currentValue,
      lastUpdated: typeof e.lastUpdated?.toDate === 'function' ? e.lastUpdated.toDate() : new Date(e.lastUpdated),
          points: e.points || 0,
          score: state.totalScore || 0,
        }))
        list.sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime())
        return list
  }

  async joinChallenge(userId: string, challengeId: string): Promise<UserChallenge> {
    // Write joined state to user_challenge_state/{uid}
    const ref = doc(db, 'user_challenge_state', userId)
      const now = new Date()
    const snap = await getDoc(ref)
    const state: any = snap.exists() ? (snap.data() as any) : {}
    const entries = state.entries || {}
      const existing = entries[challengeId]
      if (existing) {
        return {
          id: existing.id,
          userId: existing.userId,
          challengeId: existing.challengeId,
        joinedAt: typeof existing.joinedAt?.toDate === 'function' ? existing.joinedAt.toDate() : new Date(existing.joinedAt),
          status: existing.status,
          progress: existing.progress,
          currentValue: existing.currentValue,
        lastUpdated: typeof existing.lastUpdated?.toDate === 'function' ? existing.lastUpdated.toDate() : new Date(existing.lastUpdated),
          points: existing.points || 0,
        score: state.totalScore || 0,
      }
    }
    const newId = `${userId}:${challengeId}`
      const entry = {
        id: newId,
        userId,
        challengeId,
        joinedAt: now,
        status: 'active' as const,
        progress: 0,
        currentValue: 0,
        lastUpdated: now,
        points: 0,
      }
    const next = { totalScore: state.totalScore || 0, entries: { ...entries, [challengeId]: entry } }
    await setDoc(ref, next, { merge: true })
    return { ...entry, score: next.totalScore || 0 }
  }

  async updateChallengeProgress(userChallengeId: string, progress: number, currentValue: number, points?: number): Promise<void> {
    // Persist to flat user_challenges; create if not exists
    const ref = doc(db, 'user_challenges', userChallengeId)
    const now = new Date()
    const base: any = {
      id: userChallengeId,
      userId: auth.currentUser?.uid || '',
      challengeId: userChallengeId.includes(':') ? userChallengeId.split(':')[1] : userChallengeId,
      joinedAt: now,
    }

    // Read existing state to prevent double awarding on repeated saves
    const existingSnap = await getDoc(ref)
    const existing: any = existingSnap.exists() ? existingSnap.data() : undefined

    // Determine points to award on completion (source: param -> challenge.rewardPoints -> default 100)
    let awardedPoints: number | undefined = points
    if (progress >= 100 && (awardedPoints === undefined)) {
      try {
        const chSnap = await getDoc(doc(db, 'challenges', base.challengeId))
        if (chSnap.exists()) {
          const chData: any = chSnap.data()
          const reward = (typeof chData.rewardPoints === 'number') ? chData.rewardPoints : undefined
          awardedPoints = reward !== undefined ? reward : 100
        } else {
          awardedPoints = 100
        }
      } catch {
        awardedPoints = 100
      }
    }

    // If already completed previously with points, avoid re-awarding
    const wasCompletedBefore = existing && existing.status === 'completed'
    const hadPointsBefore = typeof (existing?.points) === 'number' && (existing.points || 0) > 0
    const shouldAwardNow = progress >= 100 && !(wasCompletedBefore && hadPointsBefore)

    const updateData: any = { ...base, progress, currentValue, lastUpdated: now, status: progress >= 100 ? 'completed' : 'active' }
    if (awardedPoints !== undefined && progress >= 100) updateData.points = awardedPoints
    await setDoc(ref, updateData, { merge: true })

    if (shouldAwardNow && awardedPoints && auth.currentUser?.uid) {
      await this.updateUserScore(auth.currentUser.uid, awardedPoints)
    }

    // Mirror to consolidated stream so Challenges UI progress updates immediately
    try {
      const uid = auth.currentUser?.uid || ''
      if (uid) {
        const consolidatedRef = doc(db, 'user_challenge_state', uid)
        const snap = await getDoc(consolidatedRef)
        const state: any = snap.exists() ? (snap.data() as any) : {}
          const entries = state.entries || {}
        const challengeId = base.challengeId
        const old = entries[challengeId] || { id: userChallengeId, userId: uid, challengeId, joinedAt: now, points: 0 }
            const updated = {
              ...old,
              progress,
              currentValue,
          lastUpdated: now,
          status: progress >= 100 ? 'completed' : 'active',
          points: (progress >= 100)
            ? ((awardedPoints !== undefined) ? awardedPoints : (old.points || 0))
            : (old.points || 0),
        }
        const next = { totalScore: state.totalScore || 0, entries: { ...entries, [challengeId]: updated } }
        await setDoc(consolidatedRef, next, { merge: true })
      }
    } catch (err) {
      console.error('Mirror to user_challenge_state failed', err)
    }
  }
  
  // Update user's total score
  async updateUserScore(userId: string, pointsToAdd: number): Promise<void> {
    const userRef = doc(db, 'users', userId)
    const userDoc = await getDoc(userRef)
    
    if (userDoc.exists()) {
      const currentScore = userDoc.data().totalScore || 0
      await updateDoc(userRef, {
        totalScore: currentScore + pointsToAdd,
        updatedAt: new Date()
      })
      console.log('✅ Updated user score:', userId, 'New total:', currentScore + pointsToAdd)
    }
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

  // Activity Logs methods (now includes running sessions as running activity logs)
  async getActivityLogs(userId: string, limitCount: number = 10): Promise<ActivityLog[]> {
    // Base activity logs from consolidated collection
    const qLogs = query(
      collection(db, 'activity_logs'),
      where('userId', '==', userId),
      limit(limitCount)
    )
    const [logsSnap, runsSnap] = await Promise.all([
      getDocs(qLogs),
      // Bring in completed running sessions and map them to ActivityLog shape
      getDocs(
        query(
          collection(db, 'running_sessions'),
          where('userId', '==', userId),
          where('isCompleted', '==', true),
          limit(Math.max(limitCount, 50))
        )
      )
    ])

    const logs = logsSnap.docs.map(d => ({
      id: d.id,
      ...d.data(),
      date: d.data().date?.toDate?.() || new Date(),
      createdAt: d.data().createdAt?.toDate?.() || new Date(),
      updatedAt: d.data().updatedAt?.toDate?.() || new Date()
    } as ActivityLog))

    // Map running_sessions to ActivityLog entries so Reports can include KM correctly
    const runLogs: ActivityLog[] = runsSnap.docs.map(d => {
      const data: any = d.data() || {}
      const end = data.endTime?.toDate?.() || data.updatedAt?.toDate?.() || new Date()
      const start = data.startTime?.toDate?.() || end
      const durationSec = typeof data.duration === 'number' ? data.duration : Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000))
      const stepsValue = typeof data.steps === 'number' ? data.steps : Math.max(0, Math.round((Number(data.distance || 0)) * 1300))
      return {
        id: d.id,
        userId: String(data.userId || userId),
        type: 'running',
        title: String(data.notes || 'Chạy bộ'),
        date: end,
        duration: Math.round(durationSec / 60), // minutes
        distance: Number(data.distance || 0),
        steps: stepsValue,
        calories: typeof data.calories === 'number' ? data.calories : undefined,
        notes: data.notes,
        createdAt: data.createdAt?.toDate?.() || start,
        updatedAt: data.updatedAt?.toDate?.() || end,
      }
    })

    // Merge, sort by date desc, and cap at limitCount
    const merged = [...logs, ...runLogs]
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, limitCount)

    return merged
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
        videoUrl: data.videoUrl || undefined,
        exercises: Array.isArray(data.exercises) ? data.exercises.map((ex: any) => ({
          name: ex.name || '',
          sets: ex.sets,
          reps: ex.reps,
          rest: ex.rest,
          weight: ex.weight,
          duration: ex.duration,
          videoUrl: ex.videoUrl
        })) : [],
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
    // Fire-and-forget: create AI praise document
    try {
      const compact = { durationMin: newSession.duration, title: newSession.title }
      const prompt = `Khen người dùng sau khi hoàn thành bài thiền bằng tiếng Việt, tối đa 24 từ, êm dịu và tích cực. Dựa trên: ${JSON.stringify(compact)}. Chỉ trả về 1 câu.`
      let message = 'Tuyệt vời! Bạn vừa hoàn thành một bài thiền rất tốt 🧘'
      try {
        const res = await sendAIMessage(prompt)
        const last = (res.messages && res.messages.length ? res.messages : [res.message]).slice(-1)[0]
        const aiText = last?.text?.trim() || ''
        // Chỉ sử dụng nếu không phải là thông báo lỗi
        const isError = aiText.includes('lỗi') || 
                       aiText.includes('Lỗi') || 
                       aiText.includes('không tạo được') || 
                       aiText.includes('Chi tiết:') ||
                       aiText.includes('không thể kết nối') ||
                       aiText.includes('Thiếu') ||
                       aiText.includes('VITE_')
        if (aiText && !isError) {
          message = aiText
        }
      } catch {}
      await addDoc(collection(db, 'ai_feedback'), {
        userId: newSession.userId,
        timestamp: new Date(),
        type: 'khen',
        message,
        context: 'meditation_session',
        autoGenerated: true,
        read: false
      })
    } catch {}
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
      updatedAt: new Date(),
    }
    // Compact deterministic id: ws_<uidLast4>_<tsBase36>
    const uidFrag = String(newSession.userId || '').slice(-4) || Math.random().toString(36).slice(2, 6)
    const ts = Date.now().toString(36)
    const shortId = `ws_${uidFrag}_${ts}`
    const ref = doc(db, 'workout_sessions', shortId)
    await setDoc(ref, newSession)
    // Fire-and-forget: AI praise for workout
    try {
      const compact = { durationMin: Math.round(newSession.totalDuration / 60), calories: newSession.calories, type: newSession.workoutType }
      const prompt = `Khen người dùng sau khi tập luyện (${newSession.workoutType}) bằng tiếng Việt, tối đa 24 từ, khỏe khoắn và động lực. Dựa trên: ${JSON.stringify(compact)}. Chỉ trả về 1 câu.`
      let message = 'Tốt lắm! Buổi tập rất chất lượng, tiếp tục nhé 💪'
      try {
        const res = await sendAIMessage(prompt)
        const last = (res.messages && res.messages.length ? res.messages : [res.message]).slice(-1)[0]
        if (last?.text) message = last.text.trim()
      } catch {}
      await addDoc(collection(db, 'ai_feedback'), {
        userId: newSession.userId,
        timestamp: new Date(),
        type: 'khen',
        message,
        context: 'workout_session',
        autoGenerated: true,
        read: false
      })
    } catch {}
    return { ...newSession, id: shortId }
  }

  // ==================== USER WORKOUTS (linked to challenges) ====================
  async upsertUserWorkoutFromChallenge(userId: string, challengeId: string): Promise<void> {
    // Load the challenge document for details
    const chDoc = await getDoc(doc(db, 'challenges', challengeId))
    if (!chDoc.exists()) return
    const ch: any = chDoc.data()
    const id = `uw_${userId}_${challengeId}`
    const ref = doc(db, 'user_workouts', id)
    const now = new Date()
    const payload: UserWorkout = {
      id,
      userId,
      challengeId,
      title: String(ch.title || 'Thử thách'),
      description: String(ch.description || `Thử thách: ${ch.targetValue || ''} ${ch.targetUnit || ''}`),
      category: (String(ch.type || '').toLowerCase() === 'running' || String(ch.type || '').toLowerCase() === 'cardio') ? 'Cardio' : 'Strength',
      difficulty: ch.difficulty === 'easy' ? 'Cơ bản' : ch.difficulty === 'medium' ? 'Trung bình' : 'Nâng cao',
      duration: Number(ch.duration || 30),
      calories: typeof ch.targetValue === 'number' ? Math.round(ch.targetValue * 0.1) : undefined,
      progress: 0,
      targetValue: typeof ch.targetValue === 'number' ? ch.targetValue : undefined,
      targetUnit: ch.targetUnit || undefined,
      createdAt: now,
      updatedAt: now,
    }
    await setDoc(ref, payload, { merge: true })
  }

  async getUserWorkouts(userId: string): Promise<UserWorkout[]> {
    const qUser = query(collection(db, 'user_workouts'), where('userId', '==', userId))
    const snapshot = await getDocs(qUser)
    const list: UserWorkout[] = snapshot.docs.map(d => {
      const data: any = d.data()
      return {
        id: d.id,
        userId: data.userId,
        challengeId: data.challengeId,
        title: data.title,
        description: data.description,
        category: data.category,
        difficulty: data.difficulty,
        duration: data.duration,
        calories: data.calories,
        progress: typeof data.progress === 'number' ? data.progress : 0,
        targetValue: data.targetValue,
        targetUnit: data.targetUnit,
        createdAt: data.createdAt?.toDate?.() || new Date(),
        updatedAt: data.updatedAt?.toDate?.() || new Date(),
      }
    })
    return list
  }

  async updateUserWorkoutProgress(userId: string, challengeId: string, progress: number, currentValue?: number): Promise<void> {
    const id = `uw_${userId}_${challengeId}`
    const ref = doc(db, 'user_workouts', id)
    const payload: any = {
      progress: Math.max(0, Math.min(100, progress)),
      updatedAt: new Date(),
    }
    if (typeof currentValue === 'number') payload.currentValue = currentValue
    await setDoc(ref, payload, { merge: true })
  }

  // Record a workout instance linked to a challenge (saved whenever there is progress)
  async addCompletedUserWorkout(userId: string, challengeId: string, data: { date: Date; durationSec: number; calories: number; title: string; increment?: number; currentValue?: number; progress?: number }): Promise<void> {
    const d = data.date
    const dayKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
    const id = `uw_${userId}_${challengeId}_${dayKey}`
    const ref = doc(db, 'user_workouts', id)
    await setDoc(ref, {
      id,
      userId,
      challengeId,
      title: data.title,
      date: d,
      durationSec: data.durationSec,
      calories: data.calories,
      status: (data.progress ?? 0) >= 100 ? 'completed' : 'partial',
      increment: typeof data.increment === 'number' ? data.increment : undefined,
      currentValue: typeof data.currentValue === 'number' ? data.currentValue : undefined,
      progress: typeof data.progress === 'number' ? data.progress : undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    }, { merge: true })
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

  // Food Database methods
  async getFoodDatabase(): Promise<any[]> {
    try {
      const q = query(collection(db, 'food_database'), orderBy('isCommon', 'desc'), limit(200))
      const snapshot = await getDocs(q)
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (err: any) {
      // If index is missing, fallback without orderBy
      console.warn('getFoodDatabase: index missing, using fallback', err)
      const q = query(collection(db, 'food_database'), limit(200))
      const snapshot = await getDocs(q)
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    }
  }
}

// Export singleton instance
export const firebaseService = new FirebaseService()
export default firebaseService