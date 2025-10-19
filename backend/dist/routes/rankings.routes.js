"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const rankings_controller_1 = require("../controllers/rankings.controller");
const router = (0, express_1.Router)();
// Rankings routes
router.get('/', rankings_controller_1.getRankings);
exports.default = router;
