/**
 * Fix User Plans IDs - Convert random IDs to readable format
 * Format: userId_category_startDate
 * Example: 001_running_20250101 or 001_meditation_20250115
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

async function fixPlanIds() {
  console.log('🔄 Starting User Plans IDs migration...\n');

  try {
    // Get all user plans
    const snapshot = await db.collection('user_plans').get();
    
    if (snapshot.empty) {
      console.log('❌ No user plans found.');
      return;
    }

    console.log(`📊 Found ${snapshot.size} user plans to migrate\n`);

    let successCount = 0;
    let errorCount = 0;

    // Process each document
    for (const doc of snapshot.docs) {
      try {
        const data = doc.data();
        const oldId = doc.id;
        
        // Create new readable ID
        const userId = data.userId || 'unknown';
        const category = data.category || 'general';
        const startDate = data.startDate?.toDate?.() || new Date(data.startDate) || new Date();
        
        // Format: userId_category_YYYYMMDD
        const dateStr = startDate.toISOString().substring(0, 10).replace(/-/g, ''); // YYYYMMDD
        
        const shortUserId = userId.split('-').pop() || userId.substring(0, 8);
        let newId = `${shortUserId}_${category}_${dateStr}`;
        
        // Check if new ID already exists, add counter if needed
        let counter = 1;
        let finalId = newId;
        while (true) {
          const existingDoc = await db.collection('user_plans').doc(finalId).get();
          if (!existingDoc.exists) break;
          
          console.log(`⚠️  ID already exists: ${finalId}, trying with counter...`);
          finalId = `${newId}_${counter}`;
          counter++;
        }

        // Create new document with readable ID
        await db.collection('user_plans').doc(finalId).set(data);
        
        // Delete old document
        await db.collection('user_plans').doc(oldId).delete();
        
        console.log(`✅ Migrated: ${oldId} → ${finalId}`);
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
fixPlanIds()
  .then(() => {
    console.log('\n🎉 User Plans IDs migration completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Migration failed:', error);
    process.exit(1);
  });

