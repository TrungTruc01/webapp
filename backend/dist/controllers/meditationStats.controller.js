"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWeeklyMeditationStats = getWeeklyMeditationStats;
exports.getLongestStreaks = getLongestStreaks;
exports.getMeditationSuggestions = getMeditationSuggestions;
exports.getOverallStats = getOverallStats;
const db_1 = require("../config/db");
/**
 * Get weekly meditation statistics
 */
async function getWeeklyMeditationStats(req, res) {
    try {
        const { startDate, endDate } = req.query;
        // Default to last 7 days if no dates provided
        const start = startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const end = endDate || new Date().toISOString().split('T')[0];
        const [rows] = await (0, db_1.query)(`
      SELECT 
        DATE(session_date) as date,
        DAYNAME(session_date) as day_name,
        SUM(duration_minutes) as total_minutes
      FROM user_meditation_sessions 
      WHERE session_date BETWEEN ? AND ?
      GROUP BY DATE(session_date), DAYNAME(session_date)
      ORDER BY DATE(session_date)
    `, [start, end]);
        // Create a complete week array with default values
        const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
        const weekData = weekDays.map((day, index) => {
            const dayData = rows.find((row) => row.day_name === day);
            return {
                name: dayNames[index],
                value: dayData ? dayData.total_minutes : 0
            };
        });
        return res.json({
            success: true,
            data: weekData,
            period: { start, end }
        });
    }
    catch (err) {
        console.error('Error fetching weekly meditation stats:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch weekly meditation stats',
            error: String(err)
        });
    }
}
/**
 * Get users with longest meditation streaks
 */
async function getLongestStreaks(req, res) {
    try {
        const { limit = 3 } = req.query;
        const [rows] = await (0, db_1.query)(`
      WITH user_streaks AS (
        SELECT 
          user_id,
          session_date,
          ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY session_date) as day_rank,
          session_date - INTERVAL ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY session_date) DAY as streak_start
        FROM user_meditation_sessions
        GROUP BY user_id, session_date
      ),
      streak_groups AS (
        SELECT 
          user_id,
          streak_start,
          COUNT(*) as streak_length
        FROM user_streaks
        GROUP BY user_id, streak_start
      )
      SELECT 
        user_id,
        MAX(streak_length) as max_streak
      FROM streak_groups
      GROUP BY user_id
      ORDER BY max_streak DESC
      LIMIT ?
    `, [parseInt(limit)]);
        // Format the response
        const streaks = rows.map((row, index) => {
            const names = ['Nguyễn A', 'Trần B', 'Lê C', 'Phạm D', 'Hoàng E'];
            return `${names[index] || `User ${row.user_id}`} – ${row.max_streak} ngày`;
        });
        return res.json({
            success: true,
            data: streaks
        });
    }
    catch (err) {
        console.error('Error fetching longest streaks:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch longest streaks',
            error: String(err)
        });
    }
}
/**
 * Get meditation suggestions
 */
async function getMeditationSuggestions(req, res) {
    try {
        // Get current time to determine appropriate suggestions
        const currentHour = new Date().getHours();
        let suggestions = [];
        if (currentHour >= 6 && currentHour < 12) {
            suggestions.push('Gửi thông báo khuyến khích thiền mỗi sáng lúc 7:00.');
        }
        else if (currentHour >= 12 && currentHour < 18) {
            suggestions.push('Gửi thông báo khuyến khích thiền giữa trưa lúc 13:00.');
        }
        else {
            suggestions.push('Gửi thông báo khuyến khích thiền mỗi tối lúc 21:00.');
        }
        // Add more dynamic suggestions based on data
        const [lowActivityUsers] = await (0, db_1.query)(`
      SELECT COUNT(DISTINCT user_id) as inactive_users
      FROM user_meditation_sessions 
      WHERE session_date < DATE_SUB(CURDATE(), INTERVAL 3 DAY)
    `);
        if (lowActivityUsers[0]?.inactive_users > 0) {
            suggestions.push(`Có ${lowActivityUsers[0].inactive_users} người dùng chưa thiền trong 3 ngày qua. Gửi thông báo nhắc nhở.`);
        }
        const [popularMeditations] = await (0, db_1.query)(`
      SELECT m.name, COUNT(ums.meditation_id) as session_count
      FROM meditations m
      LEFT JOIN user_meditation_sessions ums ON m.id = ums.meditation_id
      WHERE ums.session_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY m.id, m.name
      ORDER BY session_count DESC
      LIMIT 1
    `);
        if (popularMeditations.length > 0) {
            suggestions.push(`Bài thiền "${popularMeditations[0].name}" được yêu thích nhất tuần này.`);
        }
        return res.json({
            success: true,
            data: suggestions
        });
    }
    catch (err) {
        console.error('Error fetching meditation suggestions:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch meditation suggestions',
            error: String(err)
        });
    }
}
/**
 * Get overall meditation statistics
 */
async function getOverallStats(req, res) {
    try {
        const [totalSessions] = await (0, db_1.query)(`
      SELECT COUNT(*) as total_sessions
      FROM user_meditation_sessions
    `);
        const [totalMinutes] = await (0, db_1.query)(`
      SELECT SUM(duration_minutes) as total_minutes
      FROM user_meditation_sessions
    `);
        const [activeUsers] = await (0, db_1.query)(`
      SELECT COUNT(DISTINCT user_id) as active_users
      FROM user_meditation_sessions
      WHERE session_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
    `);
        const [todaySessions] = await (0, db_1.query)(`
      SELECT COUNT(*) as today_sessions
      FROM user_meditation_sessions
      WHERE session_date = CURDATE()
    `);
        return res.json({
            success: true,
            data: {
                totalSessions: totalSessions[0]?.total_sessions || 0,
                totalMinutes: totalMinutes[0]?.total_minutes || 0,
                activeUsers: activeUsers[0]?.active_users || 0,
                todaySessions: todaySessions[0]?.today_sessions || 0
            }
        });
    }
    catch (err) {
        console.error('Error fetching overall stats:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch overall stats',
            error: String(err)
        });
    }
}
