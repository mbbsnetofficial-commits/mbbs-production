"use strict";

const express = require("express");
const router = express.Router();
const mcatDashboardController = require("../../controllers/mcat-controllers/mcatDashboard.controller");
const { protect } = require("../../middleware/authMiddleware");

// Public filter metadata
router.get("/mcat-learning-report/filters", mcatDashboardController.getLearningReportFilters.bind(mcatDashboardController));

// Protected Student Dashboard & Learning Report
router.get("/mcat-summary", protect, mcatDashboardController.getSummary.bind(mcatDashboardController));
router.get("/mcat-learning-report", protect, mcatDashboardController.getLearningReport.bind(mcatDashboardController));

module.exports = router;
