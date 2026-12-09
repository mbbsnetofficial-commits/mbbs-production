"use strict";

const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { AgencyMember, AGENCY_ROLES, MEMBER_STATUS } = require("../../model/b2b-models/AgencyMember");
const { Agency, AGENCY_STATUS } = require("../../model/b2b-models/Agency");

const getSecretKey = () => process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8";
const getFrontendUrl = () => process.env.FRONTEND_URL || "https://agency.mbbs.net";

// Strong password regex: 8+ chars, at least 1 uppercase, 1 lowercase, 1 digit, 1 special character
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;

const sanitizeMember = (member) => {
    const obj = member.toObject ? member.toObject() : { ...member };
    delete obj.password_hash;
    delete obj.invitation_token;
    delete obj.invitation_token_expires_at;
    delete obj.password_reset_token;
    delete obj.password_reset_expires_at;
    delete obj.password_reset_expires;
    delete obj.refresh_token_hash;
    return obj;
};

class AgencyAuthService {
    /**
     * Authenticate Agency Member via email + password
     */
    async login({ email, password, agency_id }) {
        if (!email || !password) {
            const err = new Error("Email and password are required.");
            err.statusCode = 400;
            throw err;
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const query = { email: normalizedEmail };
        if (agency_id) {
            query.agency_id = String(agency_id).trim();
        }

        const member = await AgencyMember.findOne(query).select("+password_hash");
        if (!member) {
            const err = new Error("Invalid email or password.");
            err.statusCode = 401;
            throw err;
        }

        // Account status checks
        if (member.status === MEMBER_STATUS.PENDING_INVITE) {
            const err = new Error("Account invitation pending. Please activate your account via the invitation link sent to your email.");
            err.statusCode = 401;
            err.code = "ACCOUNT_PENDING_ACTIVATION";
            throw err;
        }

        if (member.status === MEMBER_STATUS.SUSPENDED || !member.is_active) {
            const err = new Error("Account is suspended. Please contact your agency administrator.");
            err.statusCode = 403;
            err.code = "ACCOUNT_SUSPENDED";
            throw err;
        }

        // Verify password
        const isMatch = await member.comparePassword(password);
        if (!isMatch) {
            const err = new Error("Invalid email or password.");
            err.statusCode = 401;
            throw err;
        }

        // Parent Agency validation
        const agency = await Agency.findOne({ agency_id: member.agency_id });
        if (!agency) {
            const err = new Error("Associated agency profile not found.");
            err.statusCode = 404;
            throw err;
        }

        if (agency.status === AGENCY_STATUS.SUSPENDED) {
            const err = new Error("Agency account is suspended. Please contact support.");
            err.statusCode = 403;
            err.code = "AGENCY_SUSPENDED";
            throw err;
        }

        // Update login timestamp
        member.last_login_at = new Date();
        await member.save();

        // Generate Access Token (15m)
        const token = jwt.sign({
            id: member._id,
            agency_id: member.agency_id,
            email: member.email,
            role: member.role,
            token_version: member.token_version
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "15m" });

        // Generate Refresh Token (7d)
        const refreshToken = jwt.sign({
            id: member._id,
            agency_id: member.agency_id,
            token_version: member.token_version,
            token_type: "agency_refresh"
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "7d" });

        return {
            token,
            refreshToken,
            user: {
                id: member._id,
                email: member.email,
                role: member.role,
                agency_id: member.agency_id,
                full_name: member.full_name,
                phone: member.phone,
                designation: member.designation,
                status: member.status
            },
            agency: {
                agency_id: agency.agency_id,
                legal_business_name: agency.legal_business_name,
                brand_name: agency.brand_name,
                verification_status: agency.verification_status,
                status: agency.status
            }
        };
    }

    /**
     * Rotate Refresh Token and issue fresh Access Token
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

        if (decoded.token_type !== "agency_refresh" || !decoded.id) {
            const err = new Error("Invalid refresh token payload.");
            err.statusCode = 401;
            throw err;
        }

        const member = await AgencyMember.findById(decoded.id);
        if (!member || !member.is_active || member.status === MEMBER_STATUS.SUSPENDED) {
            const err = new Error("Account is inactive or suspended.");
            err.statusCode = 401;
            throw err;
        }

        // Token version revocation check
        if (decoded.token_version !== member.token_version) {
            const err = new Error("Session has expired or was revoked. Please log in again.");
            err.statusCode = 401;
            err.code = "TOKEN_REVOKED";
            throw err;
        }

        const agency = await Agency.findOne({ agency_id: member.agency_id });
        if (!agency || agency.status === AGENCY_STATUS.SUSPENDED) {
            const err = new Error("Associated agency account is suspended.");
            err.statusCode = 403;
            err.code = "AGENCY_SUSPENDED";
            throw err;
        }

        // Issue new rotated Access & Refresh tokens
        const newAccessToken = jwt.sign({
            id: member._id,
            agency_id: member.agency_id,
            email: member.email,
            role: member.role,
            token_version: member.token_version
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "15m" });

        const newRefreshToken = jwt.sign({
            id: member._id,
            agency_id: member.agency_id,
            token_version: member.token_version,
            token_type: "agency_refresh"
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "7d" });

        return {
            token: newAccessToken,
            refreshToken: newRefreshToken,
            user: {
                id: member._id,
                email: member.email,
                role: member.role,
                agency_id: member.agency_id,
                full_name: member.full_name,
                status: member.status
            }
        };
    }

    /**
     * Invalidate session / Logout
     */
    async logout(memberId) {
        if (!memberId) {
            const err = new Error("Member ID is required.");
            err.statusCode = 400;
            throw err;
        }

        // Increment token_version to invalidate all currently outstanding tokens
        await AgencyMember.updateOne(
            { _id: memberId },
            { $inc: { token_version: 1 } }
        );

        return { message: "Logged out successfully." };
    }

    /**
     * Request Credentials / Invite Agency Member
     */
    async requestCredentials(payload, requestingActor) {
        const { email, agency_id, role, full_name, phone, designation } = payload;

        if (!email || !full_name) {
            const err = new Error("email and full_name are required.");
            err.statusCode = 400;
            throw err;
        }

        // Determine target agency
        let targetAgencyId = agency_id;
        if (requestingActor && requestingActor.agency_id) {
            // Agency member can only invite to their own agency
            targetAgencyId = requestingActor.agency_id;
        }

        if (!targetAgencyId) {
            const err = new Error("agency_id is required.");
            err.statusCode = 400;
            throw err;
        }

        const agency = await Agency.findOne({ agency_id: targetAgencyId });
        if (!agency) {
            const err = new Error("Target agency not found.");
            err.statusCode = 404;
            throw err;
        }

        const normalizedEmail = String(email).toLowerCase().trim();

        // Check for existing active member
        let member = await AgencyMember.findOne({ email: normalizedEmail, agency_id: targetAgencyId });
        if (member && member.status === MEMBER_STATUS.ACTIVE) {
            const err = new Error("A team member with this email is already registered and active.");
            err.statusCode = 409;
            throw err;
        }

        // Generate 32 bytes hex random token
        const rawToken = crypto.randomBytes(32).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
        const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours

        if (member) {
            // Re-invite pending member
            member.invitation_token = hashedToken;
            member.invitation_token_expires_at = expiresAt;
            member.full_name = full_name.trim();
            if (phone !== undefined) member.phone = phone.trim();
            if (role && Object.values(AGENCY_ROLES).includes(role)) member.role = role;
            if (designation) member.designation = designation.trim();
            member.status = MEMBER_STATUS.PENDING_INVITE;
            await member.save();
        } else {
            // Placeholder password hash until activated
            const placeholderHash = await bcrypt.hash(crypto.randomBytes(16).toString("hex"), 12);
            member = new AgencyMember({
                agency_id: targetAgencyId,
                email: normalizedEmail,
                password_hash: placeholderHash,
                full_name: full_name.trim(),
                phone: (phone || "").trim(),
                designation: (designation || "Team Member").trim(),
                role: role && Object.values(AGENCY_ROLES).includes(role) ? role : AGENCY_ROLES.COUNSELOR,
                status: MEMBER_STATUS.PENDING_INVITE,
                is_active: true,
                invitation_token: hashedToken,
                invitation_token_expires_at: expiresAt
            });
            await member.save();
        }

        const inviteLink = `${getFrontendUrl()}/set-password?token=${rawToken}`;

        return {
            message: "Invitation credentials generated successfully.",
            member: sanitizeMember(member),
            invitation_token: rawToken,
            invite_link: inviteLink,
            expires_at: expiresAt
        };
    }

    /**
     * Activate account and set password using invitation token
     */
    async setPassword({ token, new_password }) {
        if (!token || !new_password) {
            const err = new Error("token and new_password are required.");
            err.statusCode = 400;
            throw err;
        }

        // Password complexity verification
        if (!PASSWORD_COMPLEXITY_REGEX.test(new_password)) {
            const err = new Error("Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.");
            err.statusCode = 400;
            throw err;
        }

        // Hash token to compare with DB
        const hashedToken = crypto.createHash("sha256").update(token.trim()).digest("hex");

        const member = await AgencyMember.findOne({
            invitation_token: hashedToken,
            invitation_token_expires_at: { $gt: new Date() },
            status: MEMBER_STATUS.PENDING_INVITE
        }).select("+invitation_token +password_hash");

        if (!member) {
            const err = new Error("Invalid or expired invitation token.");
            err.statusCode = 400;
            throw err;
        }

        // Hash new password with 12 rounds
        const salt = await bcrypt.genSalt(12);
        member.password_hash = await bcrypt.hash(new_password, salt);
        member.invitation_token = undefined;
        member.invitation_token_expires_at = undefined;
        member.status = MEMBER_STATUS.ACTIVE;
        member.is_active = true;
        member.last_login_at = new Date();
        await member.save();

        const agency = await Agency.findOne({ agency_id: member.agency_id });

        // Issue initial Access Token (15m) & Refresh Token (7d)
        const accessToken = jwt.sign({
            id: member._id,
            agency_id: member.agency_id,
            email: member.email,
            role: member.role,
            token_version: member.token_version
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "15m" });

        const refreshToken = jwt.sign({
            id: member._id,
            agency_id: member.agency_id,
            token_version: member.token_version,
            token_type: "agency_refresh"
        }, getSecretKey(), { algorithm: "HS256", expiresIn: "7d" });

        return {
            message: "Account activated and password configured successfully.",
            token: accessToken,
            refreshToken,
            user: {
                id: member._id,
                email: member.email,
                role: member.role,
                agency_id: member.agency_id,
                full_name: member.full_name,
                status: member.status
            },
            agency: agency ? {
                agency_id: agency.agency_id,
                legal_business_name: agency.legal_business_name,
                brand_name: agency.brand_name
            } : null
        };
    }

    /**
     * Request Password Reset One-Time Token
     */
    async forgotPassword(email) {
        if (!email) {
            const err = new Error("Email is required.");
            err.statusCode = 400;
            throw err;
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const member = await AgencyMember.findOne({ email: normalizedEmail, is_active: true });

        // Always return generic message to prevent email enumeration
        if (!member) {
            return {
                message: "If an account matches that email address, a password reset link has been dispatched."
            };
        }

        const rawToken = crypto.randomBytes(32).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        member.password_reset_token = hashedToken;
        member.password_reset_expires_at = expiresAt;
        member.password_reset_expires = expiresAt;
        await member.save();

        const resetLink = `${getFrontendUrl()}/reset-password?token=${rawToken}`;
        const isDevOrTest = process.env.NODE_ENV !== "production";

        return {
            message: "If an account matches that email address, a password reset link has been dispatched.",
            ...(isDevOrTest ? { reset_token: rawToken, reset_link: resetLink, expires_at: expiresAt } : {})
        };
    }

    /**
     * Reset Password with valid One-Time Token
     */
    async resetPassword({ token, new_password }) {
        if (!token || !new_password) {
            const err = new Error("token and new_password are required.");
            err.statusCode = 400;
            throw err;
        }

        if (!PASSWORD_COMPLEXITY_REGEX.test(new_password)) {
            const err = new Error("Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.");
            err.statusCode = 400;
            throw err;
        }

        const hashedToken = crypto.createHash("sha256").update(token.trim()).digest("hex");

        const member = await AgencyMember.findOne({
            password_reset_token: hashedToken,
            password_reset_expires_at: { $gt: new Date() }
        }).select("+password_reset_token +password_hash");

        if (!member) {
            const err = new Error("Invalid or expired password reset token.");
            err.statusCode = 400;
            throw err;
        }

        const salt = await bcrypt.genSalt(12);
        member.password_hash = await bcrypt.hash(new_password, salt);
        member.password_reset_token = undefined;
        member.password_reset_expires_at = undefined;
        member.password_reset_expires = undefined;
        member.token_version = (member.token_version || 1) + 1; // Invalidate all prior sessions
        await member.save();

        return {
            message: "Password has been successfully reset. Please log in with your new password."
        };
    }
}

module.exports = new AgencyAuthService();

