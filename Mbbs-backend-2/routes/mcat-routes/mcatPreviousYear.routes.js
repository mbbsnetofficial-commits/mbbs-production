"use strict";

const express = require("express");
const router = express.Router();
const mcatPreviousYearController = require("../../controllers/mcat-controllers/mcatPreviousYear.controller");
const { protect } = require("../../middleware/authMiddleware");

// Public Paper Discovery
router.get("/", mcatPreviousYearController.getPapers.bind(mcatPreviousYearController));
router.get("/:paperId", mcatPreviousYearController.getPaperById.bind(mcatPreviousYearController));

// Protected Previous Year Test Lifecycle
router.post("/:paperId/start", protect, mcatPreviousYearController.startPaper.bind(mcatPreviousYearController));
router.post("/submit", protect, mcatPreviousYearController.submitPaper.bind(mcatPreviousYearController));

module.exports = router;
