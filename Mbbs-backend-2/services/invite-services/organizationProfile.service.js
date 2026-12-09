"use strict";

const organizationProfileRepository = require("../../repositories/invite-repositories/organizationProfile.repository");
const Invite = require("../../models/invite-models/Invite");

class OrganizationProfileService {
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    /**
     * Get organization profile
     */
    async getProfile(organizationId) {
        let profile = await organizationProfileRepository.findByOrganizationId(organizationId);
        if (!profile) {
            // Return empty profile structure for onboarding
            profile = {
                organizationId: String(organizationId),
                name: "",
                code: "",
                country: "",
                city: "",
                logo: "",
                bannerImage: "",
                description: "",
                website: "",
                contactEmail: "",
                contactPhone: "",
                address: "",
                accreditations: [],
                worldRanking: null,
                tuitionFeeMinUsd: null,
                tuitionFeeMaxUsd: null,
                scholarshipAmount: null,
                otherFees: null
            };
        }
        return profile;
    }

    /**
     * Update organization profile
     */
    async updateProfile(organizationId, payload = {}) {
        // Prevent altering protected ownership fields
        const safeUpdate = {};
        const allowedFields = [
            "name",
            "code",
            "country",
            "city",
            "logo",
            "bannerImage",
            "description",
            "website",
            "contactEmail",
            "contactPhone",
            "address",
            "accreditations",
            "worldRanking",
            "tuitionFeeMinUsd",
            "tuitionFeeMaxUsd",
            "scholarshipAmount",
            "otherFees"
        ];

        for (const field of allowedFields) {
            if (payload[field] !== undefined) {
                safeUpdate[field] = payload[field];
            }
        }

        // Support coverImage/banner aliases from frontend
        if (payload.coverImage !== undefined && safeUpdate.bannerImage === undefined) {
            safeUpdate.bannerImage = payload.coverImage;
        }
        if (payload.banner !== undefined && safeUpdate.bannerImage === undefined) {
            safeUpdate.bannerImage = payload.banner;
        }

        // Optionally handle password change if provided in profile payload
        if (payload.newPassword) {
            const universityAuthService = require("./universityAuth.service");
            await universityAuthService.changePassword(organizationId, {
                currentPassword: payload.currentPassword,
                newPassword: payload.newPassword
            });
        }

        const updated = await organizationProfileRepository.upsertProfile(organizationId, safeUpdate);

        // Synchronize updated university profile details (logo, name, etc.) to all student invites in real time
        try {
            const inviteUpdate = {};
            if (safeUpdate.name !== undefined) {
                inviteUpdate.organizationName = safeUpdate.name;
                inviteUpdate["organizationInfo.name"] = safeUpdate.name;
            }
            if (safeUpdate.logo !== undefined) {
                inviteUpdate["organizationInfo.logo"] = safeUpdate.logo;
            }
            if (safeUpdate.bannerImage !== undefined) {
                inviteUpdate["organizationInfo.coverImage"] = safeUpdate.bannerImage;
                inviteUpdate["organizationInfo.banner"] = safeUpdate.bannerImage;
            }
            if (safeUpdate.country !== undefined) {
                inviteUpdate["organizationInfo.country"] = safeUpdate.country;
            }
            if (safeUpdate.city !== undefined) {
                inviteUpdate["organizationInfo.city"] = safeUpdate.city;
            }
            if (safeUpdate.website !== undefined) {
                inviteUpdate["organizationInfo.website"] = safeUpdate.website;
            }
            if (safeUpdate.worldRanking !== undefined) {
                inviteUpdate["organizationInfo.world_ranking"] = safeUpdate.worldRanking;
            }
            if (safeUpdate.tuitionFeeMinUsd !== undefined) {
                inviteUpdate["organizationInfo.tuitionFeeMinUsd"] = safeUpdate.tuitionFeeMinUsd;
                inviteUpdate["organizationInfo.tuition_fee_per_year_usd"] = safeUpdate.tuitionFeeMinUsd;
                inviteUpdate["financials.tuitionFeeMinUsd"] = safeUpdate.tuitionFeeMinUsd;
                inviteUpdate["financials.tuitionAnnual"] = safeUpdate.tuitionFeeMinUsd;
                inviteUpdate["financials.netTuitionAnnual"] = safeUpdate.tuitionFeeMinUsd;
            }
            if (safeUpdate.tuitionFeeMaxUsd !== undefined) {
                inviteUpdate["organizationInfo.tuitionFeeMaxUsd"] = safeUpdate.tuitionFeeMaxUsd;
                inviteUpdate["financials.tuitionFeeMaxUsd"] = safeUpdate.tuitionFeeMaxUsd;
            }
            if (safeUpdate.accreditations !== undefined) {
                inviteUpdate["organizationInfo.accreditations"] = safeUpdate.accreditations;
            }
            if (safeUpdate.scholarshipAmount !== undefined) {
                const sAmt = Number(safeUpdate.scholarshipAmount) || 0;
                inviteUpdate["organizationInfo.scholarshipAmount"] = sAmt;
                inviteUpdate["financials.scholarshipAmount"] = sAmt;
            }
            if (safeUpdate.otherFees !== undefined) {
                const oFee = Number(safeUpdate.otherFees) || 0;
                inviteUpdate["organizationInfo.otherFees"] = oFee;
                inviteUpdate["financials.estimatedHostelAnnual"] = oFee;
            }

            if (Object.keys(inviteUpdate).length > 0) {
                await Invite.updateMany(
                    {
                        $or: [
                            { organizationId: organizationId },
                            { organizationId: String(organizationId) }
                        ]
                    },
                    { $set: inviteUpdate }
                );
            }
        } catch (syncError) {
            console.error("Warning: Failed to sync updated organization profile to invites:", syncError);
        }

        return updated;
    }
}

module.exports = new OrganizationProfileService();
