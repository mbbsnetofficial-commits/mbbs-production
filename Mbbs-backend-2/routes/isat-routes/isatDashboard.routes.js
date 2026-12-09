"use strict";

const express = require("express");
const router = express.Router();
const isatDashboardController = require("../../controllers/isat-controllers/isatDashboard.controller");
const { protect } = require("../../middleware/authMiddleware");

// Public filter metadata
router.get("/isat-learning-report/filters", isatDashboardController.getLearningReportFilters.bind(isatDashboardController));

// Protected Student Dashboard & Learning Report
router.get("/isat-summary", protect, isatDashboardController.getSummary.bind(isatDashboardController));
router.get("/isat-learning-report", protect, isatDashboardController.getLearningReport.bind(isatDashboardController));

module.exports = router;
