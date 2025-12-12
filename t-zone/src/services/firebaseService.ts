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
  deleteDoc,
  deleteField,
  doc,
  orderBy,
  limit,
  getDoc,
  getDocsFromServer,
  Timestamp,
  QueryDocumentSnapshot,
  DocumentData,
  onSnapshot,
  Query
} from 'firebase/firestore'
import { User } from 'firebase/auth'
import { sendAIMessage } from './aiChat'

// Get AI mode from user preferences
function getAIMode(): 'friendly' | 'strict' | 'cold' {
  try {
    const prefs = localStorage.getItem('tz-preferences')
    if (prefs) {
      const parsed = JSON.parse(prefs)
      return parsed.aiMode || 'friendly'
    }
  } catch {}
  return 'friendly'
}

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
  // Image and video for workout-related challenges
  imageUrl?: string
  videoUrl?: string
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
  sentAt?: Date
  scheduledFor?: Date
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

// ==================== HELPER FUNCTIONS ====================

/**
 * Lấy document ID cho user_challenge_state từ userId
 * Format: chan_username (thay vì UID dài)
 */
async function getChallengeStateDocId(userId: string): Promise<string> {
  try {
    // Nếu userId đã là format chan_username, trả về luôn
    if (userId.startsWith('chan_')) {
      return userId
    }
    
    // Thử tìm user document bằng userId (có thể là username hoặc UID)
    const userRef = doc(db, 'users', userId)
    const userDoc = await getDoc(userRef)
    
    if (userDoc.exists()) {
      // userId là username, trả về chan_username
      return `chan_${userId}`
    }
    
    // Nếu không tìm thấy, thử query bằng uid field
    const usersRef = collection(db, 'users')
    const q = query(usersRef, where('uid', '==', userId), limit(1))
    const snapshot = await getDocs(q)
    
    if (!snapshot.empty) {
      // Tìm thấy user với uid, lấy username (document ID)
      const username = snapshot.docs[0].id
      return `chan_${username}`
    }
    
    // Fallback: nếu userId ngắn (< 30 ký tự), giả định là username
    if (userId.length < 30 && !userId.includes('@')) {
      return `chan_${userId}`
    }
    
    // Cuối cùng, nếu không tìm thấy, vẫn dùng userId (có thể là UID)
    // Nhưng format thành chan_ để nhất quán
    return `chan_${userId}`
  } catch (error) {
    console.error('Error getting challenge state doc ID:', error)
    // Fallback: format thành chan_username
    return userId.startsWith('chan_') ? userId : `chan_${userId}`
  }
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
    const challenges = snapshot.docs.map(doc => {
      const data: any = doc.data()
      const createdAt = toDateSafe(data.createdAt) ?? new Date()
      const updatedAt = toDateSafe(data.updatedAt) ?? createdAt
      return {
      id: doc.id, 
        ...data,
        createdAt,
        updatedAt
      } as Challenge
    })
    
    // Filter active challenges and sort by createdAt in descending order
    return challenges
      .filter(challenge => challenge.isActive === true)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }

  async getUserChallenges(userId: string): Promise<UserChallenge[]> {
    // Source of joined state: consolidated top-level doc user_challenge_state/chan_{username}
    const docId = await getChallengeStateDocId(userId)
    const ref = doc(db, 'user_challenge_state', docId)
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
    // Write joined state to user_challenge_state/chan_{username}
    const docId = await getChallengeStateDocId(userId)
    const ref = doc(db, 'user_challenge_state', docId)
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

  async leaveChallenge(userId: string, challengeId: string): Promise<void> {
    // Remove challenge from user_challenge_state
    const docId = await getChallengeStateDocId(userId)
    const ref = doc(db, 'user_challenge_state', docId)
    const snap = await getDoc(ref)
    
    if (!snap.exists()) {
      console.warn('[FirebaseService] User challenge state not found, nothing to remove')
      return
    }
    
    const state: any = snap.data() || {}
    const entries = state.entries || {}
    
    if (!entries[challengeId]) {
      console.warn('[FirebaseService] Challenge not found in user entries, nothing to remove')
      return
    }
    
    // Remove challenge entry using updateDoc with deleteField() to ensure proper deletion
    await updateDoc(ref, {
      [`entries.${challengeId}`]: deleteField()
    })
    
    // Also update totalScore if needed (keep it as is)
    // The entries object will be updated automatically by Firestore
    
    // Also try to delete from user_challenges collection if exists
    try {
      const userChallengeId = `${userId}:${challengeId}`
      const userChallengeRef = doc(db, 'user_challenges', userChallengeId)
      const userChallengeSnap = await getDoc(userChallengeRef)
      if (userChallengeSnap.exists()) {
        await deleteDoc(userChallengeRef)
        console.log('[FirebaseService] Deleted from user_challenges:', userChallengeId)
      }
    } catch (error) {
      console.warn('[FirebaseService] Could not delete from user_challenges:', error)
      // Continue anyway, main state is updated
    }
    
    console.log('[FirebaseService] Successfully left challenge:', challengeId)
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
        const docId = await getChallengeStateDocId(uid)
        const consolidatedRef = doc(db, 'user_challenge_state', docId)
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

  async applyChallengeActivityProgress(params: { userId?: string; activity: 'running' | 'meditation'; amount: number }): Promise<void> {
    const { userId, activity, amount } = params
    const uid = userId || auth.currentUser?.uid
    if (!uid || !Number.isFinite(amount) || amount <= 0) {
      return
    }

    try {
      const docId = await getChallengeStateDocId(uid)
      const stateRef = doc(db, 'user_challenge_state', docId)
      const stateSnap = await getDoc(stateRef)
      if (!stateSnap.exists()) return

      const stateData = stateSnap.data() as any
      const entriesObj = stateData?.entries || {}
      const entries: any[] = Object.values(entriesObj)
        .filter((entry: any) => entry && entry.challengeId && entry.status !== 'completed')
      if (entries.length === 0) return

      const metaCache = new Map<string, any>()
      await Promise.all(entries.map(async entry => {
        const challengeId = entry.challengeId
        if (!challengeId || metaCache.has(challengeId)) return
        try {
          const snap = await getDoc(doc(db, 'challenges', challengeId))
          if (snap.exists()) {
            metaCache.set(challengeId, { id: snap.id, ...(snap.data() as any) })
          }
        } catch (err) {
          console.warn('[applyChallengeActivityProgress] Failed to load challenge meta:', challengeId, err)
        }
      }))

      for (const entry of entries) {
        const challengeId = entry.challengeId
        const meta = metaCache.get(challengeId)
        if (!meta) continue

        const type = String(meta.type || '').toLowerCase()
        const progressMode = String(meta.progressMode || '').toLowerCase()
        if (activity === 'running') {
          const isRunningChallenge = type === 'running' || type === 'cardio' || progressMode === 'distance'
          if (!isRunningChallenge) continue
        } else if (activity === 'meditation') {
          if (type !== 'meditation') continue
        }

        const targetValue = Number(meta.targetValue)
        if (!Number.isFinite(targetValue) || targetValue <= 0) continue

        const normalizedDelta = normalizeChallengeIncrement(amount, meta.targetUnit, activity)
        if (normalizedDelta <= 0) continue

        const previous = Number(entry.currentValue || 0)
        const nextValue = Math.min(targetValue, previous + normalizedDelta)
        if (nextValue <= previous + 1e-6) continue

        const progress = Math.min(100, Math.round((nextValue / targetValue) * 100))
        const entryId = entry.id || `${uid}:${challengeId}`
        await this.updateChallengeProgress(entryId, progress, nextValue)
      }
    } catch (err) {
      console.error('[applyChallengeActivityProgress] Unable to sync challenges:', err)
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
    // Query running sessions - filter isCompleted in code to avoid index requirement
    let runsQuery = query(
          collection(db, 'running_sessions'),
          where('userId', '==', userId),
      orderBy('startTime', 'desc'),
      limit(Math.max(limitCount * 2, 100))
    )
    
    let runsSnap
    try {
      runsSnap = await getDocs(runsQuery)
    } catch (err: any) {
      // Fallback nếu cần index cho orderBy
      if (err?.code === 'failed-precondition') {
        runsQuery = query(
          collection(db, 'running_sessions'),
          where('userId', '==', userId),
          limit(Math.max(limitCount * 3, 150))
        )
        runsSnap = await getDocs(runsQuery)
      } else {
        throw err
      }
    }
    
    const [logsSnap] = await Promise.all([
      getDocs(qLogs)
    ])
    
    // Filter isCompleted in code and sort if needed
    const completedRunsDocs = runsSnap.docs
      .filter(doc => {
        const data = doc.data()
        return data.isCompleted === true
      })
      .sort((a, b) => {
        const aTime = a.data().startTime?.toDate ? a.data().startTime.toDate().getTime() : 
                     (a.data().startTime as Timestamp | undefined)?.toMillis?.() || 0
        const bTime = b.data().startTime?.toDate ? b.data().startTime.toDate().getTime() : 
                     (b.data().startTime as Timestamp | undefined)?.toMillis?.() || 0
        return bTime - aTime
      })
      .slice(0, Math.max(limitCount, 50))
    
    // Create a mock snapshot for completed runs
    runsSnap = {
      docs: completedRunsDocs
    } as any

    const logs = logsSnap.docs.map(d => ({
      id: d.id,
      ...d.data(),
      date: d.data().date?.toDate?.() || new Date(),
      createdAt: d.data().createdAt?.toDate?.() || new Date(),
      updatedAt: d.data().updatedAt?.toDate?.() || new Date()
    } as ActivityLog))

    // Map running_sessions to ActivityLog entries so Reports can include KM correctly
    const runLogs: ActivityLog[] = runsSnap.docs.map((d: any) => {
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
          startTime: typeof ex.startTime === 'number' ? ex.startTime : (ex.startTime ? Number(ex.startTime) : undefined),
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
      const aiMode = getAIMode()
      let prompt = ''
      
      switch (aiMode) {
        case 'friendly':
          prompt = `Khen người dùng sau khi hoàn thành bài thiền bằng tiếng Việt, tối đa 24 từ, êm dịu, tích cực và thân thiện. Sử dụng giọng điệu ấm áp và vui vẻ. Dựa trên: ${JSON.stringify(compact)}. Chỉ trả về 1 câu.`
          break
        case 'strict':
          prompt = `Khen người dùng sau khi hoàn thành bài thiền bằng tiếng Việt, tối đa 24 từ, mạnh mẽ và quyết đoán. Tập trung vào kỷ luật và thành tích. Dựa trên: ${JSON.stringify(compact)}. Chỉ trả về 1 câu.`
          break
        case 'cold':
          prompt = `Khen người dùng sau khi hoàn thành bài thiền bằng tiếng Việt, tối đa 24 từ, chuyên nghiệp và khách quan. Tập trung vào dữ liệu, tránh cảm xúc quá mức. Dựa trên: ${JSON.stringify(compact)}. Chỉ trả về 1 câu.`
          break
        default:
          prompt = `Khen người dùng sau khi hoàn thành bài thiền bằng tiếng Việt, tối đa 24 từ, êm dịu và tích cực. Dựa trên: ${JSON.stringify(compact)}. Chỉ trả về 1 câu.`
      }
      
      let message = 'Tuyệt vời! Bạn vừa hoàn thành một bài thiền rất tốt 🧘'
      try {
        const res = await sendAIMessage(prompt, undefined, 'notification')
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

  async deleteNutritionEntry(entryId: string): Promise<void> {
    await deleteDoc(doc(db, 'nutrition_entries', entryId))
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
        const res = await sendAIMessage(prompt, undefined, 'notification')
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
    const mapSnapshot = (snapshot: import('firebase/firestore').QuerySnapshot) => {
      const normalized = snapshot.docs
        .map((doc) => normalizeNotificationDoc(doc, userId))
        .filter((notification): notification is Notification => notification !== null)

      return dedupeNotifications(normalized).slice(0, limitCount)
    }
    try {
      const qIndexed = query(
        collection(db, 'notifications'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      )
      const snapshot = await getDocsFromServer(qIndexed)
      return mapSnapshot(snapshot)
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
      const items = mapSnapshot(snapshot)
      return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limitCount)
    }
  }

  subscribeToNotifications(
    userId: string,
    limitCount: number,
    onUpdate: (notifications: Notification[]) => void,
    onError?: (error: any) => void
  ): () => void {
    if (!userId) {
      console.warn('[firebaseService] subscribeToNotifications: userId is empty')
      return () => {}
    }

    console.log(`[firebaseService] Subscribing to notifications for userId: ${userId}`)
    const baseQuery = query(collection(db, 'notifications'), where('userId', '==', userId))
    const orderedQuery = query(baseQuery, orderBy('createdAt', 'desc'), limit(limitCount))
    const fallbackQuery = query(baseQuery, limit(limitCount * 2)) // Get more to sort client-side

    let unsubscribe: (() => void) | null = null
    let usingFallback = false

    const attachListener = (targetQuery: Query, isFallback: boolean = false) => {
      if (unsubscribe) {
        unsubscribe()
      }
      
      console.log(`[firebaseService] Attaching listener${isFallback ? ' (fallback)' : ''} for userId: ${userId}`)
      
      unsubscribe = onSnapshot(
        targetQuery,
        snapshot => {
          const rawDocsCount = snapshot.docs.length
          console.log(`[firebaseService] ✅ Notification snapshot received: ${rawDocsCount} documents for userId: ${userId}`)
          
          const items = snapshot.docs
            .map(doc => {
              const data = doc.data()
              const docUserId = data?.userId
              if (docUserId !== userId) {
                console.warn(`[firebaseService] ⚠️ Notification userId mismatch: expected ${userId}, got ${docUserId}`)
              }
              return normalizeNotificationDoc(doc, userId)
            })
            .filter((notification): notification is Notification => notification !== null)
          
          // Sort client-side if using fallback
          const sortedItems = isFallback 
            ? items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limitCount)
            : items
          
          // Only warn if we had documents but they were all filtered out (potential issue)
          // If no documents at all, it's normal for new users
          if (rawDocsCount > 0 && sortedItems.length === 0) {
            console.warn(`[firebaseService] ⚠️ Found ${rawDocsCount} notification(s) but all were filtered out (likely scheduled reminders not yet sent) for userId: ${userId}`)
          } else if (rawDocsCount === 0) {
            // Just log, not warn - this is normal for new users
            console.log(`[firebaseService] ℹ️ No notifications found for userId: ${userId} (this is normal for new users)`)
          }
          
          console.log(`[firebaseService] Normalized and sorted notifications: ${sortedItems.length} items`)
          onUpdate(dedupeNotifications(sortedItems))
        },
        error => {
          console.error('[firebaseService] ❌ Notification listener error:', error)
          const isIndexMissing =
            error?.code === 'failed-precondition' || 
            String(error?.message || '').includes('index') ||
            String(error?.message || '').includes('requires an index')
          
          if (isIndexMissing && !usingFallback) {
            console.warn('[firebaseService] ⚠️ Index missing or not ready, switching to fallback query (no orderBy)')
            console.warn('[firebaseService] 💡 To fix: Deploy firestore.indexes.json or create index manually in Firebase Console')
            usingFallback = true
            attachListener(fallbackQuery, true)
            return
          }
          
          // If fallback also fails, log and call error handler
          if (usingFallback) {
            console.error('[firebaseService] ❌ Fallback query also failed:', error)
          }
          
          onError?.(error)
        }
      )
    }

    // Try ordered query first
    attachListener(orderedQuery, false)

    return () => {
      if (unsubscribe) {
        unsubscribe()
        unsubscribe = null
      }
    }
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    const notificationRef = doc(db, 'notifications', notificationId)
    await updateDoc(notificationRef, { isRead: true })
  }

  async deleteNotification(notificationId: string): Promise<void> {
    const notificationRef = doc(db, 'notifications', notificationId)
    try {
      await deleteDoc(notificationRef)
    } catch (err) {
      const uid = auth.currentUser?.uid
      if (!uid) {
        throw err
      }
      await updateDoc(notificationRef, {
        [`hiddenFor.${uid}`]: true
      }).catch((updateErr) => {
        console.error('[deleteNotification] Unable to hide notification:', updateErr)
      })
    }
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

function normalizeNotificationDoc(doc: QueryDocumentSnapshot<DocumentData>, viewerUid?: string): Notification | null {
  const data = doc.data()
  const scheduledForDate = toDateSafe(data?.scheduledFor)
  const sentAtDate = toDateSafe(data?.sentAt)

  if (scheduledForDate && !sentAtDate) {
    // Reminder/scheduled notification chưa gửi -> chưa hiển thị
    return null
  }

  if (viewerUid) {
    const hiddenFor = data?.hiddenFor
    if (hiddenFor && (hiddenFor[viewerUid] || hiddenFor?.[String(viewerUid)])) {
      return null
    }
  }

  const createdAtDate = toDateSafe(data?.createdAt) ?? new Date()

  const normalized = {
    ...data,
    message: data?.message ?? data?.body ?? data?.description ?? '',
    isRead: Boolean(data?.isRead ?? data?.read ?? false),
    read: Boolean(data?.isRead ?? data?.read ?? false),
    createdAt: createdAtDate,
    scheduledFor: scheduledForDate ?? undefined,
    sentAt: sentAtDate ?? undefined,
  }

  const userId =
    typeof data?.userId === 'string' && data.userId.trim().length > 0
      ? data.userId.trim()
      : typeof data?.uid === 'string' && data.uid.trim().length > 0
        ? data.uid.trim()
        : 'unknown'

  const title = typeof data?.title === 'string' && data.title.trim().length > 0
    ? data.title.trim()
    : typeof data?.subject === 'string' && data.subject.trim().length > 0
      ? data.subject.trim()
      : 'Thông báo'

  const type = ['info', 'success', 'warning', 'error'].includes(String(data?.type).toLowerCase())
    ? (String(data?.type).toLowerCase() as Notification['type'])
    : 'info'

  const required: Notification = {
    id: doc.id,
    userId,
    title,
    message: String(normalized.message || ''),
    type,
    isRead: Boolean(normalized.isRead),
    createdAt: normalized.createdAt,
    sentAt: normalized.sentAt,
    scheduledFor: normalized.scheduledFor,
  }

  return {
    ...normalized,
    ...required,
  } as Notification
}

function toDateSafe(value: any): Date | null {
  if (!value) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }
  if (value instanceof Timestamp) {
    return value.toDate()
  }
  if (typeof value === 'number') {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date
  }
  if (typeof value === 'string') {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date
  }
  if (typeof value?.toDate === 'function') {
    try {
      const date = value.toDate()
      return date instanceof Date ? date : null
    } catch {
      return null
    }
  }
  if (typeof value?.toMillis === 'function') {
    try {
      const millis = value.toMillis()
      const date = new Date(millis)
      return Number.isNaN(date.getTime()) ? null : date
    } catch {
      return null
    }
  }
  return null
}

function dedupeNotifications(notifications: Notification[]): Notification[] {
  const unique: Notification[] = []
  const seen = new Set<string>()

  for (const notification of notifications) {
    const adminId = (notification as any)?.adminNotificationId
    const timestampBucket = notification.createdAt
      ? Math.floor(notification.createdAt.getTime() / 5000)
      : null
    const fallbackKey = [
      notification.userId,
      (notification.title || '').trim().toLowerCase(),
      (notification.message || '').trim().toLowerCase(),
      (notification as any)?.link || '',
      timestampBucket ?? notification.id
    ].join('|')

    const key = adminId
      ? `admin:${notification.userId}:${adminId}`
      : `doc:${notification.id}`

    const compositeKey = adminId ? key : fallbackKey

    if (seen.has(compositeKey)) {
      continue
    }
    seen.add(compositeKey)
    unique.push(notification)
  }

  return unique
}

function normalizeChallengeIncrement(amount: number, targetUnitRaw: string | undefined, activity: 'running' | 'meditation'): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0
  const unit = (targetUnitRaw || '').toLowerCase().trim()

  if (activity === 'running') {
    if (!unit || unit.includes('km') || unit.includes('kil')) {
      return amount
    }
    if (unit === 'm' || unit.includes('meter') || unit.includes('met')) {
      return amount * 1000
    }
    if (unit.includes('mile') || unit === 'mi') {
      return amount / 1.60934
    }
    return amount
  }

  if (activity === 'meditation') {
    if (unit.includes('giờ') || unit.includes('hour')) {
      return amount / 60
    }
    if (unit.includes('buổi') || unit.includes('session') || unit.includes('lần')) {
      return 1
    }
    return amount
  }

  return amount
}