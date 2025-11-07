// Meditation service (Firebase-only)
import { collection, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'

export interface Meditation {
  id: number;
  seqId?: number;
  name: string;
  description: string;
  duration: number;
  level: 'dễ' | 'trung bình' | 'khó';
  type: 'thiền tập trung' | 'thiền thư giãn' | 'thiền hít thở' | 'thiền chánh niệm' | 'thiền yoga';
  status: 'hiển thị' | 'ẩn';
  audioUrl?: string;
  imageUrl?: string;
  createdAt: string;
}

export interface CreateMeditationData {
  name: string;
  description: string;
  duration: number;
  level: 'dễ' | 'trung bình' | 'khó';
  type: 'thiền tập trung' | 'thiền thư giãn' | 'thiền hít thở' | 'thiền chánh niệm' | 'thiền yoga';
  status?: 'hiển thị' | 'ẩn';
  audioUrl?: string;
  imageUrl?: string;
}

export interface UpdateMeditationData extends Partial<CreateMeditationData> {}

export interface MeditationFilters {
  search?: string;
  type?: string;
  level?: string;
  sortBy?: 'name' | 'duration' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  total?: number;
  firebaseSynced?: boolean;
}

class MeditationService {
  private normalize(m: any): Meditation {
    // Helper to safely parse date
    const parseDate = (value: any): string => {
      if (!value) return new Date().toISOString()
      if (typeof value === 'string') {
        const parsed = new Date(value)
        if (!Number.isNaN(parsed.getTime())) return parsed.toISOString()
        // Try parsing as timestamp
        const timestamp = Number.parseFloat(value)
        if (!Number.isNaN(timestamp) && Number.isFinite(timestamp)) {
          const date = new Date(timestamp)
          if (!Number.isNaN(date.getTime())) return date.toISOString()
        }
      }
      if (typeof value === 'number' && Number.isFinite(value)) {
        const date = new Date(value)
        if (!Number.isNaN(date.getTime())) return date.toISOString()
      }
      if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toISOString()
      }
      if (value?.toDate && typeof value.toDate === 'function') {
        try {
          const date = value.toDate()
          if (date instanceof Date && !Number.isNaN(date.getTime())) {
            return date.toISOString()
          }
        } catch {
          // Ignore
        }
      }
      // Fallback to current date
      return new Date().toISOString()
    }

    const createdAtRaw = m.createdAt || m.created_at || m.createdOn || m.created_on || m.timestamp || m.dateCreated
    const createdAt = parseDate(createdAtRaw)
    
    const docIdParsed = m._docId ? parseInt(String(m._docId), 10) : NaN
    const baseId = (typeof m.id === 'number' && !Number.isNaN(m.id)) ? m.id
      : (typeof m.seqId === 'number' && !Number.isNaN(m.seqId)) ? m.seqId
      : (!Number.isNaN(docIdParsed) ? docIdParsed : Date.now())
    const idNum = Number(baseId)
    
    return {
      id: idNum,
      seqId: Number((typeof m.seqId === 'number' && !Number.isNaN(m.seqId)) ? m.seqId : idNum),
      name: String(m.name || m.title || 'Bài thiền'),
      description: String(m.description || m.desc || ''),
      duration: Number(m.duration || m.length || m.time || 10),
      level: (m.level || 'dễ') as Meditation['level'],
      type: (m.type || 'thiền chánh niệm') as Meditation['type'],
      status: (m.status || 'hiển thị') as Meditation['status'],
      audioUrl: String(m.audioUrl || m.audio_url || m.audio || ''),
      imageUrl: String(m.imageUrl || m.image_url || m.image || ''),
      createdAt,
    }
  }

  /**
   * Get all meditations with optional filters
   */
  async getAllMeditations(filters: MeditationFilters = {}, _useFirebase: boolean = true): Promise<ApiResponse<Meditation[]>> {
    try {
      const { getFirebase } = await import('../lib/firebase')
      const { auth: firebaseAuth } = getFirebase()
      
      // Check authentication
      if (!firebaseAuth.currentUser || firebaseAuth.currentUser.isAnonymous) {
        console.warn('[MeditationService] No authenticated user, returning empty list')
        return { success: true, data: [], total: 0 }
      }

      const collectionNames = ['meditations', 'meditation', 'meditation_content', 'meditation_items']
      const allDocs: Array<{ id: string; data: any }> = []

      // Try all possible collection names
      for (const collName of collectionNames) {
        try {
          const snap = await getDocs(collection(db, collName))
          snap.docs.forEach(d => {
            allDocs.push({ id: d.id, data: d.data() })
          })
          if (snap.size > 0) {
            console.log(`[MeditationService] Found ${snap.size} meditations in collection '${collName}'`)
          }
        } catch (err: any) {
          // Collection might not exist or no permission - skip silently
          if (err?.code !== 'permission-denied') {
            console.warn(`[MeditationService] Could not read collection '${collName}':`, err?.message || err)
          }
        }
      }

      if (allDocs.length === 0) {
        console.log('[MeditationService] No meditations found in any collection')
        return { success: true, data: [], total: 0 }
      }

      // Normalize all documents
      const normalized = allDocs.map(({ id, data }) => {
        try {
          return this.normalize({ _docId: id, ...data })
        } catch (err) {
          console.warn(`[MeditationService] Failed to normalize meditation ${id}:`, err)
          return null
        }
      }).filter((m): m is Meditation => m !== null)

      // Merge unique by id
      const byId: Record<number, Meditation> = {}
      for (const m of normalized) {
        if (!byId[m.id] || (m.createdAt && (!byId[m.id].createdAt || m.createdAt > byId[m.id].createdAt))) {
          byId[m.id] = m
        }
      }
      let list = Object.values(byId)

      // Local filtering
      if (filters.search) {
        const s = filters.search.toLowerCase()
        list = list.filter(m => 
          (m.name && m.name.toLowerCase().includes(s)) || 
          (m.description && m.description.toLowerCase().includes(s))
        )
      }
      if (filters.type) {
        list = list.filter(m => m.type === filters.type)
      }
      if (filters.level) {
        list = list.filter(m => m.level === filters.level)
      }

      // Sorting
      const sortBy = filters.sortBy || 'name'
      const sortOrder = filters.sortOrder || 'asc'
      list.sort((a, b) => {
        const va = (a as any)[sortBy]
        const vb = (b as any)[sortBy]
        if (sortBy === 'createdAt') {
          const timeA = va ? new Date(va).getTime() : 0
          const timeB = vb ? new Date(vb).getTime() : 0
          return (sortOrder === 'asc' ? 1 : -1) * (timeA - timeB)
        }
        if (typeof va === 'number' && typeof vb === 'number') {
          return (sortOrder === 'asc' ? 1 : -1) * (va - vb)
        }
        const strA = String(va || '')
        const strB = String(vb || '')
        return (sortOrder === 'asc' ? 1 : -1) * strA.localeCompare(strB)
      })

      console.log(`[MeditationService] Returning ${list.length} meditations after filtering`)
      return { success: true, data: list, total: list.length }
    } catch (error) {
      console.error('[MeditationService] Error loading meditations:', error)
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Get meditation by ID
   */
  async getMeditationById(id: number): Promise<ApiResponse<Meditation>> {
    try {
      // Try singular first
      let ref = doc(db, 'meditation', String(id))
      let snap = await getDoc(ref)
      if (!snap.exists()) {
        ref = doc(db, 'meditations', String(id))
        snap = await getDoc(ref)
      }
      if (!snap.exists()) return { success: false, error: 'Not found' }
      return { success: true, data: this.normalize({ id, ...snap.data() }) }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Create new meditation
   */
  async createMeditation(data: CreateMeditationData): Promise<ApiResponse<Meditation>> {
    try {
      const id = Date.now()
      const payload = { ...data, status: data.status || 'hiển thị', createdAt: new Date().toISOString(), seqId: id }
      // Write to singular collection
      await setDoc(doc(db, 'meditation', String(id)), payload)
      return { success: true, data: this.normalize({ id, ...payload }) }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Update meditation
   */
  async updateMeditation(id: number, data: UpdateMeditationData): Promise<ApiResponse<Meditation>> {
    try {
      // Try singular first; if missing then plural
      const refPrimary = doc(db, 'meditation', String(id))
      const snapPrimary = await getDoc(refPrimary)
      if (snapPrimary.exists()) {
        await updateDoc(refPrimary, { ...data })
      } else {
        await updateDoc(doc(db, 'meditations', String(id)), { ...data })
      }
      const current = await this.getMeditationById(id)
      if (!current.success || !current.data) return { success: false, error: 'Not found' }
      return { success: true, data: current.data }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Delete meditation
   */
  async deleteMeditation(id: number): Promise<ApiResponse<void>> {
    try {
      // Try singular first; if missing then plural
      const refPrimary = doc(db, 'meditation', String(id))
      const snapPrimary = await getDoc(refPrimary)
      if (snapPrimary.exists()) {
        await deleteDoc(refPrimary)
      } else {
        await deleteDoc(doc(db, 'meditations', String(id)))
      }
      return { success: true }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Toggle meditation status
   */
  async toggleMeditationStatus(id: number): Promise<ApiResponse<{ status: string }>> {
    try {
      // Try singular first; if missing then plural
      let ref = doc(db, 'meditation', String(id))
      let snap = await getDoc(ref)
      if (!snap.exists()) {
        ref = doc(db, 'meditations', String(id))
        snap = await getDoc(ref)
      }
      if (!snap.exists()) return { success: false, error: 'Not found' }
      const cur: any = snap.data()
      const next = cur.status === 'hiển thị' ? 'ẩn' : 'hiển thị'
      await updateDoc(ref, { status: next })
      return { success: true, data: { status: next } }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Force resync all meditations from MySQL to Firebase
   */
  async syncAllToFirebase(): Promise<ApiResponse<{ message: string }>> {
    // No-op in Firebase-only mode
    return { success: true, data: { message: 'Already using Firebase' } as any }
  }
}

// Export singleton instance
export const meditationService = new MeditationService();
export default meditationService;
