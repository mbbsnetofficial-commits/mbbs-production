"use strict";

const organizationInviteService = require("../../services/invite-services/organizationInvite.service");

class OrganizationInviteController {
    /**
     * API 4: POST /api/v1/organization/invites
     */
    async createInvite(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { studentId, templateId, subject, message, expiresAt } = req.body || {};

            const invite = await organizationInviteService.createInvite(organizationId, req.body || {});

            res.status(201).json({
                success: true,
                message: "Invitation sent successfully",
                data: invite
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    message: error.message,
                    error: {
                        code: error.code || "INVITE_ERROR",
                        message: error.message,
                        ...(error.existingInviteId ? { existingInviteId: error.existingInviteId } : {}),
                        ...(error.existingInvite ? { existingInvite: error.existingInvite } : {})
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 5: GET /api/v1/organization/invites
     */
    async getInvites(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { page, limit, search, status, fromDate, toDate } = req.query;

            const result = await organizationInviteService.getInvites(organizationId, {
                page,
                limit,
                search,
                status,
                fromDate,
                toDate
            });

            res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "INVITE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 6: GET /api/v1/organization/invites/:inviteId
     */
    async getInviteById(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { inviteId } = req.params;

            const invite = await organizationInviteService.getInviteById(inviteId, organizationId);

            res.status(200).json({
                success: true,
                data: invite
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "INVITE_NOT_FOUND",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 7: POST /api/v1/organization/invites/:inviteId/cancel
     */
    async cancelInvite(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { inviteId } = req.params;

            const updatedInvite = await organizationInviteService.cancelInvite(inviteId, organizationId);

            res.status(200).json({
                success: true,
                message: "Invitation cancelled successfully",
                data: updatedInvite
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "INVITE_CANCEL_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }
}

module.exports = new OrganizationInviteController();
