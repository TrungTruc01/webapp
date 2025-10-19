"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const admin_controller_1 = require("../controllers/admin.controller");
const router = (0, express_1.Router)();
/**
 * Admin routes
 * Note: Add authentication middleware here to protect these routes
 */
// Set role for a user (admin only)
router.post('/set-role', admin_controller_1.setUserRole);
// Get user info including role (admin only)
router.get('/user/:username', admin_controller_1.getUserInfo);
exports.default = router;
