/**
 * Achievement Service - Tính toán tiến độ thành tích từ dữ liệu người dùng
 * Kết nối với các collections: activity_logs, running_sessions, meditation_sessions, workout_sessions
 */

import { collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'

export type AchievementKey =
  | '7days'
  | '30days'
  | '50sessions'
  | '3000kcal'
  | '5000kcal'
  | '100km'
  | '200km'
  | '10challenges'
  | '5community'

export type AchievementProgress = {
  current: number
  goal: number
  completed: boolean
}

export interface AchievementGuide {
  id: AchievementKey
  title: string
  description: string
  howToComplete: string[]
  tips: string[]
}

export const ACHIEVEMENT_GUIDES: Record<AchievementKey, AchievementGuide> = {
  '7days': {
    id: '7days',
    title: '7 ngày liên tiếp',
    description: 'Hoàn thành hoạt động trong 7 ngày liên tiếp',
    howToComplete: [
      'Thực hiện bất kỳ hoạt động nào mỗi ngày: chạy bộ, tập luyện, hoặc thiền',
      'Đảm bảo không bỏ lỡ ngày nào trong 7 ngày',
      'Hoạt động có thể là: chạy bộ, tập luyện, thiền định',
      'Tiến độ sẽ được reset nếu bỏ lỡ một ngày'
    ],
    tips: [
      'Đặt nhắc nhở hàng ngày để không quên',
      'Bắt đầu với hoạt động ngắn nếu bạn mới bắt đầu',
      'Theo dõi tiến độ trong phần Thành tích'
    ]
  },
  '30days': {
    id: '30days',
    title: '30 ngày liên tiếp',
    description: 'Hoàn thành hoạt động trong 30 ngày liên tiếp',
    howToComplete: [
      'Duy trì thói quen hoạt động hàng ngày trong 30 ngày',
      'Thực hiện ít nhất một hoạt động mỗi ngày: chạy bộ, tập luyện, hoặc thiền',
      'Tiến độ sẽ được reset nếu bỏ lỡ một ngày',
      'Đây là thành tích cao cấp, đòi hỏi sự kiên trì'
    ],
    tips: [
      'Tạo lịch trình cố định cho hoạt động hàng ngày',
      'Chia nhỏ mục tiêu: hoàn thành 7 ngày, rồi 14 ngày, rồi 30 ngày',
      'Tìm bạn đồng hành để có động lực',
      'Ghi nhận mỗi ngày bạn hoàn thành'
    ]
  },
  '50sessions': {
    id: '50sessions',
    title: '50 buổi tập',
    description: 'Hoàn thành tổng cộng 50 buổi tập luyện, chạy bộ, hoặc thiền',
    howToComplete: [
      'Hoàn thành các buổi tập luyện (workout)',
      'Hoàn thành các buổi chạy bộ (running)',
      'Hoàn thành các buổi thiền (meditation)',
      'Mỗi buổi được tính là 1 session, không cần liên tiếp'
    ],
    tips: [
      'Kết hợp nhiều loại hoạt động để đa dạng',
      'Tập luyện 3-4 lần mỗi tuần để đạt mục tiêu nhanh hơn',
      'Theo dõi số buổi đã hoàn thành trong phần Thành tích'
    ]
  },
  '3000kcal': {
    id: '3000kcal',
    title: '3000 kcal đốt cháy',
    description: 'Đốt cháy tổng cộng 3000 kcal thông qua các hoạt động',
    howToComplete: [
      'Chạy bộ: mỗi km chạy đốt cháy khoảng 60-80 kcal',
      'Tập luyện: mỗi buổi tập có thể đốt cháy 200-500 kcal',
      'Thiền: mỗi buổi thiền đốt cháy ít kcal hơn nhưng vẫn được tính',
      'Tổng hợp tất cả calories từ các hoạt động'
    ],
    tips: [
      'Chạy bộ là cách hiệu quả nhất để đốt cháy calories',
      'Tập luyện cường độ cao (HIIT) đốt cháy nhiều calories hơn',
      'Theo dõi calories trong mỗi hoạt động để biết tiến độ'
    ]
  },
  '5000kcal': {
    id: '5000kcal',
    title: '5000 kcal đốt cháy',
    description: 'Đốt cháy tổng cộng 5000 kcal thông qua các hoạt động',
    howToComplete: [
      'Tiếp tục các hoạt động chạy bộ, tập luyện, và thiền',
      'Tăng cường độ và thời gian tập luyện',
      'Chạy bộ dài hơn để đốt cháy nhiều calories hơn',
      'Kết hợp nhiều loại hoạt động'
    ],
    tips: [
      'Đặt mục tiêu đốt cháy 200-300 kcal mỗi ngày',
      'Chạy bộ 5-10km mỗi lần sẽ đốt cháy 300-800 kcal',
      'Tập luyện cường độ cao 3-4 lần/tuần',
      'Kiên trì và nhất quán là chìa khóa'
    ]
  },
  '100km': {
    id: '100km',
    title: '100 km chạy',
    description: 'Tổng cộng chạy được 100 km',
    howToComplete: [
      'Hoàn thành các buổi chạy bộ và ghi nhận khoảng cách',
      'Mỗi km chạy được sẽ được cộng vào tổng',
      'Không cần chạy liên tiếp, có thể chạy nhiều lần',
      'Khoảng cách được tính từ các buổi chạy đã hoàn thành'
    ],
    tips: [
      'Chạy 3-5km mỗi lần, 3-4 lần/tuần',
      'Tăng dần khoảng cách khi thể lực tốt hơn',
      'Theo dõi khoảng cách trong mỗi buổi chạy',
      'Chạy bộ thường xuyên sẽ giúp đạt mục tiêu nhanh hơn'
    ]
  },
  '200km': {
    id: '200km',
    title: '200 km chạy',
    description: 'Tổng cộng chạy được 200 km',
    howToComplete: [
      'Tiếp tục chạy bộ và tích lũy khoảng cách',
      'Tăng cường độ và tần suất chạy bộ',
      'Tham gia các buổi chạy dài hơn',
      'Duy trì thói quen chạy bộ đều đặn'
    ],
    tips: [
      'Chạy 5-10km mỗi lần, 4-5 lần/tuần',
      'Tham gia các thử thách chạy bộ để có động lực',
      'Ghi nhận mỗi km bạn chạy được',
      'Đây là thành tích cao cấp, cần sự kiên trì lâu dài'
    ]
  },
  '10challenges': {
    id: '10challenges',
    title: 'Hoàn thành 10 thử thách',
    description: 'Hoàn thành tổng cộng 10 thử thách',
    howToComplete: [
      'Tham gia các thử thách trong ứng dụng',
      'Hoàn thành yêu cầu của mỗi thử thách',
      'Mỗi thử thách hoàn thành được tính là 1',
      'Thử thách có thể là: chạy bộ, tập luyện, thiền, hoặc dinh dưỡng'
    ],
    tips: [
      'Kiểm tra phần Thử thách thường xuyên',
      'Chọn thử thách phù hợp với khả năng của bạn',
      'Hoàn thành từng thử thách một cách có hệ thống',
      'Thử thách giúp bạn có mục tiêu rõ ràng hơn'
    ]
  },
  '5community': {
    id: '5community',
    title: 'Tham gia 5 hoạt động cộng đồng',
    description: 'Tham gia tổng cộng 5 hoạt động cộng đồng',
    howToComplete: [
      'Tham gia các sự kiện cộng đồng trong ứng dụng',
      'Tương tác với cộng đồng: like, comment, share',
      'Tham gia các nhóm chạy bộ hoặc tập luyện',
      'Mỗi hoạt động cộng đồng được tham gia được tính là 1'
    ],
    tips: [
      'Kiểm tra phần Cộng đồng để xem các hoạt động mới',
      'Tương tác với người dùng khác',
      'Tham gia các sự kiện và thử thách cộng đồng',
      'Xây dựng mạng lưới hỗ trợ với người dùng khác'
    ]
  }
}

export class AchievementService {
  private static instance: AchievementService

  static getInstance(): AchievementService {
    if (!AchievementService.instance) {
      AchievementService.instance = new AchievementService()
    }
    return AchievementService.instance
  }

  /**
   * Tính số ngày liên tiếp từ activity_logs
   */
  async calculateConsecutiveDays(userId: string, targetDays: number): Promise<number> {
    try {
      const activityLogsRef = collection(db, 'activity_logs')
      const q = query(
        activityLogsRef,
        where('userId', '==', userId)
      )
      const snapshot = await getDocs(q)

      if (snapshot.empty) return 0

      // Lấy tất cả các ngày có hoạt động
      const activityDates = new Set<string>()
      snapshot.docs.forEach(doc => {
        const data = doc.data()
        const date = data.date?.toDate?.() || data.createdAt?.toDate?.() || new Date()
        const dateStr = date.toISOString().split('T')[0] // YYYY-MM-DD
        activityDates.add(dateStr)
      })

      // Tính số ngày liên tiếp từ hôm nay về trước
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      let consecutiveDays = 0
      let checkDate = new Date(today)

      for (let i = 0; i < targetDays; i++) {
        const dateStr = checkDate.toISOString().split('T')[0]
        if (activityDates.has(dateStr)) {
          consecutiveDays++
        } else {
          break // Ngắt chuỗi nếu thiếu một ngày
        }
        checkDate.setDate(checkDate.getDate() - 1)
      }

      return consecutiveDays
    } catch (error) {
      console.error('Error calculating consecutive days:', error)
      return 0
    }
  }

  /**
   * Tính tổng số sessions từ các collections
   */
  async calculateTotalSessions(userId: string): Promise<number> {
    try {
      const [workoutSnap, runningSnap, meditationSnap, activitySnap] = await Promise.all([
        getDocs(query(collection(db, 'workout_sessions'), where('userId', '==', userId))),
        getDocs(query(collection(db, 'running_sessions'), where('userId', '==', userId), where('isCompleted', '==', true))),
        getDocs(query(collection(db, 'meditation_sessions'), where('userId', '==', userId))),
        getDocs(query(collection(db, 'activity_logs'), where('userId', '==', userId)))
      ])

      // Đếm sessions từ các collections
      const workoutCount = workoutSnap.size
      const runningCount = runningSnap.size
      const meditationCount = meditationSnap.size
      
      // Đếm các activity_logs có type là workout, meditation (tránh trùng với running_sessions)
      const activityCount = activitySnap.docs.filter(doc => {
        const data = doc.data()
        return data.type === 'workout' || data.type === 'meditation'
      }).length

      return workoutCount + runningCount + meditationCount + activityCount
    } catch (error) {
      console.error('Error calculating total sessions:', error)
      return 0
    }
  }

  /**
   * Tính tổng calories đốt cháy
   */
  async calculateTotalCalories(userId: string): Promise<number> {
    try {
      const [runningSnap, activitySnap] = await Promise.all([
        getDocs(query(collection(db, 'running_sessions'), where('userId', '==', userId), where('isCompleted', '==', true))),
        getDocs(query(collection(db, 'activity_logs'), where('userId', '==', userId)))
      ])

      let totalCalories = 0

      // Calories từ running_sessions
      runningSnap.docs.forEach(doc => {
        const data = doc.data()
        const calories = Number(data.calories || 0)
        totalCalories += calories
      })

      // Calories từ activity_logs
      activitySnap.docs.forEach(doc => {
        const data = doc.data()
        const calories = Number(data.calories || 0)
        totalCalories += calories
      })

      return Math.round(totalCalories)
    } catch (error) {
      console.error('Error calculating total calories:', error)
      return 0
    }
  }

  /**
   * Tính tổng khoảng cách chạy (km)
   */
  async calculateTotalDistance(userId: string): Promise<number> {
    try {
      const runningSnap = await getDocs(
        query(
          collection(db, 'running_sessions'),
          where('userId', '==', userId),
          where('isCompleted', '==', true)
        )
      )

      let totalDistance = 0
      runningSnap.docs.forEach(doc => {
        const data = doc.data()
        const distance = Number(data.distance || 0) // distance in km
        totalDistance += distance
      })

      return Math.round(totalDistance * 100) / 100 // Làm tròn 2 chữ số
    } catch (error) {
      console.error('Error calculating total distance:', error)
      return 0
    }
  }

  /**
   * Tính số thử thách đã hoàn thành
   */
  async calculateCompletedChallenges(userId: string): Promise<number> {
    try {
      const challengesSnap = await getDocs(
        query(
          collection(db, 'user_challenges'),
          where('userId', '==', userId),
          where('status', '==', 'completed')
        )
      )

      return challengesSnap.size
    } catch (error) {
      console.error('Error calculating completed challenges:', error)
      return 0
    }
  }

  /**
   * Tính số hoạt động cộng đồng đã tham gia
   */
  async calculateCommunityActivities(userId: string): Promise<number> {
    try {
      // Có thể query từ collection community_activities hoặc activity_logs với type community
      const activitySnap = await getDocs(
        query(
          collection(db, 'activity_logs'),
          where('userId', '==', userId),
          where('type', '==', 'community')
        )
      )

      return activitySnap.size
    } catch (error) {
      console.error('Error calculating community activities:', error)
      // Nếu collection không tồn tại, trả về 0
      return 0
    }
  }

  /**
   * Tính tiến độ cho một thành tích cụ thể
   */
  async calculateAchievementProgress(userId: string, achievementId: AchievementKey): Promise<AchievementProgress> {
    const goal = this.getGoalFromId(achievementId)
    let current = 0

    switch (achievementId) {
      case '7days':
        current = await this.calculateConsecutiveDays(userId, 7)
        break
      case '30days':
        current = await this.calculateConsecutiveDays(userId, 30)
        break
      case '50sessions':
        current = await this.calculateTotalSessions(userId)
        break
      case '3000kcal':
        current = await this.calculateTotalCalories(userId)
        break
      case '5000kcal':
        current = await this.calculateTotalCalories(userId)
        break
      case '100km':
        current = await this.calculateTotalDistance(userId)
        break
      case '200km':
        current = await this.calculateTotalDistance(userId)
        break
      case '10challenges':
        current = await this.calculateCompletedChallenges(userId)
        break
      case '5community':
        current = await this.calculateCommunityActivities(userId)
        break
    }

    const completed = current >= goal

    return {
      current,
      goal,
      completed
    }
  }

  /**
   * Tính tiến độ cho tất cả thành tích
   */
  async calculateAllAchievements(userId: string): Promise<Partial<Record<AchievementKey, AchievementProgress>>> {
    const achievements: Partial<Record<AchievementKey, AchievementProgress>> = {}
    const allKeys: AchievementKey[] = ['7days', '30days', '50sessions', '3000kcal', '5000kcal', '100km', '200km', '10challenges', '5community']

    for (const key of allKeys) {
      achievements[key] = await this.calculateAchievementProgress(userId, key)
    }

    return achievements
  }

  /**
   * Cập nhật tiến độ thành tích vào Firestore
   */
  async updateUserAchievements(userId: string): Promise<void> {
    try {
      const achievements = await this.calculateAllAchievements(userId)
      const userAchievementsRef = doc(db, 'user_achievements', userId)

      await setDoc(
        userAchievementsRef,
        {
          userId,
          achievements,
          lastUpdated: serverTimestamp()
        },
        { merge: true }
      )

      console.log('✅ Updated user achievements for:', userId)
    } catch (error) {
      console.error('Error updating user achievements:', error)
      throw error
    }
  }

  /**
   * Lấy goal từ achievement ID
   */
  private getGoalFromId(id: AchievementKey): number {
    switch (id) {
      case '7days': return 7
      case '30days': return 30
      case '50sessions': return 50
      case '3000kcal': return 3000
      case '5000kcal': return 5000
      case '100km': return 100
      case '200km': return 200
      case '10challenges': return 10
      case '5community': return 5
      default: return 0
    }
  }
}

// Export singleton instance
export const achievementService = AchievementService.getInstance()
export default achievementService

