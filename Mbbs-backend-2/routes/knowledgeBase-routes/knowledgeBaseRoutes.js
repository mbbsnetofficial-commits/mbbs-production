"use strict";

const express = require("express");
const router = express.Router();
const knowledgeBaseController = require("../../controllers/knowledgeBase-controllers/knowledgeBaseController");

/**
 * @swagger
 * components:
 *   schemas:
 *     KnowledgeBaseChatRequest:
 *       type: object
 *       required:
 *         - prompt
 *       properties:
 *         prompt:
 *           type: string
 *           description: Question about MBBS destinations, universities, course eligibility, rankings, or fees.
 *           example: "Tell me about top medical universities in Georgia and their tuition fees."
 *         model:
 *           type: string
 *           description: Optional Gemini model name
 *           example: "gemini-3.1-flash-lite"
 *         temperature:
 *           type: number
 *           description: Optional temperature parameter (0.0 to 1.0)
 *           example: 0.2
 *     KnowledgeBaseChatResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             prompt:
 *               type: string
 *             response:
 *               type: string
 *             groundedSourcesCount:
 *               type: object
 *               properties:
 *                 countries:
 *                   type: integer
 *                   example: 50
 *                 universities:
 *                   type: integer
 *                   example: 363
 *                 courses:
 *                   type: integer
 *                   example: 374
 */

/**
 * @swagger
 * /api/v1/knowledge-base/chat:
 *   post:
 *     summary: Ask CSE-Grounded Medical KnowledgeBase AI
 *     description: Queries the KnowledgeBase AI powered by KNOWLEDGEBASE_API_KEY and verified data from the CSE database (50 countries, 363 universities, 374 courses).
 *     tags:
 *       - Knowledge Base AI
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KnowledgeBaseChatRequest'
 *     responses:
 *       200:
 *         description: Grounded AI response generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KnowledgeBaseChatResponse'
 *       400:
 *         description: Validation Error (Missing prompt)
 */
router.post("/chat", knowledgeBaseController.chat.bind(knowledgeBaseController));
router.post("/", knowledgeBaseController.chat.bind(knowledgeBaseController));

/**
 * @swagger
 * /api/v1/knowledge-base/search:
 *   get:
 *     summary: Search Knowledge Base
 *     description: Search for universities, countries, and medical programs across the indexed database.
 *     tags:
 *       - Knowledge Base AI
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Search keyword (country name, city, university name)
 *         example: "Georgia"
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Maximum number of results
 *     responses:
 *       200:
 *         description: Matching records retrieved
 */
router.get("/search", knowledgeBaseController.search.bind(knowledgeBaseController));

/**
 * @swagger
 * /api/v1/knowledge-base/stats:
 *   get:
 *     summary: Get Knowledge Base Statistics
 *     description: Returns indexed counts for countries, universities, and courses from the CSE database.
 *     tags:
 *       - Knowledge Base AI
 *     responses:
 *       200:
 *         description: Knowledge base status and statistics
 */
router.get("/stats", knowledgeBaseController.getStats.bind(knowledgeBaseController));

/**
 * @swagger
 * /api/v1/knowledge-base/sync:
 *   post:
 *     summary: Synchronize Knowledge Base
 *     description: Refreshes the in-memory knowledge cache from the live MongoDB CSE database.
 *     tags:
 *       - Knowledge Base AI
 *     responses:
 *       200:
 *         description: Synchronization successful
 */
router.post("/sync", knowledgeBaseController.sync.bind(knowledgeBaseController));

/**
 * @swagger
 * /api/v1/knowledge-base/download/{fileId}:
 *   get:
 *     summary: Download Generated Spreadsheet or CSV
 *     description: Downloads the generated .xlsx Excel workbook or .csv file.
 *     tags:
 *       - Knowledge Base AI
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: string
 *         description: File session ID generated during chat
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [xlsx, csv]
 *           default: xlsx
 *         description: Download format
 *     responses:
 *       200:
 *         description: File stream downloaded
 */
router.get("/download/:fileId", knowledgeBaseController.downloadFile.bind(knowledgeBaseController));
router.get("/export/:fileId", knowledgeBaseController.downloadFile.bind(knowledgeBaseController));

module.exports = router;
