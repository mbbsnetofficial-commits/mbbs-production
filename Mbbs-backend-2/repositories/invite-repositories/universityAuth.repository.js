"use strict";

const UniversityCredential = require("../../models/invite-models/UniversityCredential");
const OrganizationProfile = require("../../models/invite-models/OrganizationProfile");

class UniversityAuthRepository {
    /**
     * Find university login credentials by email (includes passwordHash)
     */
    async findByLoginEmail(email) {
        if (!email) return null;
        const normalized = String(email).trim().toLowerCase();

        let cred = await UniversityCredential.findOne({
            $or: [
                { loginEmail: normalized },
                { contactEmail: normalized }
            ]
        }).select("+passwordHash +resetPasswordToken +resetPasswordExpires").lean();

        if (!cred) {
            const org = await OrganizationProfile.findOne({
                $or: [
                    { loginEmail: normalized },
                    { contactEmail: normalized }
                ]
            }).select("+passwordHash").lean();

            if (org && org.passwordHash) {
                cred = {
                    organizationId: String(org.organizationId),
                    universityId: org.universityId || null,
                    name: org.name || "University Admin",
                    code: org.code || "",
                    loginEmail: org.loginEmail || org.contactEmail || normalized,
                    contactEmail: org.contactEmail || org.loginEmail || normalized,
                    passwordHash: org.passwordHash,
                    role: org.role || "UNIVERSITY_ADMIN",
                    status: org.status || "ACTIVE",
                    isPortalAccessEnabled: org.isPortalAccessEnabled !== false,
                    token_version: org.token_version || 0
                };
                await UniversityCredential.findOneAndUpdate(
                    { organizationId: String(org.organizationId) },
                    { $set: cred },
                    { upsert: true }
                ).catch(() => {});
            }
        }

        return cred;
    }

    /**
     * Find university login credentials by organizationId (includes passwordHash)
     */
    async findByOrganizationId(organizationId) {
        if (!organizationId) return null;
        const orgIdStr = String(organizationId);

        let cred = await UniversityCredential.findOne({
            $or: [
                { organizationId: orgIdStr },
                { universityId: orgIdStr }
            ]
        }).select("+passwordHash +resetPasswordToken +resetPasswordExpires").lean();

        if (!cred) {
            const org = await OrganizationProfile.findOne({
                $or: [
                    { organizationId: orgIdStr },
                    { organizationId: organizationId }
                ]
            }).select("+passwordHash").lean();

            if (org && org.passwordHash) {
                cred = {
                    organizationId: orgIdStr,
                    universityId: org.universityId || null,
                    name: org.name || "University Admin",
                    code: org.code || "",
                    loginEmail: org.loginEmail || org.contactEmail,
                    contactEmail: org.contactEmail || org.loginEmail,
                    passwordHash: org.passwordHash,
                    role: org.role || "UNIVERSITY_ADMIN",
                    status: org.status || "ACTIVE",
                    isPortalAccessEnabled: org.isPortalAccessEnabled !== false,
                    token_version: org.token_version || 0
                };
                await UniversityCredential.findOneAndUpdate(
                    { organizationId: orgIdStr },
                    { $set: cred },
                    { upsert: true }
                ).catch(() => {});
            }
        }

        return cred;
    }

    /**
     * Find university credentials by valid reset token
     */
    async findByResetToken(hashedToken) {
        if (!hashedToken) return null;

        let cred = await UniversityCredential.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() }
        }).select("+passwordHash +resetPasswordToken +resetPasswordExpires").lean();

        if (!cred) {
            const org = await OrganizationProfile.findOne({
                resetPasswordToken: hashedToken,
                resetPasswordExpires: { $gt: new Date() }
            }).select("+passwordHash +resetPasswordToken +resetPasswordExpires").lean();

            if (org) {
                cred = org;
            }
        }

        return cred;
    }

    /**
     * Create or provision a university organization account:
     * - Credentials stored strictly in `university-credentials` collection
     * - Public Profile metadata stored strictly in `OrganizationProfile` collection
     */
    async createUniversityAccount(data) {
        const credentialData = {
            organizationId: data.organizationId,
            universityId: data.universityId || null,
            name: data.name,
            code: data.code || "",
            loginEmail: data.loginEmail,
            contactEmail: data.contactEmail || data.loginEmail,
            passwordHash: data.passwordHash,
            role: data.role || "UNIVERSITY_ADMIN",
            status: data.status || "ACTIVE",
            isPortalAccessEnabled: data.isPortalAccessEnabled !== undefined ? data.isPortalAccessEnabled : true,
            token_version: data.token_version || 0
        };

        const profileData = {
            organizationId: data.organizationId,
            name: data.name,
            code: data.code || "",
            loginEmail: data.loginEmail,
            contactEmail: data.contactEmail || data.loginEmail,
            role: data.role || "UNIVERSITY_ADMIN",
            status: data.status || "ACTIVE",
            isPortalAccessEnabled: data.isPortalAccessEnabled !== undefined ? data.isPortalAccessEnabled : true,
            country: data.country || "",
            city: data.city || "",
            logo: data.logo || "",
            bannerImage: data.bannerImage || "",
            description: data.description || "",
            website: data.website || "",
            contactPhone: data.contactPhone || "",
            address: data.address || "",
            accreditations: Array.isArray(data.accreditations) ? data.accreditations : [],
            worldRanking: data.worldRanking || null,
            tuitionFeeMinUsd: data.tuitionFeeMinUsd || null,
            tuitionFeeMaxUsd: data.tuitionFeeMaxUsd || null,
            scholarshipAmount: data.scholarshipAmount || null,
            otherFees: data.otherFees || null
        };

        const [credential, profile] = await Promise.all([
            UniversityCredential.findOneAndUpdate(
                { organizationId: data.organizationId },
                { $set: credentialData },
                { upsert: true, returnDocument: "after", runValidators: true }
            ),
            OrganizationProfile.findOneAndUpdate(
                { organizationId: data.organizationId },
                { $set: profileData },
                { upsert: true, returnDocument: "after", runValidators: true }
            )
        ]);

        return profile || credential;
    }

    async updatePassword(organizationId, passwordHash) {
        const orgIdStr = String(organizationId);

        const cred = await UniversityCredential.findOneAndUpdate(
            { organizationId: orgIdStr },
            {
                $set: {
                    passwordHash,
                    resetPasswordToken: null,
                    resetPasswordExpires: null
                },
                $inc: { token_version: 1 }
            },
            { returnDocument: "after", runValidators: true, upsert: true }
        ).lean();

        await OrganizationProfile.findOneAndUpdate(
            { organizationId: orgIdStr },
            {
                $set: {
                    passwordHash,
                    resetPasswordToken: null,
                    resetPasswordExpires: null
                },
                $inc: { token_version: 1 }
            }
        ).catch(() => {});

        return cred;
    }

    /**
     * Set password reset token and expiration
     */
    async setResetToken(organizationId, resetPasswordToken, resetPasswordExpires) {
        return await UniversityCredential.findOneAndUpdate(
            { organizationId: String(organizationId) },
            {
                $set: {
                    resetPasswordToken,
                    resetPasswordExpires
                }
            },
            { returnDocument: "after" }
        ).lean();
    }

    /**
     * Update account status or portal access permission across credential & profile
     */
    async updateStatus(organizationId, { status, isPortalAccessEnabled }) {
        const updateData = {};
        if (status !== undefined) updateData.status = status;
        if (isPortalAccessEnabled !== undefined) updateData.isPortalAccessEnabled = isPortalAccessEnabled;

        const [updatedCred] = await Promise.all([
            UniversityCredential.findOneAndUpdate(
                { organizationId: String(organizationId) },
                { $set: updateData },
                { returnDocument: "after", runValidators: true }
            ).lean(),
            OrganizationProfile.findOneAndUpdate(
                { organizationId: String(organizationId) },
                { $set: updateData },
                { returnDocument: "after", runValidators: true }
            ).lean()
        ]);

        return updatedCred;
    }

    /**
     * Update last login timestamp in university-credentials
     */
    async updateLastLogin(organizationId) {
        return await UniversityCredential.findOneAndUpdate(
            { organizationId: String(organizationId) },
            { $set: { lastLoginAt: new Date() } },
            { returnDocument: "after" }
        ).lean();
    }
}

module.exports = new UniversityAuthRepository();
