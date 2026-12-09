"use strict";

const express = require("express");
const router = express.Router();

const gamsatTestRoutes = require("./gamsatTest.routes");
const gamsatPreviousYearRoutes = require("./gamsatPreviousYear.routes");
const gamsatStreakRoutes = require("./gamsatStreak.routes");

// Sub-path routes mounting under /api/v1/gamsat (and /api/gamsat)
router.use("/test", gamsatTestRoutes);
router.use("/tests", gamsatTestRoutes); // Alias for /tests/builtin
router.use("/previous-year-tests", gamsatPreviousYearRoutes);
router.use("/previous-year-questions", gamsatPreviousYearRoutes);
router.use("/previous-years", gamsatPreviousYearRoutes);
router.use("/previous-year", gamsatPreviousYearRoutes);
router.use("/practice-papers", gamsatPreviousYearRoutes);
router.use("/past-papers", gamsatPreviousYearRoutes);
router.use("/streaks", gamsatStreakRoutes);

// Mount core test & custom test builder engine directly on root & aliases
router.use("/custom-test", gamsatTestRoutes);
router.use("/custom-tests", gamsatTestRoutes);
router.use("/custom", gamsatTestRoutes);
router.use("/", gamsatTestRoutes);

module.exports = router;
