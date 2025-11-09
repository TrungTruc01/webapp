import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore, initializeFirestore, memoryLocalCache, setLogLevel } from 'firebase/firestore'
import { getAnalytics, type Analytics, isSupported } from 'firebase/analytics'
import { getMessaging, type Messaging, type MessagePayload } from 'firebase/messaging'

let app: FirebaseApp
let auth: Auth
let db: Firestore
let analytics: Analytics | undefined
let messaging: Messaging | undefined

export function getFirebase() {
  if (!app) {
    // Firebase config for project tzone-0273
    const config = {
      apiKey: 'AIzaSyBy4Cq0dytQ9Q6KCk3PwHqDtp5Y7QlHy3k',
      authDomain: 'tzone-0273.firebaseapp.com',
      projectId: 'tzone-0273',
      storageBucket: 'tzone-0273.firebasestorage.app',
      messagingSenderId: '678967777919',
      appId: '1:678967777919:web:b75c037ec03e0a5928fd4a',
      measurementId: 'G-4P4LVRWZY6',
    }

    // Avoid re-init during HMR
    app = getApps().length ? getApps()[0]! : initializeApp(config)
    auth = getAuth(app)
    // Set auth language for SMS/Email flows
    auth.languageCode = 'vi'
    // Optional test mode (ONLY if explicitly enabled)
    const testPhoneFlag = (typeof window !== 'undefined' && (window as any).import?.meta?.env?.VITE_FIREBASE_TEST_PHONE || '').toString().toLowerCase()
    if (testPhoneFlag === 'true') {
      try { (auth as any).settings.appVerificationDisabledForTesting = true } catch {}
    }
    // Use in-memory cache in dev to avoid IndexedDB/watch internal assertions
    try {
      db = initializeFirestore(app, {
        localCache: memoryLocalCache(),
        // Use long polling in dev/proxy environments to avoid WebChannel issues
        experimentalForceLongPolling: true,
        // Also allow auto-detection in case the environment supports a better transport
        experimentalAutoDetectLongPolling: true,
      }) as unknown as Firestore
    } catch {
      db = getFirestore(app)
    }
    // Reduce noisy SDK logs (e.g., WRITE channel TYPE=terminate 400) in dev
    // Set to 'silent' to completely suppress harmless connection termination errors
    try { 
      setLogLevel('silent') 
      // Note: 400 errors on Write/channel?TYPE=terminate are harmless Firestore SDK internal errors
      // They occur when connections are closed and don't affect functionality
    } catch {}
    // Analytics only works on web with supported environment (https, not SSR)
    void isSupported().then((ok) => {
      if (ok) analytics = getAnalytics(app)
    })
    // Initialize Messaging only in browser environment
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        messaging = getMessaging(app)
      } catch (err) {
        console.warn('[Firebase] Messaging initialization failed:', err)
      }
    }
  }

  return { app, auth, db, analytics, messaging }
}

// Export for convenience
export { auth, db, app, messaging }
export type { FirebaseApp }
export type { Messaging, MessagePayload }
