"use strict";

const express = require("express");
const router = express.Router();

const isatTestRoutes = require("./isatTest.routes");
const isatPreviousYearRoutes = require("./isatPreviousYear.routes");
const isatStreakRoutes = require("./isatStreak.routes");

// Sub-path routes mounting under /api/v1/isat (and /api/isat)
router.use("/test", isatTestRoutes);
router.use("/tests", isatTestRoutes); // Alias for /tests/builtin
router.use("/previous-year-tests", isatPreviousYearRoutes);
router.use("/previous-year-questions", isatPreviousYearRoutes);
router.use("/previous-years", isatPreviousYearRoutes);
router.use("/previous-year", isatPreviousYearRoutes);
router.use("/practice-papers", isatPreviousYearRoutes);
router.use("/past-papers", isatPreviousYearRoutes);
router.use("/streaks", isatStreakRoutes);

module.exports = router;
