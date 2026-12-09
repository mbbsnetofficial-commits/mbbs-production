"use strict";

const express = require("express");
const router = express.Router();
const mcatStreakController = require("../../controllers/mcat-controllers/mcatStreak.controller");
const { protect } = require("../../middleware/authMiddleware");

// Protected Streak Tracker
router.get("/", protect, mcatStreakController.getStreak.bind(mcatStreakController));
router.post("/record", protect, mcatStreakController.recordActivity.bind(mcatStreakController));

module.exports = router;
