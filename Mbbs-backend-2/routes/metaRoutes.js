"use strict";

const express = require("express");
const router = express.Router();
const apiMetricsController = require("../controllers/apiMetricsController");

/**
 * @swagger
 * /api/v1/meta/api-metrics:
 *   get:
 *     summary: Live Ecosystem Route Calculation & ApplyBoard Metrics
 *     description: Returns live calculation of all registered operations, endpoints, and ApplyBoard modules.
 *     tags: [API Health & System Metrics]
 *     responses:
 *       200:
 *         description: Live API calculation summary
 */
router.get("/api-metrics", apiMetricsController.getApiMetrics);
router.get("/routes-count", apiMetricsController.getRoutesCount);

module.exports = router;
