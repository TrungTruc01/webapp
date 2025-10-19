"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProfileData = void 0;
const db_1 = require("../config/db");
const getProfileData = async (req, res) => {
    try {
        const { username } = req.params;
        // Get user ID from username
        const [userRows] = await (0, db_1.query)('SELECT id FROM users WHERE username = ?', [username]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const userId = userRows[0].id;
        // Get user's activity data from user_reports for the last 7 days
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekAgoStr = weekAgo.toISOString().split('T')[0];
        const [reportsRows] = await (0, db_1.query)('SELECT * FROM user_reports WHERE user_id = ? AND report_date >= ? ORDER BY report_date DESC', [userId, weekAgoStr]);
        // Calculate weekly progress
        const totalMinutes = reportsRows.reduce((sum, report) => sum + (report.total_duration || 0), 0);
        const weeklyPercent = Math.min(100, Math.floor((totalMinutes / 300) * 100)); // 300 minutes goal
        // Get last activity date
        let lastActivity = 'Chưa có hoạt động';
        if (reportsRows.length > 0) {
            const lastReport = reportsRows[0];
            const lastDate = new Date(lastReport.report_date);
            const daysDiff = Math.floor((new Date().getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
            if (daysDiff === 0) {
                lastActivity = 'Hôm nay';
            }
            else if (daysDiff === 1) {
                lastActivity = '1 ngày trước';
            }
            else {
                lastActivity = `${daysDiff} ngày trước`;
            }
        }
        // Calculate badges based on user data
        const totalDistance = reportsRows.reduce((sum, report) => sum + (parseFloat(report.total_distance) || 0), 0);
        const totalCalories = reportsRows.reduce((sum, report) => sum + (report.total_calories || 0), 0);
        const activityDays = new Set(reportsRows.map(report => report.report_date)).size;
        const badges = [
            { id: 'b1', label: '7 ngày liên tiếp', achieved: activityDays >= 7, current: activityDays, goal: 7 },
            { id: 'b2', label: '30 ngày liên tiếp', achieved: activityDays >= 30, current: activityDays, goal: 30 },
            { id: 'b3', label: '100 Km', achieved: totalDistance >= 100, current: Math.floor(totalDistance), goal: 100 },
            { id: 'b4', label: '3000 kcal', achieved: totalCalories >= 3000, current: totalCalories, goal: 3000 },
            { id: 'b5', label: '50 buổi', achieved: reportsRows.length >= 50, current: reportsRows.length, goal: 50 },
            { id: 'b6', label: '10 thử thách', achieved: false, current: 0, goal: 10 }, // This would need challenges table
        ];
        const achievedBadges = badges.filter(badge => badge.achieved).length;
        const badgesCount = `${achievedBadges}/${badges.length}`;
        // Determine rank based on total activity
        let rank = 'Chưa xếp hạng';
        if (totalMinutes >= 1000)
            rank = 'Rank S';
        else if (totalMinutes >= 500)
            rank = 'Rank A';
        else if (totalMinutes >= 200)
            rank = 'Rank B';
        else if (totalMinutes >= 50)
            rank = 'Rank C';
        else if (totalMinutes > 0)
            rank = 'Rank D';
        const profileData = {
            weeklyPercent,
            rank,
            lastActivity,
            badges,
            badgesCount
        };
        res.json(profileData);
    }
    catch (error) {
        console.error('Error fetching profile data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getProfileData = getProfileData;
