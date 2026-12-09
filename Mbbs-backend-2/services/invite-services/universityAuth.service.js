"use strict";

const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const universityAuthRepository = require("../../repositories/invite-repositories/universityAuth.repository");
const universityAccessRequestRepository = require("../../repositories/invite-repositories/universityAccessRequest.repository");
const { hashPassword, comparePassword, generateRandomToken, hashToken } = require("../../utilities/password.utility");
const Auth = require("../../models/Auth");
const AuthSession = require("../../models/AuthSession");

class UniversityAuthService {
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    _getSecretKey() {
        return process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8";
    }

    /**
     * University Login Flow
     */
    async login({ email, password }) {
        if (!email || !password) {
            throw this._createError("Email and password are required.", 400, "MISSING_CREDENTIALS");
        }

        const university = await universityAuthRepository.findByLoginEmail(email);
        if (!university || !university.passwordHash) {
            throw this._createError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
        }

        // Verify Account Status
        if (university.status === "SUSPENDED") {
            throw this._createError("University account is suspended. Please contact MBBS.net support.", 403, "ACCOUNT_SUSPENDED");
        }

        if (university.isPortalAccessEnabled === false) {
            throw this._createError("University portal access is disabled. Please contact administrator.", 403, "PORTAL_ACCESS_DISABLED");
        }

        // Compare password against salted scrypt hash
        const isPasswordValid = comparePassword(password, university.passwordHash);
        if (!isPasswordValid) {
            throw this._createError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
        }

        // Synchronize / Upsert Auth User record in neet-auth collection
        let authUser = await Auth.findOne({ student_id: String(university.organizationId) });
        if (!authUser) {
            authUser = await Auth.create({
                student_id: String(university.organizationId),
                fullName: university.name || "University Admin",
                email: university.loginEmail || university.contactEmail,
                token_version: university.token_version || 0,
                is_active: true
            });
        } else {
            authUser.token_version = university.token_version || 0;
            authUser.is_active = true;
            await authUser.save();
        }

        // Generate unique JTI for refresh token
        const refreshJti = `uni-jti-${Date.now()}-${generateRandomToken(8)}`;

        // Sign Refresh Token JWT (7 days)
        const refreshToken = jwt.sign({
            id: authUser._id.toString(),
            student_id: String(university.organizationId),
            organizationId: String(university.organizationId),
            role: university.role || "UNIVERSITY_ADMIN",
            session_id: null, // filled after session creation
            token_type: "refresh",
            jti: refreshJti,
            token_version: university.token_version || 0
        }, this._getSecretKey(), { algorithm: "HS256", expiresIn: "7d" });

        // Create Active Session in auth-sessions collection — store hashed refresh token JTI
        const session = await AuthSession.create({
            user_id: authUser._id,
            refresh_jti: refreshJti,
            refresh_token_hash: hashToken(refreshJti),
            is_revoked: false,
            expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days (matches refresh token)
        });

        // Sign Access Token JWT (24 hours)
        const token = jwt.sign({
            id: authUser._id.toString(),
            student_id: String(university.organizationId),
            organizationId: String(university.organizationId),
            role: university.role || "UNIVERSITY_ADMIN",
            session_id: session._id.toString(),
            token_type: "access",
            token_version: university.token_version || 0
        }, this._getSecretKey(), { algorithm: "HS256", expiresIn: "24h" });

        return {
            token,
            refreshToken,
            expiresIn: "24h",
            refreshExpiresIn: "7d",
            university: {
                id: university.organizationId,
                organizationId: university.organizationId,
                name: university.name,
                code: university.code,
                email: university.loginEmail || university.contactEmail,
                role: university.role || "UNIVERSITY_ADMIN",
                country: university.country,
                city: university.city,
                logo: university.logo
            }
        };
    }

    /**
     * University Forgot Password Request
     */
    async forgotPassword({ email }) {
        if (!email) {
            throw this._createError("Email is required.", 400, "VALIDATION_ERROR");
        }

        const university = await universityAuthRepository.findByLoginEmail(email);
        if (!university) {
            // Return success message to prevent user enumeration
            return {
                success: true,
                message: "If the email is registered, password reset instructions have been generated."
            };
        }

        const rawToken = generateRandomToken(32);
        const hashedToken = hashToken(rawToken);
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry

        await universityAuthRepository.setResetToken(university.organizationId, hashedToken, expiresAt);

        return {
            success: true,
            message: "Password reset instructions generated.",
            resetToken: rawToken,
            expiresAt
        };
    }

    /**
     * University Reset Password
     */
    async resetPassword({ token, newPassword }) {
        if (!token || !newPassword) {
            throw this._createError("Reset token and new password are required.", 400, "VALIDATION_ERROR");
        }

        if (typeof newPassword !== "string" || newPassword.length < 8) {
            throw this._createError("New password must be at least 8 characters long.", 400, "WEAK_PASSWORD");
        }

        const hashedToken = hashToken(token);
        const university = await universityAuthRepository.findByResetToken(hashedToken);

        if (!university) {
            throw this._createError("Invalid or expired password reset token.", 400, "INVALID_RESET_TOKEN");
        }

        const newHash = hashPassword(newPassword);
        const updated = await universityAuthRepository.updatePassword(university.organizationId, newHash);

        // Invalidate past sessions in neet-auth
        await Auth.updateMany(
            { student_id: String(university.organizationId) },
            { $set: { token_version: updated.token_version } }
        );

        return {
            success: true,
            message: "Password reset successful. Please log in with your new password."
        };
    }

    /**
     * University Change Password Flow (Authenticated)
     */
    async changePassword(organizationId, { currentPassword, newPassword }) {
        if (!currentPassword || !newPassword) {
            throw this._createError("Current password and new password are required.", 400, "MISSING_PASSWORD_FIELDS");
        }

        if (typeof newPassword !== "string" || newPassword.length < 8) {
            throw this._createError("New password must be at least 8 characters long.", 400, "WEAK_PASSWORD");
        }

        const university = await universityAuthRepository.findByOrganizationId(organizationId);
        if (!university || !university.passwordHash) {
            throw this._createError("University credential record not found.", 404, "CREDENTIAL_NOT_FOUND");
        }

        const isCurrentValid = comparePassword(currentPassword, university.passwordHash);
        if (!isCurrentValid) {
            throw this._createError("Current password is incorrect.", 400, "INVALID_CURRENT_PASSWORD");
        }

        if (currentPassword === newPassword) {
            throw this._createError("New password must be different from current password.", 400, "SAME_PASSWORD");
        }

        const newHash = hashPassword(newPassword);
        const updated = await universityAuthRepository.updatePassword(organizationId, newHash);

        // Invalidate past sessions in neet-auth
        await Auth.updateMany(
            { student_id: String(organizationId) },
            { $set: { token_version: updated ? updated.token_version : 1 } }
        );

        return {
            success: true,
            message: "Password changed successfully."
        };
    }

    /**
     * Admin - Provision New University Account
     */
    async adminProvisionUniversity({
        organizationId,
        name,
        email,
        password,
        code = "",
        country = "",
        city = "",
        role = "UNIVERSITY_ADMIN"
    }) {
        if (!organizationId || !name || !email || !password) {
            throw this._createError("organizationId, name, email, and password are required for onboarding.", 400, "VALIDATION_ERROR");
        }

        if (typeof password !== "string" || password.length < 8) {
            throw this._createError("Initial password must be at least 8 characters long.", 400, "WEAK_PASSWORD");
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const existingOrg = await universityAuthRepository.findByOrganizationId(organizationId);
        if (existingOrg) {
            throw this._createError(`University with organizationId '${organizationId}' already exists.`, 409, "ORGANIZATION_EXISTS");
        }

        const existingEmail = await universityAuthRepository.findByLoginEmail(normalizedEmail);
        if (existingEmail) {
            throw this._createError(`University with email '${normalizedEmail}' already exists.`, 409, "EMAIL_EXISTS");
        }

        const passwordHash = hashPassword(password);

        const createdOrg = await universityAuthRepository.createUniversityAccount({
            organizationId: String(organizationId),
            name: String(name).trim(),
            code: String(code).trim() || String(organizationId).trim(),
            loginEmail: normalizedEmail,
            contactEmail: normalizedEmail,
            passwordHash,
            role: role === "UNIVERSITY_USER" ? "UNIVERSITY_USER" : "UNIVERSITY_ADMIN",
            status: "ACTIVE",
            isPortalAccessEnabled: true,
            country: country || "",
            city: city || "",
            token_version: 0
        });

        // Seed neet-auth record
        await Auth.findOneAndUpdate(
            { student_id: String(organizationId) },
            {
                $set: {
                    student_id: String(organizationId),
                    fullName: String(name).trim(),
                    email: normalizedEmail,
                    token_version: 0,
                    is_active: true
                }
            },
            { upsert: true, returnDocument: "after" }
        );

        return {
            organizationId: createdOrg.organizationId,
            name: createdOrg.name,
            code: createdOrg.code,
            email: createdOrg.loginEmail,
            role: createdOrg.role,
            status: createdOrg.status,
            isPortalAccessEnabled: createdOrg.isPortalAccessEnabled,
            country: createdOrg.country,
            city: createdOrg.city,
            createdAt: createdOrg.createdAt
        };
    }

    /**
     * Admin - Change University Password & Revoke Previous Sessions
     */
    async adminChangePassword(universityId, { password }) {
        if (!password || typeof password !== "string" || password.length < 8) {
            throw this._createError("New password must be at least 8 characters long.", 400, "WEAK_PASSWORD");
        }

        const university = await universityAuthRepository.findByOrganizationId(universityId);
        if (!university) {
            throw this._createError("University organization not found.", 404, "UNIVERSITY_NOT_FOUND");
        }

        const newHash = hashPassword(password);
        const updated = await universityAuthRepository.updatePassword(universityId, newHash);

        // Sync token version to immediately revoke previous tokens
        await Auth.updateMany(
            { student_id: String(universityId) },
            { $set: { token_version: updated.token_version } }
        );

        return {
            success: true,
            message: "University password updated successfully and previous sessions invalidated.",
            universityId,
            tokenVersion: updated.token_version
        };
    }

    /**
     * Admin - Update University Status (ACTIVE / SUSPENDED / portal access toggle)
     */
    async adminUpdateUniversityStatus(universityId, { status, isPortalAccessEnabled }) {
        const university = await universityAuthRepository.findByOrganizationId(universityId);
        if (!university) {
            throw this._createError("University organization not found.", 404, "UNIVERSITY_NOT_FOUND");
        }

        const updated = await universityAuthRepository.updateStatus(universityId, {
            status,
            isPortalAccessEnabled
        });

        // If suspended or access disabled, revoke existing sessions
        if (status === "SUSPENDED" || isPortalAccessEnabled === false) {
            await universityAuthRepository.updatePassword(universityId, university.passwordHash);
        }

        return {
            organizationId: updated.organizationId,
            name: updated.name,
            status: updated.status,
            isPortalAccessEnabled: updated.isPortalAccessEnabled,
            updatedAt: updated.updatedAt
        };
    }

    /**
     * University Logout — Revoke current session immediately
     */
    async logout(sessionId, organizationId) {
        if (!sessionId) {
            throw this._createError("Session ID is missing from token.", 401, "SESSION_MISSING");
        }

        const result = await AuthSession.findOneAndUpdate(
            {
                _id: sessionId,
                is_revoked: false
            },
            { $set: { is_revoked: true } },
            { returnDocument: "after" }
        );

        if (!result) {
            throw this._createError("Session not found or already revoked.", 401, "SESSION_NOT_FOUND");
        }

        return {
            success: true,
            message: "University logged out successfully. Session has been revoked.",
            organizationId: organizationId || null,
            revokedAt: new Date().toISOString()
        };
    }

    /**
     * University - Request Access to University Portal (Public)
     */
    async requestAccess({
        universityName,
        officialEmail,
        contactPersonName,
        contactPhone,
        country,
        city,
        code,
        website,
        notes
    }) {
        if (!universityName || !officialEmail || !contactPersonName || !contactPhone || !country || !city) {
            throw this._createError(
                "University name, official email, contact person name, contact phone, country, and city are required.",
                400,
                "MISSING_REQUIRED_FIELDS"
            );
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const normalizedEmail = String(officialEmail).trim().toLowerCase();
        if (!emailRegex.test(normalizedEmail)) {
            throw this._createError("Please provide a valid official email address.", 400, "INVALID_EMAIL");
        }

        // 1. Check if university already exists
        const existingOrg = await universityAuthRepository.findByLoginEmail(normalizedEmail);
        if (existingOrg) {
            throw this._createError(
                "A university account with this email address is already active or registered. Please log in.",
                409,
                "ACCOUNT_ALREADY_EXISTS"
            );
        }

        // 2. Check if a pending access request already exists for this email
        const existingPendingRequest = await universityAccessRequestRepository.findByEmail(normalizedEmail);
        if (existingPendingRequest && existingPendingRequest.status === "PENDING") {
            throw this._createError(
                "An access request for this official email is already pending admin review.",
                409,
                "REQUEST_ALREADY_PENDING"
            );
        }

        // 3. Create new access request record
        const accessRequest = await universityAccessRequestRepository.createRequest({
            universityName: String(universityName).trim(),
            code: code ? String(code).trim().toUpperCase() : "",
            officialEmail: normalizedEmail,
            contactPersonName: String(contactPersonName).trim(),
            contactPhone: String(contactPhone).trim(),
            country: String(country).trim(),
            city: String(city).trim(),
            website: website ? String(website).trim() : "",
            notes: notes ? String(notes).trim() : "",
            status: "PENDING"
        });

        return {
            success: true,
            message: "University portal access request submitted successfully. It is now pending administrator verification.",
            data: {
                requestId: accessRequest._id.toString(),
                universityName: accessRequest.universityName,
                officialEmail: accessRequest.officialEmail,
                contactPersonName: accessRequest.contactPersonName,
                country: accessRequest.country,
                city: accessRequest.city,
                status: accessRequest.status,
                submittedAt: accessRequest.createdAt
            }
        };
    }

    /**
     * Admin - List University Access Requests (Paginated with Status Filters)
     */
    async adminListAccessRequests(filters = {}, { page = 1, limit = 20, sortBy = "createdAt", sortOrder = "desc" } = {}) {
        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        const { items, total } = await universityAccessRequestRepository.listRequests(filters, {
            page: parsedPage,
            limit: parsedLimit,
            sortBy,
            sortOrder
        });

        const totalPages = Math.ceil(total / parsedLimit) || 1;

        return {
            items,
            pagination: {
                page: parsedPage,
                limit: parsedLimit,
                total,
                totalPages
            }
        };
    }

    /**
     * Admin - Get Details of Single Access Request
     */
    async adminGetAccessRequestById(requestId) {
        const request = await universityAccessRequestRepository.findById(requestId);
        if (!request) {
            throw this._createError("University access request not found.", 404, "REQUEST_NOT_FOUND");
        }
        return request;
    }

    /**
     * Admin - Approve University Access Request & Auto-Provision Credentials
     */
    async adminApproveAccessRequest(requestId, {
        organizationId,
        initialPassword,
        code,
        role = "UNIVERSITY_ADMIN",
        reviewedBy = "ADMIN"
    } = {}) {
        const request = await universityAccessRequestRepository.findById(requestId);
        if (!request) {
            throw this._createError("University access request not found.", 404, "REQUEST_NOT_FOUND");
        }

        if (request.status !== "PENDING") {
            throw this._createError(
                `Only PENDING access requests can be approved. This request is already '${request.status}'.`,
                400,
                "INVALID_REQUEST_STATUS"
            );
        }

        // Generate or validate organizationId
        let finalOrgId = organizationId;
        if (!finalOrgId) {
            const acronym = (request.code || code || request.universityName.replace(/[^a-zA-Z]/g, "").slice(0, 4) || "UNI").toUpperCase();
            finalOrgId = `ORG_${acronym}_${Math.floor(1000 + Math.random() * 9000)}`;
        }

        const existingOrg = await universityAuthRepository.findByOrganizationId(finalOrgId);
        if (existingOrg) {
            throw this._createError(`Organization with ID '${finalOrgId}' already exists. Please specify a unique ID.`, 409, "ORGANIZATION_EXISTS");
        }

        const existingEmail = await universityAuthRepository.findByLoginEmail(request.officialEmail);
        if (existingEmail) {
            throw this._createError(`University with email '${request.officialEmail}' already has an active account.`, 409, "EMAIL_EXISTS");
        }

        // Generate or validate temporary password
        let finalPassword = initialPassword;
        if (!finalPassword) {
            finalPassword = `Uni#${generateRandomToken(4)}!${Math.floor(100 + Math.random() * 900)}`;
        } else if (typeof finalPassword !== "string" || finalPassword.length < 8) {
            throw this._createError("Initial password must be at least 8 characters long.", 400, "WEAK_PASSWORD");
        }

        const passwordHash = hashPassword(finalPassword);

        // 1. Provision OrganizationProfile
        const finalCode = (code || request.code || finalOrgId.replace("ORG_", "")).toUpperCase();
        const createdOrg = await universityAuthRepository.createUniversityAccount({
            organizationId: String(finalOrgId),
            name: request.universityName,
            code: finalCode,
            loginEmail: request.officialEmail,
            contactEmail: request.officialEmail,
            contactPhone: request.contactPhone,
            passwordHash,
            role: role === "UNIVERSITY_USER" ? "UNIVERSITY_USER" : "UNIVERSITY_ADMIN",
            status: "ACTIVE",
            isPortalAccessEnabled: true,
            country: request.country,
            city: request.city,
            website: request.website,
            token_version: 0
        });

        // 2. Synchronize Auth user record
        await Auth.findOneAndUpdate(
            { student_id: String(finalOrgId) },
            {
                $set: {
                    student_id: String(finalOrgId),
                    fullName: request.universityName,
                    email: request.officialEmail,
                    token_version: 0,
                    is_active: true
                }
            },
            { upsert: true, returnDocument: "after" }
        );

        // 3. Mark access request as APPROVED with issued credentials snapshot
        const updatedRequest = await universityAccessRequestRepository.updateRequest(requestId, {
            status: "APPROVED",
            organizationId: String(finalOrgId),
            reviewedBy: String(reviewedBy),
            reviewedAt: new Date(),
            credentialsIssued: {
                loginEmail: request.officialEmail,
                initialPassword: finalPassword,
                generatedAt: new Date()
            }
        });

        return {
            success: true,
            message: "University access request approved successfully. Organization credentials provisioned.",
            data: {
                requestId: updatedRequest._id.toString(),
                status: "APPROVED",
                organization: {
                    organizationId: createdOrg.organizationId,
                    name: createdOrg.name,
                    code: createdOrg.code,
                    loginEmail: createdOrg.loginEmail,
                    role: createdOrg.role,
                    status: createdOrg.status,
                    isPortalAccessEnabled: createdOrg.isPortalAccessEnabled,
                    country: createdOrg.country,
                    city: createdOrg.city
                },
                credentials: {
                    loginUrl: "/api/v1/university/auth/login",
                    email: request.officialEmail,
                    temporaryPassword: finalPassword,
                    generatedAt: updatedRequest.credentialsIssued.generatedAt
                }
            }
        };
    }

    /**
     * Admin - Reject University Access Request
     */
    async adminRejectAccessRequest(requestId, { reason, reviewedBy = "ADMIN" } = {}) {
        const request = await universityAccessRequestRepository.findById(requestId);
        if (!request) {
            throw this._createError("University access request not found.", 404, "REQUEST_NOT_FOUND");
        }

        if (request.status !== "PENDING") {
            throw this._createError(
                `Only PENDING access requests can be rejected. This request is already '${request.status}'.`,
                400,
                "INVALID_REQUEST_STATUS"
            );
        }

        const rejectionReason = reason ? String(reason).trim() : "Access request rejected by administrator.";

        const updatedRequest = await universityAccessRequestRepository.updateRequest(requestId, {
            status: "REJECTED",
            rejectionReason,
            reviewedBy: String(reviewedBy),
            reviewedAt: new Date()
        });

        return {
            success: true,
            message: "University access request has been rejected.",
            data: {
                requestId: updatedRequest._id.toString(),
                universityName: updatedRequest.universityName,
                officialEmail: updatedRequest.officialEmail,
                status: "REJECTED",
                rejectionReason: updatedRequest.rejectionReason,
                reviewedAt: updatedRequest.reviewedAt
            }
        };
    }
}

module.exports = new UniversityAuthService();
