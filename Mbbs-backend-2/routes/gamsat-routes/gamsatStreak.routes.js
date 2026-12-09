"use strict";

const express = require("express");
const router = express.Router();
const gamsatStreakController = require("../../controllers/gamsat-controllers/gamsatStreak.controller");
const { protect } = require("../../middleware/authMiddleware");

// Protected Streak Tracker
router.get("/", protect, gamsatStreakController.getStreak.bind(gamsatStreakController));
router.post("/record", protect, gamsatStreakController.recordActivity.bind(gamsatStreakController));

module.exports = router;
