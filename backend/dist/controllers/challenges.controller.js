"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserChallenges = exports.getChallenges = void 0;
const db_1 = require("../config/db");
const getChallenges = async (req, res) => {
    try {
        // Get all available challenges from database
        const [challengeRows] = await (0, db_1.query)('SELECT * FROM challenges ORDER BY id DESC');
        // If no challenges in database, return default challenges
        if (challengeRows.length === 0) {
            const defaultChallenges = [
                {
                    id: 1,
                    title: '30 Ngày Chạy Bộ',
                    description: 'Chạy bộ 30 ngày liên tiếp để xây dựng thói quen tốt',
                    type: 'running',
                    duration_days: 30,
                    target_value: 30,
                    target_unit: 'days',
                    points_reward: 500,
                    difficulty: 'medium',
                    category: 'fitness',
                    is_active: true,
                    created_at: new Date(),
                    updated_at: new Date()
                },
                {
                    id: 2,
                    title: '10,000 Bước Mỗi Ngày',
                    description: 'Đạt 10,000 bước mỗi ngày trong 7 ngày',
                    type: 'steps',
                    duration_days: 7,
                    target_value: 10000,
                    target_unit: 'steps',
                    points_reward: 300,
                    difficulty: 'easy',
                    category: 'fitness',
                    is_active: true,
                    created_at: new Date(),
                    updated_at: new Date()
                },
                {
                    id: 3,
                    title: 'Thiền 21 Ngày',
                    description: 'Thiền 15 phút mỗi ngày trong 21 ngày',
                    type: 'meditation',
                    duration_days: 21,
                    target_value: 15,
                    target_unit: 'minutes',
                    points_reward: 400,
                    difficulty: 'medium',
                    category: 'wellness',
                    is_active: true,
                    created_at: new Date(),
                    updated_at: new Date()
                },
                {
                    id: 4,
                    title: 'Yoga 14 Ngày',
                    description: 'Tập yoga 30 phút mỗi ngày trong 14 ngày',
                    type: 'yoga',
                    duration_days: 14,
                    target_value: 30,
                    target_unit: 'minutes',
                    points_reward: 350,
                    difficulty: 'medium',
                    category: 'wellness',
                    is_active: true,
                    created_at: new Date(),
                    updated_at: new Date()
                },
                {
                    id: 5,
                    title: 'Giảm Cân 5kg',
                    description: 'Giảm 5kg trong 30 ngày',
                    type: 'weight_loss',
                    duration_days: 30,
                    target_value: 5,
                    target_unit: 'kg',
                    points_reward: 600,
                    difficulty: 'hard',
                    category: 'health',
                    is_active: true,
                    created_at: new Date(),
                    updated_at: new Date()
                }
            ];
            return res.json({
                message: 'Challenges retrieved successfully',
                challenges: defaultChallenges
            });
        }
        return res.json({
            message: 'Challenges retrieved successfully',
            challenges: challengeRows
        });
    }
    catch (error) {
        console.error('Error fetching challenges:', error);
        return res.status(500).json({
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};
exports.getChallenges = getChallenges;
const getUserChallenges = async (req, res) => {
    try {
        const { username } = req.params;
        // Get user ID from username
        const [userRows] = await (0, db_1.query)('SELECT id FROM users WHERE username = ?', [username]);
        if (userRows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const userId = userRows[0].id;
        // Get user's challenges from database
        const [userChallengeRows] = await (0, db_1.query)(`SELECT 
        uc.*,
        c.title,
        c.description,
        c.target_value,
        c.unit,
        c.start_date,
        c.end_date,
        c.reward_points
       FROM user_challenges uc
       LEFT JOIN challenges c ON uc.challenge_id = c.id
       WHERE uc.user_id = ?
       ORDER BY uc.id DESC`, [userId]);
        // If no user challenges, return empty array
        if (userChallengeRows.length === 0) {
            return res.json({
                message: 'User challenges retrieved successfully',
                userChallenges: []
            });
        }
        return res.json({
            message: 'User challenges retrieved successfully',
            userChallenges: userChallengeRows
        });
    }
    catch (error) {
        console.error('Error fetching user challenges:', error);
        return res.status(500).json({
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};
exports.getUserChallenges = getUserChallenges;
