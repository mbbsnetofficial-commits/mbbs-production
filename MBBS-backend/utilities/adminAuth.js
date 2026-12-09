const jwt = require("jsonwebtoken");
const PlatformAdmin = require("../model/neet-models/platformAdmin");
const { getAdminSigningKey } = require("../config/adminAuth");

/**
 * Middleware: Enforces strict Platform Administrator authentication.
 * 
 * Verifies Bearer JWT signature with derived admin signing key.
 * Validates admin account existence, active status, and token version.
 * REJECTS any unauthenticated, expired, forged, or suspended requests.
 * NEVER falls back to guest or default database accounts.
 */
exports.protectAdmin = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization || "";
        if (!authorization || !authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                status: "fail",
                code: "AUTH_REQUIRED",
                message: "Admin authentication required. Please provide a valid Bearer token."
            });
        }

        const token = authorization.slice(7).trim();
        if (!token) {
            return res.status(401).json({
                status: "fail",
                code: "TOKEN_MISSING",
                message: "Bearer token cannot be empty."
            });
        }

        const signingKey = getAdminSigningKey();
        if (!signingKey) {
            return res.status(503).json({
                status: "fail",
                code: "AUTH_CONFIG_ERROR",
                message: "Admin authentication is unavailable because server secrets are not configured."
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, signingKey.key, { algorithms: ["HS256"] });
        } catch (jwtErr) {
            if (jwtErr.name === "TokenExpiredError") {
                return res.status(401).json({
                    status: "fail",
                    code: "TOKEN_EXPIRED",
                    message: "Admin session token has expired. Please log in again."
                });
            }
            return res.status(401).json({
                status: "fail",
                code: "INVALID_TOKEN",
                message: "Invalid or malformed admin token."
            });
        }

        if (!decoded || !decoded.id) {
            return res.status(401).json({
                status: "fail",
                code: "INVALID_PAYLOAD",
                message: "Malformed token payload."
            });
        }

        // Enforce required platform administrator role
        if (decoded.role && decoded.role !== "platform_admin") {
            return res.status(403).json({
                status: "fail",
                code: "FORBIDDEN_ROLE",
                message: "Forbidden. Platform administrator access required."
            });
        }

        // Verify that the platform admin exists in the database
        const admin = await PlatformAdmin.findById(decoded.id).lean();
        if (!admin) {
            return res.status(401).json({
                status: "fail",
                code: "ADMIN_NOT_FOUND",
                message: "Admin account not found or has been deleted."
            });
        }

        // Check if admin account is active
        if (admin.is_active === false) {
            return res.status(403).json({
                status: "fail",
                code: "ACCOUNT_SUSPENDED",
                message: "Admin account is suspended or deactivated."
            });
        }

        // Token version revocation check
        if (decoded.token_version !== undefined && (admin.token_version ?? 0) !== decoded.token_version) {
            return res.status(401).json({
                status: "fail",
                code: "TOKEN_REVOKED",
                message: "Admin session revoked. Please log in again."
            });
        }

        // Attach verified admin context
        req.admin = {
            id: admin._id,
            _id: admin._id,
            admin_id: admin.id,
            username: admin.username,
            role: "platform_admin",
            is_active: admin.is_active
        };

        return next();
    } catch (error) {
        return res.status(500).json({
            status: "fail",
            message: error.message || "Internal server error during admin authentication."
        });
    }
};

