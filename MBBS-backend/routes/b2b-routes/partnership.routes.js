"use strict";

const express = require("express");
const router = express.Router();
const partnershipController = require("../../controllers/b2b-controllers/partnership.controller");
const { protectAgency, requireAgencyRole } = require("../../middleware/b2b-middleware/agencyAuth.middleware");
const { AGENCY_ROLES } = require("../../model/b2b-models/AgencyMember");

// All partnership operations require authenticated agency member
router.use(protectAgency);

// Register and list partnerships (POST / is deprecated in Hub-and-Spoke model)
router.post("/", (req, res, next) => {
    res.setHeader("Warning", '299 - "This endpoint is deprecated. External agencies do not register university partnerships. MBBS.net maintains the Master University Catalog centrally."');
    partnershipController.registerPartnership(req, res, next);
});
router.get("/", partnershipController.listPartnerships);

// University Partner Discovery (Deprecated in Hub-and-Spoke model)
router.get("/discover", (req, res, next) => {
    res.setHeader("Warning", '299 - "This endpoint is deprecated. Inter-agency discovery is decommissioned in favor of MBBS.net Central Desk fulfillment."');
    partnershipController.discoverPartners(req, res, next);
});

// Single partnership details & updates (Owner and Admin can update parameters)
router.route("/:partnershipId")
    .get(partnershipController.getPartnershipById)
    .put(requireAgencyRole(AGENCY_ROLES.OWNER, AGENCY_ROLES.ADMIN), partnershipController.updatePartnership);

// Proof document upload
router.post("/:partnershipId/documents", partnershipController.uploadProofDocument);

module.exports = router;
