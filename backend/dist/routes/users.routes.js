"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const firebaseAuth_1 = require("../middlewares/firebaseAuth");
const db_1 = require("../config/db");
const router = (0, express_1.Router)();
// Get current user profile from MySQL by email (fallback by username)
router.get('/me', firebaseAuth_1.verifyFirebaseAuth, async (req, res) => {
    try {
        const { email } = req.firebaseUser || {};
        if (!email)
            return res.status(400).json({ message: 'Không có email từ token' });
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
        const [rows] = await (0, db_1.query)(`SELECT ${selectFields} FROM users WHERE email = ? LIMIT 1`, [email]);
        if (rows.length === 0)
            return res.status(404).json({ message: 'Không tìm thấy người dùng' });
        const u = rows[0];
        return res.json({
            id: u.id,
            username: u.username,
            fullName: u.full_name,
            email: u.email,
            phone: u.phone,
            gender: u.gender,
            acceptedTerms: u.accepted_terms
        });
    }
    catch (err) {
        // eslint-disable-next-line no-console
        console.error('GET /api/users/me failed:', err);
        return res.status(500).json({ message: 'Lỗi máy chủ', error: String(err) });
    }
});
exports.default = router;
