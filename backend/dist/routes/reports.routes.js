"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const reports_controller_1 = require("../controllers/reports.controller");
const router = (0, express_1.Router)();
// Reports routes
router.get('/:username', reports_controller_1.getReportsData);
exports.default = router;
