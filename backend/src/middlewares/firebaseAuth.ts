import type { NextFunction, Request, Response } from 'express';
import admin from 'firebase-admin';
import { getAdminApp } from '../utils';

export interface FirebaseUserRequest extends Request {
  firebaseUser?: { uid: string; email?: string | null; displayName?: string | null };
}

export async function verifyFirebaseAuth(req: Request, res: Response, next: NextFunction) {
  try {
    // Ensure Admin SDK is initialized (reads env or local file)
    try { getAdminApp(); } catch (initErr) {
      // Dev fallback (only non-production): decode token without signature verification
      if (process.env.NODE_ENV !== 'production') {
        const header = req.headers.authorization || '';
        const token = header.startsWith('Bearer ') ? header.slice(7) : undefined;
        if (!token) return res.status(401).json({ message: 'Thiếu token xác thực' });
        try {
          const parts = token.split('.');
          if (parts.length !== 3) throw new Error('JWT không hợp lệ');
          const payloadJson = Buffer.from(parts[1], 'base64').toString('utf8');
          const payload = JSON.parse(payloadJson) as { user_id?: string; uid?: string; email?: string | null; name?: string | null };
          const uid = payload.uid || payload.user_id;
          (req as FirebaseUserRequest).firebaseUser = { uid: uid || 'unknown', email: payload.email ?? null, displayName: payload.name ?? null };
          // eslint-disable-next-line no-console
          console.warn('Dev fallback: using unverified Firebase token payload');
          return next();
        } catch {
          return res.status(401).json({ message: 'Xác thực không hợp lệ (dev fallback failed)' });
        }
      }
      // Production: no fallback
      throw initErr;
    }

    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) return res.status(401).json({ message: 'Thiếu token xác thực' });
    const decoded = await admin.auth().verifyIdToken(token);
    (req as FirebaseUserRequest).firebaseUser = { uid: decoded.uid, email: decoded.email ?? null, displayName: decoded.name ?? null };
    return next();
  } catch (err) {
    const msg = process.env.NODE_ENV === 'development' ? String(err) : 'Xác thực không hợp lệ';
    return res.status(401).json({ message: msg });
  }
}

