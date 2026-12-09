"use strict";

const express = require("express");
const router = express.Router();
const agencyController = require("../../controllers/b2b-controllers/agency.controller");
const { protectAgency, requireAgencyRole } = require("../../middleware/b2b-middleware/agencyAuth.middleware");
const { AGENCY_ROLES } = require("../../model/b2b-models/AgencyMember");
const { loginLimiter, signupLimiter } = require("../../middleware/rateLimit.middleware");

// Public Agency Onboarding & Authentication
router.post("/register", signupLimiter, (req, res, next) => agencyController.register(req, res, next));
router.post("/login", loginLimiter, (req, res, next) => agencyController.login(req, res, next));
router.post("/auth/login", loginLimiter, (req, res, next) => agencyController.login(req, res, next));

// Authenticated Agency Routes
router.use(protectAgency);

// Profile
router.get("/profile", (req, res, next) => agencyController.getProfile(req, res, next));
router.put("/profile", requireAgencyRole(AGENCY_ROLES.OWNER, AGENCY_ROLES.ADMIN), (req, res, next) => agencyController.updateProfile(req, res, next));

// KYC Document Submission
router.post("/documents", requireAgencyRole(AGENCY_ROLES.OWNER, AGENCY_ROLES.ADMIN), (req, res, next) => agencyController.uploadKycDocument(req, res, next));

// Team Management
router.get("/team", (req, res, next) => agencyController.getTeamMembers(req, res, next));
router.post("/team", requireAgencyRole(AGENCY_ROLES.OWNER, AGENCY_ROLES.ADMIN), (req, res, next) => agencyController.addTeamMember(req, res, next));
router.patch("/team/:memberId", requireAgencyRole(AGENCY_ROLES.OWNER, AGENCY_ROLES.ADMIN), (req, res, next) => agencyController.updateTeamMember(req, res, next));

// Dashboard
router.get("/dashboard", (req, res, next) => agencyController.getDashboard(req, res, next));

module.exports = router;

