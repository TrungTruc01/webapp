"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncService = exports.SyncService = void 0;
const admin = __importStar(require("firebase-admin"));
const db_1 = require("../config/db");
const utils_1 = require("../utils");
class SyncService {
    /**
     * Đồng bộ user từ Firebase Auth → MySQL
     * Tạo user profile mặc định nếu chưa tồn tại
     */
    async syncUserToMySQL(uid, userData) {
        const connection = await db_1.query;
        try {
            // Kiểm tra user đã tồn tại trong MySQL chưa
            const [existing] = await (0, db_1.query)('SELECT id FROM users WHERE id = ? OR email = ? LIMIT 1', [uid, userData.email]);
            if (existing.length > 0) {
                // Cập nhật thông tin user hiện có
                await (0, db_1.query)(`UPDATE users SET 
            username = COALESCE(?, username),
            full_name = COALESCE(?, full_name),
            email = ?,
            phone = COALESCE(?, phone),
            gender = COALESCE(?, gender),
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ? OR email = ?`, [
                    userData.username,
                    userData.fullName || userData.full_name,
                    userData.email,
                    userData.phone,
                    userData.gender || 'other',
                    uid,
                    userData.email
                ]);
                console.log(`✅ Updated existing user ${uid} in MySQL`);
            }
            else {
                // Tạo user mới trong MySQL
                const [result] = await (0, db_1.query)(`INSERT INTO users (id, username, email, full_name, phone, gender, role, is_active) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
                    uid,
                    userData.username,
                    userData.email,
                    userData.fullName || userData.full_name,
                    userData.phone || null,
                    userData.gender || 'other',
                    userData.role || 'user',
                    true
                ]);
                // Tạo user profile mặc định
                await (0, db_1.query)(`INSERT INTO user_profiles (user_id, fitness_level, total_points, total_workouts, total_distance, total_calories, streak_days, max_streak_days, notification_enabled) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
                    uid,
                    'beginner',
                    0, 0, 0, 0, 0, 0, true
                ]);
                console.log(`✅ Created new user ${uid} in MySQL with profile`);
            }
        }
        catch (error) {
            console.error('Error syncing user to MySQL:', error);
            throw error;
        }
    }
    /**
     * Đồng bộ user từ MySQL → Firebase Firestore
     * Tạo hoặc cập nhật document trong Firestore
     */
    async syncUserToFirestore(uid, userData) {
        try {
            const db = (0, utils_1.getAdminFirestore)();
            // Sử dụng username làm document ID thay vì UID để nhất quán
            const username = userData.username || uid;
            const userRef = db.collection('users').doc(username);
            // Lấy dữ liệu từ MySQL để đồng bộ
            const [mysqlUser] = await (0, db_1.query)('SELECT * FROM users WHERE id = ? LIMIT 1', [uid]);
            if (mysqlUser.length > 0) {
                const user = mysqlUser[0];
                const firestoreData = {
                    username: user.username,
                    fullName: user.full_name,
                    email: user.email,
                    phone: user.phone,
                    gender: user.gender,
                    role: user.role || 'user',
                    isActive: user.is_active || true,
                    // Profile data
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
                    mysqlUserId: user.id,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                };
                await userRef.set(firestoreData, { merge: true });
                console.log(`✅ Synced user ${uid} (${username}) to Firestore`);
            }
        }
        catch (error) {
            console.error('Error syncing user to Firestore:', error);
            throw error;
        }
    }
    /**
     * Đồng bộ workout từ Firebase → MySQL
     */
    async syncWorkoutToMySQL(userId, workoutData) {
        try {
            await (0, db_1.query)(`INSERT INTO workout_logs 
         (user_id, template_id, exercise_name, exercise_category, duration, calories, difficulty, heart_rate_avg, heart_rate_max, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
                userId,
                workoutData.templateId || null,
                workoutData.exerciseName,
                workoutData.exerciseCategory || 'Cardio',
                workoutData.duration,
                workoutData.calories,
                workoutData.difficulty || 'Cơ bản',
                workoutData.heartRateAvg || null,
                workoutData.heartRateMax || null,
                workoutData.notes || null
            ]);
            // Cập nhật user profile stats
            await (0, db_1.query)(`UPDATE user_profiles 
         SET total_workouts = total_workouts + 1,
             total_calories = total_calories + ?,
             total_points = total_points + ?
         WHERE user_id = ?`, [workoutData.calories, workoutData.calories, userId]);
            console.log(`✅ Synced workout for user ${userId}`);
        }
        catch (error) {
            console.error('Error syncing workout:', error);
            throw error;
        }
    }
    /**
     * Đồng bộ run activity từ Firebase → MySQL
     */
    async syncRunActivityToMySQL(userId, activityData) {
        try {
            await (0, db_1.query)(`INSERT INTO run_activities 
         (user_id, distance, duration, avg_speed, max_speed, calories, elevation_gain, route_data, weather, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
                userId,
                activityData.distance,
                activityData.duration,
                activityData.avgSpeed || null,
                activityData.maxSpeed || null,
                activityData.calories,
                activityData.elevationGain || 0,
                activityData.routeData ? JSON.stringify(activityData.routeData) : null,
                activityData.weather || null,
                activityData.notes || null
            ]);
            // Cập nhật user profile stats
            await (0, db_1.query)(`UPDATE user_profiles 
         SET total_distance = total_distance + ?,
             total_workouts = total_workouts + 1,
             total_calories = total_calories + ?,
             total_points = total_points + ?
         WHERE user_id = ?`, [activityData.distance, activityData.calories, activityData.calories, userId]);
            console.log(`✅ Synced run activity for user ${userId}`);
        }
        catch (error) {
            console.error('Error syncing run activity:', error);
            throw error;
        }
    }
    /**
     * Đồng bộ toàn bộ dữ liệu user (bidirectional)
     */
    async fullSyncUser(uid) {
        try {
            console.log(`🔄 Starting full sync for user ${uid}`);
            // 1. Lấy dữ liệu từ Firebase Auth
            const userRecord = await admin.auth().getUser(uid);
            console.log(`🔐 Firebase Auth user record:`, {
                uid: userRecord.uid,
                email: userRecord.email,
                displayName: userRecord.displayName
            });
            const userData = {
                uid: userRecord.uid,
                email: userRecord.email,
                fullName: userRecord.displayName,
                phone: userRecord.phoneNumber,
                username: userRecord.email?.split('@')[0] || 'user', // Đảm bảo có username
                gender: 'other',
                role: 'user'
            };
            console.log(`📝 Prepared user data:`, userData);
            // 2. Đồng bộ từ Firebase → MySQL
            console.log(`🔄 Syncing to MySQL...`);
            await this.syncUserToMySQL(uid, userData);
            console.log(`✅ MySQL sync completed`);
            // 3. Đồng bộ từ MySQL → Firestore
            console.log(`🔄 Syncing to Firestore...`);
            await this.syncUserToFirestore(uid, userData);
            console.log(`✅ Firestore sync completed`);
            console.log(`✅ Full sync completed for user ${uid}`);
            return { success: true };
        }
        catch (error) {
            console.error('❌ Error in full sync:', error);
            throw error;
        }
    }
    /**
     * Kiểm tra và sửa dữ liệu user bị thiếu
     */
    async fixMissingUserData(uid) {
        try {
            // Kiểm tra user có trong MySQL không
            const [mysqlUser] = await (0, db_1.query)('SELECT * FROM users WHERE id = ? LIMIT 1', [uid]);
            // Kiểm tra user có trong Firestore không
            const db = (0, utils_1.getAdminFirestore)();
            // Tìm user trong Firestore bằng UID hoặc username
            let firestoreUser;
            if (mysqlUser.length > 0) {
                // Nếu có trong MySQL, tìm bằng username
                firestoreUser = await db.collection('users').doc(mysqlUser[0].username).get();
            }
            else {
                // Nếu không có trong MySQL, tìm bằng UID
                firestoreUser = await db.collection('users').doc(uid).get();
            }
            if (mysqlUser.length === 0) {
                console.log(`⚠️ User ${uid} missing in MySQL, creating...`);
                // Tạo user trong MySQL từ Firebase Auth
                const userRecord = await admin.auth().getUser(uid);
                await this.syncUserToMySQL(uid, {
                    email: userRecord.email,
                    fullName: userRecord.displayName,
                    phone: userRecord.phoneNumber,
                    username: userRecord.email?.split('@')[0] || 'user',
                    gender: 'other',
                    role: 'user'
                });
            }
            if (!firestoreUser.exists) {
                console.log(`⚠️ User ${uid} missing in Firestore, creating...`);
                // Tạo user trong Firestore từ MySQL
                const userRecord = await admin.auth().getUser(uid);
                await this.syncUserToFirestore(uid, {
                    username: userRecord.email?.split('@')[0] || 'user',
                    email: userRecord.email,
                    fullName: userRecord.displayName,
                    phone: userRecord.phoneNumber,
                    gender: 'other',
                    role: 'user'
                });
            }
            console.log(`✅ Fixed missing data for user ${uid}`);
            return { success: true };
        }
        catch (error) {
            console.error('Error fixing missing user data:', error);
            throw error;
        }
    }
    /**
     * Đồng bộ tất cả users bị thiếu dữ liệu
     */
    async syncAllMissingUsers() {
        try {
            // Lấy tất cả users từ Firebase Auth
            const listUsersResult = await admin.auth().listUsers();
            const firebaseUsers = listUsersResult.users;
            let syncedCount = 0;
            let errorCount = 0;
            for (const user of firebaseUsers) {
                try {
                    await this.fixMissingUserData(user.uid);
                    syncedCount++;
                }
                catch (error) {
                    console.error(`Error syncing user ${user.uid}:`, error);
                    errorCount++;
                }
            }
            console.log(`✅ Sync completed: ${syncedCount} users synced, ${errorCount} errors`);
            return { syncedCount, errorCount };
        }
        catch (error) {
            console.error('Error in sync all missing users:', error);
            throw error;
        }
    }
}
exports.SyncService = SyncService;
exports.syncService = new SyncService();
