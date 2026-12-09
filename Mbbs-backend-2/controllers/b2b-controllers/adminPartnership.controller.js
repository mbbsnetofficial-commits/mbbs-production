"use strict";

const partnershipService = require("../../services/b2b-services/partnership.service");

class AdminPartnershipController {
    /**
     * GET /api/v1/admin/b2b/partnerships/pending
     * List all unverified partnership claims
     */
    async listPendingPartnerships(req, res) {
        try {
            const pendingList = await partnershipService.listPendingPartnerships();

            return res.status(200).json({
                status: "success",
                data: {
                    total: pendingList.length,
                    partnerships: pendingList
                }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to retrieve pending partnerships."
            });
        }
    }

    /**
     * PATCH /api/v1/admin/b2b/partnerships/:partnershipId/verify
     * Approve and verify university partnership claim
     */
    async verifyPartnership(req, res) {
        try {
            const { partnershipId } = req.params;
            const adminUser = req.admin || { username: "platform_admin", id: "ADM_SYSTEM" };

            const verifiedPartnership = await partnershipService.verifyPartnership(partnershipId, adminUser);

            return res.status(200).json({
                status: "success",
                message: "University partnership successfully verified.",
                data: { partnership: verifiedPartnership }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to verify university partnership."
            });
        }
    }

    /**
     * PATCH /api/v1/admin/b2b/partnerships/:partnershipId/reject
     * Reject fraudulent or invalid partnership claim
     */
    async rejectPartnership(req, res) {
        try {
            const { partnershipId } = req.params;
            const { reason } = req.body;
            const adminUser = req.admin || { username: "platform_admin", id: "ADM_SYSTEM" };

            const rejectedPartnership = await partnershipService.rejectPartnership(partnershipId, adminUser, reason);

            return res.status(200).json({
                status: "success",
                message: "University partnership rejected.",
                data: { partnership: rejectedPartnership }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to reject university partnership."
            });
        }
    }

    /**
     * PATCH /api/v1/admin/b2b/partnerships/:partnershipId/suspend
     * Suspend university partnership representation
     */
    async suspendPartnership(req, res) {
        try {
            const { partnershipId } = req.params;
            const { reason } = req.body;
            const adminUser = req.admin || { username: "platform_admin", id: "ADM_SYSTEM" };

            const suspendedPartnership = await partnershipService.suspendPartnership(partnershipId, adminUser, reason);

            return res.status(200).json({
                status: "success",
                message: "University partnership suspended.",
                data: { partnership: suspendedPartnership }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to suspend university partnership."
            });
        }
    }

    /**
     * POST /api/v1/admin/b2b/partnerships/expire
     * Check and expire outdated partnerships
     */
    async triggerExpiryCheck(req, res) {
        try {
            const expiredCount = await partnershipService.expireOutdatedPartnerships();

            return res.status(200).json({
                status: "success",
                message: `Expiry evaluation completed. ${expiredCount} partnerships marked as expired.`,
                data: { expired_count: expiredCount }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to run expiry evaluation."
            });
        }
    }
}

module.exports = new AdminPartnershipController();

