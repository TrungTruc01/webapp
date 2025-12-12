import { useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, setDoc, where } from 'firebase/firestore'
import { getFirebase } from '../lib/firebase'
import { useUserData } from '../services/userData'
import { aiSystemContext } from '../services/aiSystemContext'

export default function AIBackground() {
  const { auth, db } = getFirebase()
  const { username } = useUserData()

  // Optional: ensure authenticated. Disabled to avoid 400 sign-up errors in environments where anonymous auth is not enabled.
  useEffect(() => {
    const stop = onAuthStateChanged(auth, () => {})
    return () => stop()
  }, [auth])

  // Keep AI chat document alive and subscribe to updates silently
  useEffect(() => {
    if (!auth.currentUser || auth.currentUser.isAnonymous || !username) return
    const uid = auth.currentUser.uid
    const chatId = `ai_${username}`
    const ref = doc(db, 'ai_chat', chatId)

    let unsub: undefined | (() => void)
    ;(async () => {
      try {
        const snap = await getDoc(ref)
        if (!snap.exists()) {
          await setDoc(ref, {
            messages: [],
            userId: uid,
            aiUsername: username,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }, { merge: true })
        } else {
          // Ensure existing document has userId and aiUsername fields
          const data = snap.data()
          if (!data.userId || !data.aiUsername) {
            await setDoc(ref, {
              userId: uid,
              aiUsername: username,
              updatedAt: new Date().toISOString(),
            }, { merge: true })
          }
        }
      } catch {}

      // Cleanup any other docs that belong to this uid
      try {
        const q = query(collection(db, 'ai_chat'), where('userId', '==', uid))
        const res = await getDocs(q)
        const deletions: Promise<void>[] = []
        res.forEach((d) => {
          if (d.id !== chatId) deletions.push(deleteDoc(doc(db, 'ai_chat', d.id)))
        })
        await Promise.allSettled(deletions)
      } catch {}

      // Subscribe silently to keep connection warm
      try {
        unsub = onSnapshot(
          ref,
          () => {},
          () => { /* swallow permission errors to avoid console noise */ }
        )
      } catch {}
    })()

    return () => { if (unsub) unsub() }
  }, [auth.currentUser, username, db])

  // Subscribe to system-wide collections (read-only, non-user data)
  useEffect(() => {
    if (!auth.currentUser || auth.currentUser.isAnonymous) return
    const unsubs: Array<() => void> = []

    const sub = (col: string, key: keyof ReturnType<typeof aiSystemContext.get>) => {
      try {
        const u = onSnapshot(
          collection(db, col),
          (snap) => {
            const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
            aiSystemContext.set(key as any, arr as any)
          },
          () => { /* swallow permission errors to avoid console noise */ }
        )
        unsubs.push(u)
      } catch {}
    }

    // Collections allowed for read by rules
    sub('meditations', 'meditations' as any)
    sub('exercises', 'exercises' as any)
    sub('workouts', 'workouts' as any)
    sub('challenges', 'challenges' as any)
    sub('guides', 'guides' as any)
    sub('media_library', 'mediaLibrary' as any)
    sub('nutrition_plans', 'nutritionPlans' as any)
    sub('achievements', 'achievements' as any)
    sub('ai_quick_actions', 'aiQuickActions' as any)

    return () => { unsubs.forEach((u) => u()) }
  }, [auth.currentUser, db])

  return null
}


