/**
 * Script to set admin role for a user in Firestore
 * Usage: node set-admin-role.js <username>
 * Example: node set-admin-role.js john_doe
 */

const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin
const serviceAccount = require(path.join(__dirname, 'firebase-admin.json'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function setAdminRole(username) {
  if (!username) {
    console.error('❌ Vui lòng cung cấp username');
    console.log('Usage: node set-admin-role.js <username>');
    process.exit(1);
  }

  try {
    const userRef = db.collection('users').doc(username);
    const doc = await userRef.get();

    if (!doc.exists) {
      console.error(`❌ Không tìm thấy user với username: ${username}`);
      process.exit(1);
    }

    await userRef.update({
      role: 'admin'
    });

    console.log(`✅ Đã set admin role cho user: ${username}`);
    console.log(`Email: ${doc.data()?.email || 'N/A'}`);
    console.log(`Full Name: ${doc.data()?.fullName || 'N/A'}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi:', error.message);
    process.exit(1);
  }
}

// Get username from command line argument
const username = process.argv[2];
setAdminRole(username);

