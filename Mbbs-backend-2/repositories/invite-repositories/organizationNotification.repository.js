"use strict";

const mongoose = require("mongoose");
const OrganizationNotification = require("../../models/invite-models/OrganizationNotification");

class OrganizationNotificationRepository {
    /**
     * Create notification
     */
    async createNotification(data) {
        return await OrganizationNotification.create(data);
    }

    /**
     * Get paginated notifications for organization
     */
    async getNotifications(organizationId, { page = 1, limit = 20, unreadOnly = false } = {}) {
        const query = {
            organizationId: String(organizationId)
        };

        if (unreadOnly === true || unreadOnly === "true") {
            query.read = false;
        }

        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            OrganizationNotification.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            OrganizationNotification.countDocuments(query)
        ]);

        return { items, total };
    }

    /**
     * Get unread notification count
     */
    async getUnreadCount(organizationId) {
        return await OrganizationNotification.countDocuments({
            organizationId: String(organizationId),
            read: false
        });
    }

    /**
     * Mark single notification as read
     */
    async markAsRead(notificationId, organizationId) {
        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            return null;
        }

        const query = {
            _id: new mongoose.Types.ObjectId(notificationId),
            organizationId: String(organizationId)
        };

        return await OrganizationNotification.findOneAndUpdate(
            query,
            {
                $set: {
                    read: true,
                    readAt: new Date()
                }
            },
            { returnDocument: "after" }
        ).lean();
    }

    /**
     * Mark all notifications for organization as read
     */
    async markAllAsRead(organizationId) {
        const query = {
            organizationId: String(organizationId),
            read: false
        };

        const result = await OrganizationNotification.updateMany(
            query,
            {
                $set: {
                    read: true,
                    readAt: new Date()
                }
            }
        );

        return result.modifiedCount || 0;
    }
}

module.exports = new OrganizationNotificationRepository();
