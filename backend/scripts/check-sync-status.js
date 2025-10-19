#!/usr/bin/env node

/**
 * Script để kiểm tra trạng thái đồng bộ dữ liệu
 * Chạy: node scripts/check-sync-status.js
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

class SyncStatusChecker {
  constructor() {
    this.stats = {
      totalUsers: 0,
      mysqlUsers: 0,
      firestoreUsers: 0,
      fullySynced: 0,
      missingInMySQL: 0,
      missingInFirestore: 0,
      orphanedMySQL: 0,
      orphanedFirestore: 0
    };
  }

  async checkSyncStatus() {
    console.log('🔍 Kiểm tra trạng thái đồng bộ dữ liệu...\n');

    try {
      // Lấy users từ Firebase Auth
      const listUsersResult = await admin.auth().listUsers();
      const firebaseUsers = listUsersResult.users;
      this.stats.totalUsers = firebaseUsers.length;

      console.log(`📊 Firebase Auth: ${firebaseUsers.length} users`);

      // Lấy users từ MySQL
      const [mysqlUsers] = await pool.execute('SELECT id, username, email FROM users');
      this.stats.mysqlUsers = mysqlUsers.length;
      console.log(`📊 MySQL: ${mysqlUsers.length} users`);

      // Lấy users từ Firestore
      const db = admin.firestore();
      const firestoreSnapshot = await db.collection('users').get();
      this.stats.firestoreUsers = firestoreSnapshot.size;
      console.log(`📊 Firestore: ${firestoreSnapshot.size} users\n`);

      // Kiểm tra từng user
      for (const user of firebaseUsers) {
        await this.checkUserStatus(user, mysqlUsers, firestoreSnapshot);
      }

      // Kiểm tra orphaned records
      await this.checkOrphanedRecords(firebaseUsers, mysqlUsers, firestoreSnapshot);

      this.printDetailedReport();
    } catch (error) {
      console.error('❌ Lỗi kiểm tra:', error);
    } finally {
      await pool.end();
    }
  }

  async checkUserStatus(firebaseUser, mysqlUsers, firestoreSnapshot) {
    const uid = firebaseUser.uid;
    const email = firebaseUser.email;

    try {
      // Kiểm tra trong MySQL
      const inMySQL = mysqlUsers.some(u => u.id === uid || u.email === email);
      
      // Kiểm tra trong Firestore
      const inFirestore = firestoreSnapshot.docs.some(doc => doc.id === uid);

      if (inMySQL && inFirestore) {
        this.stats.fullySynced++;
      } else {
        if (!inMySQL) {
          this.stats.missingInMySQL++;
          console.log(`❌ ${email} - Thiếu trong MySQL`);
        }
        if (!inFirestore) {
          this.stats.missingInFirestore++;
          console.log(`❌ ${email} - Thiếu trong Firestore`);
        }
      }
    } catch (error) {
      console.error(`❌ Lỗi kiểm tra ${email}:`, error.message);
    }
  }

  async checkOrphanedRecords(firebaseUsers, mysqlUsers, firestoreSnapshot) {
    const firebaseUids = new Set(firebaseUsers.map(u => u.uid));
    const firebaseEmails = new Set(firebaseUsers.map(u => u.email));

    // Kiểm tra orphaned MySQL records
    for (const mysqlUser of mysqlUsers) {
      const isOrphaned = !firebaseUids.has(mysqlUser.id) && !firebaseEmails.has(mysqlUser.email);
      if (isOrphaned) {
        this.stats.orphanedMySQL++;
        console.log(`⚠️ Orphaned MySQL: ${mysqlUser.email} (ID: ${mysqlUser.id})`);
      }
    }

    // Kiểm tra orphaned Firestore records
    for (const doc of firestoreSnapshot.docs) {
      const isOrphaned = !firebaseUids.has(doc.id);
      if (isOrphaned) {
        this.stats.orphanedFirestore++;
        console.log(`⚠️ Orphaned Firestore: ${doc.id}`);
      }
    }
  }

  printDetailedReport() {
    console.log('\n📊 BÁO CÁO CHI TIẾT:');
    console.log('═'.repeat(50));
    
    console.log('\n📈 TỔNG QUAN:');
    console.log(`Firebase Auth: ${this.stats.totalUsers} users`);
    console.log(`MySQL: ${this.stats.mysqlUsers} users`);
    console.log(`Firestore: ${this.stats.firestoreUsers} users`);

    console.log('\n✅ ĐỒNG BỘ:');
    console.log(`Hoàn tất: ${this.stats.fullySynced} users`);
    const syncRate = ((this.stats.fullySynced / this.stats.totalUsers) * 100).toFixed(1);
    console.log(`Tỷ lệ đồng bộ: ${syncRate}%`);

    console.log('\n❌ THIẾU DỮ LIỆU:');
    console.log(`Thiếu trong MySQL: ${this.stats.missingInMySQL} users`);
    console.log(`Thiếu trong Firestore: ${this.stats.missingInFirestore} users`);

    console.log('\n⚠️ DỮ LIỆU THỪA:');
    console.log(`Orphaned MySQL: ${this.stats.orphanedMySQL} records`);
    console.log(`Orphaned Firestore: ${this.stats.orphanedFirestore} records`);

    console.log('\n🎯 KHUYẾN NGHỊ:');
    if (this.stats.missingInMySQL > 0 || this.stats.missingInFirestore > 0) {
      console.log('• Chạy script sync-missing-data.js để sửa dữ liệu thiếu');
    }
    if (this.stats.orphanedMySQL > 0 || this.stats.orphanedFirestore > 0) {
      console.log('• Kiểm tra và dọn dẹp dữ liệu thừa');
    }
    if (this.stats.fullySynced === this.stats.totalUsers) {
      console.log('• ✅ Tất cả dữ liệu đã được đồng bộ hoàn tất!');
    }

    console.log('\n' + '═'.repeat(50));
  }
}

// Chạy script
async function main() {
  console.log('🚀 Bắt đầu kiểm tra trạng thái đồng bộ...\n');
  
  const checker = new SyncStatusChecker();
  await checker.checkSyncStatus();
  
  console.log('\n✅ Hoàn tất kiểm tra!');
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Lỗi chạy script:', error);
  process.exit(1);
});
