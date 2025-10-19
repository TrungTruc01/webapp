"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
router.post('/register', auth_controller_1.register);
// Social login: client sends Firebase ID token (Google sign-in) -> create user if needed
router.post('/social-login', auth_controller_1.socialLogin);
// Explicit register via Google (creates user if not exist)
router.post('/register-google', auth_controller_1.registerWithGoogle);
// Generic register via social providers (use with Facebook)
router.post('/register-social', auth_controller_1.registerWithSocial);
// Admin email/password login without client Recaptcha (server-side verification)
router.post('/admin-password-login', auth_controller_1.adminPasswordLogin);
// Mark user as established (no longer new user)
router.post('/mark-established', auth_controller_1.markUserAsEstablished);
// Check user state (new, active, inactive)
router.get('/user-state/:username', auth_controller_1.checkUserState);
// Update user activity
router.post('/update-activity', auth_controller_1.updateUserActivity);
// Guide users hitting the URL directly in browser (GET)
router.get('/register', (_req, res) => {
    res.status(405).json({ message: 'Vui lòng gọi POST /api/auth/register với JSON body.' });
});
exports.default = router;
