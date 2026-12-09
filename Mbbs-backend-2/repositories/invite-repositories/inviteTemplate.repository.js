"use strict";

const mongoose = require("mongoose");
const InviteTemplate = require("../../models/invite-models/InviteTemplate");

class InviteTemplateRepository {
    /**
     * Find templates owned by organization (excluding soft-deleted)
     */
    async findTemplatesByOrganization(organizationId, { page = 1, limit = 20, search = null } = {}) {
        const query = {
            organizationId: String(organizationId),
            isDeleted: false
        };

        if (search) {
            const regex = new RegExp(String(search).trim(), "i");
            query.$or = [
                { name: regex },
                { subject: regex }
            ];
        }

        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            InviteTemplate.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            InviteTemplate.countDocuments(query)
        ]);

        return { items, total };
    }

    /**
     * Find single template by ID and organization
     */
    async findTemplateByIdAndOrganization(templateId, organizationId) {
        if (!mongoose.Types.ObjectId.isValid(templateId)) {
            return null;
        }

        const query = {
            _id: new mongoose.Types.ObjectId(templateId),
            organizationId: String(organizationId),
            isDeleted: false
        };

        return await InviteTemplate.findOne(query).lean();
    }

    /**
     * Create template
     */
    async createTemplate(data) {
        return await InviteTemplate.create(data);
    }

    /**
     * Update template
     */
    async updateTemplate(templateId, organizationId, updateData) {
        if (!mongoose.Types.ObjectId.isValid(templateId)) {
            return null;
        }

        const query = {
            _id: new mongoose.Types.ObjectId(templateId),
            organizationId: String(organizationId),
            isDeleted: false
        };

        return await InviteTemplate.findOneAndUpdate(
            query,
            { $set: updateData },
            { returnDocument: "after", runValidators: true }
        ).lean();
    }

    /**
     * Soft delete template
     */
    async softDeleteTemplate(templateId, organizationId) {
        if (!mongoose.Types.ObjectId.isValid(templateId)) {
            return null;
        }

        const query = {
            _id: new mongoose.Types.ObjectId(templateId),
            organizationId: String(organizationId),
            isDeleted: false
        };

        return await InviteTemplate.findOneAndUpdate(
            query,
            {
                $set: {
                    isDeleted: true,
                    deletedAt: new Date()
                }
            },
            { returnDocument: "after" }
        ).lean();
    }
}

module.exports = new InviteTemplateRepository();
