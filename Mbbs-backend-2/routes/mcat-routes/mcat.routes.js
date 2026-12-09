"use strict";

const express = require("express");
const router = express.Router();

const mcatTestRoutes = require("./mcatTest.routes");
const mcatPreviousYearRoutes = require("./mcatPreviousYear.routes");
const mcatStreakRoutes = require("./mcatStreak.routes");

// Sub-path routes mounting under /api/v1/mcat (and /api/mcat)
router.use("/test", mcatTestRoutes);
router.use("/tests", mcatTestRoutes); // Alias for /tests/builtin
router.use("/previous-year-tests", mcatPreviousYearRoutes);
router.use("/previous-year-questions", mcatPreviousYearRoutes);
router.use("/previous-years", mcatPreviousYearRoutes);
router.use("/previous-year", mcatPreviousYearRoutes);
router.use("/practice-papers", mcatPreviousYearRoutes);
router.use("/past-papers", mcatPreviousYearRoutes);
router.use("/streaks", mcatStreakRoutes);

module.exports = router;
