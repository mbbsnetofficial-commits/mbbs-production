"use strict";

const express = require("express");
const router = express.Router();
const cseFinderController = require("../../controllers/CSE-controllers/cseFinderController");
const { optionalAuth } = require("../../middleware/CSE-middleware/cseMiddleware");

/**
 * @swagger
 * tags:
 *   name: CSE Open University Finder
 *   description: Endpoints for Open University Finder workflow, recommendations & saved universities
 */

const { cacheResponse } = require("../../middleware/cache.middleware");

/**
 * @swagger
 * /api/v1/cse/countries:
 *   get:
 *     summary: Step 1 - Load Available Destination Countries
 *     tags: [CSE Open University Finder]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Optional country name or code search filter
 *     responses:
 *       200:
 *         description: List of active destination countries for MBBS
 */
router.get("/countries", cacheResponse(60), (req, res, next) => cseFinderController.getCountries(req, res, next));

/**
 * Questionnaire Route Aliases (Supports /questions, /countries/questions, /countries/:countryId/questions via GET or POST)
 */
router.get("/questions", cacheResponse(60), (req, res, next) => cseFinderController.getCountryQuestions(req, res, next));
router.post("/questions", (req, res, next) => cseFinderController.getCountryQuestions(req, res, next));
router.get("/countries/questions", cacheResponse(60), (req, res, next) => cseFinderController.getCountryQuestions(req, res, next));
router.post("/countries/questions", (req, res, next) => cseFinderController.getCountryQuestions(req, res, next));
router.get("/countries/:countryId/questions", cacheResponse(60), (req, res, next) => cseFinderController.getCountryQuestions(req, res, next));
router.post("/countries/:countryId/questions", (req, res, next) => cseFinderController.getCountryQuestions(req, res, next));

/**
 * Recommendation Route Aliases (Supports /recommendations & /recommendation)
 */
router.post("/recommendations", optionalAuth, (req, res, next) => cseFinderController.submitAnswersAndRecommend(req, res, next));
router.post("/recommendation", optionalAuth, (req, res, next) => cseFinderController.submitAnswersAndRecommend(req, res, next));

router.get("/recommendations/:sessionId", cacheResponse(30), (req, res, next) => cseFinderController.getRecommendationSession(req, res, next));
router.get("/recommendation/:sessionId", cacheResponse(30), (req, res, next) => cseFinderController.getRecommendationSession(req, res, next));

router.get("/universities/:identifier", cacheResponse(60), (req, res, next) => cseFinderController.getUniversityDetails(req, res, next));

/**
 * @swagger
 * /api/v1/cse/saved-universities:
 *   post:
 *     summary: Step 4A - Save / Like a University from Recommendation Results
 *     description: Save a recommended university to the student's liked shortlist.
 *     tags: [CSE Open University Finder]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - university_id
 *             properties:
 *               university_id:
 *                 type: string
 *                 example: "kazan-federal-university"
 *                 description: Target University MongoDB ID or URL slug
 *               session_id:
 *                 type: string
 *                 example: "REC-1786285992706-B4858C"
 *                 description: Optional recommendation session ID
 *               notes:
 *                 type: string
 *                 example: "Top choice for English-medium program"
 *     responses:
 *       201:
 *         description: University saved to liked shortlist successfully
 *   get:
 *     summary: Step 4B - Get Student Liked / Saved Universities Shortlist
 *     description: Retrieve all universities saved/liked by the authenticated student or guest session.
 *     tags: [CSE Open University Finder]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of saved/liked universities with details
 */
router.post("/saved-universities", optionalAuth, (req, res, next) => cseFinderController.saveUniversity(req, res, next));
router.get("/saved-universities", optionalAuth, (req, res, next) => cseFinderController.getSavedUniversities(req, res, next));

/**
 * @swagger
 * /api/v1/cse/saved-universities/{universityId}:
 *   delete:
 *     summary: Step 4C - Remove / Unlike a Saved University
 *     description: Remove a university from the student's liked shortlist.
 *     tags: [CSE Open University Finder]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: universityId
 *         required: true
 *         schema: { type: string }
 *         description: University ID or URL slug to remove
 *     responses:
 *       200:
 *         description: University removed from saved list successfully
 */
router.delete("/saved-universities/:universityId", optionalAuth, (req, res, next) => cseFinderController.removeSavedUniversity(req, res, next));

/**
 * Saved Universities Route Aliases
 */
router.post("/recommendations/save", optionalAuth, (req, res, next) => cseFinderController.saveUniversity(req, res, next));
router.post("/recommendations/like", optionalAuth, (req, res, next) => cseFinderController.saveUniversity(req, res, next));
router.delete("/recommendations/like/:universityId", optionalAuth, (req, res, next) => cseFinderController.removeSavedUniversity(req, res, next));
router.get("/recommendations/saved", optionalAuth, (req, res, next) => cseFinderController.getSavedUniversities(req, res, next));

router.post("/seed", (req, res, next) => cseFinderController.seedDatabase(req, res, next));

/**
 * Expert Callback Lead Submission (Landing Banner)
 */
router.post("/expert-leads", (req, res, next) => cseFinderController.submitExpertLead(req, res, next));
router.post("/expert-lead", (req, res, next) => cseFinderController.submitExpertLead(req, res, next));

module.exports = router;
