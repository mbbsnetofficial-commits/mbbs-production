"use strict";

const mongoose = require("mongoose");
const ExpertLead = require("../../model/cse-models/expertLead");

const ALLOWED_UPDATE_FIELDS = [
    "status",
    "notes",
    "phone",
    "country_code",
    "full_phone",
    "source",
    "ip_address",
    "assigned_to"
];

/**
 * Builds a filter matching ObjectId, string _id, or legacy id field.
 */
function buildLeadQuery(id) {
    const raw = String(id || "").trim();
    if (!raw) return { _id: null };

    const conditions = [{ _id: raw }, { id: raw }];
    if (mongoose.Types.ObjectId.isValid(raw)) {
        try {
            conditions.unshift({ _id: new mongoose.Types.ObjectId(raw) });
        } catch {
            // Ignore invalid ObjectId coercion
        }
    }

    return { $or: conditions };
}

/**
 * Normalizes a lead record so id, _id, and timestamps are consistent.
 */
function formatLead(lead) {
    if (!lead) return null;
    const strId = lead._id ? String(lead._id) : (lead.id ? String(lead.id) : "");
    return {
        ...lead,
        id: strId,
        _id: strId,
        created_at: lead.created_at || lead.createdAt,
        updated_at: lead.updated_at || lead.updatedAt
    };
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function notFoundError() {
    const error = new Error("Lead not found.");
    error.statusCode = 404;
    return error;
}

class ExpertLeadService {
    async createLead({
        phone,
        country_code = "+91",
        source = "landing-expert-callback-banner",
        ip_address = "",
        user_agent = "",
        notes = ""
    } = {}) {
        if (!phone) {
            const error = new Error("Mobile phone number is required.");
            error.statusCode = 400;
            throw error;
        }

        const digits = String(phone).replace(/\D/g, "");
        if (digits.length < 10) {
            const error = new Error("Please enter a valid 10-digit mobile number.");
            error.statusCode = 400;
            throw error;
        }

        const normalizedPhone = digits.slice(-10);
        const prefix = country_code && String(country_code).trim() ? String(country_code).trim() : "+91";

        const lead = new ExpertLead({
            phone: normalizedPhone,
            country_code: prefix,
            full_phone: `${prefix} ${normalizedPhone}`,
            source: source || "landing-expert-callback-banner",
            status: "pending",
            notes: notes || "",
            ip_address: ip_address || "",
            user_agent: user_agent || ""
        });

        await lead.save();
        return formatLead(lead.toObject());
    }

    async getLeads({ page = 1, limit = 20, status, search } = {}) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const query = {};
        if (status && status !== "all") {
            const cleanStatus = String(status).toLowerCase().trim();
            query.status = cleanStatus === "in-progress"
                ? { $in: ["in_progress", "in_discussion", "in-progress"] }
                : cleanStatus;
        }

        if (search && String(search).trim()) {
            const safeSearch = escapeRegex(String(search).trim());
            query.$or = [
                { phone: { $regex: safeSearch, $options: "i" } },
                { full_phone: { $regex: safeSearch, $options: "i" } },
                { source: { $regex: safeSearch, $options: "i" } },
                { notes: { $regex: safeSearch, $options: "i" } },
                { ip_address: { $regex: safeSearch, $options: "i" } }
            ];
        }

        const [total, rawLeads] = await Promise.all([
            ExpertLead.countDocuments(query),
            ExpertLead.find(query)
                .sort({ created_at: -1, _id: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean()
        ]);

        const formattedLeads = rawLeads.map(formatLead);

        return {
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(total / limitNum) || 1,
            count: formattedLeads.length,
            data: formattedLeads
        };
    }

    async getLeadById(id) {
        const lead = await ExpertLead.findOne(buildLeadQuery(id)).lean();
        if (!lead) throw notFoundError();
        return formatLead(lead);
    }

    async updateLead(id, updates = {}) {
        const filteredUpdates = {};
        for (const key of ALLOWED_UPDATE_FIELDS) {
            if (updates[key] !== undefined) {
                filteredUpdates[key] = updates[key];
            }
        }

        if (filteredUpdates.status) {
            const normalizedStatus = String(filteredUpdates.status).toLowerCase().trim();
            filteredUpdates.status = normalizedStatus === "in-progress" ? "in_progress" : normalizedStatus;
        }

        filteredUpdates.updated_at = new Date();

        const lead = await ExpertLead.findOneAndUpdate(
            buildLeadQuery(id),
            { $set: filteredUpdates },
            { returnDocument: "after", runValidators: false }
        ).lean();

        if (!lead) throw notFoundError();
        return formatLead(lead);
    }

    async deleteLead(id) {
        const lead = await ExpertLead.findOneAndDelete(buildLeadQuery(id)).lean();
        if (!lead) throw notFoundError();
        return formatLead(lead);
    }
}

module.exports = new ExpertLeadService();
