"use strict";

const express = require("express");
const router = express.Router();
const gamsatDashboardController = require("../../controllers/gamsat-controllers/gamsatDashboard.controller");
const { protect } = require("../../middleware/authMiddleware");

// Public filter metadata
router.get("/gamsat-learning-report/filters", gamsatDashboardController.getLearningReportFilters.bind(gamsatDashboardController));

// Protected Student Dashboard & Learning Report
router.get("/gamsat-summary", protect, gamsatDashboardController.getSummary.bind(gamsatDashboardController));
router.get("/gamsat-learning-report", protect, gamsatDashboardController.getLearningReport.bind(gamsatDashboardController));

module.exports = router;
