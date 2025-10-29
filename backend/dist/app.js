"use strict";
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
app.use((0, cors_1.default)({
    origin: [
        'http://localhost:5173',
        'http://localhost:5175',
        'http://localhost:5176', // Frontend port
        'http://localhost:3000',
        'https://tzone-0273.web.app',
        'https://tzone-0273.firebaseapp.com'
    ],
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
    origin: [
        'http://localhost:5173',
        'http://localhost:5175',
        'http://localhost:5176', // Frontend port
        'http://localhost:3000',
        'https://tzone-0273.web.app',
        'https://tzone-0273.firebaseapp.com'
    ],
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
    try {
        await (0, db_2.pingDatabase)();
        // eslint-disable-next-line no-console
        console.log('MySQL connection OK');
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
                const auth = app.auth();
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
        console.error('MySQL connection FAILED:', err);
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
