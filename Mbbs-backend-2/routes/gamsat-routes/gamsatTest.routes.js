"use strict";

const express = require("express");
const router = express.Router();
const gamsatTestController = require("../../controllers/gamsat-controllers/gamsatTest.controller");
const { protect } = require("../../middleware/authMiddleware");

// Public / Discovery Endpoints
router.get("/sections", gamsatTestController.getSections.bind(gamsatTestController));
router.get("/topics", gamsatTestController.getTopics.bind(gamsatTestController));
router.get("/filters", gamsatTestController.getFilters.bind(gamsatTestController));
router.get("/questions", gamsatTestController.getQuestions.bind(gamsatTestController));
router.get("/builtin", protect, gamsatTestController.getBuiltInTests.bind(gamsatTestController));

// Protected Student Test Engine Endpoints
router.post("/custom/save", protect, gamsatTestController.saveCustomTest.bind(gamsatTestController));
router.post("/start", protect, gamsatTestController.startTest.bind(gamsatTestController));
router.get("/sessions/:sessionId", protect, gamsatTestController.getSession.bind(gamsatTestController));
router.patch("/sessions/:sessionId", protect, gamsatTestController.autosave.bind(gamsatTestController));
router.post("/submit", protect, gamsatTestController.submitTest.bind(gamsatTestController));
router.get("/sessions/:sessionId/result", protect, gamsatTestController.getResult.bind(gamsatTestController));
router.get("/history", protect, gamsatTestController.getHistory.bind(gamsatTestController));

module.exports = router;
