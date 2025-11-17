// Meditation service (Firebase-only)
import { collection, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc, query, where } from 'firebase/firestore'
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
  youtubeUrl?: string;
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
  youtubeUrl?: string;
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
    
    // Try to get ID from various sources, prioritizing document ID
    const docIdParsed = m._docId ? parseInt(String(m._docId), 10) : NaN
    let baseId: number
    
    // Priority 1: id field (if it's a valid number)
    if (typeof m.id === 'number' && !Number.isNaN(m.id) && m.id > 0) {
      baseId = m.id
    }
    // Priority 2: seqId field (if it's a valid number)
    else if (typeof m.seqId === 'number' && !Number.isNaN(m.seqId) && m.seqId > 0) {
      baseId = m.seqId
    }
    // Priority 3: document ID (if it's a valid number)
    else if (!Number.isNaN(docIdParsed) && docIdParsed > 0) {
      baseId = docIdParsed
    }
    // Priority 4: Try parsing id as string
    else if (m.id && typeof m.id === 'string') {
      const parsed = parseInt(m.id, 10)
      if (!Number.isNaN(parsed) && parsed > 0) {
        baseId = parsed
      } else {
        baseId = 0 // Invalid ID, will be handled later
      }
    }
    // Fallback: use 0 (will need to be fixed)
    else {
      baseId = 0
    }
    
    const idNum = baseId > 0 ? baseId : 0
    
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
      youtubeUrl: String(m.youtubeUrl || m.youtube_url || m.youtube || ''),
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

      // Prioritize 'meditations' (plural) to match Firestore rules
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

      // Merge unique by id, filter out invalid IDs (0 or negative)
      const byId: Record<number, Meditation> = {}
      for (const m of normalized) {
        // Skip meditations with invalid IDs
        if (m.id <= 0) {
          console.warn(`[MeditationService] Skipping meditation with invalid ID: ${m.id}`, m)
          continue
        }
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
      const docResult = await this.findDocumentById(id)
      if (!docResult || !docResult.exists) {
        return { success: false, error: 'Not found' }
      }
      
      const snap = await getDoc(docResult.ref)
      const data = snap.data()
      const dataObj = data || {}
      return { success: true, data: this.normalize({ id, ...dataObj }) }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Get next sequential ID
   */
  private async getNextId(): Promise<number> {
    try {
      // Directly query Firestore to avoid recursion
      const { getFirebase } = await import('../lib/firebase')
      const { auth: firebaseAuth } = getFirebase()
      
      if (!firebaseAuth.currentUser || firebaseAuth.currentUser.isAnonymous) {
        return 1
      }

      // Get all documents from meditations collection
      const snap = await getDocs(collection(db, 'meditations'))
      if (snap.empty) return 1
      
      // Extract IDs from document IDs and data
      const ids: number[] = []
      snap.docs.forEach(doc => {
        // Try document ID first
        const docIdNum = parseInt(doc.id, 10)
        if (!isNaN(docIdNum) && docIdNum > 0) {
          ids.push(docIdNum)
        }
        
        // Try id field in data
        const data = doc.data()
        if (data.id) {
          const idNum = typeof data.id === 'number' ? data.id : parseInt(String(data.id), 10)
          if (!isNaN(idNum) && idNum > 0) {
            ids.push(idNum)
          }
        }
        
        // Try seqId field in data
        if (data.seqId) {
          const seqIdNum = typeof data.seqId === 'number' ? data.seqId : parseInt(String(data.seqId), 10)
          if (!isNaN(seqIdNum) && seqIdNum > 0) {
            ids.push(seqIdNum)
          }
        }
      })
      
      if (ids.length === 0) return 1
      return Math.max(...ids) + 1
    } catch (error) {
      console.error('[MeditationService] Error getting next ID:', error)
      return 1 // Fallback to 1
    }
  }

  /**
   * Create new meditation
   */
  async createMeditation(data: CreateMeditationData): Promise<ApiResponse<Meditation>> {
    try {
      const { getFirebase } = await import('../lib/firebase')
      const { auth: firebaseAuth } = getFirebase()
      
      // Check authentication
      if (!firebaseAuth.currentUser || firebaseAuth.currentUser.isAnonymous) {
        return { success: false, error: 'Authentication required' }
      }

      // Get next sequential ID
      const id = await this.getNextId()
      const payload = { ...data, status: data.status || 'hiển thị', createdAt: new Date().toISOString(), seqId: id }
      // Write to meditations collection (plural) to match Firestore rules
      // Use ID as document ID for easy lookup
      await setDoc(doc(db, 'meditations', String(id)), payload)
      return { success: true, data: this.normalize({ id, ...payload }) }
    } catch (error) {
      console.error('[MeditationService] Error creating meditation:', error)
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Find document by id or seqId field
   */
  private async findDocumentById(id: number): Promise<{ ref: any; exists: boolean } | null> {
    // Use meditations (plural) collection to match Firestore rules
    const collName = 'meditations'
    
    // Try by document ID first
    let ref = doc(db, collName, String(id))
    let snap = await getDoc(ref)
    if (snap.exists()) {
      return { ref, exists: true }
    }
    
    // Try by id field
    try {
      const q1 = query(collection(db, collName), where('id', '==', id))
      const snap1 = await getDocs(q1)
      if (!snap1.empty) {
        return { ref: doc(db, collName, snap1.docs[0].id), exists: true }
      }
    } catch (err) {
      console.warn('[MeditationService] Error querying by id field:', err)
    }
    
    // Try by seqId field
    try {
      const q2 = query(collection(db, collName), where('seqId', '==', id))
      const snap2 = await getDocs(q2)
      if (!snap2.empty) {
        return { ref: doc(db, collName, snap2.docs[0].id), exists: true }
      }
    } catch (err) {
      console.warn('[MeditationService] Error querying by seqId field:', err)
    }
    
    return null
  }

  /**
   * Update meditation
   */
  async updateMeditation(id: number, data: UpdateMeditationData): Promise<ApiResponse<Meditation>> {
    try {
      const { getFirebase } = await import('../lib/firebase')
      const { auth: firebaseAuth } = getFirebase()
      
      // Check authentication
      if (!firebaseAuth.currentUser || firebaseAuth.currentUser.isAnonymous) {
        return { success: false, error: 'Authentication required' }
      }

      const docResult = await this.findDocumentById(id)
      if (!docResult || !docResult.exists) {
        return { success: false, error: 'Meditation not found' }
      }
      
      await updateDoc(docResult.ref, { ...data, updatedAt: new Date().toISOString() })
      const current = await this.getMeditationById(id)
      if (!current.success || !current.data) return { success: false, error: 'Not found after update' }
      return { success: true, data: current.data }
    } catch (error) {
      console.error('[MeditationService] Error updating meditation:', error)
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Delete meditation
   */
  async deleteMeditation(id: number): Promise<ApiResponse<void>> {
    try {
      const { getFirebase } = await import('../lib/firebase')
      const { auth: firebaseAuth } = getFirebase()
      
      // Check authentication
      if (!firebaseAuth.currentUser || firebaseAuth.currentUser.isAnonymous) {
        return { success: false, error: 'Authentication required' }
      }

      const docResult = await this.findDocumentById(id)
      if (!docResult || !docResult.exists) {
        return { success: false, error: 'Meditation not found' }
      }
      
      await deleteDoc(docResult.ref)
      return { success: true }
    } catch (error) {
      console.error('[MeditationService] Error deleting meditation:', error)
      return { success: false, error: (error as Error).message }
    }
  }

  /**
   * Toggle meditation status
   */
  async toggleMeditationStatus(id: number): Promise<ApiResponse<{ status: string }>> {
    try {
      const { getFirebase } = await import('../lib/firebase')
      const { auth: firebaseAuth } = getFirebase()
      
      // Check authentication
      if (!firebaseAuth.currentUser || firebaseAuth.currentUser.isAnonymous) {
        return { success: false, error: 'Authentication required' }
      }

      const docResult = await this.findDocumentById(id)
      if (!docResult || !docResult.exists) {
        return { success: false, error: 'Meditation not found' }
      }
      
      const snap = await getDoc(docResult.ref)
      const cur: any = snap.data()
      const next = cur.status === 'hiển thị' ? 'ẩn' : 'hiển thị'
      await updateDoc(docResult.ref, { status: next, updatedAt: new Date().toISOString() })
      return { success: true, data: { status: next } }
    } catch (error) {
      console.error('[MeditationService] Error toggling meditation status:', error)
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
