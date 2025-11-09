import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  query,
  where,
  getDocs,
  Timestamp
} from 'firebase/firestore'
import { db } from '../lib/firebase'

export interface PersonalGoal {
  id?: string
  userId: string
  type: 'weight_loss' | 'running_distance' | 'calories_burn' | 'workout_sessions' | 'meditation_minutes'
  title: string
  targetValue: number
  targetUnit: string
  period: 'week' | 'month' | 'custom'
  startDate: string | Date
  endDate?: string | Date
  currentValue: number
  progress: number // 0-100
  createdAt?: Date
  updatedAt?: Date
}

class PersonalGoalsService {
  private collectionName = 'personal_goals'

  async getGoals(userId: string): Promise<PersonalGoal[]> {
    try {
      const q = query(
        collection(db, this.collectionName),
        where('userId', '==', userId)
      )
      const snapshot = await getDocs(q)
      return snapshot.docs
        .filter(doc => !doc.data().deleted) // Lọc goals đã xóa
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate(),
          updatedAt: doc.data().updatedAt?.toDate()
        })) as PersonalGoal[]
    } catch (error) {
      console.error('Error getting goals:', error)
      return []
    }
  }

  async saveGoal(goal: PersonalGoal): Promise<string> {
    try {
      const goalData = {
        ...goal,
        updatedAt: new Date()
      }
      
      if (goal.id) {
        // Update existing
        await updateDoc(doc(db, this.collectionName, goal.id), goalData)
        return goal.id
      } else {
        // Create new
        const docRef = doc(collection(db, this.collectionName))
        await setDoc(docRef, {
          ...goalData,
          id: docRef.id,
          createdAt: new Date()
        })
        return docRef.id
      }
    } catch (error) {
      console.error('Error saving goal:', error)
      throw error
    }
  }

  async deleteGoal(goalId: string): Promise<void> {
    try {
      await updateDoc(doc(db, this.collectionName, goalId), {
        deleted: true,
        updatedAt: new Date()
      })
    } catch (error) {
      console.error('Error deleting goal:', error)
      throw error
    }
  }

  /**
   * Tính toán tiến độ cho mục tiêu dựa trên dữ liệu thực tế
   */
  async calculateGoalProgress(goal: PersonalGoal, userId: string): Promise<{ currentValue: number; progress: number }> {
    const now = new Date()
    let startDate: Date
    let endDate: Date

    // Tính toán startDate và endDate dựa trên period
    if (goal.period === 'week') {
      // Tuần hiện tại: Thứ 2 đến Chủ nhật
      const dayOfWeek = now.getDay()
      const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek // Thứ 2 = 1, CN = 0
      startDate = new Date(now)
      startDate.setDate(now.getDate() + diff)
      startDate.setHours(0, 0, 0, 0)
      endDate = new Date(startDate)
      endDate.setDate(startDate.getDate() + 6)
      endDate.setHours(23, 59, 59, 999)
    } else if (goal.period === 'month') {
      // Tháng hiện tại: Ngày 1 đến cuối tháng
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)
    } else {
      // Custom: dùng startDate và endDate từ goal
      startDate = typeof goal.startDate === 'string' ? new Date(goal.startDate) : goal.startDate
      endDate = goal.endDate ? (typeof goal.endDate === 'string' ? new Date(goal.endDate) : goal.endDate) : new Date()
    }

    const periodEnd = endDate < now ? endDate : now

    let currentValue = 0

    try {
      switch (goal.type) {
        case 'weight_loss': {
          // Lấy weight từ user profile hoặc weight tracking
          // Giả sử có collection weight_tracking hoặc lấy từ user profile
          const userDoc = await getDoc(doc(db, 'users', userId))
          const userData = userDoc.data()
          const startWeight = userData?.startWeight || userData?.weight || 0
          const currentWeight = userData?.weight || 0
          currentValue = Math.max(0, startWeight - currentWeight)
          break
        }

        case 'running_distance': {
          // Tính tổng km chạy trong khoảng thời gian
          const startTimestamp = Timestamp.fromDate(startDate)
          const endTimestamp = Timestamp.fromDate(periodEnd)
          
          try {
            const q = query(
              collection(db, 'running_sessions'),
              where('userId', '==', userId),
              where('startTime', '>=', startTimestamp),
              where('startTime', '<=', endTimestamp)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs.reduce((sum, doc) => {
              const data = doc.data()
              if (data.isCompleted) {
                return sum + (data.distance || 0)
              }
              return sum
            }, 0)
          } catch {
            // Fallback: query tất cả rồi filter
            const q = query(
              collection(db, 'running_sessions'),
              where('userId', '==', userId)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs
              .filter(doc => {
                const data = doc.data()
                if (!data.isCompleted) return false
                const sessionDate = data.startTime?.toDate?.() || new Date(data.startTime)
                return sessionDate >= startDate && sessionDate <= periodEnd
              })
              .reduce((sum, doc) => sum + (doc.data().distance || 0), 0)
          }
          break
        }

        case 'calories_burn': {
          // Tính tổng calories từ running và workout sessions
          const startTimestamp = Timestamp.fromDate(startDate)
          const endTimestamp = Timestamp.fromDate(periodEnd)
          
          // Running sessions calories
          let runningCalories = 0
          try {
            const runningQ = query(
              collection(db, 'running_sessions'),
              where('userId', '==', userId),
              where('startTime', '>=', startTimestamp),
              where('startTime', '<=', endTimestamp)
            )
            const runningSnapshot = await getDocs(runningQ)
            runningCalories = runningSnapshot.docs.reduce((sum, doc) => {
              const data = doc.data()
              return data.isCompleted ? sum + (data.calories || 0) : sum
            }, 0)
          } catch {
            const runningQ = query(
              collection(db, 'running_sessions'),
              where('userId', '==', userId)
            )
            const runningSnapshot = await getDocs(runningQ)
            runningCalories = runningSnapshot.docs
              .filter(doc => {
                const data = doc.data()
                if (!data.isCompleted) return false
                const sessionDate = data.startTime?.toDate?.() || new Date(data.startTime)
                return sessionDate >= startDate && sessionDate <= periodEnd
              })
              .reduce((sum, doc) => sum + (doc.data().calories || 0), 0)
          }

          // Workout sessions calories
          let workoutCalories = 0
          try {
            const workoutQ = query(
              collection(db, 'workout_sessions'),
              where('userId', '==', userId),
              where('date', '>=', startTimestamp),
              where('date', '<=', endTimestamp)
            )
            const workoutSnapshot = await getDocs(workoutQ)
            workoutCalories = workoutSnapshot.docs.reduce((sum, doc) => {
              return sum + (doc.data().calories || 0)
            }, 0)
          } catch {
            const workoutQ = query(
              collection(db, 'workout_sessions'),
              where('userId', '==', userId)
            )
            const workoutSnapshot = await getDocs(workoutQ)
            workoutCalories = workoutSnapshot.docs
              .filter(doc => {
                const data = doc.data()
                const sessionDate = data.date?.toDate?.() || data.createdAt?.toDate?.() || new Date(data.date || data.createdAt)
                return sessionDate >= startDate && sessionDate <= periodEnd
              })
              .reduce((sum, doc) => sum + (doc.data().calories || 0), 0)
          }

          currentValue = runningCalories + workoutCalories
          break
        }

        case 'workout_sessions': {
          const startTimestamp = Timestamp.fromDate(startDate)
          const endTimestamp = Timestamp.fromDate(periodEnd)
          
          try {
            const q = query(
              collection(db, 'workout_sessions'),
              where('userId', '==', userId),
              where('date', '>=', startTimestamp),
              where('date', '<=', endTimestamp)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs.length
          } catch {
            const q = query(
              collection(db, 'workout_sessions'),
              where('userId', '==', userId)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs.filter(doc => {
              const data = doc.data()
              const sessionDate = data.date?.toDate?.() || data.createdAt?.toDate?.() || new Date(data.date || data.createdAt)
              return sessionDate >= startDate && sessionDate <= periodEnd
            }).length
          }
          break
        }

        case 'meditation_minutes': {
          const startTimestamp = Timestamp.fromDate(startDate)
          const endTimestamp = Timestamp.fromDate(periodEnd)
          
          try {
            const q = query(
              collection(db, 'meditation_sessions'),
              where('userId', '==', userId),
              where('date', '>=', startTimestamp),
              where('date', '<=', endTimestamp)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs.reduce((sum, doc) => {
              return sum + (doc.data().duration || 0)
            }, 0)
          } catch {
            const q = query(
              collection(db, 'meditation_sessions'),
              where('userId', '==', userId)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs
              .filter(doc => {
                const data = doc.data()
                const sessionDate = data.date?.toDate?.() || data.createdAt?.toDate?.() || new Date(data.date || data.createdAt)
                return sessionDate >= startDate && sessionDate <= periodEnd
              })
              .reduce((sum, doc) => sum + (doc.data().duration || 0), 0)
          }
          break
        }
      }
    } catch (error) {
      console.error(`Error calculating progress for ${goal.type}:`, error)
    }

    const progress = goal.targetValue > 0 
      ? Math.min(100, Math.round((currentValue / goal.targetValue) * 100))
      : 0

    return { currentValue, progress }
  }

  /**
   * Tính tiến độ mục tiêu cho ngày hôm nay
   */
  async calculateTodayGoalProgress(goal: PersonalGoal, userId: string): Promise<{ currentValue: number; progress: number }> {
    const today = new Date()
    const todayStart = new Date(today)
    todayStart.setHours(0, 0, 0, 0)
    const todayEnd = new Date(today)
    todayEnd.setHours(23, 59, 59, 999)

    let currentValue = 0

    try {
      switch (goal.type) {
        case 'weight_loss': {
          // Giảm cân: tính từ đầu tuần/tháng đến hôm nay
          const userDoc = await getDoc(doc(db, 'users', userId))
          const userData = userDoc.data()
          const startWeight = userData?.startWeight || userData?.weight || 0
          const currentWeight = userData?.weight || 0
          currentValue = Math.max(0, startWeight - currentWeight)
          break
        }

        case 'running_distance': {
          // Tính km chạy trong ngày hôm nay
          const startTimestamp = Timestamp.fromDate(todayStart)
          const endTimestamp = Timestamp.fromDate(todayEnd)
          
          try {
            const q = query(
              collection(db, 'running_sessions'),
              where('userId', '==', userId),
              where('startTime', '>=', startTimestamp),
              where('startTime', '<=', endTimestamp)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs.reduce((sum, doc) => {
              const data = doc.data()
              if (data.isCompleted) {
                return sum + (data.distance || 0)
              }
              return sum
            }, 0)
          } catch {
            const q = query(
              collection(db, 'running_sessions'),
              where('userId', '==', userId)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs
              .filter(doc => {
                const data = doc.data()
                if (!data.isCompleted) return false
                const sessionDate = data.startTime?.toDate?.() || new Date(data.startTime)
                return sessionDate >= todayStart && sessionDate <= todayEnd
              })
              .reduce((sum, doc) => sum + (doc.data().distance || 0), 0)
          }
          break
        }

        case 'calories_burn': {
          // Tính calories trong ngày hôm nay
          const startTimestamp = Timestamp.fromDate(todayStart)
          const endTimestamp = Timestamp.fromDate(todayEnd)
          
          let runningCalories = 0
          try {
            const runningQ = query(
              collection(db, 'running_sessions'),
              where('userId', '==', userId),
              where('startTime', '>=', startTimestamp),
              where('startTime', '<=', endTimestamp)
            )
            const runningSnapshot = await getDocs(runningQ)
            runningCalories = runningSnapshot.docs.reduce((sum, doc) => {
              const data = doc.data()
              return data.isCompleted ? sum + (data.calories || 0) : sum
            }, 0)
          } catch {
            const runningQ = query(
              collection(db, 'running_sessions'),
              where('userId', '==', userId)
            )
            const runningSnapshot = await getDocs(runningQ)
            runningCalories = runningSnapshot.docs
              .filter(doc => {
                const data = doc.data()
                if (!data.isCompleted) return false
                const sessionDate = data.startTime?.toDate?.() || new Date(data.startTime)
                return sessionDate >= todayStart && sessionDate <= todayEnd
              })
              .reduce((sum, doc) => sum + (doc.data().calories || 0), 0)
          }

          let workoutCalories = 0
          try {
            const workoutQ = query(
              collection(db, 'workout_sessions'),
              where('userId', '==', userId),
              where('date', '>=', startTimestamp),
              where('date', '<=', endTimestamp)
            )
            const workoutSnapshot = await getDocs(workoutQ)
            workoutCalories = workoutSnapshot.docs.reduce((sum, doc) => {
              return sum + (doc.data().calories || 0)
            }, 0)
          } catch {
            const workoutQ = query(
              collection(db, 'workout_sessions'),
              where('userId', '==', userId)
            )
            const workoutSnapshot = await getDocs(workoutQ)
            workoutCalories = workoutSnapshot.docs
              .filter(doc => {
                const data = doc.data()
                const sessionDate = data.date?.toDate?.() || data.createdAt?.toDate?.() || new Date(data.date || data.createdAt)
                return sessionDate >= todayStart && sessionDate <= todayEnd
              })
              .reduce((sum, doc) => sum + (doc.data().calories || 0), 0)
          }

          currentValue = runningCalories + workoutCalories
          break
        }

        case 'workout_sessions': {
          // Đếm số buổi tập trong ngày hôm nay
          const startTimestamp = Timestamp.fromDate(todayStart)
          const endTimestamp = Timestamp.fromDate(todayEnd)
          
          try {
            const q = query(
              collection(db, 'workout_sessions'),
              where('userId', '==', userId),
              where('date', '>=', startTimestamp),
              where('date', '<=', endTimestamp)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs.length
          } catch {
            const q = query(
              collection(db, 'workout_sessions'),
              where('userId', '==', userId)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs.filter(doc => {
              const data = doc.data()
              const sessionDate = data.date?.toDate?.() || data.createdAt?.toDate?.() || new Date(data.date || data.createdAt)
              return sessionDate >= todayStart && sessionDate <= todayEnd
            }).length
          }
          break
        }

        case 'meditation_minutes': {
          // Tính phút thiền trong ngày hôm nay
          const startTimestamp = Timestamp.fromDate(todayStart)
          const endTimestamp = Timestamp.fromDate(todayEnd)
          
          try {
            const q = query(
              collection(db, 'meditation_sessions'),
              where('userId', '==', userId),
              where('date', '>=', startTimestamp),
              where('date', '<=', endTimestamp)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs.reduce((sum, doc) => {
              return sum + (doc.data().duration || 0)
            }, 0)
          } catch {
            const q = query(
              collection(db, 'meditation_sessions'),
              where('userId', '==', userId)
            )
            const snapshot = await getDocs(q)
            currentValue = snapshot.docs
              .filter(doc => {
                const data = doc.data()
                const sessionDate = data.date?.toDate?.() || data.createdAt?.toDate?.() || new Date(data.date || data.createdAt)
                return sessionDate >= todayStart && sessionDate <= todayEnd
              })
              .reduce((sum, doc) => sum + (doc.data().duration || 0), 0)
          }
          break
        }
      }
    } catch (error) {
      console.error(`Error calculating today progress for ${goal.type}:`, error)
    }

    // Tính progress dựa trên targetValue
    // Đối với mục tiêu tuần/tháng, tính phần trăm đóng góp hôm nay
    let targetValue = goal.targetValue
    
    if (goal.period === 'week') {
      // Mục tiêu tuần: chia đều cho 7 ngày
      targetValue = goal.targetValue / 7
    } else if (goal.period === 'month') {
      // Mục tiêu tháng: chia đều cho số ngày trong tháng
      const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
      targetValue = goal.targetValue / daysInMonth
    }

    const progress = targetValue > 0 
      ? Math.min(100, Math.round((currentValue / targetValue) * 100))
      : 0

    return { currentValue, progress }
  }

  /**
   * Tính weekly completion percentage từ tất cả goals
   */
  async calculateWeeklyCompletion(userId: string): Promise<number> {
    try {
      const goals = await this.getGoals(userId)
      if (goals.length === 0) return 0

      const progressPromises = goals.map(goal => this.calculateGoalProgress(goal, userId))
      const progresses = await Promise.all(progressPromises)
      
      const avgProgress = progresses.reduce((sum, p) => sum + p.progress, 0) / progresses.length
      return Math.round(avgProgress)
    } catch (error) {
      console.error('Error calculating weekly completion:', error)
      return 0
    }
  }

  /**
   * Tính tiến độ mục tiêu hôm nay từ tất cả goals
   */
  async calculateTodayCompletion(userId: string): Promise<number> {
    try {
      const goals = await this.getGoals(userId)
      if (goals.length === 0) return 0

      // Lọc các mục tiêu có period = 'week' hoặc 'month' (tính cho hôm nay)
      const todayGoals = goals.filter(goal => {
        if (goal.period === 'week' || goal.period === 'month') {
          return true
        }
        if (goal.period === 'custom') {
          const today = new Date()
          today.setHours(0, 0, 0, 0)
          const startDate = typeof goal.startDate === 'string' ? new Date(goal.startDate) : goal.startDate
          const endDate = goal.endDate ? (typeof goal.endDate === 'string' ? new Date(goal.endDate) : goal.endDate) : new Date()
          return today >= startDate && today <= endDate
        }
        return false
      })

      if (todayGoals.length === 0) return 0

      const progressPromises = todayGoals.map(goal => this.calculateTodayGoalProgress(goal, userId))
      const progresses = await Promise.all(progressPromises)
      
      const avgProgress = progresses.reduce((sum, p) => sum + p.progress, 0) / progresses.length
      return Math.round(avgProgress)
    } catch (error) {
      console.error('Error calculating today completion:', error)
      return 0
    }
  }
}

export const personalGoalsService = new PersonalGoalsService()

