/**
 * Test Firebase & MySQL Connections
 * Chạy: node backend/scripts/test-connections.js
 */

const admin = require('firebase-admin');
const mysql = require('mysql2/promise');
require('dotenv').config();

console.log('🔍 Testing connections...\n');

// ==================== TEST FIREBASE ====================

async function testFirebase() {
  console.log('1️⃣  Testing Firebase...');
  
  try {
    // Check if serviceAccountKey exists
    const fs = require('fs');
    const keyPath = './serviceAccountKey.json';
    
    if (!fs.existsSync(keyPath)) {
      console.log('   ❌ serviceAccountKey.json not found!');
      console.log('   📥 Download from: https://console.firebase.google.com/');
      return false;
    }
    
    // Initialize Firebase Admin
    const serviceAccount = require('../serviceAccountKey.json');
    
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id
      });
    }
    
    const db = admin.firestore();
    
    // Test read
    const testDoc = await db.collection('exercises').limit(1).get();
    console.log('   ✅ Firebase connected!');
    console.log(`   📊 Project ID: ${serviceAccount.project_id}`);
    console.log(`   📝 Collections accessible: YES`);
    
    // Count documents
    const collections = ['exercises', 'challenges', 'achievements', 'guides'];
    for (const col of collections) {
      const snapshot = await db.collection(col).get();
      console.log(`   📦 ${col}: ${snapshot.size} documents`);
    }
    
    return true;
  } catch (error) {
    console.log('   ❌ Firebase connection failed!');
    console.log('   Error:', error.message);
    return false;
  }
}

// ==================== TEST MYSQL ====================

async function testMySQL() {
  console.log('\n2️⃣  Testing MySQL...');
  
  try {
    // Check .env
    if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_NAME) {
      console.log('   ❌ Missing MySQL config in .env file!');
      console.log('   📝 Required: DB_HOST, DB_USER, DB_PASSWORD, DB_NAME');
      return false;
    }
    
    // Create connection
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'tzone_db'
    });
    
    console.log('   ✅ MySQL connected!');
    console.log(`   📊 Host: ${process.env.DB_HOST}`);
    console.log(`   📊 Database: ${process.env.DB_NAME}`);
    
    // Test query
    const [rows] = await connection.query('SELECT VERSION() as version');
    console.log(`   📦 MySQL Version: ${rows[0].version}`);
    
    // Count tables
    const [tables] = await connection.query(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = ?
    `, [process.env.DB_NAME]);
    console.log(`   📦 Tables: ${tables[0].count}`);
    
    // Check key tables
    const keyTables = ['users', 'user_profiles', 'workout_logs', 'leaderboard'];
    for (const table of keyTables) {
      try {
        const [result] = await connection.query(`SELECT COUNT(*) as count FROM ${table}`);
        console.log(`   📦 ${table}: ${result[0].count} rows`);
      } catch (e) {
        console.log(`   ⚠️  ${table}: table not found`);
      }
    }
    
    await connection.end();
    return true;
  } catch (error) {
    console.log('   ❌ MySQL connection failed!');
    console.log('   Error:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('   💡 Make sure MySQL server is running');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('   💡 Database not found. Run: mysql -u root -p < backend/database/schema.sql');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('   💡 Check your DB_USER and DB_PASSWORD in .env');
    }
    
    return false;
  }
}

// ==================== MAIN ====================

async function main() {
  const firebaseOk = await testFirebase();
  const mysqlOk = await testMySQL();
  
  console.log('\n' + '='.repeat(50));
  console.log('📊 Summary:');
  console.log(`   Firebase: ${firebaseOk ? '✅ OK' : '❌ FAILED'}`);
  console.log(`   MySQL:    ${mysqlOk ? '✅ OK' : '❌ FAILED'}`);
  console.log('='.repeat(50));
  
  if (firebaseOk && mysqlOk) {
    console.log('\n🎉 All connections working! You\'re ready to go!');
    console.log('\nNext steps:');
    console.log('   1. Run seed script: node backend/scripts/seed-firebase-data.js seed');
    console.log('   2. Create admin user: node backend/create-admin-separate.js');
    console.log('   3. Start frontend: cd t-zone && npm run dev');
    process.exit(0);
  } else {
    console.log('\n⚠️  Some connections failed. Please fix the issues above.');
    console.log('\n📚 Documentation:');
    console.log('   - QUICK_START.md');
    console.log('   - FIREBASE_MYSQL_INTEGRATION.md');
    process.exit(1);
  }
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

