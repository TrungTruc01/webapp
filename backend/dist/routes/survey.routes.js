"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const firebaseAuth_1 = require("../middlewares/firebaseAuth");
const surveyService_1 = require("../services/surveyService");
const router = express_1.default.Router();
// Sync survey data from Firebase to MySQL
router.post('/sync', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { userId, surveyData } = req.body;
        const user = req.firebaseUser; // From Firebase auth middleware
        if (!userId || !surveyData) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId and surveyData'
            });
        }
        // Validate user can only sync their own data
        if (!user || user.uid !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized: Cannot sync data for another user'
            });
        }
        // Save to MySQL database
        await surveyService_1.mysqlSurveyService.saveSurveyData(userId, surveyData);
        res.json({
            success: true,
            message: 'Survey data synced successfully to MySQL',
            data: {
                userId,
                syncedAt: new Date().toISOString(),
                surveyCompleted: surveyData.survey_completed,
                surveySkipped: surveyData.survey_skipped
            }
        });
    }
    catch (error) {
        console.error('Error syncing survey data:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});
// Get survey data for a user
router.get('/:userId', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const user = req.firebaseUser;
        // Validate user can only access their own data
        if (!user || user.uid !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized: Cannot access data for another user'
            });
        }
        // Get survey data from MySQL
        const surveyData = await surveyService_1.mysqlSurveyService.getSurveyData(userId);
        if (!surveyData) {
            return res.status(404).json({
                success: false,
                message: 'Survey data not found for this user'
            });
        }
        res.json({
            success: true,
            message: 'Survey data retrieved successfully',
            data: {
                userId,
                surveyData,
                retrievedAt: new Date().toISOString()
            }
        });
    }
    catch (error) {
        console.error('Error retrieving survey data:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});
// Update survey data
router.put('/:userId', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const surveyData = req.body;
        const user = req.firebaseUser;
        // Validate user can only update their own data
        if (!user || user.uid !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized: Cannot update data for another user'
            });
        }
        // Update survey data in MySQL
        await surveyService_1.mysqlSurveyService.updateSurveyData(userId, surveyData);
        res.json({
            success: true,
            message: 'Survey data updated successfully',
            data: {
                userId,
                updatedAt: new Date().toISOString()
            }
        });
    }
    catch (error) {
        console.error('Error updating survey data:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});
// Get survey statistics (admin only)
router.get('/admin/statistics', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const user = req.firebaseUser;
        // TODO: Add admin role check
        // For now, allow any authenticated user to access statistics
        const statistics = await surveyService_1.mysqlSurveyService.getSurveyStatistics();
        res.json({
            success: true,
            message: 'Survey statistics retrieved successfully',
            data: {
                statistics,
                generatedAt: new Date().toISOString()
            }
        });
    }
    catch (error) {
        console.error('Error getting survey statistics:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});
exports.default = router;
