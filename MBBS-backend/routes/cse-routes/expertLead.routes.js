"use strict";

const express = require("express");
const expertLeadController = require("../../controllers/cse-controllers/expertLead.controller");
const { protectAdmin } = require("../../utilities/adminAuth");
const { adminLimiter } = require("../../middleware/rateLimit.middleware");

const router = express.Router();

// Public callback inquiry routes
router.post("/expert-leads", expertLeadController.submitPublicExpertLead);
router.post("/expert-lead", expertLeadController.submitPublicExpertLead);

// Admin Expert Leads management routes (protected by platform admin JWT)
router.use("/admin/expert-leads", adminLimiter, protectAdmin);
router.get("/admin/expert-leads", expertLeadController.getExpertLeads);
router.post("/admin/expert-leads", expertLeadController.createExpertLead);
router.get("/admin/expert-leads/:id", expertLeadController.getExpertLeadById);
router.patch("/admin/expert-leads/:id", expertLeadController.updateExpertLead);
router.put("/admin/expert-leads/:id", expertLeadController.updateExpertLead);
router.delete("/admin/expert-leads/:id", expertLeadController.deleteExpertLead);

module.exports = router;
