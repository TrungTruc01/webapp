import {
  collection,
  query,
  where,
  getDocs,
  Timestamp,
  updateDoc,
  doc
} from 'firebase/firestore'
import { db } from '../lib/firebase'

export interface Plan {
  id: string
  userId: string
  title: string
  category: 'running' | 'meditation' | 'workout' | string
  frequency: 'daily' | 'weekly' | 'monthly'
  daysPerWeek?: number
  scheduledDays?: string[]
  startDate: string | Date
  endDate?: string | Date
  totalSessions?: number
  completedSessions?: number
  currentProgress?: number
}

/**
 * Tính tổng số buổi dự kiến dựa trên thời gian và tần suất của kế hoạch
 */
export function calculateTotalSessions(plan: Plan): number {
  const startDate = typeof plan.startDate === 'string' 
    ? new Date(plan.startDate) 
    : plan.startDate
  const endDate = plan.endDate 
    ? (typeof plan.endDate === 'string' ? new Date(plan.endDate) : plan.endDate)
    : new Date() // Nếu không có endDate, tính đến hôm nay
  
  if (endDate < startDate) return 0
  
  const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  
  switch (plan.frequency) {
    case 'daily':
      return Math.max(0, daysDiff + 1) // +1 để bao gồm cả ngày đầu và ngày cuối
    case 'weekly':
      const weeks = Math.floor(daysDiff / 7)
      const daysPerWeek = plan.daysPerWeek || 7
      return Math.max(0, weeks * daysPerWeek + Math.min(daysPerWeek, daysDiff % 7))
    case 'monthly':
      const months = Math.floor(daysDiff / 30)
      const daysPerMonth = plan.daysPerWeek || 4 // Mặc định 4 buổi/tháng
      return Math.max(0, months * daysPerMonth)
    default:
      return 0
  }
}

/**
 * Đếm số buổi đã hoàn thành từ các collection tương ứng
 */
export async function countCompletedSessions(
  userId: string,
  category: string,
  startDate: Date,
  endDate?: Date
): Promise<number> {
  const startTimestamp = Timestamp.fromDate(startDate)
  const endTimestamp = endDate ? Timestamp.fromDate(endDate) : Timestamp.now()
  
  let collectionName = ''
  let dateField = ''
  
  switch (category.toLowerCase()) {
    case 'running':
      collectionName = 'running_sessions'
      dateField = 'startTime'
      break
    case 'meditation':
      collectionName = 'meditation_sessions'
      dateField = 'date' // meditation_sessions sử dụng field 'date'
      break
    case 'workout':
      collectionName = 'workout_sessions'
      dateField = 'date' // workout_sessions sử dụng field 'date'
      break
    default:
      return 0
  }
  
  try {
    // Thử query với date range trước, nếu cần index thì fallback về query đơn giản
    let snapshot
    let useFallback = false
    try {
      const q = query(
        collection(db, collectionName),
        where('userId', '==', userId),
        where(dateField, '>=', startTimestamp),
        where(dateField, '<=', endTimestamp)
      )
      snapshot = await getDocs(q)
    } catch (indexError: any) {
      // Nếu query cần index, fallback về query chỉ với userId và filter trong code
      if (indexError?.code === 'failed-precondition' || indexError?.message?.includes('index')) {
        // Chỉ log một lần để tránh spam console
        if (!(window as any).__planProgressIndexWarned) {
          (window as any).__planProgressIndexWarned = new Set()
        }
        if (!(window as any).__planProgressIndexWarned.has(collectionName)) {
          console.info(`[Plan Progress] Query requires index for ${collectionName}, using fallback method. To optimize, create a composite index in Firebase Console.`)
          ;(window as any).__planProgressIndexWarned.add(collectionName)
        }
        useFallback = true
        const q = query(
          collection(db, collectionName),
          where('userId', '==', userId)
        )
        snapshot = await getDocs(q)
      } else {
        throw indexError
      }
    }
    
    // Nếu dùng fallback, cần filter thêm theo date trong code
    // Nếu không dùng fallback, query đã filter date rồi, chỉ cần filter theo điều kiện khác
    
    // Đối với running_sessions, chỉ đếm các session đã hoàn thành
    if (category.toLowerCase() === 'running') {
      return snapshot.docs.filter(docSnapshot => {
        const data = docSnapshot.data()
        // Kiểm tra isCompleted
        if (data.isCompleted !== true) return false
        
        // Kiểm tra date range nếu dùng fallback (query không có date filter)
        if (useFallback && data.startTime) {
          const sessionDate = data.startTime.toDate ? data.startTime.toDate() : new Date(data.startTime)
          return sessionDate >= startDate && sessionDate <= (endDate || new Date())
        }
        return true
      }).length
    }
    
    // Đối với meditation và workout, filter theo date nếu dùng fallback
    if (useFallback) {
      const filtered = snapshot.docs.filter(docSnapshot => {
        const data = docSnapshot.data()
        let sessionDate: Date
        
        if (data.date) {
          sessionDate = data.date.toDate ? data.date.toDate() : new Date(data.date)
        } else if (data.createdAt) {
          sessionDate = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt)
        } else {
          return false // Không có date, bỏ qua
        }
        
        return sessionDate >= startDate && sessionDate <= (endDate || new Date())
      })
      return filtered.length
    }
    
    // Nếu không dùng fallback, query đã filter date rồi, chỉ cần đếm
    return snapshot.docs.length
  } catch (error) {
    console.error(`Error counting ${category} sessions:`, error)
    return 0
  }
}

/**
 * Cập nhật tiến độ của một kế hoạch
 */
export async function updatePlanProgress(planId: string, plan: Plan): Promise<void> {
  try {
    const startDate = typeof plan.startDate === 'string' 
      ? new Date(plan.startDate) 
      : plan.startDate
    const endDate = plan.endDate 
      ? (typeof plan.endDate === 'string' ? new Date(plan.endDate) : plan.endDate)
      : undefined
    
    // Tính totalSessions
    const totalSessions = calculateTotalSessions(plan)
    
    // Đếm completedSessions
    const completedSessions = await countCompletedSessions(
      plan.userId,
      plan.category,
      startDate,
      endDate
    )
    
    // Tính progress percentage
    const progress = totalSessions > 0 
      ? Math.round((completedSessions / totalSessions) * 100)
      : 0
    
    // Cập nhật vào Firestore
    const planRef = doc(db, 'user_plans', planId)
    await updateDoc(planRef, {
      totalSessions,
      completedSessions,
      currentProgress: progress,
      updatedAt: new Date()
    })
  } catch (error) {
    console.error('Error updating plan progress:', error)
    throw error
  }
}

/**
 * Cập nhật tiến độ cho tất cả kế hoạch của một user
 */
export async function updateAllUserPlansProgress(userId: string): Promise<void> {
  try {
    const plansQuery = query(
      collection(db, 'user_plans'),
      where('userId', '==', userId)
    )
    const snapshot = await getDocs(plansQuery)
    
    const updatePromises = snapshot.docs.map(doc => {
      const plan = { id: doc.id, ...doc.data() } as Plan
      return updatePlanProgress(doc.id, plan)
    })
    
    await Promise.all(updatePromises)
  } catch (error) {
    console.error('Error updating all plans progress:', error)
    throw error
  }
}

