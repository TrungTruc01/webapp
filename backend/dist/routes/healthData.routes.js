"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const healthData_controller_1 = require("../controllers/healthData.controller");
const router = (0, express_1.Router)();
router.get('/:username', healthData_controller_1.getHealthData);
exports.default = router;
