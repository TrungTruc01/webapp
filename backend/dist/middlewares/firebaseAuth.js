"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyFirebaseAuth = verifyFirebaseAuth;
const firebase_admin_1 = __importDefault(require("firebase-admin"));
const utils_1 = require("../utils");
async function verifyFirebaseAuth(req, res, next) {
    try {
        // Ensure Admin SDK is initialized (reads env or local file)
        try {
            (0, utils_1.getAdminApp)();
        }
        catch (initErr) {
            // Dev fallback (only non-production): decode token without signature verification
            if (process.env.NODE_ENV !== 'production') {
                const header = req.headers.authorization || '';
                const token = header.startsWith('Bearer ') ? header.slice(7) : undefined;
                if (!token) {
                    // No token in dev: assign a temporary local user to keep flows working
                    const devUid = `dev_${(req.ip || 'local').replace(/[^a-zA-Z0-9_]/g, '_')}`;
                    req.firebaseUser = { uid: devUid, email: null, displayName: 'Local Dev' };
                    // eslint-disable-next-line no-console
                    console.warn('Dev fallback: no token provided, using temporary local user:', devUid);
                    return next();
                }
                try {
                    const parts = token.split('.');
                    if (parts.length !== 3)
                        throw new Error('JWT không hợp lệ');
                    const payloadJson = Buffer.from(parts[1], 'base64').toString('utf8');
                    const payload = JSON.parse(payloadJson);
                    const uid = payload.uid || payload.user_id;
                    req.firebaseUser = { uid: uid || 'unknown', email: payload.email ?? null, displayName: payload.name ?? null };
                    // eslint-disable-next-line no-console
                    console.warn('Dev fallback: using unverified Firebase token payload');
                    return next();
                }
                catch {
                    return res.status(401).json({ message: 'Xác thực không hợp lệ (dev fallback failed)' });
                }
            }
            // Production: no fallback
            throw initErr;
        }
        const header = req.headers.authorization || '';
        const token = header.startsWith('Bearer ') ? header.slice(7) : undefined;
        if (!token) {
            if (process.env.NODE_ENV !== 'production') {
                const devUid = `dev_${(req.ip || 'local').replace(/[^a-zA-Z0-9_]/g, '_')}`;
                req.firebaseUser = { uid: devUid, email: null, displayName: 'Local Dev' };
                // eslint-disable-next-line no-console
                console.warn('Dev fallback: no token provided (post-init), using temporary local user:', devUid);
                return next();
            }
            return res.status(401).json({ message: 'Thiếu token xác thực' });
        }
        const decoded = await firebase_admin_1.default.auth().verifyIdToken(token);
        req.firebaseUser = { uid: decoded.uid, email: decoded.email ?? null, displayName: decoded.name ?? null };
        return next();
    }
    catch (err) {
        const msg = process.env.NODE_ENV === 'development' ? String(err) : 'Xác thực không hợp lệ';
        return res.status(401).json({ message: msg });
    }
}
