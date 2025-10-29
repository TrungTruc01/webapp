"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
// Simple test API endpoint
const express_1 = require("express");
const router = (0, express_1.Router)();
// Test endpoint - không cần authentication
router.get('/test', (_req, res) => {
    res.json({
        message: 'T-Zone API is working!',
        timestamp: new Date().toISOString(),
        status: 'success',
        version: '1.0.0'
    });
});
// Health check endpoint
router.get('/health', (_req, res) => {
    res.json({
        status: 'healthy',
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});
// User info endpoint (cần authentication)
router.get('/user-info', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No valid token provided' });
        }
        const token = authHeader.split(' ')[1];
        // Import Firebase Admin
        const { getAdminApp } = await Promise.resolve().then(() => __importStar(require('../utils')));
        const app = getAdminApp();
        const auth = app.auth();
        // Verify token
        const decodedToken = await auth.verifyIdToken(token);
        res.json({
            uid: decodedToken.uid,
            email: decodedToken.email,
            name: decodedToken.name,
            message: 'User authenticated successfully'
        });
    }
    catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
});
exports.default = router;
