"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRankings = void 0;
const db_1 = require("../config/db");
const firebase_admin_1 = __importDefault(require("firebase-admin"));
const getRankings = async (req, res) => {
    try {
        const { scope = 'week' } = req.query;
        // Calculate date range based on scope
        const now = new Date();
        let startDate;
        if (scope === 'week') {
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        }
        else if (scope === 'month') {
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        }
        else {
            startDate = new Date(0); // All time
        }
        // Get rankings from MySQL based on activity points
        const [rankingRows] = await (0, db_1.query)(`SELECT 
        u.id,
        u.username,
        u.full_name,
        u.avatar_url,
        COALESCE(SUM(al.points_earned), 0) as total_points,
        COUNT(al.id) as activity_count
       FROM users u
       LEFT JOIN activity_logs al ON u.id = al.user_id 
         AND al.created_at >= ?
       GROUP BY u.id, u.username, u.full_name, u.avatar_url
       ORDER BY total_points DESC, activity_count DESC
       LIMIT 50`, [startDate]);
        // Filter out admin users (check by username pattern or specific usernames)
        const filteredRows = rankingRows.filter(row => {
            const username = row.username?.toLowerCase() || '';
            // Exclude common admin usernames
            return !username.includes('admin') &&
                !username.includes('administrator') &&
                username !== 'admin';
        });
        // Get additional user data from Firestore
        const rankings = await Promise.all(filteredRows.map(async (row, index) => {
            try {
                const userDoc = await firebase_admin_1.default.firestore().collection('users').doc(row.username).get();
                const userData = userDoc.exists ? userDoc.data() : {};
                // Determine level based on points
                // Đồng -> Bạc -> Vàng -> Bạch kim -> Kim cương
                let level = 'Đồng';
                if (row.total_points >= 7000)
                    level = 'Kim cương';
                else if (row.total_points >= 5000)
                    level = 'Bạch kim';
                else if (row.total_points >= 3000)
                    level = 'Vàng';
                else if (row.total_points >= 1000)
                    level = 'Bạc';
                return {
                    id: row.id,
                    username: row.username,
                    name: row.full_name || row.username,
                    points: row.total_points,
                    avatar: row.avatar_url,
                    level,
                    rank: index + 1,
                    activityCount: row.activity_count,
                    // Additional data from Firestore
                    streak: userData?.progress?.streak || 0,
                    totalMinutes: userData?.progress?.totalMinutes || 0,
                    achievements: userData?.achievements?.totalAchievements || 0
                };
            }
            catch (error) {
                console.error(`Error fetching user data for ${row.username}:`, error);
                return {
                    id: row.id,
                    username: row.username,
                    name: row.full_name || row.username,
                    points: row.total_points,
                    avatar: row.avatar_url,
                    level: 'Đồng',
                    rank: index + 1,
                    activityCount: row.activity_count,
                    streak: 0,
                    totalMinutes: 0,
                    achievements: 0
                };
            }
        }));
        // Get current user's rank if username is provided
        const { username } = req.query;
        let currentUserRank = null;
        if (username) {
            const userRank = rankings.find(rank => rank.username === username);
            if (userRank) {
                currentUserRank = {
                    ...userRank,
                    isCurrentUser: true
                };
            }
        }
        return res.json({
            message: 'Rankings retrieved successfully',
            rankings,
            currentUserRank,
            scope,
            totalUsers: rankings.length,
            lastUpdated: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('Error fetching rankings:', error);
        return res.status(500).json({
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};
exports.getRankings = getRankings;
