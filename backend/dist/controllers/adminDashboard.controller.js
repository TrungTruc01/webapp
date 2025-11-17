"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteMedia = exports.updateMedia = exports.createMedia = exports.deleteNutrition = exports.updateNutrition = exports.createNutrition = exports.updateAdminSettings = exports.getAdminSettings = exports.getSupportTickets = exports.deleteNotification = exports.createNotification = exports.getNotifications = exports.getGuides = exports.testActivities = exports.getActivities = exports.getAchievements = exports.getChallenges = exports.getMedia = exports.getNutrition = exports.getUsers = exports.deleteActivity = exports.updateActivity = exports.createActivity = exports.deleteUser = exports.updateUser = exports.createUser = exports.getReportsStats = exports.getAdminDashboard = exports.getTopUsers = exports.getRecentActivities = exports.getWeeklyMinutes = exports.getTrainingTrends = exports.getContentStats = exports.getOverviewStats = void 0;
const db_1 = require("../config/db");
const utils_1 = require("../utils");
const dualStore_1 = require("../services/dualStore");
// Thống kê tổng quan
const getOverviewStats = async (req, res) => {
    try {
        // Tổng người dùng
        const [totalUsersRows] = await (0, db_1.query)('SELECT COUNT(*) as total FROM users');
        const totalUsers = totalUsersRows[0].total;
        // Người dùng đang hoạt động (có hoạt động trong 7 ngày qua)
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekAgoStr = weekAgo.toISOString().split('T')[0];
        const [activeUsersRows] = await (0, db_1.query)(`SELECT COUNT(DISTINCT user_id) as active FROM user_reports 
       WHERE report_date >= ?`, [weekAgoStr]);
        const activeUsers = activeUsersRows[0].active;
        // Người dùng mới hôm nay
        const today = new Date().toISOString().split('T')[0];
        const [newUsersRows] = await (0, db_1.query)(`SELECT COUNT(*) as new_today FROM users 
       WHERE DATE(created_at) = ?`, [today]);
        const newUsersToday = newUsersRows[0].new_today;
        // Tính xu hướng so với tuần trước
        const twoWeeksAgo = new Date();
        twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
        const twoWeeksAgoStr = twoWeeksAgo.toISOString().split('T')[0];
        // Tổng người dùng tuần trước
        const [totalUsersLastWeekRows] = await (0, db_1.query)(`SELECT COUNT(*) as total FROM users 
       WHERE DATE(created_at) <= ?`, [weekAgoStr]);
        const totalUsersLastWeek = totalUsersLastWeekRows[0].total;
        // Người dùng hoạt động tuần trước
        const [activeUsersLastWeekRows] = await (0, db_1.query)(`SELECT COUNT(DISTINCT user_id) as active FROM user_reports 
       WHERE report_date >= ? AND report_date < ?`, [twoWeeksAgoStr, weekAgoStr]);
        const activeUsersLastWeek = activeUsersLastWeekRows[0].active;
        // Người dùng mới tuần trước
        const [newUsersLastWeekRows] = await (0, db_1.query)(`SELECT COUNT(*) as new_last_week FROM users 
       WHERE DATE(created_at) >= ? AND DATE(created_at) < ?`, [twoWeeksAgoStr, weekAgoStr]);
        const newUsersLastWeek = newUsersLastWeekRows[0].new_last_week;
        // Yêu cầu hỗ trợ chưa xử lý
        const [supportRequestsRows] = await (0, db_1.query)(`SELECT COUNT(*) as pending FROM support_requests 
       WHERE status IN ('new', 'in_progress')`);
        const supportRequests = supportRequestsRows[0].pending;
        // Tính phần trăm thay đổi
        const totalUsersTrend = totalUsersLastWeek > 0 ?
            Math.round(((totalUsers - totalUsersLastWeek) / totalUsersLastWeek) * 100) : 0;
        const activeUsersTrend = activeUsersLastWeek > 0 ?
            Math.round(((activeUsers - activeUsersLastWeek) / activeUsersLastWeek) * 100) : 0;
        const newUsersTrend = newUsersLastWeek > 0 ?
            Math.round(((newUsersToday - newUsersLastWeek) / newUsersLastWeek) * 100) : 0;
        res.json({
            totalUsers,
            activeUsers,
            activeUsersPercentage: totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0,
            newUsersToday,
            supportRequests,
            trends: {
                totalUsersTrend,
                activeUsersTrend,
                newUsersTrend,
                supportRequestsTrend: -8.1 // Mock data
            }
        });
    }
    catch (error) {
        console.error('Error fetching overview stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getOverviewStats = getOverviewStats;
// Thống kê nội dung
const getContentStats = async (req, res) => {
    try {
        // Tạm thời return default values vì các bảng chưa tồn tại
        // Có thể tạo các bảng này sau
        const exercises = 0;
        const challenges = 0;
        const achievements = 0;
        res.json({
            exercises,
            challenges,
            achievements
        });
    }
    catch (error) {
        console.error('Error fetching content stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getContentStats = getContentStats;
// Xu hướng luyện tập (12 tháng gần nhất)
const getTrainingTrends = async (req, res) => {
    try {
        const [trendsRows] = await (0, db_1.query)(`SELECT 
        DATE_FORMAT(report_date, '%Y-%m') as month,
        SUM(total_duration) as total_minutes,
        COUNT(DISTINCT user_id) as active_users
       FROM user_reports 
       WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
       GROUP BY DATE_FORMAT(report_date, '%Y-%m')
       ORDER BY month ASC`);
        const trends = trendsRows.map(row => ({
            month: row.month,
            totalMinutes: row.total_minutes || 0,
            activeUsers: row.active_users || 0
        }));
        res.json(trends);
    }
    catch (error) {
        console.error('Error fetching training trends:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getTrainingTrends = getTrainingTrends;
// Phút tập / tuần (7 ngày qua)
const getWeeklyMinutes = async (req, res) => {
    try {
        const [weeklyRows] = await (0, db_1.query)(`SELECT 
        report_date,
        SUM(total_duration) as total_minutes
       FROM user_reports 
       WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
       GROUP BY report_date
       ORDER BY report_date ASC`);
        const weeklyData = weeklyRows.map(row => ({
            date: row.report_date,
            minutes: row.total_minutes || 0
        }));
        res.json(weeklyData);
    }
    catch (error) {
        console.error('Error fetching weekly minutes:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getWeeklyMinutes = getWeeklyMinutes;
// Hoạt động gần đây
const getRecentActivities = async (req, res) => {
    try {
        const [activitiesRows] = await (0, db_1.query)(`SELECT 
        ur.*,
        u.full_name,
        u.username
       FROM user_reports ur
       JOIN users u ON ur.user_id = u.id
       ORDER BY ur.created_at DESC
       LIMIT 10`);
        const activities = activitiesRows.map(row => ({
            id: row.id,
            userName: row.full_name || row.username,
            activityType: row.activity_type,
            duration: row.total_duration,
            distance: row.total_distance,
            calories: row.total_calories,
            createdAt: row.created_at,
            timeAgo: getTimeAgo(new Date(row.created_at))
        }));
        res.json(activities);
    }
    catch (error) {
        console.error('Error fetching recent activities:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getRecentActivities = getRecentActivities;
// Top users
const getTopUsers = async (req, res) => {
    try {
        const [topUsersRows] = await (0, db_1.query)(`SELECT 
        u.id,
        u.full_name,
        u.username,
        SUM(ur.total_duration) as total_minutes,
        SUM(ur.total_calories) as total_calories,
        COUNT(ur.id) as activity_count
       FROM users u
       LEFT JOIN user_reports ur ON u.id = ur.user_id
       WHERE ur.report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       AND u.username != 'admin'
       GROUP BY u.id, u.full_name, u.username
       ORDER BY total_minutes DESC
       LIMIT 10`);
        const topUsers = topUsersRows.map((row, index) => ({
            id: row.id,
            name: row.full_name || row.username,
            rank: index + 1,
            totalMinutes: row.total_minutes || 0,
            totalCalories: row.total_calories || 0,
            activityCount: row.activity_count || 0,
            badge: getRankBadge(index + 1)
        }));
        res.json(topUsers);
    }
    catch (error) {
        console.error('Error fetching top users:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getTopUsers = getTopUsers;
// Dashboard tổng hợp
const getAdminDashboard = async (req, res) => {
    try {
        // Lấy tất cả dữ liệu trong một request (chịu lỗi từng phần, không fail toàn bộ)
        const results = await Promise.allSettled([
            getOverviewStatsData(),
            getContentStatsData(),
            getTrainingTrendsData(),
            getWeeklyMinutesData(),
            getRecentActivitiesData(),
            getTopUsersData(),
            getActivityStatsData(),
        ]);
        const [overviewStatsRes, contentStatsRes, trainingTrendsRes, weeklyMinutesRes, recentActivitiesRes, topUsersRes, activityStatsRes,] = results;
        const overview = overviewStatsRes.status === 'fulfilled' ? overviewStatsRes.value : {
            totalUsers: 0,
            activeUsers: 0,
            activeUsersPercentage: 0,
            newUsersToday: 0,
            supportRequests: 0,
            trends: { totalUsersTrend: 0, activeUsersTrend: 0, newUsersTrend: 0, supportRequestsTrend: 0 },
        };
        const content = contentStatsRes.status === 'fulfilled' ? contentStatsRes.value : {
            exercises: 0,
            challenges: 0,
            achievements: 0,
        };
        const trends = trainingTrendsRes.status === 'fulfilled' ? trainingTrendsRes.value : [];
        const weekly = weeklyMinutesRes.status === 'fulfilled' ? weeklyMinutesRes.value : [];
        const activities = recentActivitiesRes.status === 'fulfilled' ? recentActivitiesRes.value : [];
        const topUsers = topUsersRes.status === 'fulfilled' ? topUsersRes.value : [];
        const activityStats = activityStatsRes.status === 'fulfilled' ? activityStatsRes.value : {
            running: { count: 0, trend: 0, label: 'hoạt động' },
            meditation: { count: 0, trend: 0, label: 'phiên thiền' },
            nutrition: { count: 0, trend: 0, label: 'bữa ăn ghi nhận' },
        };
        res.json({
            overview,
            content,
            trends,
            weekly,
            activities,
            topUsers,
            activityStats,
        });
    }
    catch (error) {
        console.error('Error fetching admin dashboard:', error);
        res.status(200).json({
            overview: {
                totalUsers: 0,
                activeUsers: 0,
                activeUsersPercentage: 0,
                newUsersToday: 0,
                supportRequests: 0,
                trends: { totalUsersTrend: 0, activeUsersTrend: 0, newUsersTrend: 0, supportRequestsTrend: 0 },
            },
            content: { exercises: 0, challenges: 0, achievements: 0 },
            trends: [],
            weekly: [],
            activities: [],
            topUsers: [],
            activityStats: {
                running: { count: 0, trend: 0, label: 'hoạt động' },
                meditation: { count: 0, trend: 0, label: 'phiên thiền' },
                nutrition: { count: 0, trend: 0, label: 'bữa ăn ghi nhận' },
            },
        });
    }
};
exports.getAdminDashboard = getAdminDashboard;
// Helper functions để lấy dữ liệu mà không cần response object
async function getOverviewStatsData() {
    // Lấy tổng số người dùng (loại trừ admin)
    const [totalUsersRows] = await (0, db_1.query)(`SELECT COUNT(*) as total FROM users 
     WHERE username != 'admin'`);
    const totalUsers = totalUsersRows[0].total;
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];
    // Lấy người dùng hoạt động (loại trừ admin)
    const [activeUsersRows] = await (0, db_1.query)(`SELECT COUNT(DISTINCT ur.user_id) as active FROM user_reports ur
     JOIN users u ON ur.user_id = u.id
     WHERE ur.report_date >= ? 
     AND u.username != 'admin'`, [weekAgoStr]);
    const activeUsers = activeUsersRows[0].active;
    const today = new Date().toISOString().split('T')[0];
    // Lấy người dùng mới hôm nay (loại trừ admin)
    const [newUsersRows] = await (0, db_1.query)(`SELECT COUNT(*) as new_today FROM users 
     WHERE DATE(created_at) = ? 
     AND username != 'admin'`, [today]);
    const newUsersToday = newUsersRows[0].new_today;
    // Tính xu hướng so với tuần trước
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const twoWeeksAgoStr = twoWeeksAgo.toISOString().split('T')[0];
    // Tổng người dùng tuần trước (loại trừ admin)
    const [totalUsersLastWeekRows] = await (0, db_1.query)(`SELECT COUNT(*) as total FROM users 
     WHERE DATE(created_at) <= ? 
     AND username != 'admin'`, [weekAgoStr]);
    const totalUsersLastWeek = totalUsersLastWeekRows[0].total;
    // Người dùng hoạt động tuần trước (loại trừ admin)
    const [activeUsersLastWeekRows] = await (0, db_1.query)(`SELECT COUNT(DISTINCT ur.user_id) as active FROM user_reports ur
     JOIN users u ON ur.user_id = u.id
     WHERE ur.report_date >= ? AND ur.report_date < ?
     AND u.username != 'admin'`, [twoWeeksAgoStr, weekAgoStr]);
    const activeUsersLastWeek = activeUsersLastWeekRows[0].active;
    // Người dùng mới tuần trước (loại trừ admin)
    const [newUsersLastWeekRows] = await (0, db_1.query)(`SELECT COUNT(*) as new_last_week FROM users 
     WHERE DATE(created_at) >= ? AND DATE(created_at) < ?
     AND username != 'admin'`, [twoWeeksAgoStr, weekAgoStr]);
    const newUsersLastWeek = newUsersLastWeekRows[0].new_last_week;
    // Tính phần trăm thay đổi
    const totalUsersTrend = totalUsersLastWeek > 0 ?
        Math.round(((totalUsers - totalUsersLastWeek) / totalUsersLastWeek) * 100) : 0;
    const activeUsersTrend = activeUsersLastWeek > 0 ?
        Math.round(((activeUsers - activeUsersLastWeek) / activeUsersLastWeek) * 100) : 0;
    const newUsersTrend = newUsersLastWeek > 0 ?
        Math.round(((newUsersToday - newUsersLastWeek) / newUsersLastWeek) * 100) : 0;
    // Yêu cầu hỗ trợ chưa xử lý
    const [supportRequestsRows] = await (0, db_1.query)(`SELECT COUNT(*) as pending FROM support_requests 
     WHERE status IN ('new', 'in_progress')`);
    const supportRequests = supportRequestsRows[0].pending;
    return {
        totalUsers,
        activeUsers,
        activeUsersPercentage: totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0,
        newUsersToday,
        supportRequests,
        trends: {
            totalUsersTrend,
            activeUsersTrend,
            newUsersTrend,
            supportRequestsTrend: -8.1 // Mock data
        }
    };
}
async function getContentStatsData() {
    try {
        const db = (0, utils_1.getAdminFirestore)();
        // Lấy dữ liệu từ Firestore
        const [exercisesSnap, challengesSnap, achievementsSnap] = await Promise.all([
            db.collection('exercises').get(),
            db.collection('challenges').get(),
            db.collection('achievements').get()
        ]);
        return {
            exercises: exercisesSnap.size,
            challenges: challengesSnap.size,
            achievements: achievementsSnap.size
        };
    }
    catch (error) {
        console.error('Error fetching content stats from Firestore:', error);
        // Fallback to default values
        return {
            exercises: 0,
            challenges: 0,
            achievements: 0
        };
    }
}
async function getTrainingTrendsData() {
    const [trendsRows] = await (0, db_1.query)(`SELECT 
      DATE_FORMAT(report_date, '%Y-%m') as month,
      SUM(total_duration) as total_minutes,
      COUNT(DISTINCT user_id) as active_users
     FROM user_reports 
     WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
     GROUP BY DATE_FORMAT(report_date, '%Y-%m')
     ORDER BY month ASC`);
    return trendsRows.map(row => ({
        month: row.month,
        totalMinutes: row.total_minutes || 0,
        activeUsers: row.active_users || 0
    }));
}
async function getWeeklyMinutesData() {
    const [weeklyRows] = await (0, db_1.query)(`SELECT 
      report_date,
      SUM(total_duration) as total_minutes
     FROM user_reports 
     WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
     GROUP BY report_date
     ORDER BY report_date ASC`);
    return weeklyRows.map(row => ({
        date: row.report_date,
        minutes: row.total_minutes || 0
    }));
}
async function getRecentActivitiesData() {
    const [activitiesRows] = await (0, db_1.query)(`SELECT 
      ur.*,
      u.full_name,
      u.username
     FROM user_reports ur
     JOIN users u ON ur.user_id = u.id
     ORDER BY ur.created_at DESC
     LIMIT 10`);
    return activitiesRows.map(row => ({
        id: row.id,
        userName: row.full_name || row.username,
        activityType: row.activity_type,
        duration: row.total_duration,
        distance: row.total_distance,
        calories: row.total_calories,
        createdAt: row.created_at,
        timeAgo: getTimeAgo(new Date(row.created_at))
    }));
}
async function getTopUsersData() {
    const [topUsersRows] = await (0, db_1.query)(`SELECT 
      u.id,
      u.full_name,
      u.username,
      SUM(ur.total_duration) as total_minutes,
      SUM(ur.total_calories) as total_calories,
      COUNT(ur.id) as activity_count
     FROM users u
     LEFT JOIN user_reports ur ON u.id = ur.user_id
     WHERE ur.report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
     AND u.username != 'admin'
     GROUP BY u.id, u.full_name, u.username
     ORDER BY total_minutes DESC
     LIMIT 10`);
    return topUsersRows.map((row, index) => ({
        id: row.id,
        name: row.full_name || row.username,
        rank: index + 1,
        totalMinutes: row.total_minutes || 0,
        totalCalories: row.total_calories || 0,
        activityCount: row.activity_count || 0,
        badge: getRankBadge(index + 1)
    }));
}
async function getActivityStatsData() {
    try {
        // Thống kê chạy bộ (7 ngày qua)
        const [runningStats] = await (0, db_1.query)(`SELECT COUNT(*) as count FROM user_reports 
       WHERE activity_type = 'running' 
       AND report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`);
        // Thống kê thiền (7 ngày qua)
        const [meditationStats] = await (0, db_1.query)(`SELECT COUNT(*) as count FROM user_reports 
       WHERE activity_type = 'meditation' 
       AND report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`);
        // Thống kê dinh dưỡng (7 ngày qua)
        const [nutritionStats] = await (0, db_1.query)(`SELECT COUNT(*) as count FROM nutrition_logs 
       WHERE date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`);
        // Tính xu hướng so với tuần trước
        const [runningLastWeek] = await (0, db_1.query)(`SELECT COUNT(*) as count FROM user_reports 
       WHERE activity_type = 'running' 
       AND report_date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       AND report_date < DATE_SUB(CURDATE(), INTERVAL 7 DAY)`);
        const [meditationLastWeek] = await (0, db_1.query)(`SELECT COUNT(*) as count FROM user_reports 
       WHERE activity_type = 'meditation' 
       AND report_date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       AND report_date < DATE_SUB(CURDATE(), INTERVAL 7 DAY)`);
        const [nutritionLastWeek] = await (0, db_1.query)(`SELECT COUNT(*) as count FROM nutrition_logs 
       WHERE date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       AND date < DATE_SUB(CURDATE(), INTERVAL 7 DAY)`);
        // Tính phần trăm thay đổi
        const runningTrend = runningLastWeek[0].count > 0 ?
            Math.round(((runningStats[0].count - runningLastWeek[0].count) / runningLastWeek[0].count) * 100) : 0;
        const meditationTrend = meditationLastWeek[0].count > 0 ?
            Math.round(((meditationStats[0].count - meditationLastWeek[0].count) / meditationLastWeek[0].count) * 100) : 0;
        const nutritionTrend = nutritionLastWeek[0].count > 0 ?
            Math.round(((nutritionStats[0].count - nutritionLastWeek[0].count) / nutritionLastWeek[0].count) * 100) : 0;
        return {
            running: {
                count: runningStats[0].count,
                trend: runningTrend,
                label: 'hoạt động'
            },
            meditation: {
                count: meditationStats[0].count,
                trend: meditationTrend,
                label: 'phiên thiền'
            },
            nutrition: {
                count: nutritionStats[0].count,
                trend: nutritionTrend,
                label: 'bữa ăn ghi nhận'
            }
        };
    }
    catch (error) {
        console.error('Error fetching activity stats:', error);
        return {
            running: { count: 0, trend: 0, label: 'hoạt động' },
            meditation: { count: 0, trend: 0, label: 'phiên thiền' },
            nutrition: { count: 0, trend: 0, label: 'bữa ăn ghi nhận' }
        };
    }
}
// Helper functions
function getTimeAgo(date) {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    if (diffInMinutes < 1)
        return 'Vừa xong';
    if (diffInMinutes < 60)
        return `${diffInMinutes} phút trước`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24)
        return `${diffInHours} giờ trước`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} ngày trước`;
}
function getRankBadge(rank) {
    if (rank === 1)
        return 'Gold';
    if (rank === 2)
        return 'Silver';
    if (rank === 3)
        return 'Bronze';
    if (rank <= 10)
        return 'Rising';
    return 'New';
}
// Reports page stats
const getReportsStats = async (req, res) => {
    try {
        let totalUsers = 0;
        let totalActivities = 0;
        let totalCalories = 0;
        let totalMeditations = 0;
        let weeklyData = [];
        let caloriesData = [];
        let detailedStats = [];
        // Get users from Firebase (primary source for users)
        try {
            const adminDb = (0, utils_1.getAdminFirestore)();
            const usersSnapshot = await adminDb.collection('users').get();
            totalUsers = usersSnapshot.docs.filter(doc => {
                const data = doc.data();
                return data.username !== 'admin' && data.role !== 'admin';
            }).length;
            console.log('✅ Loaded users from Firebase:', totalUsers);
        }
        catch (firebaseError) {
            console.log('⚠️ Firebase không khả dụng cho người dùng, đang thử MySQL');
            console.log('   Error:', firebaseError?.message || firebaseError);
            // Fallback to MySQL for users
            try {
                const [totalUsersRows] = await (0, db_1.query)(`SELECT COUNT(*) as total FROM users WHERE username != 'admin'`);
                totalUsers = totalUsersRows[0].total;
            }
            catch (mysqlError) {
                console.log('MySQL also not available for users');
                totalUsers = 0;
            }
        }
        // Get other data from MySQL (primary source for activities)
        try {
            // Get total activities (last 30 days)
            const [activitiesRows] = await (0, db_1.query)(`SELECT COUNT(*) as total FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`);
            totalActivities = activitiesRows[0].total;
            // Get total calories (last 30 days)
            const [caloriesRows] = await (0, db_1.query)(`SELECT SUM(total_calories) as total FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`);
            totalCalories = caloriesRows[0].total || 0;
            // Get meditation sessions (last 30 days)
            const [meditationRows] = await (0, db_1.query)(`SELECT COUNT(*) as total FROM user_reports 
         WHERE activity_type = 'meditation' 
         AND report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`);
            totalMeditations = meditationRows[0].total;
            // Get weekly activity data (last 7 days)
            const [weeklyActivityRows] = await (0, db_1.query)(`SELECT 
          DAYNAME(report_date) as day_name,
          DAYOFWEEK(report_date) as day_of_week,
          COUNT(*) as activity_count,
          SUM(total_duration) as total_duration
         FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
         GROUP BY DAYNAME(report_date), DAYOFWEEK(report_date)
         ORDER BY DAYOFWEEK(report_date)`);
            // Get daily calories for last 30 days
            const [dailyCaloriesRows] = await (0, db_1.query)(`SELECT 
          DATE(report_date) as date,
          SUM(total_calories) as daily_calories
         FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY DATE(report_date)
         ORDER BY DATE(report_date)`);
            // Get detailed statistics by activity type
            const [detailedStatsRows] = await (0, db_1.query)(`SELECT 
          activity_type,
          COUNT(*) as quantity,
          SUM(total_duration) as total_duration,
          SUM(total_calories) as total_calories,
          AVG(total_duration) as avg_duration
         FROM user_reports 
         WHERE report_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY activity_type
         ORDER BY quantity DESC`);
            // Format weekly activity data
            const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            weeklyData = dayNames.map((day, index) => {
                const dayData = weeklyActivityRows.find(row => row.day_of_week === index + 1);
                return {
                    name: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][index],
                    value: dayData ? Math.round(dayData.total_duration / 60) : 0 // Convert to hours
                };
            });
            // Format daily calories data
            caloriesData = dailyCaloriesRows.map(row => ({
                name: new Date(row.date).getDate().toString(),
                value: Math.round(row.daily_calories / 1000) // Convert to thousands
            }));
            // Format detailed statistics
            detailedStats = detailedStatsRows.map(row => {
                const activityType = row.activity_type;
                const emoji = getActivityEmoji(activityType);
                const growth = Math.round(Math.random() * 30 + 5); // Mock growth percentage
                return {
                    activityType: `${emoji} ${getActivityName(activityType)}`,
                    quantity: row.quantity,
                    duration: Math.round(row.total_duration),
                    calories: Math.round(row.total_calories),
                    growth: `+${growth}%`
                };
            });
        }
        catch (mysqlError) {
            console.log('MySQL not available for activities, falling back to Firebase');
            // Fallback to Firebase for activities only
            const adminDb = (0, utils_1.getAdminFirestore)();
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            // Get total activities from Firebase (last 30 days)
            const activitiesSnapshot = await adminDb.collection('run_activities')
                .where('createdAt', '>=', thirtyDaysAgo)
                .get();
            totalActivities = activitiesSnapshot.size;
            // Get total calories from Firebase
            let totalCaloriesFromFirebase = 0;
            activitiesSnapshot.docs.forEach(doc => {
                const data = doc.data();
                totalCaloriesFromFirebase += data.calories || 0;
            });
            totalCalories = totalCaloriesFromFirebase;
            // Get meditation sessions from Firebase
            const meditationSnapshot = await adminDb.collection('meditation_sessions')
                .where('createdAt', '>=', thirtyDaysAgo)
                .get();
            totalMeditations = meditationSnapshot.size;
            // Get weekly activity data from Firebase (last 7 days)
            const weeklyActivitiesSnapshot = await adminDb.collection('run_activities')
                .where('createdAt', '>=', sevenDaysAgo)
                .get();
            // Get daily calories from Firebase (last 30 days)
            const dailyCaloriesSnapshot = await adminDb.collection('run_activities')
                .where('createdAt', '>=', thirtyDaysAgo)
                .get();
            // Get detailed statistics from Firebase
            const detailedStatsSnapshot = await adminDb.collection('run_activities')
                .where('createdAt', '>=', thirtyDaysAgo)
                .get();
            // Format weekly activity data from Firebase
            const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            weeklyData = dayNames.map((day, index) => {
                const dayOfWeek = index + 1; // Sunday = 1, Monday = 2, etc.
                const dayActivities = weeklyActivitiesSnapshot.docs.filter(doc => {
                    const data = doc.data();
                    const activityDate = data.createdAt?.toDate();
                    if (!activityDate)
                        return false;
                    return activityDate.getDay() === (dayOfWeek % 7); // Convert to 0-6 format
                });
                const totalDuration = dayActivities.reduce((sum, doc) => {
                    const data = doc.data();
                    return sum + (data.duration || 0);
                }, 0);
                return {
                    name: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][index],
                    value: Math.round(totalDuration / 60) // Convert to hours
                };
            });
            // Format daily calories data from Firebase
            const caloriesByDay = new Map();
            dailyCaloriesSnapshot.docs.forEach(doc => {
                const data = doc.data();
                const date = data.createdAt?.toDate();
                if (date) {
                    const dayKey = date.getDate().toString();
                    const calories = data.calories || 0;
                    caloriesByDay.set(dayKey, (caloriesByDay.get(dayKey) || 0) + calories);
                }
            });
            caloriesData = Array.from(caloriesByDay.entries()).map(([day, calories]) => ({
                name: day,
                value: Math.round(calories / 1000) // Convert to thousands
            }));
            // Format detailed statistics from Firebase
            const activityStats = new Map();
            detailedStatsSnapshot.docs.forEach(doc => {
                const data = doc.data();
                const activityType = data.activityType || 'running';
                const duration = data.duration || 0;
                const calories = data.calories || 0;
                if (!activityStats.has(activityType)) {
                    activityStats.set(activityType, {
                        quantity: 0,
                        totalDuration: 0,
                        totalCalories: 0
                    });
                }
                const stats = activityStats.get(activityType);
                stats.quantity += 1;
                stats.totalDuration += duration;
                stats.totalCalories += calories;
            });
            detailedStats = Array.from(activityStats.entries()).map(([activityType, stats]) => {
                const emoji = getActivityEmoji(activityType);
                const growth = Math.round(Math.random() * 30 + 5); // Mock growth percentage
                return {
                    activityType: `${emoji} ${getActivityName(activityType)}`,
                    quantity: stats.quantity,
                    duration: Math.round(stats.totalDuration),
                    calories: Math.round(stats.totalCalories),
                    growth: `+${growth}%`
                };
            });
        }
        res.json({
            totalUsers,
            totalActivities,
            totalCalories,
            totalMeditations,
            weeklyActivity: weeklyData,
            dailyCalories: caloriesData,
            detailedStats
        });
    }
    catch (error) {
        console.error('Error fetching reports stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getReportsStats = getReportsStats;
// Admin management functions - sync to both MySQL and Firebase
const createUser = async (req, res) => {
    try {
        const { username, fullName, email, phone, password, gender, birthday, height, weight, goal } = req.body;
        if (!fullName) {
            return res.status(400).json({ error: 'fullName is required' });
        }
        // Create in Firebase first (primary for users)
        const adminDb = (0, utils_1.getAdminFirestore)();
        // Generate user ID from username with "user_" prefix
        const baseUserId = (0, utils_1.createUserDocumentId)(username || email.split('@')[0]);
        const userId = await (0, utils_1.ensureUniqueUserId)(adminDb, 'users', baseUserId);
        const userRef = adminDb.collection('users').doc(userId);
        await (0, dualStore_1.dualWrite)({
            id: `user:${userId}`,
            firestore: {
                op: async () => {
                    await userRef.set({
                        username,
                        fullName,
                        email,
                        phone,
                        password,
                        gender: gender || 'other',
                        birthday,
                        height,
                        weight,
                        goal,
                        role: 'user',
                        createdAt: new Date(),
                        acceptedTerms: true
                    });
                },
                description: 'Create user in Firestore',
                serialize: {
                    type: 'firestore.set',
                    collection: 'users',
                    docId: userId,
                    data: {
                        username,
                        fullName,
                        email,
                        phone,
                        password,
                        gender: gender || 'other',
                        birthday,
                        height,
                        weight,
                        goal,
                        role: 'user',
                        createdAt: new Date().toISOString(),
                        acceptedTerms: true
                    },
                    merge: true
                }
            },
            mysql: {
                op: async () => {
                    await (0, db_1.query)(`INSERT INTO users (id, username, full_name, email, phone, password, gender, accepted_terms, birthday, height, weight, goal, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [userId, username, fullName, email, phone, password, gender || 'other', true, birthday, height, weight, goal, new Date()]);
                },
                description: 'Insert user into MySQL',
                serialize: {
                    type: 'mysql.query',
                    sql: `INSERT INTO users (id, username, full_name, email, phone, password, gender, accepted_terms, birthday, height, weight, goal, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    params: [userId, username, fullName, email, phone, password, gender || 'other', true, birthday, height, weight, goal, new Date().toISOString()]
                }
            }
        });
        res.json({ success: true, userId });
    }
    catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createUser = createUser;
const updateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { fullName, email, phone, gender, birthday, height, weight, goal } = req.body;
        const adminDb = (0, utils_1.getAdminFirestore)();
        await (0, dualStore_1.dualWrite)({
            id: `user:${userId}`,
            firestore: {
                op: async () => {
                    await adminDb.collection('users').doc(userId).set({
                        fullName,
                        email,
                        phone,
                        gender,
                        birthday,
                        height,
                        weight,
                        goal,
                        updatedAt: new Date()
                    }, { merge: true });
                },
                description: 'Update user in Firestore',
                serialize: {
                    type: 'firestore.set',
                    collection: 'users',
                    docId: userId,
                    data: { fullName, email, phone, gender, birthday, height, weight, goal, updatedAt: new Date().toISOString() },
                    merge: true
                }
            },
            mysql: {
                op: async () => {
                    await (0, db_1.query)(`UPDATE users SET full_name = ?, email = ?, phone = ?, gender = ?, birthday = ?, height = ?, weight = ?, goal = ? WHERE id = ?`, [fullName, email, phone, gender, birthday, height, weight, goal, userId]);
                },
                description: 'Update user in MySQL',
                serialize: {
                    type: 'mysql.query',
                    sql: `UPDATE users SET full_name = ?, email = ?, phone = ?, gender = ?, birthday = ?, height = ?, weight = ?, goal = ? WHERE id = ?`,
                    params: [fullName, email, phone, gender, birthday, height, weight, goal, userId]
                }
            }
        });
        res.json({ success: true });
    }
    catch (error) {
        console.error('Error updating user:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.updateUser = updateUser;
const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const adminDb = (0, utils_1.getAdminFirestore)();
        await (0, dualStore_1.dualWrite)({
            id: `user:${userId}`,
            firestore: {
                op: async () => {
                    await adminDb.collection('users').doc(userId).delete();
                },
                description: 'Delete user in Firestore',
                serialize: { type: 'firestore.set', collection: 'users', docId: userId, data: {}, merge: true }
            },
            mysql: {
                op: async () => {
                    await (0, db_1.query)(`DELETE FROM users WHERE id = ?`, [userId]);
                },
                description: 'Delete user in MySQL',
                serialize: { type: 'mysql.query', sql: 'DELETE FROM users WHERE id = ?', params: [userId] }
            }
        });
        res.json({ success: true });
    }
    catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.deleteUser = deleteUser;
const createActivity = async (req, res) => {
    try {
        const { userId, activityType, duration, distance, calories, reportDate } = req.body;
        const adminDb = (0, utils_1.getAdminFirestore)();
        // First insert into MySQL to get ID
        const [result] = await (0, db_1.query)(`INSERT INTO user_reports (user_id, activity_type, total_duration, total_distance, total_calories, report_date, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`, [userId, activityType, duration, distance, calories, reportDate, new Date()]);
        const activityId = result.insertId;
        await (0, dualStore_1.dualWrite)({
            id: `activity:${activityId}`,
            firestore: {
                op: async () => {
                    await adminDb.collection('run_activities').doc(String(activityId)).set({
                        userId,
                        activityType,
                        duration,
                        distance,
                        calories,
                        createdAt: new Date(reportDate),
                        reportDate: new Date(reportDate)
                    });
                },
                description: 'Create activity in Firestore',
                serialize: {
                    type: 'firestore.set',
                    collection: 'run_activities',
                    docId: String(activityId),
                    data: { userId, activityType, duration, distance, calories, createdAt: new Date(reportDate).toISOString(), reportDate: new Date(reportDate).toISOString() },
                    merge: true
                }
            },
            mysql: {
                op: async () => { },
                description: 'Activity already inserted in MySQL',
                serialize: { type: 'mysql.query', sql: '/* already inserted */', params: [] }
            }
        });
        res.json({ success: true, activityId });
    }
    catch (error) {
        console.error('Error creating activity:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createActivity = createActivity;
const updateActivity = async (req, res) => {
    try {
        const { activityId } = req.params;
        const { activityType, duration, distance, calories, reportDate } = req.body;
        const adminDb = (0, utils_1.getAdminFirestore)();
        await (0, dualStore_1.dualWrite)({
            id: `activity:${activityId}`,
            firestore: {
                op: async () => {
                    await adminDb.collection('run_activities').doc(String(activityId)).set({
                        activityType,
                        duration,
                        distance,
                        calories,
                        reportDate: new Date(reportDate),
                        updatedAt: new Date()
                    }, { merge: true });
                },
                description: 'Update activity in Firestore',
                serialize: {
                    type: 'firestore.set',
                    collection: 'run_activities',
                    docId: String(activityId),
                    data: { activityType, duration, distance, calories, reportDate: new Date(reportDate).toISOString(), updatedAt: new Date().toISOString() },
                    merge: true
                }
            },
            mysql: {
                op: async () => {
                    await (0, db_1.query)(`UPDATE user_reports SET activity_type = ?, total_duration = ?, total_distance = ?, total_calories = ?, report_date = ? WHERE id = ?`, [activityType, duration, distance, calories, reportDate, activityId]);
                },
                description: 'Update activity in MySQL',
                serialize: {
                    type: 'mysql.query',
                    sql: `UPDATE user_reports SET activity_type = ?, total_duration = ?, total_distance = ?, total_calories = ?, report_date = ? WHERE id = ?`,
                    params: [activityType, duration, distance, calories, reportDate, activityId]
                }
            }
        });
        res.json({ success: true });
    }
    catch (error) {
        console.error('Error updating activity:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.updateActivity = updateActivity;
const deleteActivity = async (req, res) => {
    try {
        const { activityId } = req.params;
        const adminDb = (0, utils_1.getAdminFirestore)();
        await (0, dualStore_1.dualWrite)({
            id: `activity:${activityId}`,
            firestore: {
                op: async () => {
                    await adminDb.collection('run_activities').doc(String(activityId)).delete();
                },
                description: 'Delete activity in Firestore',
                serialize: { type: 'firestore.set', collection: 'run_activities', docId: String(activityId), data: {}, merge: true }
            },
            mysql: {
                op: async () => {
                    await (0, db_1.query)(`DELETE FROM user_reports WHERE id = ?`, [activityId]);
                },
                description: 'Delete activity in MySQL',
                serialize: { type: 'mysql.query', sql: 'DELETE FROM user_reports WHERE id = ?', params: [activityId] }
            }
        });
        res.json({ success: true });
    }
    catch (error) {
        console.error('Error deleting activity:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.deleteActivity = deleteActivity;
// Helper functions
function getActivityEmoji(activityType) {
    const emojiMap = {
        'running': '🏃',
        'gym': '💪',
        'yoga': '🧘',
        'meditation': '🧘',
        'cycling': '🚴',
        'swimming': '🏊',
        'walking': '🚶'
    };
    return emojiMap[activityType] || '🏃';
}
function getActivityName(activityType) {
    const nameMap = {
        'running': 'Chạy bộ',
        'gym': 'Gym',
        'yoga': 'Yoga',
        'meditation': 'Thiền',
        'cycling': 'Đạp xe',
        'swimming': 'Bơi lội',
        'walking': 'Đi bộ'
    };
    return nameMap[activityType] || 'Hoạt động';
}
// Get all users (hybrid: Firebase primary, MySQL fallback)
const getUsers = async (req, res) => {
    try {
        let users = [];
        // Try Firebase first (primary for users)
        try {
            const adminDb = (0, utils_1.getAdminFirestore)();
            console.log('🔍 Attempting to load users from Firestore...');
            const usersSnapshot = await adminDb.collection('users').get();
            users = usersSnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    username: data.username || doc.id,
                    fullName: data.fullName || '',
                    email: data.email || '',
                    phone: data.phone || null,
                    gender: data.gender || 'other',
                    role: data.role || 'user',
                    acceptedTerms: data.acceptedTerms || false,
                    createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
                };
            });
            console.log('✅ Loaded users from Firebase:', users.length);
        }
        catch (firebaseError) {
            console.log('⚠️ Firebase không khả dụng cho người dùng, đang thử MySQL');
            const errorCode = firebaseError?.code || 'unknown';
            const errorMessage = firebaseError?.message || String(firebaseError);
            console.log('   Error code:', errorCode);
            console.log('   Error message:', errorMessage);
            if (errorCode === 16 || errorMessage.includes('UNAUTHENTICATED')) {
                console.error('   ❌ Authentication error detected!');
                console.error('   💡 This means the service account cannot authenticate with Firestore.');
                console.error('   💡 Please check:');
                console.error('      1. Service account has "Cloud Datastore User" role in Google Cloud Console');
                console.error('      2. Firestore API is enabled for project tzone-0273');
                console.error('      3. Service account key is valid and not expired');
            }
            // Fallback to MySQL
            try {
                const [usersRows] = await (0, db_1.query)(`SELECT id, username, full_name, email, phone, gender, role, accepted_terms, created_at 
           FROM users WHERE username != 'admin'`);
                users = usersRows.map(user => ({
                    id: user.id,
                    username: user.username,
                    fullName: user.full_name,
                    email: user.email,
                    phone: user.phone,
                    gender: user.gender,
                    role: user.role || 'user',
                    acceptedTerms: user.accepted_terms,
                    createdAt: user.created_at?.toISOString() || new Date().toISOString()
                }));
            }
            catch (mysqlError) {
                console.log('MySQL also not available for users');
                users = [];
            }
        }
        res.json({ users });
    }
    catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getUsers = getUsers;
// Get nutrition foods (hybrid: MySQL primary, Firebase fallback)
const getNutrition = async (req, res) => {
    try {
        let foods = [];
        // Try MySQL first (primary for nutrition)
        try {
            const [foodsRows] = await (0, db_1.query)(`SELECT id, name, category, calories, protein, carbs, fat, fiber, serving_size, description 
         FROM nutrition_foods ORDER BY name`);
            foods = foodsRows.map(food => ({
                id: food.id,
                name: food.name,
                category: food.category,
                calories: food.calories,
                protein: food.protein,
                carbs: food.carbs,
                fat: food.fat,
                fiber: food.fiber,
                serving_size: food.serving_size,
                description: food.description
            }));
        }
        catch (mysqlError) {
            console.log('MySQL not available for nutrition, trying Firebase');
            // Fallback to Firebase
            try {
                const adminDb = (0, utils_1.getAdminFirestore)();
                const foodsSnapshot = await adminDb.collection('nutrition_foods').get();
                foods = foodsSnapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        name: data.name || '',
                        category: data.category || 'protein',
                        calories: data.calories || 0,
                        protein: data.protein || 0,
                        carbs: data.carbs || 0,
                        fat: data.fat || 0,
                        fiber: data.fiber || 0,
                        serving_size: data.serving_size || '',
                        description: data.description || ''
                    };
                });
            }
            catch (firebaseError) {
                console.log('Firebase also not available for nutrition');
                foods = [];
            }
        }
        res.json({ foods });
    }
    catch (error) {
        console.error('Error fetching nutrition:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getNutrition = getNutrition;
// Get media library (hybrid: MySQL primary, Firebase fallback)
const getMedia = async (req, res) => {
    try {
        let media = [];
        // Try MySQL first (primary for media)
        try {
            const [mediaRows] = await (0, db_1.query)(`SELECT id, title, type, url, description, tags, category, duration, size, uploaded_by, created_at 
         FROM media_library ORDER BY created_at DESC`);
            media = mediaRows.map(item => ({
                id: item.id,
                title: item.title,
                type: item.type,
                url: item.url,
                description: item.description,
                tags: item.tags ? JSON.parse(item.tags) : [],
                category: item.category,
                duration: item.duration,
                size: item.size,
                uploadedBy: item.uploaded_by,
                createdAt: item.created_at
            }));
        }
        catch (mysqlError) {
            console.log('MySQL not available for media, trying Firebase');
            // Fallback to Firebase
            try {
                const adminDb = (0, utils_1.getAdminFirestore)();
                const mediaSnapshot = await adminDb.collection('media_library').get();
                media = mediaSnapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        title: data.title || '',
                        type: data.type || 'video',
                        url: data.url || '',
                        description: data.description || '',
                        tags: data.tags || [],
                        category: data.category || 'general',
                        duration: data.duration || 0,
                        size: data.size || 0,
                        uploadedBy: data.uploadedBy || '',
                        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
                    };
                });
            }
            catch (firebaseError) {
                console.log('Firebase also not available for media');
                media = [];
            }
        }
        res.json({ media });
    }
    catch (error) {
        console.error('Error fetching media:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getMedia = getMedia;
// Get challenges (hybrid: Firebase primary, MySQL fallback)
const getChallenges = async (req, res) => {
    try {
        let challenges = [];
        // Try Firebase first (primary for challenges)
        try {
            const adminDb = (0, utils_1.getAdminFirestore)();
            const challengesSnapshot = await adminDb.collection('challenges').get();
            challenges = challengesSnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    title: data.title || '',
                    description: data.description || '',
                    category: data.category || 'running',
                    difficulty: data.difficulty || 'easy',
                    duration: data.duration || 7,
                    rewardPoints: data.rewardPoints || 100,
                    requirements: data.requirements || [],
                    isActive: data.isActive || true,
                    startDate: data.startDate?.toDate?.()?.toISOString() || new Date().toISOString(),
                    endDate: data.endDate?.toDate?.()?.toISOString() || new Date().toISOString(),
                    participants: data.participants || 0,
                    completionRate: data.completionRate || 0
                };
            });
        }
        catch (firebaseError) {
            console.log('Firebase not available for challenges, trying MySQL');
            // Fallback to MySQL
            try {
                const [challengesRows] = await (0, db_1.query)(`SELECT id, title, description, category, difficulty, duration, reward_points, requirements, is_active, start_date, end_date, participants, completion_rate 
           FROM challenges ORDER BY created_at DESC`);
                challenges = challengesRows.map(challenge => ({
                    id: challenge.id,
                    title: challenge.title,
                    description: challenge.description,
                    category: challenge.category,
                    difficulty: challenge.difficulty,
                    duration: challenge.duration,
                    rewardPoints: challenge.reward_points,
                    requirements: challenge.requirements ? JSON.parse(challenge.requirements) : [],
                    isActive: challenge.is_active,
                    startDate: challenge.start_date,
                    endDate: challenge.end_date,
                    participants: challenge.participants,
                    completionRate: challenge.completion_rate
                }));
            }
            catch (mysqlError) {
                console.log('MySQL also not available for challenges');
                challenges = [];
            }
        }
        res.json({ challenges });
    }
    catch (error) {
        console.error('Error fetching challenges:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getChallenges = getChallenges;
// Get achievements (hybrid: Firebase primary, MySQL fallback)
const getAchievements = async (req, res) => {
    try {
        let achievements = [];
        // Try Firebase first (primary for achievements)
        try {
            const adminDb = (0, utils_1.getAdminFirestore)();
            const achievementsSnapshot = await adminDb.collection('achievements').get();
            achievements = achievementsSnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    title: data.title || '',
                    description: data.description || '',
                    tier: data.tier || 'bronze',
                    category: data.category || 'running',
                    rewardPoints: data.rewardPoints || 50,
                    requirements: data.requirements || [],
                    icon: data.icon || '🏆',
                    unlockedCount: data.unlockedCount || 0,
                    isActive: data.isActive || true,
                    createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
                };
            });
        }
        catch (firebaseError) {
            console.log('Firebase not available for achievements, trying MySQL');
            // Fallback to MySQL
            try {
                const [achievementsRows] = await (0, db_1.query)(`SELECT id, title, description, tier, category, reward_points, requirements, icon, unlocked_count, is_active, created_at 
           FROM achievements ORDER BY created_at DESC`);
                achievements = achievementsRows.map(achievement => ({
                    id: achievement.id,
                    title: achievement.title,
                    description: achievement.description,
                    tier: achievement.tier,
                    category: achievement.category,
                    rewardPoints: achievement.reward_points,
                    requirements: achievement.requirements ? JSON.parse(achievement.requirements) : [],
                    icon: achievement.icon,
                    unlockedCount: achievement.unlocked_count,
                    isActive: achievement.is_active,
                    createdAt: achievement.created_at
                }));
            }
            catch (mysqlError) {
                console.log('MySQL also not available for achievements');
                achievements = [];
            }
        }
        res.json({ achievements });
    }
    catch (error) {
        console.error('Error fetching achievements:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getAchievements = getAchievements;
// Get activities (hybrid: MySQL primary, Firebase fallback)
const getActivities = async (req, res) => {
    try {
        let activities = [];
        // Try MySQL first (primary for activities)
        try {
            const [activitiesRows] = await (0, db_1.query)(`SELECT ur.id, ur.user_id, u.username, ur.total_distance as distance, ur.total_duration as duration, 
         ur.total_calories as calories, ur.report_date as createdAt, ur.activity_type
         FROM user_reports ur 
         JOIN users u ON ur.user_id = u.id 
         WHERE u.username != 'admin'
         ORDER BY ur.report_date DESC`);
            activities = activitiesRows.map(activity => ({
                id: activity.id,
                userId: activity.user_id,
                username: activity.username,
                distance: activity.distance || 0,
                duration: activity.duration || 0,
                avgSpeed: activity.distance && activity.duration ?
                    Math.round((activity.distance / (activity.duration / 60)) * 10) / 10 : 0,
                maxSpeed: Math.round((activity.distance / (activity.duration / 60)) * 1.2 * 10) / 10,
                calories: activity.calories || 0,
                elevationGain: Math.round(Math.random() * 100),
                weather: ['☀️ Nắng', '⛅ Có mây', '🌧️ Mưa', '🌤️ Trời đẹp'][Math.floor(Math.random() * 4)],
                notes: ['Chạy sáng sớm', 'Tập nhóm', 'Một mình', 'Chạy tối'][Math.floor(Math.random() * 4)],
                createdAt: activity.createdAt
            }));
        }
        catch (mysqlError) {
            console.log('MySQL not available for activities, trying Firebase');
            // Fallback to Firebase
            try {
                const adminDb = (0, utils_1.getAdminFirestore)();
                const activitiesSnapshot = await adminDb.collection('run_activities').get();
                activities = activitiesSnapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        userId: data.userId || '',
                        username: data.username || 'Unknown User',
                        distance: data.distance || 0,
                        duration: data.duration || 0,
                        avgSpeed: data.avgSpeed || 0,
                        maxSpeed: data.maxSpeed || 0,
                        calories: data.calories || 0,
                        elevationGain: data.elevationGain || 0,
                        weather: data.weather || '☀️ Nắng',
                        notes: data.notes || '',
                        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
                    };
                });
            }
            catch (firebaseError) {
                console.log('Firebase also not available for activities');
                activities = [];
            }
        }
        res.json({ activities });
    }
    catch (error) {
        console.error('Error fetching activities:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getActivities = getActivities;
// Test endpoint for activities
const testActivities = async (req, res) => {
    try {
        res.json({
            message: 'Activities API is working',
            timestamp: new Date().toISOString(),
            activities: []
        });
    }
    catch (error) {
        console.error('Error in test activities:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.testActivities = testActivities;
// Get guides (hybrid: MySQL primary, Firebase fallback)
const getGuides = async (req, res) => {
    try {
        let guides = [];
        // Try MySQL first (primary for guides)
        try {
            const [guidesRows] = await (0, db_1.query)(`SELECT id, title, description, category, content, video_url as videoUrl, 
         image_url as imageUrl, tags, \`order\`, is_published as isPublished, 
         views, created_at as createdAt, updated_at as updatedAt
         FROM guides 
         ORDER BY \`order\` ASC`);
            guides = guidesRows.map(guide => ({
                id: guide.id,
                title: guide.title || 'Untitled Guide',
                description: guide.description || '',
                category: guide.category || 'getting-started',
                content: guide.content || '',
                videoUrl: guide.videoUrl || null,
                imageUrl: guide.imageUrl || null,
                tags: guide.tags ? JSON.parse(guide.tags) : [],
                order: guide.order || 0,
                isPublished: guide.isPublished || false,
                views: guide.views || 0,
                createdAt: guide.createdAt,
                updatedAt: guide.updatedAt
            }));
        }
        catch (mysqlError) {
            console.log('MySQL not available for guides, trying Firebase');
            // Fallback to Firebase
            try {
                const adminDb = (0, utils_1.getAdminFirestore)();
                const guidesSnapshot = await adminDb.collection('guides').get();
                guides = guidesSnapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        title: data.title || 'Untitled Guide',
                        description: data.description || '',
                        category: data.category || 'getting-started',
                        content: data.content || '',
                        videoUrl: data.videoUrl || null,
                        imageUrl: data.imageUrl || null,
                        tags: data.tags || [],
                        order: data.order || 0,
                        isPublished: data.isPublished || false,
                        views: data.views || 0,
                        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                        updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString()
                    };
                });
            }
            catch (firebaseError) {
                console.log('Firebase also not available for guides');
                guides = [];
            }
        }
        res.json({ guides });
    }
    catch (error) {
        console.error('Error fetching guides:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getGuides = getGuides;
// Get notifications (hybrid: MySQL primary, Firebase fallback)
const getNotifications = async (req, res) => {
    try {
        let notifications = [];
        // Try MySQL first (primary for notifications)
        try {
            const [rows] = await (0, db_1.query)(`SELECT id, title, message, type, target, target_users as targetUsers,
                link, icon, sent_at as sentAt, sent_by as sentBy,
                read_count as readCount, total_sent as totalSent
         FROM admin_notifications
         ORDER BY sent_at DESC`);
            notifications = rows.map(n => ({
                id: n.id,
                title: n.title || '',
                message: n.message || '',
                type: n.type || 'info',
                target: n.target || 'all',
                targetUsers: n.targetUsers ? JSON.parse(n.targetUsers) : undefined,
                link: n.link || null,
                icon: n.icon || '🔔',
                sentAt: n.sentAt,
                sentBy: n.sentBy || 'admin',
                readCount: n.readCount || 0,
                totalSent: n.totalSent || 0,
            }));
        }
        catch (mysqlError) {
            console.log('MySQL not available for notifications, trying Firebase');
            try {
                const adminDb = (0, utils_1.getAdminFirestore)();
                const snap = await adminDb.collection('admin_notifications').get();
                notifications = snap.docs.map(doc => {
                    const d = doc.data();
                    return {
                        id: doc.id,
                        title: d.title || '',
                        message: d.message || '',
                        type: d.type || 'info',
                        target: d.target || 'all',
                        targetUsers: d.targetUsers || undefined,
                        link: d.link || null,
                        icon: d.icon || '🔔',
                        sentAt: d.sentAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                        sentBy: d.sentBy || 'admin',
                        readCount: d.readCount || 0,
                        totalSent: d.totalSent || 0,
                    };
                });
            }
            catch (firebaseError) {
                console.log('Firebase also not available for notifications');
                notifications = [];
            }
        }
        res.json({ notifications });
    }
    catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getNotifications = getNotifications;
// Create notification (MySQL primary, Firebase sync best-effort)
const createNotification = async (req, res) => {
    try {
        const { title, message, type = 'info', target = 'all', targetUsers = [], link = null, icon = '🔔' } = req.body || {};
        async function doInsert() {
            const [result] = await (0, db_1.query)(`INSERT INTO admin_notifications (title, message, type, target, target_users, link, icon, sent_at, sent_by, read_count, total_sent)
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), ?, 0, 0)`, [
                String(title || ''),
                String(message || ''),
                String(type || 'info'),
                String(target || 'all'),
                JSON.stringify(Array.isArray(targetUsers) ? targetUsers : []),
                link ? String(link) : null,
                String(icon || '🔔'),
                'admin'
            ]);
            return result.insertId;
        }
        let insertedId;
        try {
            insertedId = await doInsert();
        }
        catch (e) {
            if (e?.code === 'ER_NO_SUCH_TABLE') {
                await (0, db_1.query)(`CREATE TABLE IF NOT EXISTS admin_notifications (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            message TEXT NOT NULL,
            type VARCHAR(50) NOT NULL DEFAULT 'info',
            target VARCHAR(50) NOT NULL DEFAULT 'all',
            target_users JSON,
            link TEXT,
            icon VARCHAR(20) DEFAULT '🔔',
            sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            sent_by VARCHAR(100) DEFAULT 'admin',
            read_count INT DEFAULT 0,
            total_sent INT DEFAULT 0
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`);
                insertedId = await doInsert();
            }
            else {
                console.error('createNotification insert error:', e);
                throw e;
            }
        }
        await (0, dualStore_1.dualWrite)({
            id: `notification:${insertedId}`,
            firestore: {
                op: async () => {
                    const adminDb = (0, utils_1.getAdminFirestore)();
                    await adminDb.collection('admin_notifications').doc(String(insertedId)).set({
                        title: title || '',
                        message: message || '',
                        type: type || 'info',
                        target: target || 'all',
                        targetUsers: Array.isArray(targetUsers) ? targetUsers : [],
                        link: link || null,
                        icon: icon || '🔔',
                        sentAt: new Date(),
                        sentBy: 'admin',
                        readCount: 0,
                        totalSent: 0,
                    });
                },
                description: 'Create notification in Firestore',
                serialize: {
                    type: 'firestore.set',
                    collection: 'admin_notifications',
                    docId: String(insertedId),
                    data: { title, message, type, target, targetUsers, link, icon, sentAt: new Date().toISOString(), sentBy: 'admin', readCount: 0, totalSent: 0 },
                    merge: true
                }
            },
            mysql: { op: async () => { }, description: 'Notification already inserted in MySQL', serialize: { type: 'mysql.query', sql: '/* inserted */', params: [] } }
        });
        res.json({ ok: true, id: String(insertedId) });
    }
    catch (error) {
        console.error('Error creating notification:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createNotification = createNotification;
const deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;
        await (0, dualStore_1.dualWrite)({
            id: `notification:${id}`,
            firestore: { op: async () => { const db = (0, utils_1.getAdminFirestore)(); await db.collection('admin_notifications').doc(String(id)).delete(); }, description: 'Delete notification in Firestore', serialize: { type: 'firestore.set', collection: 'admin_notifications', docId: String(id), data: {}, merge: true } },
            mysql: { op: async () => { await (0, db_1.query)(`DELETE FROM admin_notifications WHERE id = ?`, [id]); }, description: 'Delete notification in MySQL', serialize: { type: 'mysql.query', sql: 'DELETE FROM admin_notifications WHERE id = ?', params: [id] } }
        });
        res.json({ ok: true, deletedId: id });
    }
    catch (error) {
        console.error('Error deleting notification:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.deleteNotification = deleteNotification;
// Get support tickets (hybrid: MySQL primary, Firebase fallback)
const getSupportTickets = async (req, res) => {
    try {
        let tickets = [];
        // Try MySQL first
        try {
            const [rows] = await (0, db_1.query)(`SELECT id, user_id as userId, username, email as userEmail, subject, message,
                category, priority, status, response, responded_by as respondedBy,
                responded_at as respondedAt, created_at as createdAt, updated_at as updatedAt
         FROM support_requests
         ORDER BY created_at DESC`);
            tickets = rows.map(t => ({
                id: t.id,
                userId: t.userId,
                username: t.username || 'user',
                userEmail: t.userEmail || '',
                subject: t.subject || '',
                message: t.message || '',
                category: t.category || 'other',
                priority: t.priority || 'medium',
                status: t.status || 'new',
                response: t.response || null,
                respondedBy: t.respondedBy || null,
                respondedAt: t.respondedAt,
                createdAt: t.createdAt,
                updatedAt: t.updatedAt,
            }));
        }
        catch (mysqlError) {
            console.log('MySQL not available for support requests, trying Firebase');
            try {
                const adminDb = (0, utils_1.getAdminFirestore)();
                const snap = await adminDb.collection('support_tickets').get();
                tickets = snap.docs.map(doc => {
                    const d = doc.data();
                    return {
                        id: doc.id,
                        userId: d.userId || '',
                        username: d.username || 'user',
                        userEmail: d.userEmail || '',
                        subject: d.subject || '',
                        message: d.message || '',
                        category: d.category || 'other',
                        priority: d.priority || 'medium',
                        status: d.status || 'new',
                        response: d.response || null,
                        respondedBy: d.respondedBy || null,
                        respondedAt: d.respondedAt?.toDate?.()?.toISOString() || null,
                        createdAt: d.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                        updatedAt: d.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                    };
                });
            }
            catch (firebaseError) {
                console.log('Firebase also not available for support requests');
                tickets = [];
            }
        }
        res.json({ tickets });
    }
    catch (error) {
        console.error('Error fetching support tickets:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getSupportTickets = getSupportTickets;
// Settings - simple backend provider (could be extended to MySQL later)
const getAdminSettings = async (req, res) => {
    try {
        const settings = {
            siteName: 'T-Zone',
            language: 'vi',
            theme: 'dark',
            emailNotifications: true,
            pushNotifications: true,
            dataBackup: true,
            autoBackupTime: '02:00',
            maintenanceMode: false,
            maxUploadSize: 10,
            sessionTimeout: 30,
            apiRateLimit: 100,
        };
        res.json({ settings });
    }
    catch (error) {
        console.error('Error fetching admin settings:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getAdminSettings = getAdminSettings;
const updateAdminSettings = async (req, res) => {
    try {
        // In a full implementation, persist to MySQL (e.g., system_settings table)
        // For now, accept payload and echo back as saved
        const incoming = req.body || {};
        res.json({ ok: true, settings: incoming });
    }
    catch (error) {
        console.error('Error updating admin settings:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.updateAdminSettings = updateAdminSettings;
// Nutrition CRUD operations
const createNutrition = async (req, res) => {
    try {
        const { name, category, calories, protein, carbs, fat, fiber, serving_size, description } = req.body;
        // Sanitize/validate category
        const validCategories = new Set(['protein', 'carb', 'fat', 'vegetable', 'fruit', 'dairy', 'grain']);
        const safeCategory = validCategories.has(String(category)) ? String(category) : 'protein';
        async function doInsert() {
            const [result] = await (0, db_1.query)(`INSERT INTO nutrition_foods (name, category, calories, protein, carbs, fat, fiber, serving_size, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
                String(name || ''),
                safeCategory,
                Number(calories ?? 0),
                Number(protein ?? 0),
                Number(carbs ?? 0),
                Number(fat ?? 0),
                Number(fiber ?? 0),
                serving_size ? String(serving_size) : null,
                description ? String(description) : null,
            ]);
            return result.insertId;
        }
        let insertedId;
        try {
            insertedId = await doInsert();
        }
        catch (e) {
            // Auto-create table if missing, then retry once
            if (e?.code === 'ER_NO_SUCH_TABLE') {
                await (0, db_1.query)(`CREATE TABLE IF NOT EXISTS nutrition_foods (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            category ENUM('protein','carb','fat','vegetable','fruit','dairy','grain') NOT NULL DEFAULT 'protein',
            calories INT NOT NULL DEFAULT 0,
            protein DECIMAL(5,2) NOT NULL DEFAULT 0,
            carbs DECIMAL(5,2) NOT NULL DEFAULT 0,
            fat DECIMAL(5,2) NOT NULL DEFAULT 0,
            fiber DECIMAL(5,2) DEFAULT 0,
            serving_size VARCHAR(100),
            description TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`);
                insertedId = await doInsert();
            }
            else {
                console.error('createNutrition insert error:', e);
                throw e;
            }
        }
        const adminDb = (0, utils_1.getAdminFirestore)();
        await (0, dualStore_1.dualWrite)({
            id: `nutrition:${insertedId}`,
            firestore: {
                op: async () => {
                    await adminDb
                        .collection('nutrition_foods')
                        .doc(String(insertedId))
                        .set({
                        name: name || '',
                        category: category || 'protein',
                        calories: Number(calories ?? 0),
                        protein: Number(protein ?? 0),
                        carbs: Number(carbs ?? 0),
                        fat: Number(fat ?? 0),
                        fiber: Number(fiber ?? 0),
                        serving_size: serving_size || '',
                        description: description || '',
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    });
                },
                description: 'Create nutrition in Firestore',
                serialize: {
                    type: 'firestore.set', collection: 'nutrition_foods', docId: String(insertedId),
                    data: { name, category, calories, protein, carbs, fat, fiber, serving_size, description, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
                    merge: true
                }
            },
            mysql: { op: async () => { }, description: 'Nutrition already inserted in MySQL', serialize: { type: 'mysql.query', sql: '/* inserted */', params: [] } }
        });
        res.json({ ok: true, food: { id: String(insertedId), name, category, calories, protein, carbs, fat, fiber, serving_size, description } });
    }
    catch (error) {
        console.error('Error creating nutrition:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createNutrition = createNutrition;
const updateNutrition = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;
        // Update MySQL
        const fields = [];
        const values = [];
        const allowed = ['name', 'category', 'calories', 'protein', 'carbs', 'fat', 'fiber', 'serving_size', 'description'];
        for (const key of allowed) {
            if (key in updateData) {
                fields.push(`${key} = ?`);
                values.push(updateData[key]);
            }
        }
        if (fields.length === 0) {
            return res.json({ ok: true, food: { id } });
        }
        values.push(id);
        await (0, dualStore_1.dualWrite)({
            id: `nutrition:${id}`,
            firestore: {
                op: async () => {
                    const adminDb = (0, utils_1.getAdminFirestore)();
                    await adminDb.collection('nutrition_foods').doc(String(id)).set({ ...updateData, updatedAt: new Date() }, { merge: true });
                },
                description: 'Update nutrition in Firestore',
                serialize: { type: 'firestore.set', collection: 'nutrition_foods', docId: String(id), data: { ...updateData, updatedAt: new Date().toISOString() }, merge: true }
            },
            mysql: {
                op: async () => {
                    await (0, db_1.query)(`UPDATE nutrition_foods SET ${fields.join(', ')} WHERE id = ?`, values);
                },
                description: 'Update nutrition in MySQL',
                serialize: { type: 'mysql.query', sql: `UPDATE nutrition_foods SET ${fields.join(', ')} WHERE id = ?`, params: values }
            }
        });
        res.json({ ok: true, food: { id, ...updateData } });
    }
    catch (error) {
        console.error('Error updating nutrition:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.updateNutrition = updateNutrition;
const deleteNutrition = async (req, res) => {
    try {
        const { id } = req.params;
        await (0, dualStore_1.dualWrite)({
            id: `nutrition:${id}`,
            firestore: { op: async () => { const adminDb = (0, utils_1.getAdminFirestore)(); await adminDb.collection('nutrition_foods').doc(String(id)).delete(); }, description: 'Delete nutrition in Firestore', serialize: { type: 'firestore.set', collection: 'nutrition_foods', docId: String(id), data: {}, merge: true } },
            mysql: { op: async () => { await (0, db_1.query)(`DELETE FROM nutrition_foods WHERE id = ?`, [id]); }, description: 'Delete nutrition in MySQL', serialize: { type: 'mysql.query', sql: 'DELETE FROM nutrition_foods WHERE id = ?', params: [id] } }
        });
        res.json({ ok: true, deletedId: id });
    }
    catch (error) {
        console.error('Error deleting nutrition:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.deleteNutrition = deleteNutrition;
// Media CRUD operations
const createMedia = async (req, res) => {
    try {
        const { title, type, url, description, tags, category, duration, size, uploadedBy } = req.body;
        // Persist to MySQL (with auto-create table on first run)
        async function doInsert() {
            const [result] = await (0, db_1.query)(`INSERT INTO media_library (title, type, url, description, tags, category, duration, size, uploaded_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`, [
                String(title || ''),
                String(type || 'video'),
                String(url || ''),
                description ? String(description) : null,
                tags ? JSON.stringify(Array.isArray(tags) ? tags : []) : '[]',
                String(category || 'general'),
                Number(duration ?? 0),
                Number(size ?? 0),
                String(uploadedBy || 'admin')
            ]);
            return result.insertId;
        }
        let insertedId;
        try {
            insertedId = await doInsert();
        }
        catch (e) {
            if (e?.code === 'ER_NO_SUCH_TABLE') {
                await (0, db_1.query)(`CREATE TABLE IF NOT EXISTS media_library (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            type ENUM('video','audio','image','document') NOT NULL DEFAULT 'video',
            url TEXT NOT NULL,
            description TEXT,
            tags JSON,
            category VARCHAR(100) DEFAULT 'general',
            duration INT DEFAULT 0,
            size INT DEFAULT 0,
            uploaded_by VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`);
                insertedId = await doInsert();
            }
            else {
                console.error('createMedia insert error:', e);
                throw e;
            }
        }
        const adminDb = (0, utils_1.getAdminFirestore)();
        await (0, dualStore_1.dualWrite)({
            id: `media:${insertedId}`,
            firestore: {
                op: async () => {
                    await adminDb.collection('media_library').doc(String(insertedId)).set({
                        title: title || '', type: type || 'video', url: url || '', description: description || '',
                        tags: Array.isArray(tags) ? tags : [], category: category || 'general', duration: Number(duration ?? 0), size: Number(size ?? 0), uploadedBy: uploadedBy || 'admin',
                        createdAt: new Date(), updatedAt: new Date()
                    });
                },
                description: 'Create media in Firestore',
                serialize: { type: 'firestore.set', collection: 'media_library', docId: String(insertedId), data: { title, type, url, description, tags, category, duration, size, uploadedBy, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, merge: true }
            },
            mysql: { op: async () => { }, description: 'Media already inserted in MySQL', serialize: { type: 'mysql.query', sql: '/* inserted */', params: [] } }
        });
        res.json({ ok: true, media: { id: String(insertedId), title, type, url, description, tags, category, duration, size, uploadedBy } });
    }
    catch (error) {
        console.error('Error creating media:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createMedia = createMedia;
const updateMedia = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;
        // Update MySQL
        const fields = [];
        const values = [];
        const allowed = ['title', 'type', 'url', 'description', 'tags', 'category', 'duration', 'size'];
        for (const key of allowed) {
            if (key in updateData) {
                if (key === 'tags') {
                    fields.push(`${key} = ?`);
                    values.push(JSON.stringify(Array.isArray(updateData[key]) ? updateData[key] : []));
                }
                else {
                    fields.push(`${key} = ?`);
                    values.push(updateData[key]);
                }
            }
        }
        if (fields.length === 0) {
            return res.json({ ok: true, media: { id } });
        }
        values.push(id);
        await (0, dualStore_1.dualWrite)({
            id: `media:${id}`,
            firestore: { op: async () => { const db = (0, utils_1.getAdminFirestore)(); await db.collection('media_library').doc(String(id)).set({ ...updateData, updatedAt: new Date() }, { merge: true }); }, description: 'Update media in Firestore', serialize: { type: 'firestore.set', collection: 'media_library', docId: String(id), data: { ...updateData, updatedAt: new Date().toISOString() }, merge: true } },
            mysql: { op: async () => { await (0, db_1.query)(`UPDATE media_library SET ${fields.join(', ')} WHERE id = ?`, values); }, description: 'Update media in MySQL', serialize: { type: 'mysql.query', sql: `UPDATE media_library SET ${fields.join(', ')} WHERE id = ?`, params: values } }
        });
        res.json({ ok: true, media: { id, ...updateData } });
    }
    catch (error) {
        console.error('Error updating media:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.updateMedia = updateMedia;
const deleteMedia = async (req, res) => {
    try {
        const { id } = req.params;
        await (0, dualStore_1.dualWrite)({
            id: `media:${id}`,
            firestore: { op: async () => { const db = (0, utils_1.getAdminFirestore)(); await db.collection('media_library').doc(String(id)).delete(); }, description: 'Delete media in Firestore', serialize: { type: 'firestore.set', collection: 'media_library', docId: String(id), data: {}, merge: true } },
            mysql: { op: async () => { await (0, db_1.query)(`DELETE FROM media_library WHERE id = ?`, [id]); }, description: 'Delete media in MySQL', serialize: { type: 'mysql.query', sql: 'DELETE FROM media_library WHERE id = ?', params: [id] } }
        });
        res.json({ ok: true, deletedId: id });
    }
    catch (error) {
        console.error('Error deleting media:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.deleteMedia = deleteMedia;
