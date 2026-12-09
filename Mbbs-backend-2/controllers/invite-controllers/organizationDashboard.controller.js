"use strict";

const organizationDashboardService = require("../../services/invite-services/organizationDashboard.service");

class OrganizationDashboardController {
    /**
     * API 1: GET /api/v1/organization/dashboard/summary
     */
    async getSummary(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const data = await organizationDashboardService.getDashboardSummary(organizationId);

            res.status(200).json({
                success: true,
                data
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "DASHBOARD_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }
}

module.exports = new OrganizationDashboardController();
