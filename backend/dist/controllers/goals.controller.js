"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserGoals = void 0;
const db_1 = require("../config/db");
const getUserGoals = async (req, res) => {
    try {
        const { username } = req.params;
        // Get user ID from username
        const [userRows] = await (0, db_1.query)('SELECT id FROM users WHERE username = ?', [username]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const userId = userRows[0].id;
        // For now, return default goals since user_goals table might not exist
        // This ensures new users get default values
        const defaultGoals = {
            daily_steps_goal: 10000,
            weekly_minutes_goal: 300,
            monthly_minutes_goal: 900,
            running_goal_minutes: 150,
            meditation_goal_minutes: 100,
            workout_goal_minutes: 100
        };
        res.json(defaultGoals);
    }
    catch (error) {
        console.error('Error fetching user goals:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getUserGoals = getUserGoals;
