"use strict";

const express = require("express");
const router = express.Router();
const collaborationController = require("../../controllers/b2b-controllers/collaboration.controller");
const { protectAgency } = require("../../middleware/b2b-middleware/agencyAuth.middleware");

router.use(protectAgency);

// Create and list collaborations
router.route("/")
    .post(collaborationController.createCollaboration)
    .get(collaborationController.listCollaborations);

// Single collaboration details
router.get("/:collaborationId", collaborationController.getCollaborationById);

// Bilateral workflow actions
router.post("/:collaborationId/counter-offer", collaborationController.proposeCounterOffer);
router.post("/:collaborationId/accept", collaborationController.acceptCollaboration);
router.post("/:collaborationId/reject", collaborationController.rejectCollaboration);
router.post("/:collaborationId/cancel", collaborationController.cancelCollaboration);
router.post("/:collaborationId/complete", collaborationController.completeCollaboration);

module.exports = router;

