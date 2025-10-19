"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const challenges_controller_1 = require("../controllers/challenges.controller");
const router = (0, express_1.Router)();
// Challenges routes
router.get('/', challenges_controller_1.getChallenges);
router.get('/user-challenges/:username', challenges_controller_1.getUserChallenges);
exports.default = router;
