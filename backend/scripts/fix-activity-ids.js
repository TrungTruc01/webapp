/**
 * Fix Activity Log IDs - Convert random IDs to readable format
 * Format: userId_activityType_timestamp
 * Example: demo-user-001_running_20251016_143025
 */

const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin
const serviceAccount = require(path.join(__dirname, '../firebase-admin.json'));

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: 'https://tzone-0273-default-rtdb.firebaseio.com'
  });
}

const db = admin.firestore();

async function fixActivityIds() {
  console.log('🔄 Starting Activity IDs migration...\n');

  try {
    // Get all activity logs
    const snapshot = await db.collection('activity_logs').get();
    
    if (snapshot.empty) {
      console.log('❌ No activity logs found.');
      return;
    }

    console.log(`📊 Found ${snapshot.size} activity logs to migrate\n`);

    let successCount = 0;
    let errorCount = 0;

    // Process each document
    for (const doc of snapshot.docs) {
      try {
        const data = doc.data();
        const oldId = doc.id;
        
        // Create new readable ID
        const userId = data.userId || 'unknown';
        const activityType = data.type || 'activity';
        const date = data.date?.toDate() || new Date();
        
        // Format: userId_type_YYYYMMDD_HHMMSS
        const timestamp = date.toISOString()
          .replace(/[-:]/g, '')
          .replace('T', '_')
          .substring(0, 15); // YYYYMMDD_HHMMSS
        
        const shortUserId = userId.split('-').pop() || userId.substring(0, 8);
        const newId = `${shortUserId}_${activityType}_${timestamp}`;
        
        // Check if new ID already exists
        const existingDoc = await db.collection('activity_logs').doc(newId).get();
        if (existingDoc.exists) {
          console.log(`⚠️  ID already exists, adding suffix: ${newId}`);
          const suffix = Math.random().toString(36).substring(2, 6);
          newId = `${newId}_${suffix}`;
        }

        // Create new document with readable ID
        await db.collection('activity_logs').doc(newId).set(data);
        
        // Delete old document
        await db.collection('activity_logs').doc(oldId).delete();
        
        console.log(`✅ Migrated: ${oldId} → ${newId}`);
        successCount++;
        
      } catch (error) {
        console.error(`❌ Error migrating ${doc.id}:`, error.message);
        errorCount++;
      }
    }

    console.log('\n📊 Migration Summary:');
    console.log(`   ✅ Success: ${successCount}`);
    console.log(`   ❌ Errors: ${errorCount}`);
    console.log(`   📝 Total: ${snapshot.size}`);
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration
fixActivityIds()
  .then(() => {
    console.log('\n🎉 Activity IDs migration completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Migration failed:', error);
    process.exit(1);
  });

