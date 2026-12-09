"use strict";

const path = require("path");
const fs = require("fs");

// Load config.env once on startup if not already loaded into environment
if (!process.env.SWAGGER_PASSWORD) {
    try {
        const envPath = path.join(__dirname, "..", "config", "config.env");
        if (fs.existsSync(envPath)) {
            require("dotenv").config({ path: envPath });
        }
    } catch {}
}

/**
 * Basic Authentication Middleware for Swagger UI.
 * Restricts access to Swagger documentation endpoints using HTTP Basic Auth.
 * Requires explicitly configured SWAGGER_PASSWORD environment variable.
 * Fails securely if SWAGGER_PASSWORD is not configured.
 */
const swaggerAuth = (req, res, next) => {
    const expectedPassword = process.env.SWAGGER_PASSWORD ? process.env.SWAGGER_PASSWORD.trim() : null;
    const expectedUser = process.env.SWAGGER_USER ? process.env.SWAGGER_USER.trim() : null;

    // Fail securely if SWAGGER_PASSWORD is not explicitly configured
    if (!expectedPassword) {
        res.setHeader("WWW-Authenticate", 'Basic realm="Swagger Documentation"');
        return res.status(503).json({
            status: "fail",
            code: "SWAGGER_AUTH_NOT_CONFIGURED",
            message: "Swagger documentation is disabled because SWAGGER_PASSWORD is not configured in environment."
        });
    }

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Basic ")) {
        try {
            const raw = Buffer.from(authHeader.slice(6).trim(), "base64").toString("utf-8");
            const colonIndex = raw.indexOf(":");
            if (colonIndex !== -1) {
                const username = raw.substring(0, colonIndex);
                const password = raw.substring(colonIndex + 1);

                const usernameMatch = !expectedUser || username === expectedUser;
                const passwordMatch = password === expectedPassword;

                if (usernameMatch && passwordMatch) {
                    return next();
                }
            }
        } catch {
            // Malformed base64, fall through to 401
        }
    }

    res.setHeader("WWW-Authenticate", 'Basic realm="Swagger Documentation"');
    return res.status(401).json({
        status: "fail",
        code: "AUTH_REQUIRED",
        message: "Authentication required to access Swagger documentation."
    });
};

module.exports = swaggerAuth;
