"use strict";

const organizationProfileService = require("../../services/invite-services/organizationProfile.service");

class OrganizationProfileController {
    /**
     * API 17: GET /api/v1/organization/profile
     */
    async getProfile(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const profile = await organizationProfileService.getProfile(organizationId);

            res.status(200).json({
                success: true,
                data: profile
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "PROFILE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 18: PUT /api/v1/organization/profile
     */
    async updateProfile(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const updatedProfile = await organizationProfileService.updateProfile(organizationId, req.body || {});

            res.status(200).json({
                success: true,
                message: "Organization profile updated successfully",
                data: updatedProfile
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "PROFILE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }
}

module.exports = new OrganizationProfileController();
