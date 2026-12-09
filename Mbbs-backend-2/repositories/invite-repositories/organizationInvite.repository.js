"use strict";

const mongoose = require("mongoose");
const Invite = require("../../models/invite-models/Invite");
const InviteHistory = require("../../models/invite-models/InviteHistory");
const { INVITE_STATUS } = require("../../constants/invite-constants/invite.constants");

class OrganizationInviteRepository {
    /**
     * Check if an active (PENDING/VIEWED and not expired) invite exists for this student
     */
    async findActiveInvite(organizationId, studentId) {
        const query = {
            organizationId: String(organizationId),
            $or: [
                { studentId: String(studentId) },
                { student_id: String(studentId) }
            ],
            status: { $in: [INVITE_STATUS.PENDING, INVITE_STATUS.VIEWED] },
            $and: [
                {
                    $or: [
                        { expiresAt: null },
                        { expiresAt: { $gt: new Date() } }
                    ]
                }
            ]
        };

        return await Invite.findOne(query).lean();
    }

    /**
     * Create a new invite
     */
    async createInvite(inviteData) {
        return await Invite.create(inviteData);
    }

    /**
     * Find invites created by the organization with pagination and filters
     */
    async findInvitesByOrganization(organizationId, {
        page = 1,
        limit = 20,
        search = null,
        status = null,
        fromDate = null,
        toDate = null
    } = {}) {
        const query = {
            organizationId: String(organizationId)
        };

        if (status) {
            query.status = String(status).toUpperCase();
        }

        if (search) {
            const regex = new RegExp(String(search).trim(), "i");
            query.$or = [
                { studentId: regex },
                { student_id: regex },
                { subject: regex },
                { title: regex }
            ];
        }

        if (fromDate || toDate) {
            query.createdAt = {};
            if (fromDate) {
                const parsedFrom = new Date(fromDate);
                if (!isNaN(parsedFrom.getTime())) query.createdAt.$gte = parsedFrom;
            }
            if (toDate) {
                const parsedTo = new Date(toDate);
                if (!isNaN(parsedTo.getTime())) query.createdAt.$lte = parsedTo;
            }
        }

        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            Invite.find(query)
                .select("_id studentId student_id organizationId organizationName organizationInfo financials subject title description status viewedAt respondedAt acceptedAt declinedAt cancelledAt expiresAt declineReason declineComment createdAt")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Invite.countDocuments(query)
        ]);

        return { items, total };
    }

    /**
     * Find single invite strictly belonging to organization
     */
    async findInviteByIdAndOrganization(inviteId, organizationId) {
        if (!mongoose.Types.ObjectId.isValid(inviteId)) {
            return null;
        }

        const query = {
            _id: new mongoose.Types.ObjectId(inviteId),
            organizationId: String(organizationId)
        };

        return await Invite.findOne(query).lean();
    }

    /**
     * Update invite status and timestamps
     */
    async updateInviteStatus(inviteId, organizationId, status, additionalFields = {}) {
        if (!mongoose.Types.ObjectId.isValid(inviteId)) {
            return null;
        }

        const query = {
            _id: new mongoose.Types.ObjectId(inviteId),
            organizationId: String(organizationId)
        };

        return await Invite.findOneAndUpdate(
            query,
            {
                $set: {
                    status,
                    ...additionalFields
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        ).lean();
    }

    /**
     * Aggregate dashboard summary metrics for the organization
     */
    async getDashboardMetrics(organizationId) {
        const orgIdStr = String(organizationId);

        const [statusCounts, recentInvites, viewedCount] = await Promise.all([
            Invite.aggregate([
                { $match: { organizationId: orgIdStr } },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),
            Invite.find({ organizationId: orgIdStr })
                .select("_id studentId student_id subject organizationName status createdAt expiresAt")
                .sort({ createdAt: -1 })
                .limit(5)
                .lean(),
            Invite.countDocuments({
                organizationId: orgIdStr,
                status: { $in: [INVITE_STATUS.VIEWED, INVITE_STATUS.ACCEPTED, INVITE_STATUS.DECLINED] }
            })
        ]);

        const counts = {
            totalSent: 0,
            pending: 0,
            viewed: 0,
            accepted: 0,
            declined: 0,
            cancelled: 0,
            expired: 0
        };

        for (const item of statusCounts) {
            const key = (item._id || "").toLowerCase();
            if (Object.prototype.hasOwnProperty.call(counts, key)) {
                counts[key] = item.count;
            }
            counts.totalSent += item.count;
        }

        return {
            counts,
            viewedCount,
            recentInvites
        };
    }

    /**
     * Record history event
     */
    async createHistory(historyData) {
        return await InviteHistory.create(historyData);
    }

    /**
     * Retrieve history records for an invite
     */
    async getHistoryByInvite(inviteId) {
        if (!mongoose.Types.ObjectId.isValid(inviteId)) {
            return [];
        }

        return await InviteHistory.find({ inviteId: new mongoose.Types.ObjectId(inviteId) })
            .sort({ createdAt: -1 })
            .lean();
    }
}

module.exports = new OrganizationInviteRepository();
