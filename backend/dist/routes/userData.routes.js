"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userData_controller_1 = require("../controllers/userData.controller");
const router = (0, express_1.Router)();
// Get user data
router.get('/user-data/:username', userData_controller_1.getUserData);
// Get user steps
router.get('/user-steps/:username', userData_controller_1.getUserSteps);
// Get smartwatch data
router.get('/smartwatch/:username', userData_controller_1.getSmartwatchData);
exports.default = router;
