"use strict";

const jwt = require("jsonwebtoken");
const { InternalOpsStaff, INTERNAL_ROLES } = require("../../model/b2b-models/InternalOpsStaff");

const getSecretKey = () => process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8";

/**
 * Middleware: Enforces strict internal operations staff authentication via Bearer JWT.
 * Verifies token signature with HS256, checks staff account activity, and verifies token version.
 */
const protectInternalOps = async (req, res, next) => {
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

        if (!decoded || !decoded.id || decoded.token_type !== "internal_ops_access") {
            return res.status(401).json({
                status: "fail",
                code: "INVALID_PAYLOAD",
                message: "Malformed or invalid internal operations token payload."
            });
        }

        const staff = await InternalOpsStaff.findById(decoded.id);
        if (!staff || !staff.is_active) {
            return res.status(401).json({
                status: "fail",
                code: "ACCOUNT_INACTIVE",
                message: "Internal staff account is inactive or not found."
            });
        }

        // Token version revocation check
        if (decoded.token_version !== undefined && staff.token_version !== decoded.token_version) {
            return res.status(401).json({
                status: "fail",
                code: "TOKEN_REVOKED",
                message: "Session expired due to password update or revocation. Please log in again."
            });
        }

        req.staff = staff;
        req.staffId = staff.staff_id;

        next();
    } catch (error) {
        next(error);
    }
};

/**
 * Middleware: Role-Based Access Control for Internal Staff.
 * SUPER_ADMIN has blanket authorization across all internal operations.
 */
const requireInternalRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.staff) {
            return res.status(401).json({
                status: "fail",
                code: "AUTH_REQUIRED",
                message: "Authentication required."
            });
        }

        if (req.staff.role === INTERNAL_ROLES.SUPER_ADMIN || allowedRoles.includes(req.staff.role)) {
            return next();
        }

        return res.status(403).json({
            status: "fail",
            code: "INSUFFICIENT_PERMISSIONS",
            message: `Action requires one of the following roles: [${allowedRoles.join(", ")}]. Your role: ${req.staff.role}`
        });
    };
};

module.exports = {
    protectInternalOps,
    requireInternalRole
};

