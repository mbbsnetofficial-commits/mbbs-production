"use strict";

const express = require("express");
const router = express.Router();
const isatPreviousYearController = require("../../controllers/isat-controllers/isatPreviousYear.controller");
const { protect } = require("../../middleware/authMiddleware");

const { cacheResponse } = require("../../middleware/cache.middleware");

// Public Paper Discovery (cached 120s)
router.get("/", cacheResponse(120), isatPreviousYearController.getPapers.bind(isatPreviousYearController));
router.get("/:paperId", cacheResponse(120), isatPreviousYearController.getPaperById.bind(isatPreviousYearController));

// Protected Previous Year Test Lifecycle
router.post("/:paperId/start", protect, isatPreviousYearController.startPaper.bind(isatPreviousYearController));
router.post("/submit", protect, isatPreviousYearController.submitPaper.bind(isatPreviousYearController));

module.exports = router;
