"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const smartwatch_controller_1 = require("../controllers/smartwatch.controller");
const router = (0, express_1.Router)();
router.get('/:username', smartwatch_controller_1.getSmartwatchData);
exports.default = router;
