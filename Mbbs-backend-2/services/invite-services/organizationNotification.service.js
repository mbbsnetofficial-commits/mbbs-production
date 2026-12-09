"use strict";

const organizationNotificationRepository = require("../../repositories/invite-repositories/organizationNotification.repository");

class OrganizationNotificationService {
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    /**
     * Get paginated notifications for organization
     */
    async getNotifications(organizationId, { page = 1, limit = 20, unreadOnly = false } = {}) {
        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        const { items, total } = await organizationNotificationRepository.getNotifications(organizationId, {
            page: parsedPage,
            limit: parsedLimit,
            unreadOnly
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
     * Get unread notification count
     */
    async getUnreadCount(organizationId) {
        const count = await organizationNotificationRepository.getUnreadCount(organizationId);
        return { count };
    }

    /**
     * Mark single notification as read
     */
    async markAsRead(notificationId, organizationId) {
        const updated = await organizationNotificationRepository.markAsRead(notificationId, organizationId);
        if (!updated) {
            throw this._createError("Notification not found", 404, "NOTIFICATION_NOT_FOUND");
        }
        return updated;
    }

    /**
     * Mark all notifications for organization as read
     */
    async markAllAsRead(organizationId) {
        const modifiedCount = await organizationNotificationRepository.markAllAsRead(organizationId);
        return { success: true, markedCount: modifiedCount };
    }
}

module.exports = new OrganizationNotificationService();
