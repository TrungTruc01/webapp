"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const running_controller_1 = require("../controllers/running.controller");
const firebaseAuth_1 = require("../middlewares/firebaseAuth");
const router = (0, express_1.Router)();
// POST /api/running-sessions - Create a new running session
router.post('/sessions', firebaseAuth_1.authenticateToken, running_controller_1.saveRunningSession);
// GET /api/running-sessions - Get running sessions for a user
router.get('/sessions', firebaseAuth_1.authenticateToken, running_controller_1.getRunningSessions);
// GET /api/running-sessions/:id - Get a specific running session
router.get('/sessions/:id', firebaseAuth_1.authenticateToken, running_controller_1.getRunningSessionById);
// PUT /api/running-sessions/:id - Update a running session
router.put('/sessions/:id', firebaseAuth_1.authenticateToken, running_controller_1.updateRunningSession);
// DELETE /api/running-sessions/:id - Delete a running session
router.delete('/sessions/:id', firebaseAuth_1.authenticateToken, running_controller_1.deleteRunningSession);
exports.default = router;
