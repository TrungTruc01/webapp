import { Router } from 'express';
import { register, socialLogin, registerWithGoogle, registerWithSocial, adminPasswordLogin, markUserAsEstablished, checkUserState, updateUserActivity } from '../controllers/auth.controller';
import { verifyFirebaseAuth } from '../middlewares/firebaseAuth';
import bcrypt from 'bcryptjs';
import { query } from '../config/db';

const router = Router();

router.post('/register', register);
// Social login: client sends Firebase ID token (Google sign-in) -> create user if needed
router.post('/social-login', socialLogin);
// Explicit register via Google (creates user if not exist)
router.post('/register-google', registerWithGoogle);
// Generic register via social providers (use with Facebook)
router.post('/register-social', registerWithSocial);
// Admin email/password login without client Recaptcha (server-side verification)
router.post('/admin-password-login', adminPasswordLogin);
// Mark user as established (no longer new user)
router.post('/mark-established', markUserAsEstablished);
// Check user state (new, active, inactive)
router.get('/user-state/:username', checkUserState);
// Update user activity
router.post('/update-activity', updateUserActivity);

// Guide users hitting the URL directly in browser (GET)
router.get('/register', (_req, res) => {
  res.status(405).json({ message: 'Vui lòng gọi POST /api/auth/register với JSON body.' });
});

export default router;

