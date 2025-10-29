"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const firebaseAuth_1 = require("../middlewares/firebaseAuth");
const sync_service_1 = require("../services/sync.service");
const utils_1 = require("../utils");
const router = (0, express_1.Router)();
// Đồng bộ user hiện tại
router.post('/user/me', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { uid, email } = req.firebaseUser || {};
        console.log('🔄 Sync /user/me - Firebase user:', { uid, email });
        if (!uid) {
            return res.status(400).json({ message: 'Không có UID từ token' });
        }
        console.log('🔄 Starting full sync for user:', uid);
        await sync_service_1.syncService.fullSyncUser(uid);
        console.log('✅ Full sync completed for user:', uid);
        res.json({ success: true, message: 'Đồng bộ thành công' });
    }
    catch (error) {
        console.error('❌ Sync user error:', error);
        res.status(500).json({ message: 'Lỗi đồng bộ', error: String(error) });
    }
});
// Sửa dữ liệu user bị thiếu
router.post('/user/fix', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { uid } = req.firebaseUser || {};
        if (!uid) {
            return res.status(400).json({ message: 'Không có UID từ token' });
        }
        await sync_service_1.syncService.fixMissingUserData(uid);
        res.json({ success: true, message: 'Sửa dữ liệu thành công' });
    }
    catch (error) {
        console.error('Fix user data error:', error);
        res.status(500).json({ message: 'Lỗi sửa dữ liệu', error: String(error) });
    }
});
// Đồng bộ tất cả users bị thiếu (chỉ admin)
router.post('/all-missing', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const firebaseUser = req.firebaseUser;
        if (!firebaseUser?.uid) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        // Check if user is admin by querying the database
        const db = (0, utils_1.getAdminFirestore)();
        const userDoc = await db.collection('users').where('uid', '==', firebaseUser.uid).limit(1).get();
        if (userDoc.empty || userDoc.docs[0].data().role !== 'admin') {
            return res.status(403).json({ message: 'Chỉ admin mới có quyền thực hiện' });
        }
        const result = await sync_service_1.syncService.syncAllMissingUsers();
        res.json({
            success: true,
            message: 'Đồng bộ tất cả users thành công',
            syncedCount: result.syncedCount,
            errorCount: result.errorCount
        });
    }
    catch (error) {
        console.error('Sync all missing users error:', error);
        res.status(500).json({ message: 'Lỗi đồng bộ tất cả users', error: String(error) });
    }
});
// Đồng bộ workout từ Firebase → MySQL
router.post('/workout', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const firebaseUser = req.firebaseUser;
        const { workoutData } = req.body;
        if (!firebaseUser?.uid) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        if (!workoutData) {
            return res.status(400).json({ message: 'Thiếu dữ liệu workout' });
        }
        await sync_service_1.syncService.syncWorkoutToMySQL(firebaseUser.uid, workoutData);
        res.json({ success: true, message: 'Đồng bộ workout thành công' });
    }
    catch (error) {
        console.error('Sync workout error:', error);
        res.status(500).json({ message: 'Lỗi đồng bộ workout', error: String(error) });
    }
});
// Đồng bộ run activity từ Firebase → MySQL
router.post('/run-activity', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const firebaseUser = req.firebaseUser;
        const { activityData } = req.body;
        if (!firebaseUser?.uid) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        if (!activityData) {
            return res.status(400).json({ message: 'Thiếu dữ liệu run activity' });
        }
        await sync_service_1.syncService.syncRunActivityToMySQL(firebaseUser.uid, activityData);
        res.json({ success: true, message: 'Đồng bộ run activity thành công' });
    }
    catch (error) {
        console.error('Sync run activity error:', error);
        res.status(500).json({ message: 'Lỗi đồng bộ run activity', error: String(error) });
    }
});
// Kiểm tra trạng thái đồng bộ của user
router.get('/status', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { uid } = req.firebaseUser || {};
        if (!uid) {
            return res.status(400).json({ message: 'Không có UID từ token' });
        }
        // Kiểm tra user có trong MySQL không
        const { query } = await Promise.resolve().then(() => __importStar(require('../config/db')));
        const [mysqlUser] = await query('SELECT id, username, email FROM users WHERE id = ? LIMIT 1', [uid]);
        // Kiểm tra user có trong Firestore không
        const { getAdminFirestore } = await Promise.resolve().then(() => __importStar(require('../utils')));
        const db = getAdminFirestore();
        const firestoreUser = await db.collection('users').doc(uid).get();
        res.json({
            success: true,
            status: {
                mysql: mysqlUser.length > 0,
                firestore: firestoreUser.exists,
                fullySynced: mysqlUser.length > 0 && firestoreUser.exists
            },
            user: mysqlUser.length > 0 ? mysqlUser[0] : null
        });
    }
    catch (error) {
        console.error('Check sync status error:', error);
        res.status(500).json({ message: 'Lỗi kiểm tra trạng thái', error: String(error) });
    }
});
exports.default = router;
