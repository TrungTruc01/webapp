/**
 * XP Service - Quản lý điểm kinh nghiệm (Experience Points) cho người dùng
 * Tính toán và cập nhật XP dựa trên các hoạt động: tập luyện, chạy bộ, thiền
 */

import { doc, getDoc, setDoc, updateDoc, serverTimestamp, increment } from 'firebase/firestore'
import { db, auth } from '../lib/firebase'

export interface XPUpdateResult {
  xpEarned: number
  totalXP: number
  newLevel?: string
}

export class XPService {
  private static instance: XPService

  static getInstance(): XPService {
    if (!XPService.instance) {
      XPService.instance = new XPService()
    }
    return XPService.instance
  }

  /**
   * Lấy username từ userId (có thể là username hoặc uid)
   * Nếu userId là username nhưng document chưa tồn tại, vẫn trả về userId để tạo XP document
   */
  private async getUsernameFromUserId(userId: string): Promise<string | null> {
    try {
      // Thử với userId như là username (document ID) trước
      const userRef = doc(db, 'users', userId)
      const userDoc = await getDoc(userRef)
      if (userDoc.exists()) {
        return userId // userId chính là username
      }
      
      // Nếu không tìm thấy, có thể userId là uid, tìm document có uid field matching
      const { collection, query, where, getDocs, limit } = await import('firebase/firestore')
      const usersRef = collection(db, 'users')
      const q = query(usersRef, where('uid', '==', userId), limit(1))
      const snapshot = await getDocs(q)
      if (!snapshot.empty) {
        return snapshot.docs[0].id // Trả về username (document ID)
      }
      
      // Nếu không tìm thấy qua cả hai cách, nhưng userId có vẻ là username (không phải uid dài)
      // Thì vẫn trả về userId để tạo XP document (user document có thể chưa được tạo)
      // UID thường là chuỗi dài (28 ký tự), username thường ngắn hơn
      if (userId.length < 30 && !userId.includes('@')) {
        console.log(`⚠️ User document chưa tồn tại cho username: ${userId}, nhưng sẽ tạo XP document`)
        return userId // Giả định userId là username, document sẽ được tạo sau
      }
      
      return null
    } catch (error) {
      console.error('Error getting username from userId:', error)
      return null
    }
  }

  /**
   * Lấy XP hiện tại của người dùng từ collection XP_user
   * @param userId - Username hoặc uid
   */
  async getUserXP(userId: string): Promise<number> {
    try {
      // Lấy username từ userId
      const username = await this.getUsernameFromUserId(userId)
      // Sử dụng username nếu có, nếu không thì dùng userId (giả định là username)
      const finalUsername = username || userId

      // Lấy XP từ collection XP_user với document ID là XP_{username}
      const xpDocId = `XP_${finalUsername}`
      const xpRef = doc(db, 'XP_user', xpDocId)
      const xpDoc = await getDoc(xpRef)
      
      if (xpDoc.exists()) {
        const data = xpDoc.data()
        return typeof data.xp === 'number' ? data.xp : 0
      }
      
      return 0
    } catch (error) {
      console.error('Error getting user XP:', error)
      return 0
    }
  }

  /**
   * Tính XP cho bài tập dựa trên độ khó
   * - Dễ (easy/Cơ bản): 100 XP
   * - Trung bình (medium/Trung bình): 150 XP
   * - Khó (hard/Nâng cao): 200 XP
   */
  calculateWorkoutXP(difficulty?: string): number {
    if (!difficulty) return 100 // Mặc định 100 XP

    const difficultyLower = difficulty.toLowerCase()
    
    // Kiểm tra tiếng Việt
    if (difficultyLower.includes('cơ bản') || difficultyLower.includes('dễ')) {
      return 100
    }
    if (difficultyLower.includes('trung bình')) {
      return 150
    }
    if (difficultyLower.includes('nâng cao') || difficultyLower.includes('khó')) {
      return 200
    }

    // Kiểm tra tiếng Anh
    if (difficultyLower === 'easy') {
      return 100
    }
    if (difficultyLower === 'medium') {
      return 150
    }
    if (difficultyLower === 'hard') {
      return 200
    }

    // Mặc định 100 XP
    return 100
  }

  /**
   * Tính XP cho chạy bộ dựa trên khoảng cách
   * - Mốc 5km: 100 XP
   * - Mốc 10km: 150 XP
   * - Mỗi mốc 5km tiếp theo tăng dần: 15km = 200 XP, 20km = 250 XP, ...
   * 
   * Logic: Tính số mốc 5km mới đã đạt được trong lần chạy này
   * - Mốc 1 (5km): 100 XP
   * - Mốc 2 (10km): 150 XP
   * - Mốc 3 (15km): 200 XP
   * - Mốc 4 (20km): 250 XP
   * - Mốc n: 100 + (n-1) * 50 XP
   */
  calculateRunningXP(distanceKm: number, previousTotalDistanceKm: number = 0): number {
    if (distanceKm <= 0) return 0

    // Tính tổng khoảng cách mới
    const newTotalDistance = previousTotalDistanceKm + distanceKm

    // Tính số mốc 5km đã đạt được (làm tròn xuống)
    const milestonesReached = Math.floor(newTotalDistance / 5)
    const previousMilestones = Math.floor(previousTotalDistanceKm / 5)
    const newMilestones = milestonesReached - previousMilestones

    if (newMilestones <= 0) return 0

    // Tính XP cho các mốc mới đạt được
    // Mỗi mốc: 100 + (mốc - 1) * 50
    // Mốc 1: 100 XP, Mốc 2: 150 XP, Mốc 3: 200 XP, Mốc 4: 250 XP, ...
    let totalXP = 0
    for (let i = previousMilestones + 1; i <= milestonesReached; i++) {
      const xpForMilestone = 100 + (i - 1) * 50
      totalXP += xpForMilestone
    }

    return totalXP
  }

  /**
   * Tính XP cho thiền: mỗi bài 100 XP
   */
  calculateMeditationXP(): number {
    return 100
  }


  /**
   * Cập nhật XP cho người dùng trong collection XP_user
   * @param userId - Username hoặc uid
   */
  async addXP(userId: string, xpAmount: number, reason?: string): Promise<XPUpdateResult> {
    try {
      if (xpAmount <= 0) {
        const currentXP = await this.getUserXP(userId)
        return { xpEarned: 0, totalXP: currentXP }
      }

      // Lấy username từ userId
      const username = await this.getUsernameFromUserId(userId)
      if (!username) {
        console.warn(`Không tìm thấy username cho userId: ${userId}, sử dụng userId làm username`)
        // Nếu không tìm thấy, giả định userId chính là username
        // (có thể user document chưa được tạo nhưng vẫn cần lưu XP)
      }

      // Sử dụng username nếu có, nếu không thì dùng userId (giả định là username)
      const finalUsername = username || userId
      
      // Document ID trong collection XP_user là XP_{username}
      const xpDocId = `XP_${finalUsername}`
      const xpRef = doc(db, 'XP_user', xpDocId)
      
      // Kiểm tra document có tồn tại không
      const xpDoc = await getDoc(xpRef)
      const currentXP = xpDoc.exists() && typeof xpDoc.data().xp === 'number' 
        ? xpDoc.data().xp 
        : 0
      const newTotalXP = currentXP + xpAmount

      // Sử dụng setDoc với merge để đảm bảo document được tạo nếu chưa tồn tại
      // Nếu document đã tồn tại, sử dụng increment để tránh race condition
      if (xpDoc.exists()) {
        // Document đã tồn tại, sử dụng increment để tránh race condition
        await updateDoc(xpRef, {
          xp: increment(xpAmount),
          updatedAt: serverTimestamp()
        })
      } else {
        // Document chưa tồn tại, tạo mới với setDoc
        // Lấy Firebase Auth UID thực sự (ưu tiên auth.currentUser.uid)
        let uid = auth.currentUser?.uid || userId
        
        // Nếu userId không phải là UID (có thể là username), thử lấy từ user document
        if (!auth.currentUser?.uid && userId.length < 30) {
          try {
            const userRef = doc(db, 'users', finalUsername)
            const userDoc = await getDoc(userRef)
            if (userDoc.exists()) {
              uid = userDoc.data().uid || uid
            }
          } catch (err) {
            console.warn('Không thể lấy uid từ user document:', err)
          }
        }
        
        // Đảm bảo uid không rỗng
        if (!uid) {
          console.error('Không thể xác định userId cho XP document')
          throw new Error('User ID is required')
        }
        
        await setDoc(xpRef, {
          xp: newTotalXP,
          userId: uid,
          username: finalUsername,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }, { merge: true })
      }

      // Xác định level mới
      const newLevel = this.getLevelFromXP(newTotalXP)

      // Ghi log XP (optional, có thể bỏ qua nếu không cần)
      if (reason) {
        try {
          await setDoc(doc(db, 'xp_logs', `${username}_${Date.now()}`), {
            userId: username,
            xpEarned: xpAmount,
            totalXP: newTotalXP,
            reason,
            timestamp: serverTimestamp()
          }, { merge: true })
        } catch (logError) {
          console.warn('Failed to log XP:', logError)
        }
      }

      return {
        xpEarned: xpAmount,
        totalXP: newTotalXP,
        newLevel
      }
    } catch (error) {
      console.error('Error adding XP:', error)
      // Fallback: thử set trực tiếp nếu có lỗi
      try {
        const username = await this.getUsernameFromUserId(userId)
        if (username) {
          const xpDocId = `XP_${username}`
          const currentXP = await this.getUserXP(userId)
          const newTotalXP = currentXP + xpAmount
          await setDoc(doc(db, 'XP_user', xpDocId), {
            xp: newTotalXP,
            userId: userId,
            username: username,
            updatedAt: serverTimestamp()
          }, { merge: true })
          return {
            xpEarned: xpAmount,
            totalXP: newTotalXP,
            newLevel: this.getLevelFromXP(newTotalXP)
          }
        }
      } catch (fallbackError) {
        console.error('Error in XP fallback update:', fallbackError)
      }
      throw error
    }
  }

  /**
   * Xác định level dựa trên XP
   * Đồng -> Bạc -> Vàng -> Bạch kim -> Kim cương
   */
  getLevelFromXP(xp: number): string {
    if (xp >= 7000) return 'Kim cương'
    if (xp >= 5000) return 'Bạch kim'
    if (xp >= 3000) return 'Vàng'
    if (xp >= 1000) return 'Bạc'
    return 'Đồng'
  }

  /**
   * Lấy tổng khoảng cách đã chạy của người dùng (để tính XP chạy bộ)
   */
  async getUserTotalRunningDistance(userId: string): Promise<number> {
    try {
      const { collection, query, where, getDocs } = await import('firebase/firestore')
      const runningSessionsRef = collection(db, 'running_sessions')
      const q = query(
        runningSessionsRef,
        where('userId', '==', userId),
        where('isCompleted', '==', true)
      )
      const snapshot = await getDocs(q)
      
      let totalDistance = 0
      snapshot.docs.forEach(doc => {
        const data = doc.data()
        if (typeof data.distance === 'number' && data.distance > 0) {
          totalDistance += data.distance
        }
      })
      
      return totalDistance
    } catch (error) {
      console.error('Error getting user total running distance:', error)
      return 0
    }
  }

  /**
   * Xử lý XP khi hoàn thành bài tập
   */
  async handleWorkoutCompletion(
    userId: string,
    difficulty?: string
  ): Promise<XPUpdateResult> {
    const xpAmount = this.calculateWorkoutXP(difficulty)
    return this.addXP(userId, xpAmount, `Hoàn thành bài tập (${difficulty || 'mặc định'})`)
  }

  /**
   * Xử lý XP khi hoàn thành chạy bộ
   */
  async handleRunningCompletion(
    userId: string,
    distanceKm: number
  ): Promise<XPUpdateResult> {
    const previousTotalDistance = await this.getUserTotalRunningDistance(userId)
    const xpAmount = this.calculateRunningXP(distanceKm, previousTotalDistance)
    return this.addXP(userId, xpAmount, `Hoàn thành chạy bộ ${distanceKm.toFixed(2)}km`)
  }

  /**
   * Xử lý XP khi hoàn thành thiền
   */
  async handleMeditationCompletion(userId: string): Promise<XPUpdateResult> {
    const xpAmount = this.calculateMeditationXP()
    return this.addXP(userId, xpAmount, 'Hoàn thành bài thiền')
  }
}

// Export singleton instance
export const xpService = XPService.getInstance()
export default xpService

