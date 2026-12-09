"use strict";

/**
 * Basic Auth Middleware to protect Swagger UI (/api-docs).
 * Accepts any admin username with password: sas1627 (or configurable via SWAGGER_PASSWORD env).
 */
const swaggerBasicAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const expectedPassword = process.env.SWAGGER_PASSWORD || "sas1627";

    if (!authHeader || !authHeader.startsWith("Basic ")) {
        res.setHeader("WWW-Authenticate", 'Basic realm="MBBS Swagger UI Protection"');
        return res.status(401).send("Authentication required to access Swagger API Documentation.");
    }

    const base64Credentials = authHeader.split(" ")[1];
    const credentials = Buffer.from(base64Credentials, "base64").toString("utf-8");
    const [username, password] = credentials.split(":");

    if (password === expectedPassword) {
        return next();
    }

    res.setHeader("WWW-Authenticate", 'Basic realm="MBBS Swagger UI Protection"');
    return res.status(401).send("Invalid credentials for Swagger API Documentation.");
};

module.exports = swaggerBasicAuth;
