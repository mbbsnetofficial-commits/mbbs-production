"use strict";

const express = require("express");
const router = express.Router();
const applicationController = require("../../controllers/b2b-controllers/application.controller");
const { protectAgency, allowAgencyOrInternalOps } = require("../../middleware/b2b-middleware/agencyAuth.middleware");

// Unified Auth: Accepts authenticated Agency Members and Internal Operations Staff
router.use(allowAgencyOrInternalOps);

// Create and list applications
router.route("/")
    .post(applicationController.createApplication)
    .get(applicationController.listApplications);

// Single application details
router.get("/:applicationId", applicationController.getApplicationById);

// Document checklist management
router.post("/:applicationId/documents", applicationController.uploadDocument);
router.patch("/:applicationId/documents/verify", applicationController.verifyDocument);

// University submission & lifecycle status transitions
router.post("/:applicationId/submit", applicationController.submitApplication);
router.patch("/:applicationId/status", applicationController.updateStatus);

// Threaded application communication (Comments)
router.route("/:applicationId/comments")
    .post(applicationController.addComment)
    .get(applicationController.listComments);

module.exports = router;

