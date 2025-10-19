import { Router } from 'express';
import { setUserRole, getUserInfo } from '../controllers/admin.controller';

const router = Router();

/**
 * Admin routes
 * Note: Add authentication middleware here to protect these routes
 */

// Set role for a user (admin only)
router.post('/set-role', setUserRole);

// Get user info including role (admin only)
router.get('/user/:username', getUserInfo);

export default router;

