/**
 * Fix All Collection IDs - Convert all random IDs to readable format
 * Collections: activity_logs, user_plans, achievements (future)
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

// Helper function to get short user ID
function getShortUserId(userId) {
  return userId.split('-').pop() || userId.substring(0, 8);
}

// Fix Activity Logs
async function fixActivityLogs() {
  console.log('📝 Fixing Activity Logs...');
  const snapshot = await db.collection('activity_logs').get();
  
  let count = 0;
  for (const doc of snapshot.docs) {
    const data = doc.data();
    const oldId = doc.id;
    
    // Skip if already in new format
    if (oldId.includes('_')) {
      console.log(`⏭️  Skipping ${oldId} (already migrated)`);
      continue;
    }
    
    const userId = getShortUserId(data.userId || 'unknown');
    const type = data.type || 'activity';
    const date = data.date?.toDate() || new Date();
    const timestamp = date.toISOString().replace(/[-:]/g, '').replace('T', '_').substring(0, 15);
    
    const newId = `${userId}_${type}_${timestamp}`;
    
    await db.collection('activity_logs').doc(newId).set(data);
    await db.collection('activity_logs').doc(oldId).delete();
    
    console.log(`  ✅ ${oldId} → ${newId}`);
    count++;
  }
  
  return count;
}

// Fix User Plans
async function fixUserPlans() {
  console.log('\n📋 Fixing User Plans...');
  const snapshot = await db.collection('user_plans').get();
  
  let count = 0;
  for (const doc of snapshot.docs) {
    const data = doc.data();
    const oldId = doc.id;
    
    // Skip if already in new format
    if (oldId.includes('_')) {
      console.log(`⏭️  Skipping ${oldId} (already migrated)`);
      continue;
    }
    
    const userId = getShortUserId(data.userId || 'unknown');
    const category = data.category || 'general';
    const startDate = data.startDate?.toDate?.() || new Date(data.startDate) || new Date();
    const dateStr = startDate.toISOString().substring(0, 10).replace(/-/g, '');
    
    let newId = `${userId}_${category}_${dateStr}`;
    
    // Handle duplicates
    let counter = 1;
    while ((await db.collection('user_plans').doc(newId).get()).exists) {
      newId = `${userId}_${category}_${dateStr}_${counter}`;
      counter++;
    }
    
    await db.collection('user_plans').doc(newId).set(data);
    await db.collection('user_plans').doc(oldId).delete();
    
    console.log(`  ✅ ${oldId} → ${newId}`);
    count++;
  }
  
  return count;
}

// Main function
async function fixAllIds() {
  console.log('🚀 Starting All IDs Migration...\n');
  console.log('=' .repeat(60));
  
  try {
    const activityCount = await fixActivityLogs();
    const planCount = await fixUserPlans();
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ All IDs Migration Completed!\n');
    console.log('📊 Summary:');
    console.log(`   🏃 Activity Logs: ${activityCount} migrated`);
    console.log(`   📋 User Plans: ${planCount} migrated`);
    console.log(`   📝 Total: ${activityCount + planCount} documents`);
    console.log('=' .repeat(60));
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run
fixAllIds();

