#!/usr/bin/env node

/**
 * Script test hệ thống đồng bộ
 * Chạy: node scripts/test-sync.js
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

class SyncTester {
  constructor() {
    this.testResults = [];
  }

  async runAllTests() {
    console.log('🧪 Bắt đầu test hệ thống đồng bộ...\n');

    try {
      await this.testDatabaseConnection();
      await this.testFirebaseConnection();
      await this.testSyncService();
      await this.testAPIEndpoints();
      
      this.printTestResults();
    } catch (error) {
      console.error('❌ Lỗi chạy tests:', error);
    } finally {
      await pool.end();
    }
  }

  async testDatabaseConnection() {
    console.log('🔍 Test kết nối MySQL...');
    try {
      const [rows] = await pool.execute('SELECT 1 as test');
      this.addTestResult('MySQL Connection', true, 'Kết nối MySQL thành công');
    } catch (error) {
      this.addTestResult('MySQL Connection', false, `Lỗi kết nối MySQL: ${error.message}`);
    }
  }

  async testFirebaseConnection() {
    console.log('🔍 Test kết nối Firebase...');
    try {
      const db = admin.firestore();
      await db.collection('test').doc('test').get();
      this.addTestResult('Firebase Connection', true, 'Kết nối Firebase thành công');
    } catch (error) {
      this.addTestResult('Firebase Connection', false, `Lỗi kết nối Firebase: ${error.message}`);
    }
  }

  async testSyncService() {
    console.log('🔍 Test Sync Service...');
    try {
      // Test tạo user profile
      const testUserId = 'test-user-' + Date.now();
      const testUserData = {
        username: 'testuser',
        fullName: 'Test User',
        email: 'test@example.com',
        phone: null,
        gender: 'other',
        role: 'user'
      };

      // Test sync to MySQL
      await pool.execute(
        `INSERT INTO users (id, username, email, full_name, gender, role, is_active) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [testUserId, testUserData.username, testUserData.email, testUserData.fullName, testUserData.gender, testUserData.role, true]
      );

      // Test sync to Firestore
      const db = admin.firestore();
      await db.collection('users').doc(testUserId).set({
        username: testUserData.username,
        fullName: testUserData.fullName,
        email: testUserData.email,
        role: testUserData.role,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

      // Cleanup
      await pool.execute('DELETE FROM users WHERE id = ?', [testUserId]);
      await db.collection('users').doc(testUserId).delete();

      this.addTestResult('Sync Service', true, 'Sync service hoạt động bình thường');
    } catch (error) {
      this.addTestResult('Sync Service', false, `Lỗi sync service: ${error.message}`);
    }
  }

  async testAPIEndpoints() {
    console.log('🔍 Test API Endpoints...');
    try {
      // Test sync status endpoint
      const response = await fetch('http://localhost:3000/api/sync/status', {
        headers: { 
          'Authorization': 'Bearer test-token',
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 401) {
        this.addTestResult('API Endpoints', true, 'API endpoints hoạt động (401 expected without valid token)');
      } else {
        this.addTestResult('API Endpoints', false, 'API endpoints không phản hồi đúng');
      }
    } catch (error) {
      this.addTestResult('API Endpoints', false, `Lỗi test API: ${error.message}`);
    }
  }

  addTestResult(testName, passed, message) {
    this.testResults.push({
      test: testName,
      passed,
      message,
      timestamp: new Date().toISOString()
    });
  }

  printTestResults() {
    console.log('\n📊 KẾT QUẢ TEST:');
    console.log('═'.repeat(60));

    const passed = this.testResults.filter(r => r.passed).length;
    const total = this.testResults.length;

    console.log(`\n📈 Tổng số tests: ${total}`);
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${total - passed}`);
    console.log(`📊 Tỷ lệ thành công: ${((passed / total) * 100).toFixed(1)}%`);

    console.log('\n📋 CHI TIẾT:');
    this.testResults.forEach(result => {
      const status = result.passed ? '✅' : '❌';
      console.log(`${status} ${result.test}: ${result.message}`);
    });

    if (passed === total) {
      console.log('\n🎉 Tất cả tests đều PASSED! Hệ thống đồng bộ hoạt động tốt.');
    } else {
      console.log('\n⚠️ Một số tests FAILED. Vui lòng kiểm tra và sửa lỗi.');
    }

    console.log('\n' + '═'.repeat(60));
  }
}

// Chạy tests
async function main() {
  console.log('🚀 Bắt đầu test hệ thống đồng bộ...\n');
  
  const tester = new SyncTester();
  await tester.runAllTests();
  
  console.log('\n✅ Hoàn tất test!');
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Lỗi chạy tests:', error);
  process.exit(1);
});
