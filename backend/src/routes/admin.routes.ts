import { Router } from 'express';
import {
  setUserRole,
  getUserInfo,
  createUserMySQL,
  updateUserMySQL,
  deleteUserMySQL,
  setUserRoleMySQL,
} from '../controllers/admin.controller';

const router = Router();

/**
 * Admin routes
 * Note: Add authentication middleware here to protect these routes
 */

// === Existing Firestore-based admin APIs ===
// Set role for a user (admin only, Firestore)
router.post('/set-role', setUserRole);
// Get user info including role (admin only, Firestore)
router.get('/user/:username', getUserInfo);

// === New MySQL (Railway) admin APIs – only INSERT/UPDATE/DELETE/SELECT ===
// Create user in MySQL
router.post('/mysql/users', createUserMySQL);
// Update user in MySQL
router.put('/mysql/users/:id', updateUserMySQL);
// Delete user in MySQL
router.delete('/mysql/users/:id', deleteUserMySQL);
// Set role in MySQL (uses users.role column)
router.post('/mysql/users/set-role', setUserRoleMySQL);

export default router;

