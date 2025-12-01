import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

type ServiceAccount = {
  project_id: string
  client_email: string
  private_key: string
}

function loadServiceAccount(): ServiceAccount | undefined {
  const providedPath = process.env.FIREBASE_SERVICE_ACCOUNT?.trim()
  const defaultPath = path.resolve(process.cwd(), 'serviceAccountKey.json')
  const targetPath = providedPath || defaultPath

  if (!fs.existsSync(targetPath)) {
    console.warn(
      `⚠️ No service account file found at ${targetPath}. ` +
        'Falling back to application default credentials.'
    )
    return undefined
  }

  const raw = fs.readFileSync(targetPath, 'utf8')
  return JSON.parse(raw)
}

const serviceAccount = loadServiceAccount()

initializeApp(
  serviceAccount
    ? { credential: cert(serviceAccount as any) }
    : { credential: applicationDefault() }
)

const db = getFirestore()

const dryRun = process.argv.includes('--dry-run')

async function buildUsernameMap(): Promise<Map<string, string>> {
  const snapshot = await db.collection('users').get()
  const map = new Map<string, string>()

  snapshot.forEach((docSnap) => {
    const data = docSnap.data() || {}
    const uid = String(data.uid || docSnap.id || '').trim()
    const username = String(data.username || docSnap.id || '').trim()
    if (uid && username) {
      map.set(uid, username)
    }
  })

  return map
}

async function migrateSurveyDocs() {
  const usernameMap = await buildUsernameMap()
  const surveySnap = await db.collection('survey_data').get()

  let migrated = 0
  let skipped = 0

  for (const docSnap of surveySnap.docs) {
    const currentId = docSnap.id
    if (currentId.startsWith('su_')) {
      skipped++
      continue
    }

    const data = docSnap.data() || {}
    const uid = String(data.userId || data.uid || currentId || '').trim()
    const explicitUsername = String(data.username || '').trim()
    const username = explicitUsername || (uid ? usernameMap.get(uid) : undefined)

    if (!uid || !username) {
      console.warn(
        `⚠️ Skipping survey_data/${currentId} - missing uid/username (uid: ${uid}, username: ${username})`
      )
      skipped++
      continue
    }

    const targetId = `su_${username}`
    if (targetId === currentId) {
      skipped++
      continue
    }

    console.log(`🔁 Migrating ${currentId} -> ${targetId}`)

    if (!dryRun) {
      const targetRef = db.collection('survey_data').doc(targetId)
      await targetRef.set(
        {
          ...data,
          userId: uid,
          username,
          migratedFrom: currentId,
          migratedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      )

      await docSnap.ref.delete()
    }

    migrated++
  }

  console.log(
    `✅ Migration finished. Migrated: ${migrated}, skipped (already correct or missing data): ${skipped}. ${
      dryRun ? '(dry-run only, no writes performed)' : ''
    }`
  )
}

migrateSurveyDocs()
  .then(() => {
    process.exit(0)
  })
  .catch((err) => {
    console.error('❌ Migration failed:', err)
    process.exit(1)
  })

