#!/usr/bin/env node

/**
 * Script để kiểm tra và sửa dữ liệu người dùng bị thiếu
 * Chạy: node scripts/sync-missing-data.js
 */

const admin = require('firebase-admin');
const mysql = require('mysql2/promise');
require('dotenv').config();

// Khởi tạo Firebase Admin
const serviceAccount = require('../firebase-admin.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// Kết nối MySQL
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tzone_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

class DataSyncChecker {
  constructor() {
    this.stats = {
      totalUsers: 0,
      missingInMySQL: 0,
      missingInFirestore: 0,
      fullySynced: 0,
      errors: 0
    };
  }

  async checkAllUsers() {
    console.log('🔍 Bắt đầu kiểm tra dữ liệu người dùng...\n');

    try {
      // Lấy tất cả users từ Firebase Auth
      const listUsersResult = await admin.auth().listUsers();
      const firebaseUsers = listUsersResult.users;
      this.stats.totalUsers = firebaseUsers.length;

      console.log(`📊 Tìm thấy ${firebaseUsers.length} người dùng trong Firebase Auth\n`);

      for (const user of firebaseUsers) {
        await this.checkUser(user);
      }

      this.printSummary();
    } catch (error) {
      console.error('❌ Lỗi kiểm tra:', error);
    } finally {
      await pool.end();
    }
  }

  async checkUser(firebaseUser) {
    const uid = firebaseUser.uid;
    const email = firebaseUser.email;
    
    try {
      // Kiểm tra trong MySQL
      const [mysqlUsers] = await pool.execute(
        'SELECT id, username, email FROM users WHERE id = ? OR email = ?',
        [uid, email]
      );

      // Kiểm tra trong Firestore
      const db = admin.firestore();
      const firestoreUser = await db.collection('users').doc(uid).get();

      const inMySQL = mysqlUsers.length > 0;
      const inFirestore = firestoreUser.exists;

      if (inMySQL && inFirestore) {
        this.stats.fullySynced++;
        console.log(`✅ ${email} - Đồng bộ hoàn tất`);
      } else {
        if (!inMySQL) {
          this.stats.missingInMySQL++;
          console.log(`❌ ${email} - Thiếu trong MySQL`);
        }
        if (!inFirestore) {
          this.stats.missingInFirestore++;
          console.log(`❌ ${email} - Thiếu trong Firestore`);
        }

        // Tự động sửa dữ liệu
        await this.fixUserData(firebaseUser, inMySQL, inFirestore);
      }
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ Lỗi kiểm tra ${email}:`, error.message);
    }
  }

  async fixUserData(firebaseUser, inMySQL, inFirestore) {
    const uid = firebaseUser.uid;
    const email = firebaseUser.email;
    const displayName = firebaseUser.displayName;

    try {
      // Sửa MySQL nếu thiếu
      if (!inMySQL) {
        console.log(`🔧 Đang sửa dữ liệu MySQL cho ${email}...`);
        
        const username = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '_');
        
        // Tạo user trong MySQL
        await pool.execute(
          `INSERT INTO users (id, username, email, full_name, gender, role, is_active) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [uid, username, email, displayName || username, 'other', 'user', true]
        );

        // Tạo user profile
        await pool.execute(
          `INSERT INTO user_profiles (user_id, fitness_level, total_points, total_workouts, total_distance, total_calories, streak_days, max_streak_days, notification_enabled) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [uid, 'beginner', 0, 0, 0, 0, 0, 0, true]
        );

        console.log(`✅ Đã tạo user ${email} trong MySQL`);
      }

      // Sửa Firestore nếu thiếu
      if (!inFirestore) {
        console.log(`🔧 Đang sửa dữ liệu Firestore cho ${email}...`);
        
        const db = admin.firestore();
        const userData = {
          username: email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '_'),
          fullName: displayName || email.split('@')[0],
          email: email,
          phone: null,
          gender: 'other',
          role: 'user',
          isActive: true,
          preferences: {
            fitnessLevel: 'beginner',
            preferredWorkoutTime: 'morning',
            notificationEnabled: true
          },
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
          stats: {
            totalPoints: 0,
            totalWorkouts: 0,
            totalDistance: 0,
            totalCalories: 0,
            streakDays: 0,
            maxStreakDays: 0
          },
          mysqlUserId: uid,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        };

        await db.collection('users').doc(uid).set(userData, { merge: true });
        console.log(`✅ Đã tạo user ${email} trong Firestore`);
      }
    } catch (error) {
      console.error(`❌ Lỗi sửa dữ liệu ${email}:`, error.message);
    }
  }

  printSummary() {
    console.log('\n📊 TỔNG KẾT:');
    console.log(`📈 Tổng số users: ${this.stats.totalUsers}`);
    console.log(`✅ Đồng bộ hoàn tất: ${this.stats.fullySynced}`);
    console.log(`❌ Thiếu trong MySQL: ${this.stats.missingInMySQL}`);
    console.log(`❌ Thiếu trong Firestore: ${this.stats.missingInFirestore}`);
    console.log(`⚠️ Lỗi: ${this.stats.errors}`);
    
    const syncRate = ((this.stats.fullySynced / this.stats.totalUsers) * 100).toFixed(1);
    console.log(`📊 Tỷ lệ đồng bộ: ${syncRate}%`);
  }
}

// Chạy script
async function main() {
  console.log('🚀 Bắt đầu kiểm tra và sửa dữ liệu người dùng...\n');
  
  const checker = new DataSyncChecker();
  await checker.checkAllUsers();
  
  console.log('\n✅ Hoàn tất kiểm tra dữ liệu!');
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Lỗi chạy script:', error);
  process.exit(1);
});
