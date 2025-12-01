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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const env_1 = require("./config/env");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const db_1 = require("./config/db");
const utils_1 = require("./utils");
const db_2 = require("./config/db");
const routes_1 = __importDefault(require("./routes"));
const errorHandler_1 = require("./middlewares/errorHandler");
const app = (0, express_1.default)();
// Configure CORS first, before other middleware
// Parse ALLOWED_ORIGINS: support single origin or comma-separated origins
const getCorsOrigins = () => {
    const defaultOrigins = [
        'http://localhost:5173',
        'http://localhost:5175',
        'http://localhost:5176', // Frontend port
        'http://localhost:3000',
        'https://tzone-0273.web.app',
        'https://tzone-0273.firebaseapp.com'
    ];
    if (env_1.env.allowedOrigins) {
        // Parse comma-separated origins or use single origin
        const customOrigins = env_1.env.allowedOrigins.split(',').map(origin => origin.trim()).filter(Boolean);
        // Merge with defaults, avoiding duplicates
        const allOrigins = [...new Set([...defaultOrigins, ...customOrigins])];
        return allOrigins;
    }
    return defaultOrigins;
};
const corsOrigins = getCorsOrigins();
app.use((0, cors_1.default)({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));
// Temporarily disable Helmet to test CORS
// app.use(helmet({
//   crossOriginEmbedderPolicy: false,
//   contentSecurityPolicy: false
// }));
app.use(express_1.default.json({ limit: '1mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
// Explicitly handle preflight
app.options('*', (0, cors_1.default)({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));
app.use((0, morgan_1.default)(env_1.env.nodeEnv === 'production' ? 'combined' : 'dev'));
app.get('/', (_req, res) => {
    res.json({ message: 'T-Zone API', docs: '/api' });
});
app.get('/health', async (_req, res) => {
    try {
        await (0, db_2.pingDatabase)();
        res.json({ status: 'ok' });
    }
    catch {
        res.status(500).json({ status: 'db_unreachable' });
    }
});
app.use('/api', routes_1.default);
// 404 handler
app.use((_req, res) => {
    res.status(404).json({ error: 'Not Found' });
});
// Centralized error handler
app.use(errorHandler_1.errorHandler);
// Handle port conflicts gracefully
const server = app.listen(env_1.env.port, async () => {
    // eslint-disable-next-line no-console
    console.log(`T-Zone API listening on http://localhost:${env_1.env.port}`);
    // eslint-disable-next-line no-console
    console.log(`Environment: ${env_1.env.nodeEnv}`);
    // eslint-disable-next-line no-console
    console.log(`Database config: host=${env_1.env.db.host}, port=${env_1.env.db.port}, database=${env_1.env.db.database}, user=${env_1.env.db.user}`);
    // eslint-disable-next-line no-console
    console.log(`🔍 Raw DB_HOST from process.env: ${process.env.DB_HOST || 'NOT SET (using default)'}`);
    try {
        await (0, db_2.pingDatabase)();
        // eslint-disable-next-line no-console
        console.log('✅ MySQL connection OK');
        // Seed default admin if configured
        const { email, password, fullName, username } = env_1.env.adminSeed;
        if (email && password) {
            const [existing] = await (0, db_1.query)('SELECT id, username FROM users WHERE email = ? LIMIT 1', [email]);
            let finalUsername = username;
            if (existing.length === 0) {
                const pwdHash = await bcryptjs_1.default.hash(password, 10);
                // Ensure username unique
                let suffix = 0;
                while (true) {
                    const [rows] = await (0, db_1.query)('SELECT 1 FROM users WHERE username = ? LIMIT 1', [finalUsername]);
                    if (rows.length === 0)
                        break;
                    suffix += 1;
                    finalUsername = `${username}_${suffix}`;
                }
                const [result] = await (0, db_1.query)('INSERT INTO users (username, full_name, email, password, gender) VALUES (?, ?, ?, ?, ?)', [finalUsername, fullName, email, pwdHash, 'other']);
            }
            else {
                // Reuse existing username if available
                finalUsername = String(existing[0].username || username);
            }
            // Upsert Firestore admin doc regardless of existence in MySQL
            try {
                const db = (0, utils_1.getAdminFirestore)();
                await db.collection('admin').doc(finalUsername).set({
                    username: finalUsername,
                    fullName,
                    email,
                    role: 'admin'
                }, { merge: true });
            }
            catch { }
            // Ensure Firebase Authentication user exists; if exists, update password
            try {
                const app = (0, utils_1.getAdminApp)();
                // Use firebase-admin v13 auth API
                const { getAuth } = await Promise.resolve().then(() => __importStar(require('firebase-admin/auth')));
                const auth = getAuth(app);
                try {
                    const user = await auth.getUserByEmail(email);
                    await auth.updateUser(user.uid, { password, displayName: fullName });
                }
                catch {
                    await auth.createUser({ email, password, displayName: fullName });
                }
            }
            catch { }
            // eslint-disable-next-line no-console
            console.log('Seeded/updated default admin account:', email);
        }
    }
    catch (err) {
        // eslint-disable-next-line no-console
        console.error('❌ MySQL connection FAILED:', err.message);
        // eslint-disable-next-line no-console
        console.error('Connection details:', {
            host: env_1.env.db.host,
            port: env_1.env.db.port,
            database: env_1.env.db.database,
            user: env_1.env.db.user,
            hasPassword: !!env_1.env.db.password
        });
        if (err.code === 'ECONNREFUSED') {
            // eslint-disable-next-line no-console
            console.error('💡 Tip: Make sure DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME are set correctly');
            if (env_1.env.db.host === '127.0.0.1' || env_1.env.db.host === 'localhost') {
                // eslint-disable-next-line no-console
                console.error('💡 Docker detected: If running in Docker, use:');
                // eslint-disable-next-line no-console
                console.error('   - DB_HOST=db (if using docker-compose)');
                // eslint-disable-next-line no-console
                console.error('   - DB_HOST=host.docker.internal (if MySQL is on host machine)');
            }
            else {
                // eslint-disable-next-line no-console
                console.error('💡 For Render/Cloud: Check your database service connection string');
            }
        }
    }
});
// Handle port conflicts
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Port ${env_1.env.port} is already in use. Please stop the existing process or use a different port.`);
        console.error('To stop existing process, run: netstat -ano | findstr :' + env_1.env.port);
        process.exit(1);
    }
    else {
        console.error('Server error:', err);
        process.exit(1);
    }
});
exports.default = server;
