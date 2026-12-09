"use strict";

const organizationNotificationService = require("../../services/invite-services/organizationNotification.service");

class OrganizationNotificationController {
    /**
     * API 13: GET /api/v1/organization/notifications
     */
    async getNotifications(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { page, limit, unreadOnly } = req.query;

            const result = await organizationNotificationService.getNotifications(organizationId, {
                page,
                limit,
                unreadOnly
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
                        code: error.code || "NOTIFICATION_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 14: GET /api/v1/organization/notifications/unread-count
     */
    async getUnreadCount(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const result = await organizationNotificationService.getUnreadCount(organizationId);

            res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "NOTIFICATION_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 15: PATCH /api/v1/organization/notifications/:notificationId/read
     */
    async markAsRead(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { notificationId } = req.params;

            const updatedNotification = await organizationNotificationService.markAsRead(notificationId, organizationId);

            res.status(200).json({
                success: true,
                message: "Notification marked as read",
                data: updatedNotification
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "NOTIFICATION_NOT_FOUND",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 16: PATCH /api/v1/organization/notifications/read-all
     */
    async markAllAsRead(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const result = await organizationNotificationService.markAllAsRead(organizationId);

            res.status(200).json({
                success: true,
                message: "All notifications marked as read",
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "NOTIFICATION_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }
}

module.exports = new OrganizationNotificationController();
