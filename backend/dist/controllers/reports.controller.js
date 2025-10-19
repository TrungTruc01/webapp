"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReportsData = void 0;
const db_1 = require("../config/db");
const firebase_admin_1 = __importDefault(require("firebase-admin"));
const getReportsData = async (req, res) => {
    try {
        const { username } = req.params;
        const { scope = 'week' } = req.query;
        // Get user ID from username
        const [userRows] = await (0, db_1.query)('SELECT id FROM users WHERE username = ?', [username]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const userId = userRows[0].id;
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
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        }
        // Get user reports data from MySQL
        const [reportsRows] = await (0, db_1.query)(`SELECT * FROM user_reports 
       WHERE user_id = ? AND report_date >= ? 
       ORDER BY report_date DESC`, [userId, startDate.toISOString().split('T')[0]]);
        // Get user data from Firestore
        const userDoc = await firebase_admin_1.default.firestore().collection('users').doc(username).get();
        const userData = userDoc.exists ? userDoc.data() : {};
        // Process data based on scope
        let weekData = [];
        let monthData = [];
        let categories = [];
        if (scope === 'week') {
            // Generate week data (last 7 days)
            weekData = Array.from({ length: 7 }, (_, i) => {
                const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
                const dayName = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][date.getDay()];
                const dateStr = date.toISOString().split('T')[0];
                // Find report for this day
                const dayReport = reportsRows.find(report => report.report_date === dateStr);
                const totalMinutes = dayReport ? (dayReport.total_duration || 0) : 0;
                return {
                    name: dayName,
                    min: totalMinutes
                };
            }).reverse();
            // Generate categories data from user_reports
            const runningMinutes = reportsRows
                .filter(report => report.activity_type === 'running')
                .reduce((sum, report) => sum + (report.total_duration || 0), 0);
            const meditationMinutes = reportsRows
                .filter(report => report.activity_type === 'meditation')
                .reduce((sum, report) => sum + (report.total_duration || 0), 0);
            const yogaMinutes = reportsRows
                .filter(report => report.activity_type === 'yoga')
                .reduce((sum, report) => sum + (report.total_duration || 0), 0);
            categories = [
                {
                    label: '🏃 Chạy bộ',
                    min: runningMinutes,
                    percent: Math.min((runningMinutes / 120) * 100, 100),
                    gradient: 'linear-gradient(135deg, #00FFAA 0%, #0D0F10 100%)'
                },
                {
                    label: '🧘 Thiền',
                    min: meditationMinutes,
                    percent: Math.min((meditationMinutes / 60) * 100, 100),
                    gradient: 'linear-gradient(135deg, #FF8C42 0%, #0D0F10 100%)'
                },
                {
                    label: '🧍 Yoga',
                    min: yogaMinutes,
                    percent: Math.min((yogaMinutes / 45) * 100, 100),
                    gradient: 'linear-gradient(135deg, #4A90E2 0%, #0D0F10 100%)'
                }
            ];
        }
        else if (scope === 'month') {
            // Generate month data (last 4 weeks)
            monthData = Array.from({ length: 4 }, (_, i) => {
                const weekStart = new Date(now.getTime() - (i + 1) * 7 * 24 * 60 * 60 * 1000);
                const weekEnd = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
                // Find reports for this week
                const weekReports = reportsRows.filter(report => {
                    const reportDate = new Date(report.report_date);
                    return reportDate >= weekStart && reportDate < weekEnd;
                });
                const totalMinutes = weekReports.reduce((sum, report) => {
                    return sum + (report.total_duration || 0);
                }, 0);
                return {
                    name: `Tuần ${4 - i}`,
                    min: totalMinutes
                };
            }).reverse();
        }
        return res.json({
            message: 'Reports data retrieved successfully',
            weekData,
            monthData,
            categories,
            activities: reportsRows,
            userData: {
                totalPoints: userData?.achievements?.totalPoints || 0,
                streak: userData?.progress?.streak || 0,
                totalMinutes: userData?.progress?.totalMinutes || 0
            }
        });
    }
    catch (error) {
        console.error('Error fetching reports data:', error);
        return res.status(500).json({
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};
exports.getReportsData = getReportsData;
