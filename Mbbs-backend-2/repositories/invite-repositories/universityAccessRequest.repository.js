"use strict";

const UniversityAccessRequest = require("../../models/invite-models/UniversityAccessRequest");

class UniversityAccessRequestRepository {
    /**
     * Create a new university access request
     */
    async createRequest(data) {
        return await UniversityAccessRequest.create(data);
    }

    /**
     * Find latest request by official email
     */
    async findByEmail(email) {
        if (!email) return null;
        const normalized = String(email).trim().toLowerCase();
        return await UniversityAccessRequest.findOne({ officialEmail: normalized })
            .sort({ createdAt: -1 })
            .lean();
    }

    /**
     * Find request by ID
     */
    async findById(requestId) {
        if (!requestId) return null;
        return await UniversityAccessRequest.findById(requestId).lean();
    }

    /**
     * List access requests with filters and pagination
     */
    async listRequests(filters = {}, { page = 1, limit = 20, sortBy = "createdAt", sortOrder = "desc" } = {}) {
        const query = {};

        if (filters.status) {
            query.status = String(filters.status).toUpperCase();
        }

        if (filters.country) {
            query.country = new RegExp(String(filters.country).trim(), "i");
        }

        if (filters.search) {
            const regex = new RegExp(String(filters.search).trim(), "i");
            query.$or = [
                { universityName: regex },
                { officialEmail: regex },
                { contactPersonName: regex },
                { city: regex },
                { country: regex }
            ];
        }

        const skip = (page - 1) * limit;
        const sortOptions = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

        const [items, total] = await Promise.all([
            UniversityAccessRequest.find(query)
                .sort(sortOptions)
                .skip(skip)
                .limit(limit)
                .lean(),
            UniversityAccessRequest.countDocuments(query)
        ]);

        return { items, total };
    }

    /**
     * Update access request status and approval/rejection details
     */
    async updateRequest(requestId, updateData) {
        return await UniversityAccessRequest.findByIdAndUpdate(
            requestId,
            { $set: updateData },
            { returnDocument: "after", runValidators: true }
        ).lean();
    }
}

module.exports = new UniversityAccessRequestRepository();
