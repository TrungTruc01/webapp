"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const firebaseAuth_1 = require("../middlewares/firebaseAuth");
const surveyService_1 = require("../services/surveyService");
const utils_1 = require("../utils");
const dualStore_1 = require("../services/dualStore");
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
        const db = (0, utils_1.getAdminFirestore)();
        // Dual write survey to Firestore and MySQL
        await (0, dualStore_1.dualWrite)({
            id: `survey:${userId}`,
            firestore: {
                op: async () => {
                    await db.collection('user_surveys').doc(userId).set({ userId, ...surveyData, syncedAt: new Date().toISOString() }, { merge: true });
                },
                description: 'Save survey to Firestore',
                serialize: {
                    type: 'firestore.set',
                    collection: 'user_surveys',
                    docId: userId,
                    data: { userId, ...surveyData, syncedAt: new Date().toISOString() },
                    merge: true
                }
            },
            mysql: {
                op: async () => {
                    await surveyService_1.mysqlSurveyService.saveSurveyData(userId, surveyData);
                },
                description: 'Save survey to MySQL',
                serialize: {
                    // We do not serialize full SQL here because service contains multiple queries.
                    // Leave mysql serialization empty to re-run via resolver only if needed.
                    type: 'mysql.query',
                    sql: '/* surveyService.saveSurveyData */',
                    params: []
                }
            }
        });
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
        // Improve diagnostics for MySQL errors
        const anyErr = error;
        console.error('Error syncing survey data:', anyErr?.message || anyErr, anyErr);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: anyErr?.message || 'Unknown error',
            code: anyErr?.code,
            errno: anyErr?.errno,
            sqlState: anyErr?.sqlState,
            sqlMessage: anyErr?.sqlMessage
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
        const db = (0, utils_1.getAdminFirestore)();
        await (0, dualStore_1.dualWrite)({
            id: `survey:${userId}`,
            firestore: {
                op: async () => {
                    await db.collection('user_surveys').doc(userId).set({ userId, ...surveyData, updatedAt: new Date().toISOString() }, { merge: true });
                },
                description: 'Update survey in Firestore',
                serialize: {
                    type: 'firestore.set',
                    collection: 'user_surveys',
                    docId: userId,
                    data: { userId, ...surveyData, updatedAt: new Date().toISOString() },
                    merge: true
                }
            },
            mysql: {
                op: async () => {
                    await surveyService_1.mysqlSurveyService.updateSurveyData(userId, surveyData);
                },
                description: 'Update survey in MySQL',
                serialize: {
                    type: 'mysql.query',
                    sql: '/* surveyService.updateSurveyData */',
                    params: []
                }
            }
        });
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
