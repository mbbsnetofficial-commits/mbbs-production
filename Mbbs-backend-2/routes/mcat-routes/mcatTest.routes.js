"use strict";

const express = require("express");
const router = express.Router();
const mcatTestController = require("../../controllers/mcat-controllers/mcatTest.controller");
const { protect } = require("../../middleware/authMiddleware");

// Public / Discovery Endpoints
router.get("/sections", mcatTestController.getSections.bind(mcatTestController));
router.get("/topics", mcatTestController.getTopics.bind(mcatTestController));
router.get("/filters", mcatTestController.getFilters.bind(mcatTestController));
router.get("/questions", mcatTestController.getQuestions.bind(mcatTestController));
router.get("/builtin", mcatTestController.getBuiltInTests.bind(mcatTestController));

// Protected Student Test Engine Endpoints
router.post("/custom/save", protect, mcatTestController.saveCustomTest.bind(mcatTestController));
router.post("/start", protect, mcatTestController.startTest.bind(mcatTestController));
router.get("/sessions/:sessionId", protect, mcatTestController.getSession.bind(mcatTestController));
router.patch("/sessions/:sessionId", protect, mcatTestController.autosave.bind(mcatTestController));
router.post("/submit", protect, mcatTestController.submitTest.bind(mcatTestController));
router.get("/sessions/:sessionId/result", protect, mcatTestController.getResult.bind(mcatTestController));
router.get("/history", protect, mcatTestController.getHistory.bind(mcatTestController));

module.exports = router;
