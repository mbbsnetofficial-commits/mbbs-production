"use strict";

const express = require("express");
const router = express.Router();
const isatTestController = require("../../controllers/isat-controllers/isatTest.controller");
const { protect } = require("../../middleware/authMiddleware");

// Public / Discovery Endpoints
router.get("/sections", isatTestController.getSections.bind(isatTestController));
router.get("/topics", isatTestController.getTopics.bind(isatTestController));
router.get("/filters", isatTestController.getFilters.bind(isatTestController));
router.get("/questions", isatTestController.getQuestions.bind(isatTestController));
router.get("/builtin", isatTestController.getBuiltInTests.bind(isatTestController));

// Protected Student Test Engine Endpoints
router.post("/custom/save", protect, isatTestController.saveCustomTest.bind(isatTestController));
router.post("/start", protect, isatTestController.startTest.bind(isatTestController));
router.get("/sessions/:sessionId", protect, isatTestController.getSession.bind(isatTestController));
router.patch("/sessions/:sessionId", protect, isatTestController.autosave.bind(isatTestController));
router.post("/submit", protect, isatTestController.submitTest.bind(isatTestController));
router.get("/sessions/:sessionId/result", protect, isatTestController.getResult.bind(isatTestController));
router.get("/history", protect, isatTestController.getHistory.bind(isatTestController));

module.exports = router;
