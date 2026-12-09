"use strict";

const jwt = require("jsonwebtoken");
const Auth = require("../../models/Auth");

// Optional auth middleware: Safely attaches authenticated student info if valid token exists,
// but NEVER blocks guest students or returns 401 errors.
const optionalAuth = async (req, res, next) => {
    req.user = null;
    try {
        if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
            const token = req.headers.authorization.split(" ")[1];
            if (token && process.env.SECRET_KEY) {
                const decoded = jwt.verify(token, process.env.SECRET_KEY, { algorithms: ["HS256"] });
                if (decoded && decoded.id) {
                    const user = await Auth.findById(decoded.id).select("student_id email is_active").lean();
                    if (user && user.is_active !== false) {
                        req.user = {
                            id: decoded.id,
                            student_id: user.student_id || decoded.student_id,
                            email: user.email || decoded.email
                        };
                    }
                }
            }
        }
    } catch (error) {
        // Token verification failed or expired - proceed gracefully as guest student
        req.user = null;
    }
    next();
};

// Global CSE Error Handler Middleware
const cseErrorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        status: err.statusCode >= 400 && err.statusCode < 500 ? "fail" : "error",
        message: err.message || "Internal CSE Server Error"
    });
};

module.exports = {
    optionalAuth,
    cseErrorHandler
};
