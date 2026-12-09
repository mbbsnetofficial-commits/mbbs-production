"use strict";

const express = require("express");
const router = express.Router();
const isatStreakController = require("../../controllers/isat-controllers/isatStreak.controller");
const { protect } = require("../../middleware/authMiddleware");

// Protected Streak Tracker
router.get("/", protect, isatStreakController.getStreak.bind(isatStreakController));
router.post("/record", protect, isatStreakController.recordActivity.bind(isatStreakController));

module.exports = router;
