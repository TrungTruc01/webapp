/**
 * Script to create admin user in separate 'admins' collection
 * Usage: node create-admin-separate.js <username> <email> <fullName>
 * Example: node create-admin-separate.js admin admin@tzone.app "Administrator"
 */

const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin
const serviceAccount = require(path.join(__dirname, 'firebase-admin.json'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function createAdminUser(username, email, fullName) {
  if (!username || !email) {
    console.error('❌ Vui lòng cung cấp username và email');
    console.log('Usage: node create-admin-separate.js <username> <email> <fullName>');
    console.log('Example: node create-admin-separate.js admin admin@tzone.app "Administrator"');
    process.exit(1);
  }

  try {
    // Create in 'admin' collection instead of 'users'
    const adminRef = db.collection('admin').doc(username);
    const doc = await adminRef.get();

    if (doc.exists) {
      console.log(`⚠️  Admin ${username} đã tồn tại.`);
      console.log(`Email: ${doc.data()?.email || 'N/A'}`);
      console.log(`Full Name: ${doc.data()?.fullName || 'N/A'}`);
    } else {
      // Create new admin document
      await adminRef.set({
        username: username,
        fullName: fullName || 'Administrator',
        email: email,
        phone: null,
        gender: 'other',
        acceptedTerms: true,
        role: 'admin', // Always admin
        preferences: {},
        progress: {
          stepsToday: 0,
          weeklyKm: 0,
          caloriesMonth: 0
        },
        goals: {
          weeklyRunKm: 0,
          weeklyMeditationDays: 0,
          monthlyCalories: 0
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
      
      console.log(`✅ Đã tạo admin thành công trong collection 'admin'!`);
      console.log(`Username: ${username}`);
      console.log(`Email: ${email}`);
      console.log(`Full Name: ${fullName || 'Administrator'}`);
      console.log(`Collection: admin/${username}`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi:', error.message);
    process.exit(1);
  }
}

// Get arguments from command line
const username = process.argv[2];
const email = process.argv[3];
const fullName = process.argv[4];

createAdminUser(username, email, fullName);

