const mysql = require('mysql2/promise');
const admin = require('firebase-admin');
const fs = require('fs');
require('dotenv').config();

// Initialize Firebase Admin
let adminApp;
try {
  // Try to get existing app first
  adminApp = admin.app();
} catch (error) {
  // Initialize new app
  let serviceAccount;
  
  // Try different credential sources
  const gacPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (gacPath && fs.existsSync(gacPath)) {
    const raw = fs.readFileSync(gacPath, 'utf8');
    const json = JSON.parse(raw);
    serviceAccount = {
      projectId: json.project_id,
      clientEmail: json.client_email,
      privateKey: json.private_key,
    };
  } else {
    // Try local file
    const localPath = process.cwd() + '/firebase-admin.json';
    if (fs.existsSync(localPath)) {
      const raw = fs.readFileSync(localPath, 'utf8');
      const json = JSON.parse(raw);
      serviceAccount = {
        projectId: json.project_id,
        clientEmail: json.client_email,
        privateKey: json.private_key,
      };
    }
  }

  if (serviceAccount) {
    adminApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  } else {
    throw new Error('Firebase credentials not found');
  }
}

const db = adminApp.firestore();

async function syncToFirebase() {
  let mysqlConnection;
  
  try {
    // Connect to MySQL
    mysqlConnection = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'tzone_app'
    });

    console.log('Connected to MySQL database');

    // Get all meditations from MySQL
    const [rows] = await mysqlConnection.execute(`
      SELECT 
        id, name, description, duration, level, type, status, 
        audio_url as audioUrl, image_url as imageUrl, created_at as createdAt
      FROM meditations 
      ORDER BY id
    `);

    console.log(`Found ${rows.length} meditations in MySQL`);

    if (rows.length === 0) {
      console.log('No meditations to sync');
      return;
    }

    // Sync to Firebase
    const batch = db.batch();
    
    for (const meditation of rows) {
      const firebaseData = {
        id: meditation.id,
        name: meditation.name,
        description: meditation.description,
        duration: meditation.duration,
        level: meditation.level,
        type: meditation.type,
        status: meditation.status,
        audioUrl: meditation.audioUrl || null,
        imageUrl: meditation.imageUrl || null,
        createdAt: meditation.createdAt,
        updatedAt: new Date().toISOString()
      };

      const docRef = db.collection('meditations').doc(meditation.id.toString());
      batch.set(docRef, firebaseData);
    }

    await batch.commit();
    console.log(`✅ Successfully synced ${rows.length} meditations to Firebase`);

    // Verify sync
    const snapshot = await db.collection('meditations').get();
    console.log(`✅ Firebase now has ${snapshot.size} meditations`);

  } catch (error) {
    console.error('❌ Error syncing to Firebase:', error);
    throw error;
  } finally {
    if (mysqlConnection) {
      await mysqlConnection.end();
      console.log('MySQL connection closed');
    }
  }
}

// Run the script
if (require.main === module) {
  syncToFirebase()
    .then(() => {
      console.log('Sync completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Sync failed:', error);
      process.exit(1);
    });
}

module.exports = { syncToFirebase };
