import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  Timestamp,
  doc,
  updateDoc,
  getDoc,
  setDoc,
  addDoc,
  serverTimestamp
} from 'firebase/firestore'
import { db, auth } from '../lib/firebase'
import { LatLngTuple } from 'leaflet'
import { sendAIMessage } from './aiChat'

export interface RoutePoint {
  lat: number
  lng: number
}

export interface RunningSession {
  id?: string
  userId: string
  startTime: Timestamp
  endTime?: Timestamp
  duration?: number // in seconds
  distance: number // in kilometers
  steps?: number // total steps in session
  pace?: number // minutes per km
  route: RoutePoint[]
  startLocation: RoutePoint
  endLocation?: RoutePoint
  calories?: number
  heartRate?: {
    average?: number
    max?: number
    min?: number
  }
  cadence?: number
  elevation?: {
    gain?: number
    loss?: number
  }
  weather?: {
    temperature?: number
    humidity?: number
    condition?: string
  }
  notes?: string
  isCompleted: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface RunningStats {
  totalDistance: number
  totalDuration: number
  totalSessions: number
  averagePace: number
  longestDistance: number
  fastestPace: number
  totalCalories: number
}

export class RunningService {
  private static instance: RunningService
  private collectionName = 'running_sessions'
  // Removed unused static properties for index warnings

  static getInstance(): RunningService {
    if (!RunningService.instance) {
      RunningService.instance = new RunningService()
    }
    return RunningService.instance
  }

  // Start a new running session
  async startSession(startLocation: LatLngTuple): Promise<string> {
    try {
      const user = auth.currentUser
      if (!user) {
        throw new Error('User not authenticated')
      }

      // Debug: Log user info để kiểm tra authentication
      console.log('User authenticated:', {
        uid: user.uid,
        email: user.email,
        emailVerified: user.emailVerified
      })

      const routePoint: RoutePoint = {
        lat: startLocation[0],
        lng: startLocation[1]
      }

      const sessionData = {
        userId: user.uid,
        startTime: Timestamp.now(),
        distance: 0,
        route: [routePoint],
        startLocation: routePoint,
        isCompleted: false,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      }

      // Use compact deterministic id: `se_${uid}_${millis}`
      const id = `se_${user.uid}_${Timestamp.now().toMillis()}`
      const sessionRef = doc(db, this.collectionName, id)
      await setDoc(sessionRef, sessionData)
      return id
    } catch (error) {
      console.error('Error starting running session:', error)
      throw error
    }
  }

  // Update running session with new location data
  async updateSession(sessionId: string, location: LatLngTuple, distance: number): Promise<void> {
    try {
      const sessionRef = doc(db, this.collectionName, sessionId)

      // Get current session data
      const sessionDoc = await getDoc(sessionRef)
      if (!sessionDoc.exists()) {
        throw new Error('Session not found')
      }

      const sessionData = sessionDoc.data() as RunningSession

      // Convert location to RoutePoint and update route
      const routePoint: RoutePoint = {
        lat: location[0],
        lng: location[1]
      }
      const updatedRoute = [...sessionData.route, routePoint]

      // Estimate steps if not tracked explicitly: ~1300 steps per km
      const estimatedSteps = Math.max(0, Math.round(distance * 1300))

      await updateDoc(sessionRef, {
        route: updatedRoute,
        distance,
        steps: estimatedSteps,
        updatedAt: Timestamp.now()
      })
    } catch (error) {
      console.error('Error updating running session:', error)
      throw error
    }
  }

  // Complete a running session
  async completeSession(
    sessionId: string,
    endLocation: LatLngTuple,
    sessionData: Partial<RunningSession>
  ): Promise<void> {
    try {
      const sessionRef = doc(db, this.collectionName, sessionId)

      // Get current session data
      const sessionDoc = await getDoc(sessionRef)
      if (!sessionDoc.exists()) {
        throw new Error('Session not found')
      }

      const currentData = sessionDoc.data() as RunningSession
      const endTime = Timestamp.now()
      const duration = endTime.toMillis() - currentData.startTime.toMillis()

      // Calculate pace only when distance > 0
      const hasDistance = typeof sessionData.distance === 'number' && sessionData.distance > 0
      const computedPace = hasDistance
        ? (duration / 1000) / 60 / (sessionData.distance as number) // minutes per km
        : undefined

      // Convert endLocation to RoutePoint
      const endRoutePoint: RoutePoint = {
        lat: endLocation[0],
        lng: endLocation[1]
      }

      // Calculate steps: prefer provided, else estimate from distance
      const hasProvidedSteps = typeof sessionData.steps === 'number' && sessionData.steps >= 0
      const finalDistance = typeof sessionData.distance === 'number' ? sessionData.distance : (currentData.distance || 0)
      const estimatedSteps = Math.max(0, Math.round(finalDistance * 1300))
      const finalSteps = hasProvidedSteps ? (sessionData.steps as number) : (currentData.steps ?? estimatedSteps)

      // Build update payload without undefined values
      const updates: Partial<RunningSession> = {
        endTime,
        duration: Math.floor(duration / 1000), // convert to seconds
        endLocation: endRoutePoint,
        isCompleted: true,
        steps: finalSteps,
        updatedAt: Timestamp.now(),
      }

      if (computedPace !== undefined) {
        updates.pace = computedPace
      }

      // Copy only defined fields from sessionData
      Object.entries(sessionData).forEach(([key, value]) => {
        if (value !== undefined) {
          (updates as any)[key] = value
        }
      })

      await updateDoc(sessionRef, updates as any)

      // After marking completed, create an AI praise entry
      try {
        const distanceKm = typeof (updates as any).distance === 'number' ? (updates as any).distance : currentData.distance || 0
        const durationSec = (updates as any).duration || currentData.duration || Math.floor(duration / 1000)
        const paceMinPerKm = (updates as any).pace || currentData.pace
        const compact = { distanceKm: Number(distanceKm.toFixed ? distanceKm.toFixed(2) : distanceKm), durationSec, paceMinPerKm }
        const prompt = `Bạn là HLV chạy bộ. Hãy khen ngợi người dùng bằng tiếng Việt, tối đa 24 từ, vui vẻ và truyền động lực, dựa trên thông tin buổi chạy: ${JSON.stringify(compact)}. Chỉ trả về 1 câu.`
        let message = 'Tuyệt vời! Bạn đã hoàn thành buổi chạy hôm nay 💪'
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
          userId: currentData.userId,
          timestamp: serverTimestamp(),
          type: 'khen',
          message,
          context: 'running_session',
          autoGenerated: true,
          read: false
        })
      } catch (praiseErr) {
        console.warn('Failed to generate AI praise:', praiseErr)
      }
    } catch (error) {
      console.error('Error completing running session:', error)
      throw error
    }
  }

  // Get a single session by id
  async getSession(sessionId: string): Promise<RunningSession & { id: string }> {
    const sessionRef = doc(db, this.collectionName, sessionId)
    const sessionDoc = await getDoc(sessionRef)
    if (!sessionDoc.exists()) {
      throw new Error('Session not found')
    }
    return { id: sessionDoc.id, ...(sessionDoc.data() as RunningSession) }
  }

  // Get user's running sessions
  async getUserSessions(userId?: string, limitCount: number = 50): Promise<RunningSession[]> {
    try {
      const user = auth.currentUser || { uid: userId }
      if (!user?.uid) {
        throw new Error('User not authenticated')
      }

      const baseCollection = collection(db, this.collectionName)
      // Query chỉ với userId và orderBy để tránh cần composite index
      // Filter isCompleted sẽ được thực hiện trong code
      const baseQuery = query(
        baseCollection,
        where('userId', '==', user.uid),
        orderBy('startTime', 'desc'),
        limit(limitCount * 2) // Lấy thêm một chút để đảm bảo có đủ completed sessions
      )

      let querySnapshot
      try {
        querySnapshot = await getDocs(baseQuery)
      } catch (err: any) {
        // Nếu vẫn cần index cho orderBy, fallback về query không có orderBy
        if (err?.code === 'failed-precondition') {
          const fallbackQuery = query(
            baseCollection,
            where('userId', '==', user.uid),
            limit(limitCount * 3)
          )
          querySnapshot = await getDocs(fallbackQuery)
        } else {
          throw err
        }
      }

      // Filter isCompleted trong code và sort lại
      let sessions = querySnapshot!.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        .filter((session: any) => session.isCompleted === true)
        .sort((a: any, b: any) => {
          const aTime = a.startTime?.toDate ? a.startTime.toDate().getTime() : 
                       (a.startTime as Timestamp | undefined)?.toMillis?.() || 
                       new Date(a.startTime as any).getTime()
          const bTime = b.startTime?.toDate ? b.startTime.toDate().getTime() : 
                       (b.startTime as Timestamp | undefined)?.toMillis?.() || 
                       new Date(b.startTime as any).getTime()
          return bTime - aTime
        })
        .slice(0, limitCount) as RunningSession[]

      return sessions
    } catch (error) {
      console.error('Error getting user sessions:', error)
      throw error
    }
  }

  // Get running statistics for a user
  async getUserStats(userId?: string): Promise<RunningStats> {
    try {
      const sessions = await this.getUserSessions(userId, 1000) // Get all sessions for stats

      if (sessions.length === 0) {
        return {
          totalDistance: 0,
          totalDuration: 0,
          totalSessions: 0,
          averagePace: 0,
          longestDistance: 0,
          fastestPace: 0,
          totalCalories: 0
        }
      }

      const totalDistance = sessions.reduce((sum, session) => sum + session.distance, 0)
      const totalDuration = sessions.reduce((sum, session) => sum + (session.duration || 0), 0)
      const totalCalories = sessions.reduce((sum, session) => sum + (session.calories || 0), 0)

      const validPaces = sessions
        .map(session => session.pace)
        .filter(pace => pace && pace > 0 && pace < 20) // Filter reasonable paces (under 20 min/km)

      const averagePace = validPaces.length > 0
        ? validPaces.reduce((sum: number, pace: number | undefined) => sum + (pace || 0), 0) / validPaces.length
        : 0

      const longestDistance = Math.max(...sessions.map(session => session.distance))
      const fastestPace = validPaces.length > 0 ? Math.min(...validPaces.filter(p => p !== undefined)) : 0

      return {
        totalDistance,
        totalDuration,
        totalSessions: sessions.length,
        averagePace,
        longestDistance,
        fastestPace,
        totalCalories
      }
    } catch (error) {
      console.error('Error getting user stats:', error)
      throw error
    }
  }

  // Delete a running session
  async deleteSession(sessionId: string): Promise<void> {
    try {
      const user = auth.currentUser
      if (!user) {
        throw new Error('User not authenticated')
      }

      // Check if session belongs to user
      const sessionDoc = await getDoc(doc(db, this.collectionName, sessionId))
      if (!sessionDoc.exists()) {
        throw new Error('Session not found')
      }

      const sessionData = sessionDoc.data() as RunningSession
      if (sessionData.userId !== user.uid) {
        throw new Error('Unauthorized to delete this session')
      }

      await updateDoc(doc(db, this.collectionName, sessionId), {
        isDeleted: true,
        deletedAt: Timestamp.now()
      })
    } catch (error) {
      console.error('Error deleting session:', error)
      throw error
    }
  }

  // Format duration from seconds to HH:MM:SS
  formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    } else {
      return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
  }

  // Format pace from minutes per km to MM:SS/km
  formatPace(paceMinutes: number): string {
    if (!paceMinutes || paceMinutes <= 0) return '--:--'

    const minutes = Math.floor(paceMinutes)
    const seconds = Math.floor((paceMinutes - minutes) * 60)

    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }
}

// Export singleton instance
export const runningService = RunningService.getInstance()
