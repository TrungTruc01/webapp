"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserData = getUserData;
exports.getUserSteps = getUserSteps;
exports.getSmartwatchData = getSmartwatchData;
const db_1 = require("../config/db");
const utils_1 = require("../utils");
async function getUserData(req, res) {
    try {
        const { username } = req.params;
        if (!username) {
            return res.status(400).json({ message: 'Username is required' });
        }
        // Get user data from MySQL
        const [userRows] = await (0, db_1.query)('SELECT * FROM users WHERE username = ? LIMIT 1', [username]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const user = userRows[0];
        // Get user progress from MySQL
        const [progressRows] = await (0, db_1.query)('SELECT * FROM rankings WHERE user_id = ? LIMIT 1', [user.id]);
        const progress = progressRows[0] || {
            total_points: 0,
            total_workouts: 0,
            total_distance: 0
        };
        // Get smartwatch data from MySQL
        const [smartwatchRows] = await (0, db_1.query)('SELECT * FROM smartwatch_data WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 1', [user.id]);
        const smartwatchData = smartwatchRows[0] || {
            heart_rate: 0,
            steps: 0,
            sleep_hours: 0
        };
        // Get Firestore data
        let firestoreData = {};
        try {
            const db = (0, utils_1.getAdminFirestore)();
            const userDoc = await db.collection('users').doc(username).get();
            if (userDoc.exists) {
                firestoreData = userDoc.data() || {};
            }
        }
        catch (error) {
            console.warn('Firestore data fetch failed:', error);
        }
        // Combine all data
        const userData = {
            // Basic info
            username: user.username,
            fullName: user.full_name,
            email: user.email,
            phone: user.phone,
            gender: user.gender,
            // Progress data
            steps: smartwatchData.steps || 0,
            distanceKm: progress.total_distance || 0,
            calories: 0, // Calculate from activities
            heartRate: smartwatchData.heart_rate || 0,
            meditationMinutes: 0, // From Firestore
            sleepHours: smartwatchData.sleep_hours || 0,
            goalSteps: 10000, // Default goal
            // Rankings
            totalPoints: progress.total_points || 0,
            totalWorkouts: progress.total_workouts || 0,
            // Firestore data
            firestoreData
        };
        return res.json({
            message: 'User data retrieved successfully',
            userData
        });
    }
    catch (error) {
        console.error('Get user data error:', error);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
    }
}
async function getUserSteps(req, res) {
    try {
        const { username } = req.params;
        if (!username) {
            return res.status(400).json({ message: 'Username is required' });
        }
        // Get user ID
        const [userRows] = await (0, db_1.query)('SELECT id FROM users WHERE username = ? LIMIT 1', [username]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const userId = userRows[0].id;
        // Get today's steps
        const today = new Date().toISOString().split('T')[0];
        const [todayStepsRows] = await (0, db_1.query)('SELECT steps FROM smartwatch_data WHERE user_id = ? AND DATE(recorded_at) = ? ORDER BY recorded_at DESC LIMIT 1', [userId, today]);
        // Get total steps
        const [totalStepsRows] = await (0, db_1.query)('SELECT SUM(steps) as total_steps FROM smartwatch_data WHERE user_id = ?', [userId]);
        const todaySteps = todayStepsRows[0]?.steps || 0;
        const totalSteps = totalStepsRows[0]?.total_steps || 0;
        return res.json({
            message: 'User steps retrieved successfully',
            steps: totalSteps,
            todaySteps,
            goalSteps: 10000
        });
    }
    catch (error) {
        console.error('Get user steps error:', error);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
    }
}
async function getSmartwatchData(req, res) {
    try {
        const { username } = req.params;
        if (!username) {
            return res.status(400).json({ message: 'Username is required' });
        }
        // Get user ID
        const [userRows] = await (0, db_1.query)('SELECT id FROM users WHERE username = ? LIMIT 1', [username]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const userId = userRows[0].id;
        // Get smartwatch data
        const [smartwatchRows] = await (0, db_1.query)('SELECT * FROM smartwatch_data WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 10', [userId]);
        // Mock devices (in real app, this would come from a devices table)
        const devices = [];
        const permissions = {
            bluetooth: false,
            location: false,
            backgroundLocation: false,
            notifications: false,
            health: false
        };
        const syncSettings = {
            autoSync: false,
            hrLiveSync: false,
            stepsSync: false,
            sleepDataSync: false,
            gpsSync: false
        };
        return res.json({
            message: 'Smartwatch data retrieved successfully',
            devices,
            permissions,
            syncSettings,
            smartwatchData: smartwatchRows
        });
    }
    catch (error) {
        console.error('Get smartwatch data error:', error);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
    }
}
