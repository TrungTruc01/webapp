import { Router } from 'express';
import { verifyFirebaseAuth, FirebaseUserRequest } from '../middlewares/firebaseAuth';
import { syncService } from '../services/sync.service';
import { getAdminFirestore } from '../utils';

const router = Router();

// Đồng bộ user hiện tại
router.post('/user/me', verifyFirebaseAuth, async (req, res) => {
  try {
    const { uid, email } = (req as FirebaseUserRequest).firebaseUser || {};
    console.log('🔄 Sync /user/me - Firebase user:', { uid, email });
    
    if (!uid) {
      return res.status(400).json({ message: 'Không có UID từ token' });
    }

    console.log('🔄 Starting full sync for user:', uid);
    await syncService.fullSyncUser(uid);
    console.log('✅ Full sync completed for user:', uid);
    
    res.json({ success: true, message: 'Đồng bộ thành công' });
  } catch (error) {
    console.error('❌ Sync user error:', error);
    res.status(500).json({ message: 'Lỗi đồng bộ', error: String(error) });
  }
});

// Sửa dữ liệu user bị thiếu
router.post('/user/fix', verifyFirebaseAuth, async (req, res) => {
  try {
    const { uid } = (req as FirebaseUserRequest).firebaseUser || {};
    if (!uid) {
      return res.status(400).json({ message: 'Không có UID từ token' });
    }

    await syncService.fixMissingUserData(uid);
    res.json({ success: true, message: 'Sửa dữ liệu thành công' });
  } catch (error) {
    console.error('Fix user data error:', error);
    res.status(500).json({ message: 'Lỗi sửa dữ liệu', error: String(error) });
  }
});

// Đồng bộ tất cả users bị thiếu (chỉ admin)
router.post('/all-missing', verifyFirebaseAuth, async (req, res) => {
  try {
    const firebaseUser = (req as FirebaseUserRequest).firebaseUser;
    if (!firebaseUser?.uid) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Check if user is admin by querying the database
    const db = getAdminFirestore();
    const userDoc = await db.collection('users').where('uid', '==', firebaseUser.uid).limit(1).get();
    if (userDoc.empty || userDoc.docs[0].data().role !== 'admin') {
      return res.status(403).json({ message: 'Chỉ admin mới có quyền thực hiện' });
    }

    const result = await syncService.syncAllMissingUsers();
    res.json({ 
      success: true, 
      message: 'Đồng bộ tất cả users thành công',
      syncedCount: result.syncedCount,
      errorCount: result.errorCount
    });
  } catch (error) {
    console.error('Sync all missing users error:', error);
    res.status(500).json({ message: 'Lỗi đồng bộ tất cả users', error: String(error) });
  }
});

// Đồng bộ workout từ Firebase → MySQL
router.post('/workout', verifyFirebaseAuth, async (req, res) => {
  try {
    const firebaseUser = (req as FirebaseUserRequest).firebaseUser;
    const { workoutData } = req.body;

    if (!firebaseUser?.uid) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!workoutData) {
      return res.status(400).json({ message: 'Thiếu dữ liệu workout' });
    }

    await syncService.syncWorkoutToMySQL(firebaseUser.uid, workoutData);
    res.json({ success: true, message: 'Đồng bộ workout thành công' });
  } catch (error) {
    console.error('Sync workout error:', error);
    res.status(500).json({ message: 'Lỗi đồng bộ workout', error: String(error) });
  }
});

// Đồng bộ run activity từ Firebase → MySQL
router.post('/run-activity', verifyFirebaseAuth, async (req, res) => {
  try {
    const firebaseUser = (req as FirebaseUserRequest).firebaseUser;
    const { activityData } = req.body;

    if (!firebaseUser?.uid) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!activityData) {
      return res.status(400).json({ message: 'Thiếu dữ liệu run activity' });
    }

    await syncService.syncRunActivityToMySQL(firebaseUser.uid, activityData);
    res.json({ success: true, message: 'Đồng bộ run activity thành công' });
  } catch (error) {
    console.error('Sync run activity error:', error);
    res.status(500).json({ message: 'Lỗi đồng bộ run activity', error: String(error) });
  }
});

// Kiểm tra trạng thái đồng bộ của user
router.get('/status', verifyFirebaseAuth, async (req, res) => {
  try {
    const { uid } = (req as FirebaseUserRequest).firebaseUser || {};
    if (!uid) {
      return res.status(400).json({ message: 'Không có UID từ token' });
    }

    // Kiểm tra user có trong MySQL không
    const { query } = await import('../config/db');
    const [mysqlUser] = await query<import('mysql2/promise').RowDataPacket[]>(
      'SELECT id, username, email FROM users WHERE id = ? LIMIT 1',
      [uid]
    );

    // Kiểm tra user có trong Firestore không
    const { getAdminFirestore } = await import('../utils');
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
  } catch (error) {
    console.error('Check sync status error:', error);
    res.status(500).json({ message: 'Lỗi kiểm tra trạng thái', error: String(error) });
  }
});

export default router;
