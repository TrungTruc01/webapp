import { Router } from 'express';
import { verifyFirebaseAuth, FirebaseUserRequest } from '../middlewares/firebaseAuth';
import { query } from '../config/db';
import { getAdminApp } from '../utils';
const cloudinary = require('../utils/cloudinary');

const router = Router();

// Debug endpoint to check Firebase Auth info
router.get('/debug-auth', verifyFirebaseAuth, async (req, res) => {
  try {
    const firebaseUser = (req as FirebaseUserRequest).firebaseUser;
    console.log('🔍 Debug auth - Firebase user:', firebaseUser);
    
    if (!firebaseUser) {
      return res.status(400).json({ message: 'No Firebase user found' });
    }

    // Get additional info from Firebase Admin
    try {
      const app = getAdminApp();
      const { getAuth } = await import('firebase-admin/auth');
      const auth = getAuth(app);
      const userRecord = await auth.getUser(firebaseUser.uid);
      console.log('🔍 Debug auth - Firebase Admin user record:', {
        uid: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName,
        phoneNumber: userRecord.phoneNumber,
        emailVerified: userRecord.emailVerified,
        disabled: userRecord.disabled,
        metadata: {
          creationTime: userRecord.metadata.creationTime,
          lastSignInTime: userRecord.metadata.lastSignInTime
        }
      });
      
      return res.json({
        success: true,
        middlewareUser: firebaseUser,
        adminUserRecord: {
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName,
          phoneNumber: userRecord.phoneNumber,
          emailVerified: userRecord.emailVerified,
          disabled: userRecord.disabled,
          metadata: {
            creationTime: userRecord.metadata.creationTime,
            lastSignInTime: userRecord.metadata.lastSignInTime
          }
        }
      });
    } catch (adminError) {
      console.error('Error getting Firebase Admin user record:', adminError);
      return res.json({
        success: true,
        middlewareUser: firebaseUser,
        adminError: String(adminError)
      });
    }
  } catch (err) {
    console.error('Debug auth error:', err);
    return res.status(500).json({ message: 'Debug auth failed', error: String(err) });
  }
});

// Get current user profile from MySQL by email (fallback by username)
router.get('/me', verifyFirebaseAuth, async (req, res) => {
  try {
    const { email, displayName } = (req as FirebaseUserRequest).firebaseUser || {};
    console.log('🔐 Backend /api/users/me - Firebase user:', { email, displayName });
    if (!email) return res.status(400).json({ message: 'Không có email từ token' });

    try {
      // Detect present columns for compatibility across schemas
      const [cols] = await query<import('mysql2/promise').RowDataPacket[]>(
        "SHOW COLUMNS FROM users WHERE Field IN ('username','full_name','email','phone','gender','accepted_terms')"
      );
      const has = (name: string) => cols.some((c: any) => c.Field === name)
      const hasEmail = has('email')
      if (!hasEmail) {
        return res.status(500).json({ message: "Bảng 'users' thiếu cột 'email'" })
      }

      const selectFields = [
        'id',
        has('username') ? 'username' : 'NULL AS username',
        has('full_name') ? 'full_name' : 'NULL AS full_name',
        'email', // guaranteed by hasEmail
        has('phone') ? 'phone' : 'NULL AS phone',
        has('gender') ? 'gender' : 'NULL AS gender',
        has('accepted_terms') ? 'IFNULL(accepted_terms, 0) AS accepted_terms' : '0 AS accepted_terms'
      ].join(', ')

      console.log('🔍 Searching MySQL for email:', email);
      const [rows] = await query<import('mysql2/promise').RowDataPacket[]>(
        `SELECT ${selectFields} FROM users WHERE email = ? LIMIT 1`,
        [email]
      );
      console.log('🗄️ MySQL query result:', rows);
      
      if (rows.length === 0) return res.status(404).json({ message: 'Không tìm thấy người dùng' });

      const u = rows[0];
      const result = {
        id: u.id,
        username: u.username,
        fullName: u.full_name,
        email: u.email,
        phone: u.phone,
        gender: u.gender,
        acceptedTerms: u.accepted_terms
      };
      console.log('✅ Returning user data:', result);
      return res.json(result);
    } catch (dbError) {
      // Database connection failed - return fallback data from Firebase Auth
      console.warn('Database connection failed, using Firebase Auth fallback:', dbError);
      
      // Generate username from email
      const username = email.split('@')[0];
      
      const fallbackResult = {
        id: null,
        username: username,
        fullName: displayName || '',
        email: email,
        phone: null,
        gender: 'other',
        acceptedTerms: false
      };
      console.log('⚠️ Using fallback data:', fallbackResult);
      return res.json(fallbackResult);
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('GET /api/users/me failed:', err)
    return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
  }
});

router.post('/:userId/avatar', verifyFirebaseAuth, async (req, res) => {
  try {
    const { userId } = req.params;
    const { file } = req.body; // file: base64, url local, ...
    if (!file) return res.status(400).json({ message: 'Thiếu file avatar' });
    // Upload avatar cloudinary folder riêng
    const result = await cloudinary.uploader.upload(file, {
      folder: `user_uploads/${userId}/avatar`,
      use_filename: true,
      unique_filename: false,
      resource_type: 'auto'
    });
    const avatarUrl = result.secure_url;
    // Update MySQL
    await query('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, userId]);
    // Update Firestore nếu muốn
    // const db = getAdminApp().firestore();
    // await db.collection('users').doc(userId).update({ avatarUrl });
    return res.json({ avatarUrl });
  } catch (err) {
    console.error('Lỗi upload avatar:', err);
    return res.status(500).json({ error: String(err) });
  }
});

router.post('/:userId/cover', verifyFirebaseAuth, async (req, res) => {
  try {
    const { userId } = req.params;
    const { file } = req.body;
    if (!file) return res.status(400).json({ message: 'Thiếu file cover' });
    const result = await cloudinary.uploader.upload(file, {
      folder: `user_uploads/${userId}/cover`,
      use_filename: true,
      unique_filename: false,
      resource_type: 'auto'
    });
    const coverUrl = result.secure_url;
    await query('UPDATE users SET cover_url = ? WHERE id = ?', [coverUrl, userId]);
    // Firestore sample cũng tương tự nếu cần
    return res.json({ coverUrl });
  } catch (err) {
    console.error('Lỗi upload cover:', err);
    return res.status(500).json({ error: String(err) });
  }
});

export default router;


