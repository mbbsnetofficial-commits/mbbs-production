"use strict";

const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { InternalOpsStaff, INTERNAL_ROLES } = require("../../model/b2b-models/InternalOpsStaff");

const getSecretKey = () => process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8";
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;

const sanitizeStaff = (staff) => {
    const obj = staff.toObject ? staff.toObject() : { ...staff };
    delete obj.password_hash;
    return obj;
};

class InternalOpsAuthService {
    /**
     * Authenticate Internal Operations Staff Member
     */
    async login({ email, password }) {
        if (!email || !password) {
            const err = new Error("Email and password are required.");
            err.statusCode = 400;
            throw err;
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const staff = await InternalOpsStaff.findOne({ email: normalizedEmail }).select("+password_hash");

        if (!staff) {
            const err = new Error("Invalid email or password.");
            err.statusCode = 401;
            throw err;
        }

        if (!staff.is_active) {
            const err = new Error("Internal staff account is inactive. Please contact system administrator.");
            err.statusCode = 403;
            err.code = "ACCOUNT_INACTIVE";
            throw err;
        }

        const isMatch = await staff.comparePassword(password);
        if (!isMatch) {
            const err = new Error("Invalid email or password.");
            err.statusCode = 401;
            throw err;
        }

        staff.last_login_at = new Date();
        await staff.save();

        const token = jwt.sign({
            id: staff._id,
            staff_id: staff.staff_id,
            email: staff.email,
            role: staff.role,
            token_version: staff.token_version,
            token_type: "internal_ops_access"
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "15m" });

        const refreshToken = jwt.sign({
            id: staff._id,
            staff_id: staff.staff_id,
            token_version: staff.token_version,
            token_type: "internal_ops_refresh"
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "7d" });

        return {
            token,
            refreshToken,
            staff: sanitizeStaff(staff)
        };
    }

    /**
     * Rotate Refresh Token & Issue Fresh Access Token
     */
    async refreshToken(refreshToken) {
        if (!refreshToken || typeof refreshToken !== "string") {
            const err = new Error("refreshToken is required.");
            err.statusCode = 400;
            throw err;
        }

        let decoded;
        try {
            decoded = jwt.verify(refreshToken.trim(), getSecretKey(), { algorithms: ["HS256"] });
        } catch {
            const err = new Error("Invalid or expired refresh token.");
            err.statusCode = 401;
            throw err;
        }

        if (decoded.token_type !== "internal_ops_refresh" || !decoded.id) {
            const err = new Error("Invalid refresh token payload.");
            err.statusCode = 401;
            throw err;
        }

        const staff = await InternalOpsStaff.findById(decoded.id);
        if (!staff || !staff.is_active) {
            const err = new Error("Staff account is inactive or not found.");
            err.statusCode = 401;
            throw err;
        }

        if (decoded.token_version !== staff.token_version) {
            const err = new Error("Session has expired or was revoked. Please log in again.");
            err.statusCode = 401;
            err.code = "TOKEN_REVOKED";
            throw err;
        }

        const newAccessToken = jwt.sign({
            id: staff._id,
            staff_id: staff.staff_id,
            email: staff.email,
            role: staff.role,
            token_version: staff.token_version,
            token_type: "internal_ops_access"
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "15m" });

        const newRefreshToken = jwt.sign({
            id: staff._id,
            staff_id: staff.staff_id,
            token_version: staff.token_version,
            token_type: "internal_ops_refresh"
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "7d" });

        return {
            token: newAccessToken,
            refreshToken: newRefreshToken,
            staff: sanitizeStaff(staff)
        };
    }

    /**
     * Logout / Session Invalidation
     */
    async logout(staffId) {
        await InternalOpsStaff.updateOne(
            { staff_id: staffId },
            { $inc: { token_version: 1 } }
        );
        return { message: "Internal staff logged out successfully." };
    }

    /**
     * Create New Internal Operations Staff (SUPER_ADMIN or OPS_LEAD only)
     */
    async createStaff(staffData) {
        const { email, password, full_name, phone, role, assigned_countries, permissions } = staffData;

        if (!email || !password || !full_name) {
            const err = new Error("email, password, and full_name are required.");
            err.statusCode = 400;
            throw err;
        }

        if (!PASSWORD_COMPLEXITY_REGEX.test(password)) {
            const err = new Error("Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.");
            err.statusCode = 400;
            throw err;
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const existing = await InternalOpsStaff.findOne({ email: normalizedEmail });
        if (existing) {
            const err = new Error("An internal staff account with this email already exists.");
            err.statusCode = 409;
            throw err;
        }

        const staffId = `STF_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
        const salt = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(password, salt);

        const newStaff = new InternalOpsStaff({
            staff_id: staffId,
            email: normalizedEmail,
            password_hash: passwordHash,
            full_name: full_name.trim(),
            phone: (phone || "").trim(),
            role: role && Object.values(INTERNAL_ROLES).includes(role) ? role : INTERNAL_ROLES.ADMISSIONS_OFFICER,
            assigned_countries: Array.isArray(assigned_countries) ? assigned_countries : [],
            permissions: Array.isArray(permissions) ? permissions : [],
            is_active: true
        });

        await newStaff.save();
        return sanitizeStaff(newStaff);
    }

    /**
     * List Internal Staff Members
     */
    async listStaff(filters = {}) {
        const query = {};
        if (filters.role) query.role = filters.role;
        if (filters.is_active !== undefined) query.is_active = filters.is_active === "true" || filters.is_active === true;

        const staffMembers = await InternalOpsStaff.find(query).sort({ created_at: -1 });
        return staffMembers.map(s => sanitizeStaff(s));
    }
}

module.exports = new InternalOpsAuthService();

