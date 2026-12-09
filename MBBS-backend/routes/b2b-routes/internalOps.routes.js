"use strict";

const express = require("express");
const router = express.Router();
const internalOpsAuthController = require("../../controllers/b2b-controllers/internalOpsAuth.controller");
const internalOpsDeskController = require("../../controllers/b2b-controllers/internalOpsDesk.controller");
const { protectInternalOps, requireInternalRole } = require("../../middleware/b2b-middleware/internalOpsAuth.middleware");
const { INTERNAL_ROLES } = require("../../model/b2b-models/InternalOpsStaff");
const { loginLimiter, tokenLimiter } = require("../../middleware/rateLimit.middleware");

// Public internal ops authentication
router.post("/auth/login", loginLimiter, (req, res, next) => internalOpsAuthController.login(req, res, next));
router.post("/auth/refresh-token", tokenLimiter, (req, res, next) => internalOpsAuthController.refreshToken(req, res, next));

// Authenticated internal ops routes
router.use(protectInternalOps);

// Session profile & logout
router.get("/auth/me", (req, res, next) => internalOpsAuthController.getMe(req, res, next));
router.post("/auth/logout", (req, res, next) => internalOpsAuthController.logout(req, res, next));

// Staff Management (Super Admin & Ops Lead)
router.post("/staff", requireInternalRole(INTERNAL_ROLES.SUPER_ADMIN), (req, res, next) => internalOpsAuthController.createStaff(req, res, next));
router.get("/staff", requireInternalRole(INTERNAL_ROLES.SUPER_ADMIN, INTERNAL_ROLES.OPS_LEAD), (req, res, next) => internalOpsAuthController.listStaff(req, res, next));

// Admissions Desk & Central Queue
router.get(
    "/applications/queue",
    requireInternalRole(INTERNAL_ROLES.SUPER_ADMIN, INTERNAL_ROLES.OPS_LEAD, INTERNAL_ROLES.ADMISSIONS_OFFICER, INTERNAL_ROLES.COMPLIANCE_VERIFIER),
    (req, res, next) => internalOpsDeskController.getCentralQueue(req, res, next)
);

router.patch(
    "/applications/:applicationId/assign",
    requireInternalRole(INTERNAL_ROLES.SUPER_ADMIN, INTERNAL_ROLES.OPS_LEAD),
    (req, res, next) => internalOpsDeskController.assignApplication(req, res, next)
);

router.patch(
    "/applications/:applicationId/documents/verify",
    requireInternalRole(INTERNAL_ROLES.SUPER_ADMIN, INTERNAL_ROLES.OPS_LEAD, INTERNAL_ROLES.ADMISSIONS_OFFICER, INTERNAL_ROLES.COMPLIANCE_VERIFIER),
    (req, res, next) => internalOpsDeskController.verifyChecklistDocument(req, res, next)
);

router.post(
    "/applications/:applicationId/dispatch",
    requireInternalRole(INTERNAL_ROLES.SUPER_ADMIN, INTERNAL_ROLES.OPS_LEAD, INTERNAL_ROLES.ADMISSIONS_OFFICER),
    (req, res, next) => internalOpsDeskController.dispatchToUniversity(req, res, next)
);

router.post(
    "/applications/:applicationId/offers",
    requireInternalRole(INTERNAL_ROLES.SUPER_ADMIN, INTERNAL_ROLES.OPS_LEAD, INTERNAL_ROLES.ADMISSIONS_OFFICER),
    (req, res, next) => internalOpsDeskController.issueUniversityOffer(req, res, next)
);

module.exports = router;

