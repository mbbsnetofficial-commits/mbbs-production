"use strict";

const express = require("express");
const router = express.Router();
const studentLeadController = require("../../controllers/b2b-controllers/studentLead.controller");
const { protectAgency } = require("../../middleware/b2b-middleware/agencyAuth.middleware");

router.use(protectAgency);

// Register and list student leads
router.route("/")
    .post(studentLeadController.registerStudentLead)
    .get(studentLeadController.listStudentLeads);

// Single student lead operations
router.route("/:leadId")
    .get(studentLeadController.getStudentLeadById)
    .put(studentLeadController.updateStudentLead);

// Counseling notes
router.post("/:leadId/notes", studentLeadController.addCounsellorNote);

// Student consent revocation
router.post("/:leadId/consent/revoke", studentLeadController.revokeStudentConsent);

module.exports = router;

