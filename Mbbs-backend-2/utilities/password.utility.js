"use strict";

const crypto = require("crypto");

/**
 * Cryptographic Password & Token Utilities
 * Uses salted scrypt hashing and timingSafeEqual comparison.
 */

const HASH_KEY_LEN = 64;
const SALT_BYTE_LEN = 16;

/**
 * Hash password using crypto.scrypt
 * Returns format: `scrypt:salt:derivedKey`
 */
function hashPassword(password) {
    if (!password || typeof password !== "string") {
        throw new Error("Password must be a non-empty string.");
    }

    const salt = crypto.randomBytes(SALT_BYTE_LEN).toString("hex");
    const derivedKey = crypto.scryptSync(password, salt, HASH_KEY_LEN);

    return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

/**
 * Timing-safe password verification against stored scrypt hash
 */
function comparePassword(password, storedHash) {
    if (!password || !storedHash || typeof storedHash !== "string") {
        return false;
    }

    const parts = storedHash.split(":");
    if (parts.length !== 3 || parts[0] !== "scrypt") {
        return false;
    }

    const [, salt, originalHex] = parts;
    const derivedKey = crypto.scryptSync(password, salt, HASH_KEY_LEN);
    const originalBuffer = Buffer.from(originalHex, "hex");

    if (derivedKey.length !== originalBuffer.length) {
        return false;
    }

    return crypto.timingSafeEqual(derivedKey, originalBuffer);
}

/**
 * Generate cryptographically random hex token (for password reset)
 */
function generateRandomToken(byteLength = 32) {
    return crypto.randomBytes(byteLength).toString("hex");
}

/**
 * Hash a token with SHA-256 for secure database storage
 */
function hashToken(token) {
    if (!token || typeof token !== "string") {
        return null;
    }
    return crypto.createHash("sha256").update(token).digest("hex");
}

module.exports = {
    hashPassword,
    comparePassword,
    generateRandomToken,
    hashToken
};
