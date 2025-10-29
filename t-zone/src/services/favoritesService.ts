import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  deleteDoc,
  onSnapshot,
  Timestamp
} from 'firebase/firestore'
import { db } from '../lib/firebase'
// Optional backend sync can be enabled via VITE_ENABLE_FAVORITES_SYNC=true
const ENABLE_SYNC = (typeof window !== 'undefined' && (window as any).import?.meta?.env?.VITE_ENABLE_FAVORITES_SYNC === 'true')

export interface FavoriteExercise {
  id?: string
  exerciseId: string
  name: string
  type: string
  level: string
  image: string
  createdAt: Timestamp
}

export interface FavoritesService {
  addFavorite: (userId: string, exercise: Omit<FavoriteExercise, 'id' | 'createdAt'>) => Promise<string>
  removeFavorite: (userId: string, exerciseId: string) => Promise<void>
  getFavorites: (userId: string) => Promise<FavoriteExercise[]>
  subscribeToFavorites: (userId: string, callback: (favorites: FavoriteExercise[]) => void) => () => void
  syncToBackend: (userId: string, favorites: FavoriteExercise[]) => Promise<void>
}

class FavoritesServiceImpl implements FavoritesService {
  private async getFirestore() {
    return db
  }

  async addFavorite(userId: string, exercise: Omit<FavoriteExercise, 'id' | 'createdAt'>): Promise<string> {
    try {
      const firestore = await this.getFirestore()
      const favoritesRef = collection(firestore, 'users', userId, 'favorites')
      
      const docRef = await addDoc(favoritesRef, {
        ...exercise,
        createdAt: Timestamp.now()
      })

      // Fire-and-forget optional sync to backend
      void this.syncToBackend(userId, [{
        id: docRef.id,
        ...exercise,
        createdAt: Timestamp.now()
      }])

      return docRef.id
    } catch (error) {
      console.error('Error adding favorite:', error)
      throw error
    }
  }

  async removeFavorite(userId: string, exerciseId: string): Promise<void> {
    try {
      const firestore = await this.getFirestore()
      const favoritesRef = collection(firestore, 'users', userId, 'favorites')
      const q = query(favoritesRef, where('exerciseId', '==', exerciseId))
      
      const snapshot = await getDocs(q)
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref))
      await Promise.all(deletePromises)

      // Fire-and-forget optional sync to backend
      void this.syncToBackend(userId, [])
    } catch (error) {
      console.error('Error removing favorite:', error)
      throw error
    }
  }

  async getFavorites(userId: string): Promise<FavoriteExercise[]> {
    try {
      const firestore = await this.getFirestore()
      const favoritesRef = collection(firestore, 'users', userId, 'favorites')
      const q = query(favoritesRef, orderBy('createdAt', 'desc'))
      
      const snapshot = await getDocs(q)
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as FavoriteExercise))
    } catch (error) {
      console.error('Error getting favorites:', error)
      throw error
    }
  }

  subscribeToFavorites(userId: string, callback: (favorites: FavoriteExercise[]) => void): () => void {
    const firestore = db
    const favoritesRef = collection(firestore, 'users', userId, 'favorites')
    const q = query(favoritesRef, orderBy('createdAt', 'desc'))
    
    return onSnapshot(q, (snapshot) => {
      const favorites = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as FavoriteExercise))
      callback(favorites)
    }, (error) => {
      console.error('Error subscribing to favorites:', error)
    })
  }

  async syncToBackend(userId: string, favorites: FavoriteExercise[]): Promise<void> {
    try {
      if (!ENABLE_SYNC) return
      const API_BASE = (typeof window !== 'undefined' && (window as any).import?.meta?.env?.VITE_API_BASE) || ''
      if (!API_BASE) return

      const token = await (await import('../lib/firebase')).auth.currentUser?.getIdToken()
      if (!token) return

      const res = await fetch(`${API_BASE}/api/favorites/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId,
          favorites: favorites.map(fav => ({
            exerciseId: fav.exerciseId,
            name: fav.name,
            type: fav.type,
            level: fav.level,
            image: fav.image,
            createdAt: fav.createdAt?.toDate()?.toISOString()
          }))
        })
      })
      // Ignore non-2xx to avoid noisy console during local dev where endpoint may not exist
      if (!res.ok) return
    } catch (error) {
      // Swallow errors: backend sync is best-effort only
    }
  }
}

export const favoritesService = new FavoritesServiceImpl()
