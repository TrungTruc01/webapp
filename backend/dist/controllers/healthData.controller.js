"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHealthData = void 0;
const db_1 = require("../config/db");
const getHealthData = async (req, res) => {
    try {
        const { username } = req.params;
        // Get user ID from username
        const [userRows] = await (0, db_1.query)('SELECT id FROM users WHERE username = ?', [username]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const userId = userRows[0].id;
        // Get today's health data from user_reports
        const today = new Date().toISOString().split('T')[0];
        const [reportsRows] = await (0, db_1.query)('SELECT * FROM user_reports WHERE user_id = ? AND report_date = ?', [userId, today]);
        // If no data for today, return default values
        if (reportsRows.length === 0) {
            const defaultHealthData = {
                heartRate: {
                    current: 0,
                    resting: 0,
                    max: 0,
                    chartData: []
                },
                steps: {
                    total: 0,
                    today: 0,
                    goal: 10000
                },
                other: {
                    calories: 0,
                    minutes: 0
                }
            };
            return res.json(defaultHealthData);
        }
        // Calculate totals from today's reports
        const totalSteps = reportsRows.reduce((sum, report) => sum + (report.total_steps || 0), 0);
        const totalCalories = reportsRows.reduce((sum, report) => sum + (report.total_calories || 0), 0);
        const totalMinutes = reportsRows.reduce((sum, report) => sum + (report.total_duration || 0), 0);
        const avgHeartRate = reportsRows.reduce((sum, report) => sum + (report.heart_rate_avg || 0), 0) / reportsRows.length;
        const maxHeartRate = Math.max(...reportsRows.map(report => report.heart_rate_max || 0));
        // Generate chart data for the last 7 days
        const chartData = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            const [dayReports] = await (0, db_1.query)('SELECT AVG(heart_rate_avg) as avg_hr FROM user_reports WHERE user_id = ? AND report_date = ?', [userId, dateStr]);
            chartData.push({
                x: 7 - i,
                y: dayReports[0]?.avg_hr ? Math.round(dayReports[0].avg_hr) : 0
            });
        }
        const healthData = {
            heartRate: {
                current: Math.round(avgHeartRate) || 0,
                resting: Math.round(avgHeartRate * 0.8) || 0,
                max: maxHeartRate || 0,
                chartData: chartData
            },
            steps: {
                total: totalSteps,
                today: totalSteps,
                goal: 10000
            },
            other: {
                calories: totalCalories,
                minutes: totalMinutes
            }
        };
        res.json(healthData);
    }
    catch (error) {
        console.error('Error fetching health data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getHealthData = getHealthData;
