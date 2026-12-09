"use strict";

const express = require("express");
const router = express.Router();
const agencyAuthController = require("../../controllers/b2b-controllers/agencyAuth.controller");
const { protectAgency } = require("../../middleware/b2b-middleware/agencyAuth.middleware");
const { protectAdmin } = require("../../utilities/adminAuth");
const { AGENCY_ROLES } = require("../../model/b2b-models/AgencyMember");
const { loginLimiter, tokenLimiter } = require("../../middleware/rateLimit.middleware");

/**
 * Flexible Guard: Allows authenticated Agency Owner/Admin OR Platform Admin
 */
const allowAgencyAdminOrPlatformAdmin = (req, res, next) => {
    if (!req.headers.authorization) {
        return res.status(401).json({
            status: "fail",
            code: "AUTH_REQUIRED",
            message: "Authentication required. Please provide a Bearer token."
        });
    }

    protectAgency(req, res, (err) => {
        if (!err && req.agencyMember) {
            if ([AGENCY_ROLES.OWNER, AGENCY_ROLES.ADMIN].includes(req.agencyMember.role)) {
                return next();
            }
            return res.status(403).json({
                status: "fail",
                code: "INSUFFICIENT_PERMISSIONS",
                message: "Only Agency Owners and Admins can invite team members."
            });
        }

        // Try Platform Admin authentication
        protectAdmin(req, res, (adminErr) => {
            if (!adminErr && req.admin) {
                return next();
            }
            return res.status(401).json({
                status: "fail",
                code: "AUTH_REQUIRED",
                message: "Authentication required as Agency Admin or Platform Admin."
            });
        });
    });
};

// 1. Agency Member Login
router.post("/login", loginLimiter, (req, res, next) => agencyAuthController.login(req, res, next));

// 2. Rotate Refresh Token & Issue Fresh Access Token
router.post("/refresh-token", tokenLimiter, (req, res, next) => agencyAuthController.refreshToken(req, res, next));

// 3. Member Logout
router.post("/logout", protectAgency, (req, res, next) => agencyAuthController.logout(req, res, next));

// 4. Request Credentials / Invite Member (Agency Owner/Admin or Platform Admin)
router.post("/request-credentials", allowAgencyAdminOrPlatformAdmin, (req, res, next) => agencyAuthController.requestCredentials(req, res, next));

// 5. Activate Account & Set Password
router.post("/set-password", loginLimiter, (req, res, next) => agencyAuthController.setPassword(req, res, next));

// 6. Forgot Password
router.post("/forgot-password", loginLimiter, (req, res, next) => agencyAuthController.forgotPassword(req, res, next));

// 7. Reset Password with One-Time Token
router.post("/reset-password", loginLimiter, (req, res, next) => agencyAuthController.resetPassword(req, res, next));

module.exports = router;

