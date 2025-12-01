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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.markUserAsEstablished = markUserAsEstablished;
exports.checkUserState = checkUserState;
exports.updateUserActivity = updateUserActivity;
exports.socialLogin = socialLogin;
exports.registerWithGoogle = registerWithGoogle;
exports.registerWithSocial = registerWithSocial;
exports.adminPasswordLogin = adminPasswordLogin;
const firebase_admin_1 = __importDefault(require("firebase-admin"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const db_1 = require("../config/db");
const utils_1 = require("../utils");
const utils_2 = require("../utils");
const userInit_service_1 = require("../services/userInit.service");
async function register(req, res) {
    const { full_name, email, password, gender, phone, accept, username: usernameRaw } = req.body ?? {};
    // Validation
    const errors = {};
    if (!full_name)
        errors.full_name = 'Vui lòng nhập họ tên';
    if (!email)
        errors.email = 'Vui lòng nhập email';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email)))
        errors.email = 'Email không hợp lệ';
    if (!password)
        errors.password = 'Vui lòng nhập mật khẩu';
    else if (String(password).length < 6)
        errors.password = 'Mật khẩu tối thiểu 6 ký tự';
    if (accept === false)
        errors.accept = 'Bạn cần đồng ý Điều khoản & Chính sách';
    if (Object.keys(errors).length > 0) {
        return res.status(400).json({ message: 'Dữ liệu không hợp lệ', errors });
    }
    try {
        const passwordHash = await bcryptjs_1.default.hash(String(password), 10);
        // Generate username from full_name
        function slugify(input) {
            return input
                .normalize('NFD')
                .replace(/\p{Diacritic}/gu, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_+|_+$/g, '')
                .replace(/_{2,}/g, '_')
                .slice(0, 30);
        }
        async function ensureUniqueUsername(base) {
            let candidate = base || 'user';
            let suffix = 0;
            while (true) {
                const toCheck = suffix === 0 ? candidate : `${candidate}_${suffix}`;
                const [rows] = await (0, db_1.query)('SELECT 1 FROM users WHERE username = ? LIMIT 1', [toCheck]);
                if (rows.length === 0)
                    return toCheck;
                suffix += 1;
            }
        }
        // Check existing user
        const [existing] = await (0, db_1.query)('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
        if (existing.length > 0) {
            return res.status(409).json({ message: 'Email đã được sử dụng.' });
        }
        const baseUsername = slugify(String(usernameRaw || full_name || ''));
        const username = await ensureUniqueUsername(baseUsername);
        // Insert into MySQL using tzone.sql schema
        const [result] = await (0, db_1.query)('INSERT INTO users (username, full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?, ?)', [username, full_name, email, phone ?? null, passwordHash, gender ?? 'other', Boolean(accept)]);
        // Khởi tạo dữ liệu mặc định cho user mới
        try {
            await userInit_service_1.UserInitService.initializeNewUser({
                userId: result.insertId,
                username,
                fullName: full_name,
                email,
                phone: phone ?? null,
                gender: gender ?? 'other'
            });
            // Tạo thông báo chào mừng
            await userInit_service_1.UserInitService.createWelcomeNotification({
                userId: result.insertId,
                username,
                fullName: full_name,
                email,
                phone: phone ?? null,
                gender: gender ?? 'other'
            });
        }
        catch (initError) {
            console.warn('User initialization failed:', initError);
            // Không fail toàn bộ quá trình đăng ký nếu khởi tạo thất bại
        }
        return res.status(201).json({
            message: 'Đăng ký thành công',
            userId: result.insertId,
            username
        });
    }
    catch (err) {
        console.error('Register error:', err);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
    }
}
async function markUserAsEstablished(req, res) {
    try {
        const { username } = req.body;
        if (!username) {
            return res.status(400).json({ message: 'Username is required' });
        }
        await userInit_service_1.UserInitService.markUserAsEstablished(username);
        return res.json({
            message: 'User marked as established successfully',
            username
        });
    }
    catch (error) {
        console.error('Mark user as established error:', error);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
    }
}
async function checkUserState(req, res) {
    try {
        const { username } = req.params;
        if (!username) {
            return res.status(400).json({ message: 'Username is required' });
        }
        const userState = await userInit_service_1.UserInitService.checkUserState(username);
        return res.json({
            message: 'User state retrieved successfully',
            username,
            ...userState
        });
    }
    catch (error) {
        console.error('Check user state error:', error);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
    }
}
async function updateUserActivity(req, res) {
    try {
        const { username, activityType } = req.body;
        if (!username || !activityType) {
            return res.status(400).json({ message: 'Username and activityType are required' });
        }
        await userInit_service_1.UserInitService.updateUserActivity(username, activityType);
        return res.json({
            message: 'User activity updated successfully',
            username,
            activityType
        });
    }
    catch (error) {
        console.error('Update user activity error:', error);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(error) });
    }
}
async function socialLogin(req, res) {
    try {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
        if (!token)
            return res.status(401).json({ message: 'Thiếu token xác thực' });
        const decoded = await firebase_admin_1.default.auth().verifyIdToken(token);
        const email = decoded.email || '';
        if (!email)
            return res.status(400).json({ message: 'Không lấy được email từ token' });
        let full_name = decoded.name || '';
        if (!full_name) {
            try {
                full_name = (await firebase_admin_1.default.auth().getUser(decoded.uid)).displayName || '';
            }
            catch { }
        }
        // Check if user exists
        const [existing] = await (0, db_1.query)('SELECT id, username, full_name, email, phone, gender FROM users WHERE email = ? LIMIT 1', [email]);
        if (existing.length > 0) {
            const u = existing[0];
            return res.json({
                userId: u.id,
                username: u.username,
                fullName: u.full_name,
                email: u.email,
                phone: u.phone,
                gender: u.gender || 'other'
            });
        }
        return res.status(404).json({ message: 'Tài khoản chưa tồn tại. Vui lòng đăng ký trước.' });
    }
    catch (err) {
        console.error('Social login error:', err);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
    }
}
async function registerWithGoogle(req, res) {
    try {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
        if (!token)
            return res.status(401).json({ message: 'Thiếu token xác thực' });
        const decoded = await firebase_admin_1.default.auth().verifyIdToken(token);
        const email = decoded.email || '';
        if (!email)
            return res.status(400).json({ message: 'Không lấy được email từ token' });
        let full_name = decoded.name || '';
        if (!full_name) {
            try {
                full_name = (await firebase_admin_1.default.auth().getUser(decoded.uid)).displayName || '';
            }
            catch { }
        }
        // Check if user already exists in MySQL
        const [existing] = await (0, db_1.query)('SELECT id, username FROM users WHERE email = ? LIMIT 1', [email]);
        if (existing.length > 0) {
            const u = existing[0];
            return res.json({ userId: u.id, username: u.username, email, fullName: full_name });
        }
        // Also check in Firestore to avoid duplicates
        try {
            const db = (0, utils_1.getAdminFirestore)();
            const emailLower = email.toLowerCase().trim();
            // Try query Firestore users collection by email (requires index)
            try {
                const usersSnapshot = await db.collection('users')
                    .where('email', '==', emailLower)
                    .limit(1)
                    .get();
                if (!usersSnapshot.empty) {
                    const firestoreUser = usersSnapshot.docs[0].data();
                    const firestoreUsername = firestoreUser.username || usersSnapshot.docs[0].id;
                    console.log(`⚠️ User with email ${email} already exists in Firestore: ${firestoreUsername}`);
                    // Try to find in MySQL by username from Firestore
                    const [existingByUsername] = await (0, db_1.query)('SELECT id, username FROM users WHERE username = ? LIMIT 1', [firestoreUsername]);
                    if (existingByUsername.length > 0) {
                        const u = existingByUsername[0];
                        return res.json({ userId: u.id, username: u.username, email, fullName: full_name });
                    }
                    // User exists in Firestore but not in MySQL - return existing Firestore user info
                    return res.json({
                        userId: null,
                        username: firestoreUsername,
                        email,
                        fullName: firestoreUser.fullName || full_name,
                        message: 'User exists in Firestore but not in MySQL'
                    });
                }
            }
            catch (queryErr) {
                // If query fails (e.g., missing index), try alternative: check Firebase Authentication
                if (queryErr?.code === 9 || queryErr?.message?.includes('index')) {
                    console.warn('⚠️ Firestore query requires index, trying Firebase Auth check instead');
                    try {
                        // Check if user exists in Firebase Authentication by email
                        const auth = firebase_admin_1.default.auth();
                        const userRecord = await auth.getUserByEmail(emailLower);
                        if (userRecord) {
                            console.log(`⚠️ User with email ${email} already exists in Firebase Auth: ${userRecord.uid}`);
                            // User exists in Firebase Auth - don't create duplicate
                            return res.status(409).json({
                                message: 'Email đã được sử dụng trong Firebase Authentication',
                                email,
                                uid: userRecord.uid
                            });
                        }
                    }
                    catch (authErr) {
                        if (authErr?.code === 'auth/user-not-found') {
                            // User doesn't exist in Firebase Auth, continue with registration
                            console.log('✅ Email not found in Firebase Auth, proceeding with registration');
                        }
                        else {
                            throw authErr;
                        }
                    }
                }
                else {
                    throw queryErr;
                }
            }
        }
        catch (firestoreErr) {
            console.warn('⚠️ Error checking Firestore/Firebase Auth for duplicate email:', firestoreErr);
            // Continue with registration if check fails (better to allow registration than block legitimate users)
        }
        // Generate username
        function slugify(input) {
            return String(input || '')
                .normalize('NFD')
                .replace(/\p{Diacritic}/gu, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_+|_+$/g, '')
                .replace(/_{2,}/g, '_')
                .slice(0, 30) || 'user';
        }
        async function ensureUniqueUsername(base) {
            let candidate = base || 'user';
            let suffix = 0;
            while (true) {
                const toCheck = suffix === 0 ? candidate : `${candidate}_${suffix}`;
                const [rows] = await (0, db_1.query)('SELECT 1 FROM users WHERE username = ? LIMIT 1', [toCheck]);
                if (rows.length === 0)
                    return toCheck;
                suffix += 1;
            }
        }
        const baseUsername = slugify(full_name || email.split('@')[0]);
        const username = await ensureUniqueUsername(baseUsername);
        const passwordHash = await bcryptjs_1.default.hash('social_login', 10);
        // Insert into MySQL
        const [result] = await (0, db_1.query)('INSERT INTO users (username, full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?, ?)', [username, full_name || username, email, null, passwordHash, 'other', true]);
        // Write to Firestore
        try {
            const db = (0, utils_1.getAdminFirestore)();
            // Generate user ID from username with "user_" prefix
            const baseUserId = (0, utils_1.createUserDocumentId)(username || email.split('@')[0]);
            const firestoreUserId = await (0, utils_1.ensureUniqueUserId)(db, 'users', baseUserId);
            await db.collection('users').doc(firestoreUserId).set({
                username,
                fullName: full_name || username,
                email,
                phone: null,
                gender: 'other',
                acceptedTerms: true,
                role: 'user',
                preferences: {},
                progress: { stepsToday: 0, weeklyKm: 0, caloriesMonth: 0 },
                goals: { weeklyRunKm: 0, weeklyMeditationDays: 0, monthlyCalories: 0 },
                mysqlUserId: result.insertId,
                createdAt: firebase_admin_1.default.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        }
        catch (e) {
            console.warn('Firestore write (register-google) failed:', e);
        }
        return res.status(201).json({ userId: result.insertId, username, fullName: full_name || username, email });
    }
    catch (err) {
        console.error('Register with Google error:', err);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
    }
}
async function registerWithSocial(req, res) {
    try {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
        if (!token)
            return res.status(401).json({ message: 'Thiếu token xác thực' });
        const decoded = await firebase_admin_1.default.auth().verifyIdToken(token);
        const email = decoded.email || '';
        if (!email)
            return res.status(400).json({ message: 'Không lấy được email từ token' });
        let full_name = decoded.name || '';
        if (!full_name) {
            try {
                full_name = (await firebase_admin_1.default.auth().getUser(decoded.uid)).displayName || '';
            }
            catch { }
        }
        // Check if user already exists in MySQL
        const [existing] = await (0, db_1.query)('SELECT id, username FROM users WHERE email = ? LIMIT 1', [email]);
        if (existing.length > 0) {
            const u = existing[0];
            return res.json({ userId: u.id, username: u.username, email, fullName: full_name });
        }
        // Also check in Firestore to avoid duplicates
        try {
            const db = (0, utils_1.getAdminFirestore)();
            const emailLower = email.toLowerCase().trim();
            // Try query Firestore users collection by email (requires index)
            try {
                const usersSnapshot = await db.collection('users')
                    .where('email', '==', emailLower)
                    .limit(1)
                    .get();
                if (!usersSnapshot.empty) {
                    const firestoreUser = usersSnapshot.docs[0].data();
                    const firestoreUsername = firestoreUser.username || usersSnapshot.docs[0].id;
                    console.log(`⚠️ User with email ${email} already exists in Firestore: ${firestoreUsername}`);
                    // Try to find in MySQL by username from Firestore
                    const [existingByUsername] = await (0, db_1.query)('SELECT id, username FROM users WHERE username = ? LIMIT 1', [firestoreUsername]);
                    if (existingByUsername.length > 0) {
                        const u = existingByUsername[0];
                        return res.json({ userId: u.id, username: u.username, email, fullName: full_name });
                    }
                    // User exists in Firestore but not in MySQL - return existing Firestore user info
                    return res.json({
                        userId: null,
                        username: firestoreUsername,
                        email,
                        fullName: firestoreUser.fullName || full_name,
                        message: 'User exists in Firestore but not in MySQL'
                    });
                }
            }
            catch (queryErr) {
                // If query fails (e.g., missing index), try alternative: check Firebase Authentication
                if (queryErr?.code === 9 || queryErr?.message?.includes('index')) {
                    console.warn('⚠️ Firestore query requires index, trying Firebase Auth check instead');
                    try {
                        // Check if user exists in Firebase Authentication by email
                        const auth = firebase_admin_1.default.auth();
                        const userRecord = await auth.getUserByEmail(emailLower);
                        if (userRecord) {
                            console.log(`⚠️ User with email ${email} already exists in Firebase Auth: ${userRecord.uid}`);
                            // User exists in Firebase Auth - don't create duplicate
                            return res.status(409).json({
                                message: 'Email đã được sử dụng trong Firebase Authentication',
                                email,
                                uid: userRecord.uid
                            });
                        }
                    }
                    catch (authErr) {
                        if (authErr?.code === 'auth/user-not-found') {
                            // User doesn't exist in Firebase Auth, continue with registration
                            console.log('✅ Email not found in Firebase Auth, proceeding with registration');
                        }
                        else {
                            throw authErr;
                        }
                    }
                }
                else {
                    throw queryErr;
                }
            }
        }
        catch (firestoreErr) {
            console.warn('⚠️ Error checking Firestore/Firebase Auth for duplicate email:', firestoreErr);
            // Continue with registration if check fails (better to allow registration than block legitimate users)
        }
        // Generate username
        function slugify(input) {
            return String(input || '')
                .normalize('NFD')
                .replace(/\p{Diacritic}/gu, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_+|_+$/g, '')
                .replace(/_{2,}/g, '_')
                .slice(0, 30) || 'user';
        }
        async function ensureUniqueUsername(base) {
            let candidate = base || 'user';
            let suffix = 0;
            while (true) {
                const toCheck = suffix === 0 ? candidate : `${candidate}_${suffix}`;
                const [rows] = await (0, db_1.query)('SELECT 1 FROM users WHERE username = ? LIMIT 1', [toCheck]);
                if (rows.length === 0)
                    return toCheck;
                suffix += 1;
            }
        }
        const baseUsername = slugify(full_name || email.split('@')[0]);
        const username = await ensureUniqueUsername(baseUsername);
        const passwordHash = await bcryptjs_1.default.hash('social_login', 10);
        // Insert into MySQL
        const [result] = await (0, db_1.query)('INSERT INTO users (username, full_name, email, phone, password, gender, accepted_terms) VALUES (?, ?, ?, ?, ?, ?, ?)', [username, full_name || username, email, null, passwordHash, 'other', true]);
        // Write to Firestore
        try {
            const db = (0, utils_1.getAdminFirestore)();
            // Generate user ID from username with "user_" prefix
            const baseUserId = (0, utils_1.createUserDocumentId)(username || email.split('@')[0]);
            const firestoreUserId = await (0, utils_1.ensureUniqueUserId)(db, 'users', baseUserId);
            await db.collection('users').doc(firestoreUserId).set({
                username,
                fullName: full_name || username,
                email,
                phone: null,
                gender: 'other',
                acceptedTerms: true,
                role: 'user',
                preferences: {},
                progress: { stepsToday: 0, weeklyKm: 0, caloriesMonth: 0 },
                goals: { weeklyRunKm: 0, weeklyMeditationDays: 0, monthlyCalories: 0 },
                mysqlUserId: result.insertId,
                createdAt: firebase_admin_1.default.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        }
        catch (e) {
            console.warn('Firestore write (register-social) failed:', e);
        }
        return res.status(201).json({ userId: result.insertId, username, fullName: full_name || username, email });
    }
    catch (err) {
        console.error('Register with Social error:', err);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
    }
}
async function adminPasswordLogin(req, res) {
    try {
        const { email, password } = req.body || {};
        if (!email || !password)
            return res.status(400).json({ message: 'Thiếu email hoặc mật khẩu' });
        const [rows] = await (0, db_1.query)('SELECT id, username, password FROM users WHERE email = ? LIMIT 1', [email]);
        if (rows.length === 0)
            return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
        const user = rows[0];
        const ok = await bcryptjs_1.default.compare(String(password), String(user.password || ''));
        if (!ok)
            return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
        const uid = `admin:${user.id}`;
        const app = (0, utils_2.getAdminApp)();
        const { getAuth } = await Promise.resolve().then(() => __importStar(require('firebase-admin/auth')));
        const auth = getAuth(app);
        const customToken = await auth.createCustomToken(uid, { role: 'admin', email });
        return res.json({ token: customToken });
    }
    catch (err) {
        console.error('Admin login error:', err);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
    }
}
