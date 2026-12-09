const jwt = require("jsonwebtoken");
const Auth = require("../model/neet-models/auth");
const AuthSession = require("../model/neet-models/authSession");

/**
 * Middleware: Enforces verified Student Authentication.
 * 
 * Verifies Bearer JWT access token using process.env.SECRET_KEY.
 * Verifies student existence, active account status, and token version.
 * REJECTS any unauthenticated, expired, forged, or suspended requests.
 */
exports.protect = async (req, res, next) => {
    try {
        let token;

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ) {
            token = req.headers.authorization.split(" ")[1]?.trim();
        }

        if (!token) {
            return res.status(401).json({
                status: "fail",
                code: "AUTH_REQUIRED",
                message: "Authentication required. Please provide a valid Bearer access token."
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.SECRET_KEY, {
                algorithms: ["HS256"]
            });
        } catch (jwtErr) {
            return res.status(401).json({
                status: "fail",
                code: jwtErr.name === "TokenExpiredError" ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
                message: jwtErr.name === "TokenExpiredError"
                    ? "Access token has expired. Please refresh your token or login again."
                    : "Invalid access token. Please login again."
            });
        }

        if (!decoded || !decoded.id) {
            return res.status(401).json({
                status: "fail",
                code: "INVALID_PAYLOAD",
                message: "Invalid token payload."
            });
        }

        const user = await Auth.findById(decoded.id)
            .select("student_id token_version is_active")
            .lean();

        if (!user) {
            return res.status(401).json({
                status: "fail",
                code: "USER_NOT_FOUND",
                message: "User account not found."
            });
        }

        if (user.is_active === false) {
            return res.status(403).json({
                status: "fail",
                code: "ACCOUNT_SUSPENDED",
                message: "User account has been deactivated or suspended."
            });
        }

        // Token version revocation check
        if (decoded.token_version !== undefined && (user.token_version ?? 0) !== decoded.token_version) {
            return res.status(401).json({
                status: "fail",
                code: "TOKEN_REVOKED",
                message: "Session has been revoked due to password update or logout. Please log in again."
            });
        }

        req.user = {
            ...decoded,
            _id: decoded.id,
            id: decoded.id,
            student_id: user?.student_id || decoded.student_id,
            is_active: user.is_active
        };
        return next();

    } catch (error) {
        return res.status(500).json({
            status: "fail",
            message: error.message || "Internal server error during authentication."
        });
    }
};

/**
 * Optional student authentication middleware:
 * If a valid Bearer token is provided, populates req.user.
 * If no token or an invalid token is provided, req.user remains null (anonymous).
 * NEVER retrieves arbitrary database users or uses fallback accounts.
 */
exports.optionalProtect = async (req, res, next) => {
    req.user = null;
    try {
        const authorization = req.headers.authorization;
        if (authorization && authorization.startsWith("Bearer ")) {
            const token = authorization.split(" ")[1]?.trim();
            if (token) {
                try {
                    const decoded = jwt.verify(token, process.env.SECRET_KEY, {
                        algorithms: ["HS256"]
                    });
                    if (decoded && decoded.id) {
                        const user = await Auth.findById(decoded.id)
                            .select("student_id token_version is_active")
                            .lean();
                        if (user && user.is_active !== false) {
                            if (decoded.token_version === undefined || (user.token_version ?? 0) === decoded.token_version) {
                                req.user = {
                                    ...decoded,
                                    _id: decoded.id,
                                    id: decoded.id,
                                    student_id: user.student_id || decoded.student_id,
                                    is_active: user.is_active
                                };
                            }
                        }
                    }
                } catch {
                    // Token invalid/expired in optional route - caller remains anonymous (req.user = null)
                }
            }
        }
        return next();
    } catch {
        req.user = null;
        return next();
    }
};
