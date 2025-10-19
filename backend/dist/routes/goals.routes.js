"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const goals_controller_1 = require("../controllers/goals.controller");
const router = (0, express_1.Router)();
router.get('/:username', goals_controller_1.getUserGoals);
exports.default = router;
