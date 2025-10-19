"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setUserRole = setUserRole;
exports.getUserInfo = getUserInfo;
const utils_1 = require("../utils");
/**
 * Set admin role for a user
 * Admin only endpoint
 */
async function setUserRole(req, res) {
    try {
        const { username, role } = req.body;
        if (!username) {
            return res.status(400).json({ message: 'Username is required' });
        }
        if (!role || !['user', 'admin'].includes(role)) {
            return res.status(400).json({ message: 'Invalid role. Must be: user or admin' });
        }
        const db = (0, utils_1.getAdminFirestore)();
        const userRef = db.collection('users').doc(username);
        const doc = await userRef.get();
        if (!doc.exists) {
            return res.status(404).json({ message: `User not found: ${username}` });
        }
        await userRef.update({ role });
        return res.json({
            message: `Role updated successfully`,
            username,
            role,
            email: doc.data()?.email
        });
    }
    catch (err) {
        return res.status(500).json({ message: 'Server error', error: String(err) });
    }
}
/**
 * Get user info including role
 * Admin only endpoint
 */
async function getUserInfo(req, res) {
    try {
        const { username } = req.params;
        if (!username) {
            return res.status(400).json({ message: 'Username is required' });
        }
        const db = (0, utils_1.getAdminFirestore)();
        const userRef = db.collection('users').doc(username);
        const doc = await userRef.get();
        if (!doc.exists) {
            return res.status(404).json({ message: `User not found: ${username}` });
        }
        const data = doc.data();
        return res.json({
            username,
            email: data?.email,
            fullName: data?.fullName,
            role: data?.role || 'user',
            phone: data?.phone,
            gender: data?.gender,
            createdAt: data?.createdAt
        });
    }
    catch (err) {
        return res.status(500).json({ message: 'Server error', error: String(err) });
    }
}
