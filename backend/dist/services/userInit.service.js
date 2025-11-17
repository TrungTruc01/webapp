"use strict";
/**
 * User Initialization Service
 * Khởi tạo dữ liệu mặc định cho user mới
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserInitService = void 0;
const db_1 = require("../config/db");
const utils_1 = require("../utils");
const firebase_admin_1 = __importDefault(require("firebase-admin"));
class UserInitService {
    /**
     * Khởi tạo toàn bộ dữ liệu mặc định cho user mới
     */
    static async initializeNewUser(userData) {
        try {
            console.log(`🚀 Initializing new user: ${userData.username}`);
            // 1. Khởi tạo thông tin cá nhân
            await this.initializePersonalInfo(userData);
            // 2. Khởi tạo cài đặt mặc định
            await this.initializeUserSettings(userData);
            // 3. Khởi tạo xếp hạng mặc định
            await this.initializeUserRanking(userData);
            // 4. Khởi tạo Firestore data
            await this.initializeFirestoreData(userData);
            console.log(`✅ User initialization completed: ${userData.username}`);
        }
        catch (error) {
            console.error('❌ User initialization failed:', error);
            throw error;
        }
    }
    /**
     * Khởi tạo thông tin cá nhân mặc định
     */
    static async initializePersonalInfo(userData) {
        const { userId } = userData;
        // Tạo bản ghi personal_info với dữ liệu mặc định
        await (0, db_1.query)(`INSERT INTO personal_info (user_id, occupation, activity_level, health_condition) 
       VALUES (?, ?, ?, ?)`, [userId, null, 'medium', null]);
        console.log(`📝 Personal info initialized for user ${userId}`);
    }
    /**
     * Khởi tạo cài đặt mặc định
     */
    static async initializeUserSettings(userData) {
        const { userId } = userData;
        // Tạo cài đặt mặc định
        await (0, db_1.query)(`INSERT INTO settings (user_id, dark_mode, notification_enabled, language) 
       VALUES (?, ?, ?, ?)`, [userId, true, true, 'vi']);
        console.log(`⚙️ Settings initialized for user ${userId}`);
    }
    /**
     * Khởi tạo xếp hạng mặc định
     */
    static async initializeUserRanking(userData) {
        const { userId } = userData;
        // Tạo bản ghi ranking với điểm số mặc định
        await (0, db_1.query)(`INSERT INTO rankings (user_id, total_points, total_workouts, total_distance) 
       VALUES (?, ?, ?, ?)`, [userId, 0, 0, 0]);
        console.log(`🏆 Ranking initialized for user ${userId}`);
    }
    /**
     * Khởi tạo dữ liệu Firestore với cấu trúc mặc định
     */
    static async initializeFirestoreData(userData) {
        try {
            const db = (0, utils_1.getAdminFirestore)();
            const { userId, username, fullName, email, phone, gender } = userData;
            // Generate user ID from username with "user_" prefix
            const baseUserId = (0, utils_1.createUserDocumentId)(username || email.split('@')[0]);
            const firestoreUserId = await (0, utils_1.ensureUniqueUserId)(db, 'users', baseUserId);
            // Tạo document user với dữ liệu mặc định
            await db.collection('users').doc(firestoreUserId).set({
                // Thông tin cơ bản
                username,
                fullName,
                email,
                phone: phone || null,
                gender,
                role: 'user',
                isNewUser: true,
                // Thông tin cá nhân mặc định
                personalInfo: {
                    occupation: null,
                    activityLevel: 'medium',
                    healthCondition: null,
                    birthday: null,
                    height: null,
                    weight: null,
                    avatarUrl: null,
                    goal: null
                },
                // Tiến độ mặc định
                progress: {
                    stepsToday: 0,
                    weeklyKm: 0,
                    caloriesMonth: 0,
                    totalWorkouts: 0,
                    totalDistance: 0,
                    totalCalories: 0
                },
                // Mục tiêu mặc định
                goals: {
                    weeklyRunKm: 0,
                    weeklyMeditationDays: 0,
                    monthlyCalories: 0,
                    personalGoals: []
                },
                // Thử thách mặc định
                challenges: {
                    activeChallenges: [],
                    completedChallenges: [],
                    totalChallenges: 0
                },
                // Báo cáo mặc định
                reports: {
                    totalCalories: 0,
                    totalDuration: 0,
                    totalDistance: 0,
                    lastReportDate: null
                },
                // Thành tích mặc định
                achievements: {
                    totalPoints: 0,
                    badges: [],
                    level: 1,
                    rank: 'Chưa xếp hạng'
                },
                // Cài đặt mặc định
                settings: {
                    darkMode: true,
                    notificationEnabled: true,
                    language: 'vi',
                    theme: 'default'
                },
                // Dữ liệu chạy bộ mặc định
                running: {
                    totalRuns: 0,
                    totalDistance: 0,
                    totalTime: 0,
                    bestPace: null,
                    lastRunDate: null
                },
                // Dữ liệu ăn uống mặc định
                nutrition: {
                    totalMeals: 0,
                    totalCalories: 0,
                    averageCaloriesPerDay: 0,
                    lastMealDate: null
                },
                // Dữ liệu thiền định mặc định
                meditation: {
                    totalSessions: 0,
                    totalMinutes: 0,
                    averageSessionLength: 0,
                    lastSessionDate: null
                },
                // Thông báo mặc định
                notifications: {
                    unreadCount: 0,
                    lastNotificationDate: null
                },
                // Metadata
                mysqlUserId: userId,
                createdAt: firebase_admin_1.default.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase_admin_1.default.firestore.FieldValue.serverTimestamp(),
                lastLoginAt: null,
                isActive: true
            }, { merge: true });
            console.log(`🔥 Firestore data initialized for user ${username}`);
        }
        catch (error) {
            console.warn('⚠️ Firestore initialization failed:', error);
            // Không throw error để không làm fail toàn bộ quá trình
        }
    }
    /**
     * Tạo thông báo chào mừng cho user mới
     */
    static async createWelcomeNotification(userData) {
        try {
            const { userId, fullName } = userData;
            await (0, db_1.query)(`INSERT INTO notifications (user_id, title, message, is_read) 
         VALUES (?, ?, ?, ?)`, [
                userId,
                'Chào mừng đến với T-Zone! 🎉',
                `Xin chào ${fullName}! Chúng tôi rất vui được chào đón bạn đến với cộng đồng T-Zone. Hãy bắt đầu hành trình sức khỏe của bạn ngay hôm nay!`,
                false
            ]);
            console.log(`📢 Welcome notification created for user ${userId}`);
        }
        catch (error) {
            console.warn('⚠️ Welcome notification creation failed:', error);
        }
    }
    /**
     * Đánh dấu user không còn là user mới
     */
    static async markUserAsEstablished(username) {
        try {
            const db = (0, utils_1.getAdminFirestore)();
            await db.collection('users').doc(username).update({
                isNewUser: false,
                updatedAt: firebase_admin_1.default.firestore.FieldValue.serverTimestamp()
            });
            console.log(`✅ User ${username} marked as established`);
        }
        catch (error) {
            console.warn('⚠️ Failed to mark user as established:', error);
        }
    }
    /**
     * Kiểm tra user có phải là user mới hay không
     */
    static async checkUserState(username) {
        try {
            const db = (0, utils_1.getAdminFirestore)();
            const userDoc = await db.collection('users').doc(username).get();
            if (!userDoc.exists) {
                return {
                    isNewUser: true,
                    hasActivity: false,
                    lastActivityDate: null,
                    userState: 'brand_new'
                };
            }
            const userData = userDoc.data();
            const isNewUser = userData?.isNewUser ?? true;
            // Kiểm tra hoạt động gần đây
            const hasRecentActivity = await this.checkRecentActivity(username);
            const lastActivityDate = await this.getLastActivityDate(username);
            let userState;
            if (isNewUser) {
                userState = 'brand_new';
            }
            else if (hasRecentActivity) {
                userState = 'active';
            }
            else {
                userState = 'inactive';
            }
            return {
                isNewUser,
                hasActivity: hasRecentActivity,
                lastActivityDate,
                userState
            };
        }
        catch (error) {
            console.error('Error checking user state:', error);
            return {
                isNewUser: true,
                hasActivity: false,
                lastActivityDate: null,
                userState: 'brand_new'
            };
        }
    }
    /**
     * Kiểm tra user có hoạt động gần đây không
     */
    static async checkRecentActivity(username) {
        try {
            const db = (0, utils_1.getAdminFirestore)();
            const userDoc = await db.collection('users').doc(username).get();
            if (!userDoc.exists)
                return false;
            const userData = userDoc.data();
            // Kiểm tra các hoạt động
            const hasRunningData = (userData?.running?.totalRuns || 0) > 0;
            const hasNutritionData = (userData?.nutrition?.totalMeals || 0) > 0;
            const hasMeditationData = (userData?.meditation?.totalSessions || 0) > 0;
            const hasWorkoutData = (userData?.progress?.totalWorkouts || 0) > 0;
            const hasActivity = hasRunningData || hasNutritionData || hasMeditationData || hasWorkoutData;
            console.log(`🔍 Activity check for ${username}:`, {
                hasRunningData,
                hasNutritionData,
                hasMeditationData,
                hasWorkoutData,
                hasActivity
            });
            return hasActivity;
        }
        catch (error) {
            console.error('Error checking recent activity:', error);
            return false;
        }
    }
    /**
     * Lấy ngày hoạt động cuối cùng
     */
    static async getLastActivityDate(username) {
        try {
            const db = (0, utils_1.getAdminFirestore)();
            const userDoc = await db.collection('users').doc(username).get();
            if (!userDoc.exists)
                return null;
            const userData = userDoc.data();
            const dates = [
                userData?.running?.lastRunDate,
                userData?.nutrition?.lastMealDate,
                userData?.meditation?.lastSessionDate,
                userData?.updatedAt
            ].filter(Boolean);
            if (dates.length === 0)
                return null;
            // Trả về ngày mới nhất
            return dates.sort().pop() || null;
        }
        catch (error) {
            console.error('Error getting last activity date:', error);
            return null;
        }
    }
    /**
     * Cập nhật trạng thái user khi có hoạt động mới
     */
    static async updateUserActivity(username, activityType) {
        try {
            const db = (0, utils_1.getAdminFirestore)();
            const now = firebase_admin_1.default.firestore.FieldValue.serverTimestamp();
            // Cập nhật dữ liệu hoạt động cụ thể
            const updateData = {
                updatedAt: now,
                isNewUser: false // Đánh dấu không còn là user mới khi có hoạt động
            };
            // Cập nhật dữ liệu theo loại hoạt động
            switch (activityType) {
                case 'running':
                    updateData['running.lastRunDate'] = now;
                    updateData['running.totalRuns'] = firebase_admin_1.default.firestore.FieldValue.increment(1);
                    break;
                case 'nutrition':
                    updateData['nutrition.lastMealDate'] = now;
                    updateData['nutrition.totalMeals'] = firebase_admin_1.default.firestore.FieldValue.increment(1);
                    break;
                case 'meditation':
                    updateData['meditation.lastSessionDate'] = now;
                    updateData['meditation.totalSessions'] = firebase_admin_1.default.firestore.FieldValue.increment(1);
                    break;
                case 'workout':
                    updateData['progress.totalWorkouts'] = firebase_admin_1.default.firestore.FieldValue.increment(1);
                    break;
                default:
                    updateData[`${activityType}.lastActivityDate`] = now;
            }
            await db.collection('users').doc(username).update(updateData);
            console.log(`📊 Updated activity for user ${username}: ${activityType}`);
        }
        catch (error) {
            console.warn('⚠️ Failed to update user activity:', error);
        }
    }
    /**
     * Lấy template dữ liệu mặc định
     */
    static getDefaultUserTemplate() {
        return {
            personalInfo: {
                occupation: null,
                activityLevel: 'medium',
                healthCondition: null,
                birthday: null,
                height: null,
                weight: null,
                avatarUrl: null,
                goal: null
            },
            progress: {
                stepsToday: 0,
                weeklyKm: 0,
                caloriesMonth: 0,
                totalWorkouts: 0,
                totalDistance: 0,
                totalCalories: 0
            },
            goals: {
                weeklyRunKm: 0,
                weeklyMeditationDays: 0,
                monthlyCalories: 0,
                personalGoals: []
            },
            challenges: {
                activeChallenges: [],
                completedChallenges: [],
                totalChallenges: 0
            },
            reports: {
                totalCalories: 0,
                totalDuration: 0,
                totalDistance: 0,
                lastReportDate: null
            },
            achievements: {
                totalPoints: 0,
                badges: [],
                level: 1,
                rank: 'Chưa xếp hạng'
            },
            settings: {
                darkMode: true,
                notificationEnabled: true,
                language: 'vi',
                theme: 'default'
            },
            running: {
                totalRuns: 0,
                totalDistance: 0,
                totalTime: 0,
                bestPace: null,
                lastRunDate: null
            },
            nutrition: {
                totalMeals: 0,
                totalCalories: 0,
                averageCaloriesPerDay: 0,
                lastMealDate: null
            },
            meditation: {
                totalSessions: 0,
                totalMinutes: 0,
                averageSessionLength: 0,
                lastSessionDate: null
            },
            notifications: {
                unreadCount: 0,
                lastNotificationDate: null
            }
        };
    }
}
exports.UserInitService = UserInitService;
