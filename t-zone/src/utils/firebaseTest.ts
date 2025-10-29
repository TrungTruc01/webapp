// Test Firebase connection
import { getFirebase } from '../lib/firebase'

export const testFirebaseConnection = async () => {
  try {
    getFirebase()
    console.log('✅ Firebase connection successful')
    return true
  } catch (error) {
    console.error('❌ Firebase connection failed:', error)
    return false
  }
}

// Test simple Firestore query
export const testSimpleQuery = async () => {
  try {
    const { db } = getFirebase()
    const { collection, getDocs } = await import('firebase/firestore')
    
    const snapshot = await getDocs(collection(db, 'challenges'))
    console.log('✅ Simple query successful, found', snapshot.docs.length, 'documents')
    return true
  } catch (error) {
    console.error('❌ Simple query failed:', error)
    return false
  }
}
