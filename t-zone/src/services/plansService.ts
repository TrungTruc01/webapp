import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  deleteDoc,
  updateDoc,
  doc,
  onSnapshot,
  Timestamp,
  setDoc
} from 'firebase/firestore'
import { db } from '../lib/firebase'

export interface PersonalPlan {
  id?: string
  userId: string
  name: string
  goal: string
  category: string
  priority: 'low' | 'medium' | 'high'
  status: 'Đang thực hiện' | 'Hoàn thành' | 'Tạm dừng'
  progress: number
  startDate: string
  endDate: string
  createdAt: Date
  updatedAt: Date
}

class PlansService {
  private collectionName = 'personal_plans'

  async addPlan(userId: string, plan: Omit<PersonalPlan, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      // Tạo id ngắn gọn: user:<uid>:<slug>_<yyyymmdd>
      const normalize = (s: string) => s
        .toLowerCase()
        .normalize('NFD').replace(/\p{Diacritic}/gu, '')
        .replace(/[^\w]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 16)
      const datePart = (plan.startDate || new Date().toISOString().split('T')[0]).replace(/-/g, '')
      const shortId = `u${userId.slice(0,4)}:${normalize(plan.name || 'plan')}:${datePart}`
      const planRef = doc(collection(db, this.collectionName), shortId)
      await setDoc(planRef, {
        ...plan,
        id: shortId,
        userId,
        startDate: plan.startDate,
        endDate: plan.endDate,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      })
      return shortId
    } catch (error) {
      console.error('Error adding plan:', error)
      throw error
    }
  }

  async getPlans(userId: string): Promise<PersonalPlan[]> {
    try {
      const q = query(
        collection(db, this.collectionName),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      )
      const querySnapshot = await getDocs(q)
      
      return querySnapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          startDate: data.startDate || '',
          endDate: data.endDate || '',
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as PersonalPlan
      })
    } catch (error) {
      console.error('Error getting plans:', error)
      throw error
    }
  }

  async updatePlan(_userId: string, planId: string, updates: Partial<PersonalPlan>): Promise<void> {
    try {
      const planRef = doc(db, this.collectionName, planId)
      const updateData: any = {
        ...updates,
        updatedAt: Timestamp.now()
      }
      
      await updateDoc(planRef, updateData)
    } catch (error) {
      console.error('Error updating plan:', error)
      throw error
    }
  }

  async deletePlan(_userId: string, planId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, this.collectionName, planId))
    } catch (error) {
      console.error('Error deleting plan:', error)
      throw error
    }
  }

  subscribeToPlans(userId: string, callback: (plans: PersonalPlan[]) => void): () => void {
    const q = query(
      collection(db, this.collectionName),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )

    return onSnapshot(q, (querySnapshot) => {
      const plans = querySnapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          startDate: data.startDate || '',
          endDate: data.endDate || '',
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as PersonalPlan
      })
      callback(plans)
    })
  }
}

export const plansService = new PlansService()
