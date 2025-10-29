"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const firebaseAuth_1 = require("../middlewares/firebaseAuth");
const db_1 = require("../config/db");
const utils_1 = require("../utils");
const router = (0, express_1.Router)();
// Debug endpoint to check Firebase Auth info
router.get('/debug-auth', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const firebaseUser = req.firebaseUser;
        console.log('🔍 Debug auth - Firebase user:', firebaseUser);
        if (!firebaseUser) {
            return res.status(400).json({ message: 'No Firebase user found' });
        }
        // Get additional info from Firebase Admin
        try {
            const admin = (0, utils_1.getAdminApp)();
            const userRecord = await admin.auth().getUser(firebaseUser.uid);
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
        }
        catch (adminError) {
            console.error('Error getting Firebase Admin user record:', adminError);
            return res.json({
                success: true,
                middlewareUser: firebaseUser,
                adminError: String(adminError)
            });
        }
    }
    catch (err) {
        console.error('Debug auth error:', err);
        return res.status(500).json({ message: 'Debug auth failed', error: String(err) });
    }
});
// Get current user profile from MySQL by email (fallback by username)
router.get('/me', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { email, displayName } = req.firebaseUser || {};
        console.log('🔐 Backend /api/users/me - Firebase user:', { email, displayName });
        if (!email)
            return res.status(400).json({ message: 'Không có email từ token' });
        try {
            // Detect present columns for compatibility across schemas
            const [cols] = await (0, db_1.query)("SHOW COLUMNS FROM users WHERE Field IN ('username','full_name','email','phone','gender','accepted_terms')");
            const has = (name) => cols.some((c) => c.Field === name);
            const hasEmail = has('email');
            if (!hasEmail) {
                return res.status(500).json({ message: "Bảng 'users' thiếu cột 'email'" });
            }
            const selectFields = [
                'id',
                has('username') ? 'username' : 'NULL AS username',
                has('full_name') ? 'full_name' : 'NULL AS full_name',
                'email', // guaranteed by hasEmail
                has('phone') ? 'phone' : 'NULL AS phone',
                has('gender') ? 'gender' : 'NULL AS gender',
                has('accepted_terms') ? 'IFNULL(accepted_terms, 0) AS accepted_terms' : '0 AS accepted_terms'
            ].join(', ');
            console.log('🔍 Searching MySQL for email:', email);
            const [rows] = await (0, db_1.query)(`SELECT ${selectFields} FROM users WHERE email = ? LIMIT 1`, [email]);
            console.log('🗄️ MySQL query result:', rows);
            if (rows.length === 0)
                return res.status(404).json({ message: 'Không tìm thấy người dùng' });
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
        }
        catch (dbError) {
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
    }
    catch (err) {
        // eslint-disable-next-line no-console
        console.error('GET /api/users/me failed:', err);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
    }
});
exports.default = router;
