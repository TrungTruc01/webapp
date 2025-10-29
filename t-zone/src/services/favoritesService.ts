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

      // Sync to backend
      await this.syncToBackend(userId, [{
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

      // Sync to backend
      await this.syncToBackend(userId, [])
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
      const API_BASE = (typeof window !== 'undefined' && (window as any).import?.meta?.env?.VITE_API_BASE) || (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'http://localhost:5175' : '')
      if (!API_BASE) return

      const token = await (await import('../lib/firebase')).auth.currentUser?.getIdToken()
      if (!token) return

      await fetch(`${API_BASE}/api/favorites/sync`, {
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
    } catch (error) {
      console.error('Error syncing favorites to backend:', error)
    }
  }
}

export const favoritesService = new FavoritesServiceImpl()
