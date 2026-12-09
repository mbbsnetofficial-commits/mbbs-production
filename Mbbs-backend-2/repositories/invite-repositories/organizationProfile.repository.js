"use strict";

const OrganizationProfile = require("../../models/invite-models/OrganizationProfile");
const inviteRepository = require("./invite.repository");

class OrganizationProfileRepository {
    /**
     * Find profile by organization ID
     */
    async findByOrganizationId(organizationId) {
        return await OrganizationProfile.findOne({ organizationId: String(organizationId) }).lean();
    }

    /**
     * Upsert profile data
     */
    async upsertProfile(organizationId, updateData) {
        const query = { organizationId: String(organizationId) };

        const updated = await OrganizationProfile.findOneAndUpdate(
            query,
            {
                $set: {
                    ...updateData,
                    organizationId: String(organizationId)
                }
            },
            {
                returnDocument: "after",
                upsert: true,
                runValidators: true
            }
        ).lean();

        inviteRepository.invalidateProfileCache(organizationId);

        return updated;
    }
}

module.exports = new OrganizationProfileRepository();
