"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
// Centralized error handler
function errorHandler(err, _req, res, _next) {
    const isProd = process.env.NODE_ENV === 'production';
    const payload = {
        error: 'Internal Server Error',
        // Only expose details in non-production
        details: isProd ? undefined : String(err)
    };
    res.status(500).json(payload);
}
