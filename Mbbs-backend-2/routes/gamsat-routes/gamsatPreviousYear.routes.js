"use strict";

const express = require("express");
const router = express.Router();
const gamsatPreviousYearController = require("../../controllers/gamsat-controllers/gamsatPreviousYear.controller");
const { protect } = require("../../middleware/authMiddleware");

// Public Paper Discovery
router.get("/", gamsatPreviousYearController.getPapers.bind(gamsatPreviousYearController));
router.get("/:paperId", gamsatPreviousYearController.getPaperById.bind(gamsatPreviousYearController));

// Protected Previous Year Test Lifecycle
router.post("/:paperId/start", protect, gamsatPreviousYearController.startPaper.bind(gamsatPreviousYearController));
router.post("/submit", protect, gamsatPreviousYearController.submitPaper.bind(gamsatPreviousYearController));

module.exports = router;
