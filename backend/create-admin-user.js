/**
 * Script to create admin user document in Firestore
 * Usage: node create-admin-user.js <username> <email> <fullName>
 * Example: node create-admin-user.js admin admin@tzone.app "Administrator"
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
    console.log('Usage: node create-admin-user.js <username> <email> <fullName>');
    console.log('Example: node create-admin-user.js admin admin@tzone.app "Administrator"');
    process.exit(1);
  }

  try {
    const userRef = db.collection('users').doc(username);
    const doc = await userRef.get();

    if (doc.exists) {
      console.log(`⚠️  User ${username} đã tồn tại. Đang update role thành admin...`);
      await userRef.update({
        role: 'admin'
      });
      console.log(`✅ Đã update role thành admin cho user: ${username}`);
    } else {
      // Create new admin user document
      await userRef.set({
        username: username,
        fullName: fullName || 'Administrator',
        email: email,
        phone: null,
        gender: 'other',
        acceptedTerms: true,
        role: 'admin',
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
      
      console.log(`✅ Đã tạo admin user thành công!`);
      console.log(`Username: ${username}`);
      console.log(`Email: ${email}`);
      console.log(`Full Name: ${fullName || 'Administrator'}`);
      console.log(`Role: admin`);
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

