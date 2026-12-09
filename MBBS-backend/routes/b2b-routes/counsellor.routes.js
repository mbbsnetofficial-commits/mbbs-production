"use strict";

const express = require("express");
const router = express.Router();
const counsellorController = require("../../controllers/b2b-controllers/counsellor.controller");
const { protectAgency, requireAgencyRole } = require("../../middleware/b2b-middleware/agencyAuth.middleware");
const { AGENCY_ROLES } = require("../../model/b2b-models/AgencyMember");

router.use(protectAgency);

// List counsellors & workload (Available to agency team)
router.get("/", counsellorController.listCounsellors);

// Create counsellor (Restricted to Owner & Admin)
router.post(
    "/",
    requireAgencyRole(AGENCY_ROLES.OWNER, AGENCY_ROLES.ADMIN),
    counsellorController.createCounsellor
);

// Reassign student caseload between counsellors (Owner & Admin)
router.post(
    "/reassign",
    requireAgencyRole(AGENCY_ROLES.OWNER, AGENCY_ROLES.ADMIN),
    counsellorController.reassignStudents
);

// Performance breakdown
router.get("/:counsellorId/performance", counsellorController.getCounsellorPerformance);

// Status toggle (Owner & Admin)
router.patch(
    "/:counsellorId/status",
    requireAgencyRole(AGENCY_ROLES.OWNER, AGENCY_ROLES.ADMIN),
    counsellorController.updateCounsellorStatus
);

module.exports = router;

