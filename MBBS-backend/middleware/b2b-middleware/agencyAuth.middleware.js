"use strict";

const jwt = require("jsonwebtoken");
const { Agency, AGENCY_VERIFICATION_STATUS, AGENCY_STATUS } = require("../../model/b2b-models/Agency");
const { AgencyMember } = require("../../model/b2b-models/AgencyMember");
const { protectInternalOps } = require("./internalOpsAuth.middleware");

const getSecretKey = () => process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8";

/**
 * Middleware: Protects Agency B2B Endpoints via Bearer JWT.
 * Validates member account, token version, and parent agency status.
 */
const protectAgency = async (req, res, next) => {
    try {
        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return res.status(401).json({
                status: "fail",
                code: "AUTH_REQUIRED",
                message: "Authentication required. Please provide a valid Bearer token."
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, getSecretKey(), { algorithms: ["HS256"] });
        } catch (jwtErr) {
            return res.status(401).json({
                status: "fail",
                code: "INVALID_TOKEN",
                message: jwtErr.name === "TokenExpiredError"
                    ? "Access token has expired. Please log in again."
                    : "Invalid access token."
            });
        }

        if (!decoded || !decoded.id || !decoded.agency_id) {
            return res.status(401).json({
                status: "fail",
                code: "INVALID_PAYLOAD",
                message: "Malformed token payload."
            });
        }

        // Fetch member
        const member = await AgencyMember.findById(decoded.id);
        if (!member || !member.is_active || member.status === "SUSPENDED") {
            return res.status(401).json({
                status: "fail",
                code: "ACCOUNT_INACTIVE",
                message: "Agency member account is inactive or not found."
            });
        }

        // Token version revocation check
        if (decoded.token_version !== undefined && member.token_version !== decoded.token_version) {
            return res.status(401).json({
                status: "fail",
                code: "TOKEN_REVOKED",
                message: "Session expired due to password update or revocation. Please log in again."
            });
        }

        // Fetch agency
        const agency = await Agency.findOne({ agency_id: member.agency_id });
        if (!agency) {
            return res.status(404).json({
                status: "fail",
                code: "AGENCY_NOT_FOUND",
                message: "Associated agency profile not found."
            });
        }

        // Enforce agency suspension
        if (agency.status === AGENCY_STATUS.SUSPENDED) {
            return res.status(403).json({
                status: "fail",
                code: "AGENCY_SUSPENDED",
                message: "Agency account is suspended. Collaboration and application activities are disabled.",
                suspension_reason: agency.suspension_reason || "Violation of platform terms."
            });
        }

        // Attach to request
        req.agency = agency;
        req.agencyMember = member;
        req.agencyId = agency.agency_id;

        next();
    } catch (error) {
        next(error);
    }
};

/**
 * Middleware: Role-Based Access Control for Agency Team.
 */
const requireAgencyRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.agencyMember || !allowedRoles.includes(req.agencyMember.role)) {
            return res.status(403).json({
                status: "fail",
                code: "INSUFFICIENT_PERMISSIONS",
                message: `Action requires one of the following roles: [${allowedRoles.join(", ")}]. Your role: ${req.agencyMember?.role || "UNKNOWN"}`
            });
        }
        next();
    };
};

/**
 * Middleware: Enforces that only VERIFIED agencies can perform collaboration operations.
 */
const requireVerifiedAgency = (req, res, next) => {
    if (!req.agency || req.agency.verification_status !== AGENCY_VERIFICATION_STATUS.VERIFIED) {
        return res.status(403).json({
            status: "fail",
            code: "AGENCY_NOT_VERIFIED",
            message: "Agency verification required. Please complete KYC document verification before participating in collaborations.",
            verification_status: req.agency?.verification_status || "unknown"
        });
    }
    next();
};

/**
 * Flexible Guard: Allows either authenticated Agency Member OR Internal Operations Staff
 */
const allowAgencyOrInternalOps = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            status: "fail",
            code: "AUTH_REQUIRED",
            message: "Authentication required. Please provide a Bearer token."
        });
    }

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
        decoded = jwt.decode(token);
    } catch {
        // Fall back to protectAgency
    }

    if (decoded && decoded.token_type === "internal_ops_access") {
        return protectInternalOps(req, res, (err) => {
            if (err) return next(err);
            if (req.staff) {
                req.agencyMember = {
                    ...req.staff,
                    _id: req.staff._id,
                    full_name: req.staff.full_name,
                    role: req.staff.role,
                    agency_id: "MBBS_NET_CENTRAL_DESK",
                    staff_id: req.staff.staff_id,
                    token_type: "internal_ops_access"
                };
                req.agencyId = "MBBS_NET_CENTRAL_DESK";
                return next();
            }
            return res.status(401).json({ status: "fail", message: "Internal staff authentication failed." });
        });
    }

    return protectAgency(req, res, next);
};

module.exports = {
    protectAgency,
    requireAgencyRole,
    requireVerifiedAgency,
    allowAgencyOrInternalOps
};

