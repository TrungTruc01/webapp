"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const admin_controller_1 = require("../controllers/admin.controller");
const router = (0, express_1.Router)();
/**
 * Admin routes
 * Note: Add authentication middleware here to protect these routes
 */
// === Existing Firestore-based admin APIs ===
// Set role for a user (admin only, Firestore)
router.post('/set-role', admin_controller_1.setUserRole);
// Get user info including role (admin only, Firestore)
router.get('/user/:username', admin_controller_1.getUserInfo);
// === New MySQL (Railway) admin APIs – only INSERT/UPDATE/DELETE/SELECT ===
// Create user in MySQL
router.post('/mysql/users', admin_controller_1.createUserMySQL);
// Update user in MySQL
router.put('/mysql/users/:id', admin_controller_1.updateUserMySQL);
// Delete user in MySQL
router.delete('/mysql/users/:id', admin_controller_1.deleteUserMySQL);
// Set role in MySQL (uses users.role column)
router.post('/mysql/users/set-role', admin_controller_1.setUserRoleMySQL);
exports.default = router;
