"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../config/db");
const auth_routes_1 = __importDefault(require("./auth.routes"));
const users_routes_1 = __importDefault(require("./users.routes"));
const admin_routes_1 = __importDefault(require("./admin.routes"));
const sync_routes_1 = __importDefault(require("./sync.routes"));
const userData_routes_1 = __importDefault(require("./userData.routes"));
const reports_routes_1 = __importDefault(require("./reports.routes"));
const rankings_routes_1 = __importDefault(require("./rankings.routes"));
const challenges_routes_1 = __importDefault(require("./challenges.routes"));
const goals_routes_1 = __importDefault(require("./goals.routes"));
const healthData_routes_1 = __importDefault(require("./healthData.routes"));
const profile_routes_1 = __importDefault(require("./profile.routes"));
const smartwatch_routes_1 = __importDefault(require("./smartwatch.routes"));
const adminDashboard_routes_1 = __importDefault(require("./adminDashboard.routes"));
const router = (0, express_1.Router)();
router.get('/', (_req, res) => {
    res.json({ message: 'Welcome to T-Zone API' });
});
router.get('/db/diagnostics', async (_req, res) => {
    try {
        const info = await (0, db_1.diagnosticQuery)();
        res.json({ status: 'ok', info });
    }
    catch (err) {
        res.status(500).json({ status: 'error', error: String(err) });
    }
});
router.use('/auth', auth_routes_1.default);
router.use('/users', users_routes_1.default);
router.use('/admin', admin_routes_1.default);
router.use('/sync', sync_routes_1.default);
router.use('/', userData_routes_1.default);
router.use('/reports', reports_routes_1.default);
router.use('/rankings', rankings_routes_1.default);
router.use('/challenges', challenges_routes_1.default);
router.use('/goals', goals_routes_1.default);
router.use('/health', healthData_routes_1.default);
router.use('/profile', profile_routes_1.default);
router.use('/smartwatch', smartwatch_routes_1.default);
router.use('/admin-dashboard', adminDashboard_routes_1.default);
exports.default = router;
