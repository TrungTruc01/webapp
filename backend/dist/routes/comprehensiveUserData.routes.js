"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const firebaseAuth_1 = require("../middlewares/firebaseAuth");
const db_1 = require("../config/db");
const utils_1 = require("../utils");
const router = (0, express_1.Router)();
// Get comprehensive user data from Firebase and MySQL
router.get('/comprehensive/:username', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { username } = req.params;
        const { email } = req.firebaseUser || {};
        if (!email) {
            return res.status(400).json({ message: 'Không có email từ token' });
        }
        // Get user basic info from MySQL
        const [userRows] = await (0, db_1.query)('SELECT id, username, full_name, email, phone, gender, birthday, height, weight, avatar_url, goal, created_at, accepted_terms, last_login, status, meditation_level, total_meditation_minutes, meditation_streak, longest_streak, updated_at FROM users WHERE email = ? LIMIT 1', [email]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy người dùng' });
        }
        const user = userRows[0];
        const userId = user.id;
        // Get data from existing MySQL tables only
        const [activityLogs, adminNotifications, challenges, mediaLibrary, meditations, nutritionFoods] = await Promise.all([
            // Activity logs
            (0, db_1.query)('SELECT * FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [userId]).catch(() => [[]]),
            // Admin notifications
            (0, db_1.query)('SELECT * FROM admin_notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 20', [userId]).catch(() => [[]]),
            // Challenges
            (0, db_1.query)('SELECT c.*, uc.status as user_status, uc.progress FROM challenges c LEFT JOIN user_challenges uc ON c.id = uc.challenge_id AND uc.user_id = ?', [userId]).catch(() => [[]]),
            // Media library
            (0, db_1.query)('SELECT * FROM media_library WHERE user_id = ? ORDER BY created_at DESC', [userId]).catch(() => [[]]),
            // Meditations
            (0, db_1.query)('SELECT * FROM meditations ORDER BY created_at DESC').catch(() => [[]]),
            // Nutrition foods
            (0, db_1.query)('SELECT * FROM nutrition_foods ORDER BY name').catch(() => [[]])
        ]);
        // Get Firebase data
        let firebaseData = {};
        try {
            const adminApp = (0, utils_1.getAdminApp)();
            const firestore = adminApp.firestore();
            // Get user document from Firebase
            const userDoc = await firestore.collection('users').doc(username).get();
            if (userDoc.exists) {
                firebaseData = userDoc.data() || {};
            }
            // Get admin document if user is admin
            if (user.username === 'admin') {
                const adminDoc = await firestore.collection('admin').doc(username).get();
                if (adminDoc.exists) {
                    firebaseData = { ...firebaseData, ...(adminDoc.data() || {}) };
                }
            }
        }
        catch (firebaseError) {
            console.warn('Firebase data fetch failed:', firebaseError);
        }
        // Compile comprehensive response
        const comprehensiveData = {
            user: {
                id: user.id,
                username: user.username,
                fullName: user.full_name,
                email: user.email,
                phone: user.phone,
                gender: user.gender,
                birthday: user.birthday,
                height: user.height,
                weight: user.weight,
                avatarUrl: user.avatar_url,
                goal: user.goal,
                createdAt: user.created_at,
                acceptedTerms: user.accepted_terms,
                lastLogin: user.last_login,
                status: user.status,
                meditationLevel: user.meditation_level,
                totalMeditationMinutes: user.total_meditation_minutes,
                meditationStreak: user.meditation_streak,
                longestStreak: user.longest_streak,
                updatedAt: user.updated_at
            },
            firebase: firebaseData || {},
            activityLogs: activityLogs[0],
            adminNotifications: adminNotifications[0],
            challenges: challenges[0],
            mediaLibrary: mediaLibrary[0],
            meditations: meditations[0],
            nutritionFoods: nutritionFoods[0],
            summary: {
                totalActivities: activityLogs[0].length,
                totalChallenges: challenges[0].length,
                totalMeditations: meditations[0].length,
                totalNutritionFoods: nutritionFoods[0].length,
                totalMediaLibrary: mediaLibrary[0].length,
                totalAdminNotifications: adminNotifications[0].length,
                hasFirebaseData: Object.keys(firebaseData).length > 0
            }
        };
        res.json(comprehensiveData);
    }
    catch (error) {
        console.error('GET /api/user-data/comprehensive failed:', error);
        res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
    }
});
// Get specific collection data from Firebase
router.get('/firebase/:collection/:document', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { collection, document } = req.params;
        const { email } = req.firebaseUser || {};
        if (!email) {
            return res.status(400).json({ message: 'Không có email từ token' });
        }
        const adminApp = (0, utils_1.getAdminApp)();
        const firestore = adminApp.firestore();
        const docRef = firestore.collection(collection).doc(document);
        const docSnap = await docRef.get();
        if (!docSnap.exists) {
            return res.status(404).json({ message: 'Không tìm thấy tài liệu' });
        }
        res.json({
            id: docSnap.id,
            data: docSnap.data(),
            exists: true
        });
    }
    catch (error) {
        console.error('GET /api/user-data/firebase failed:', error);
        res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
    }
});
// Get all documents from a Firebase collection
router.get('/firebase/:collection', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { collection } = req.params;
        const { email } = req.firebaseUser || {};
        if (!email) {
            return res.status(400).json({ message: 'Không có email từ token' });
        }
        const adminApp = (0, utils_1.getAdminApp)();
        const firestore = adminApp.firestore();
        const snapshot = await firestore.collection(collection).get();
        const documents = snapshot.docs.map(doc => ({
            id: doc.id,
            data: doc.data()
        }));
        res.json({
            collection,
            documents,
            count: documents.length
        });
    }
    catch (error) {
        console.error('GET /api/user-data/firebase collection failed:', error);
        res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
    }
});
exports.default = router;
