import { getFirebase } from '../lib/firebase'
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { useUserData } from './userData.tsx'

export function useUserCollection<T = any>(subpath: string) {
  const { uid, username } = useUserData()
  const { db } = getFirebase()
  const [items, setItems] = useState<Array<{ id: string; data: T }>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!uid) { setItems([]); setLoading(false); return }
    const path = `users/${username || uid}/${subpath}`
    const colRef = collection(db, path)
    const unsub = onSnapshot(colRef, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, data: d.data() as T })))
      setLoading(false)
    })
    return () => unsub()
  }, [db, uid, username, subpath])

  const base = `users/${username || uid}/${subpath}`
  return {
    items,
    loading,
    add: async (data: T) => addDoc(collection(db, base), data as any),
    update: async (id: string, partial: Partial<T>) => updateDoc(doc(db, base, id), partial as any),
    remove: async (id: string) => deleteDoc(doc(db, base, id))
  }
}
