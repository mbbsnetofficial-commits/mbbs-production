"use strict";

const express = require("express");
const router = express.Router();
const adminPartnershipController = require("../../controllers/b2b-controllers/adminPartnership.controller");
const { protectAdmin } = require("../../utilities/adminAuth");

// All admin partnership verification routes require platform admin credentials
router.use(protectAdmin);

// List pending claims
router.get("/pending", adminPartnershipController.listPendingPartnerships);

// Partnership lifecycle transitions
router.patch("/:partnershipId/verify", adminPartnershipController.verifyPartnership);
router.patch("/:partnershipId/reject", adminPartnershipController.rejectPartnership);
router.patch("/:partnershipId/suspend", adminPartnershipController.suspendPartnership);

// Maintenance / expiry check
router.post("/expire", adminPartnershipController.triggerExpiryCheck);

module.exports = router;

