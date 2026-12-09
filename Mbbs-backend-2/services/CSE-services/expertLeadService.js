"use strict";

const mongoose = require("mongoose");
const ExpertLead = require("../../models/CSE-models/expertLead");

/**
 * Robust ID query helper that matches ObjectId, String _id, or id field
 */
function buildLeadQuery(id) {
    const raw = String(id || "").trim();
    if (!raw) return { _id: null };

    const conditions = [
        { _id: raw },
        { id: raw }
    ];

    if (mongoose.Types.ObjectId.isValid(raw)) {
        try {
            conditions.unshift({ _id: new mongoose.Types.ObjectId(raw) });
        } catch (e) {
            // Ignore casting error
        }
    }

    return { $or: conditions };
}

/**
 * Format lead object to guarantee id, _id and timestamps are consistent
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

class ExpertLeadService {
    /**
     * Submit an expert callback inquiry from the landing page banner or CSE inquiry
     */
    async createLead({ phone, country_code = "+91", source = "landing-expert-callback-banner", ip_address = "", user_agent = "", notes = "" }) {
        if (!phone) {
            const error = new Error("Mobile phone number is required.");
            error.statusCode = 400;
            throw error;
        }

        // Clean digits
        const digits = String(phone).replace(/\D/g, "");
        if (digits.length < 10) {
            const error = new Error("Please enter a valid 10-digit mobile number.");
            error.statusCode = 400;
            throw error;
        }

        const normalizedPhone = digits.slice(-10);
        const prefix = country_code && country_code.trim() ? country_code.trim() : "+91";
        const fullPhone = `${prefix} ${normalizedPhone}`;

        const lead = new ExpertLead({
            phone: normalizedPhone,
            country_code: prefix,
            full_phone: fullPhone,
            source: source || "landing-expert-callback-banner",
            status: "pending",
            notes: notes || "",
            ip_address: ip_address || "",
            user_agent: user_agent || ""
        });

        await lead.save();
        return formatLead(lead.toObject());
    }

    /**
     * Admin - Fetch submitted callback phone numbers with pagination, search & status filter
     */
    async getLeads({ page = 1, limit = 20, status, search } = {}) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const query = {};
        if (status && status !== "all") {
            const cleanStatus = String(status).toLowerCase().trim();
            // Handle aliases
            if (cleanStatus === "in-progress") {
                query.status = { $in: ["in_progress", "in_discussion", "in-progress"] };
            } else {
                query.status = cleanStatus;
            }
        }

        if (search && String(search).trim()) {
            const safeSearch = String(search).trim();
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

    /**
     * Admin - Fetch single lead by ID
     */
    async getLeadById(id) {
        const query = buildLeadQuery(id);
        const lead = await ExpertLead.findOne(query).lean();
        if (!lead) {
            const error = new Error("Lead not found.");
            error.statusCode = 404;
            throw error;
        }
        return formatLead(lead);
    }

    /**
     * Admin - Update status or notes for a submitted lead
     */
    async updateLead(id, updates = {}) {
        const query = buildLeadQuery(id);
        const allowedFields = [
            "status",
            "notes",
            "phone",
            "country_code",
            "full_phone",
            "source",
            "ip_address",
            "assigned_to"
        ];

        const filteredUpdates = {};
        for (const key of allowedFields) {
            if (updates[key] !== undefined) {
                filteredUpdates[key] = updates[key];
            }
        }

        // Normalize status alias
        if (filteredUpdates.status) {
            let s = String(filteredUpdates.status).toLowerCase().trim();
            if (s === "in-progress") s = "in_progress";
            filteredUpdates.status = s;
        }

        filteredUpdates.updated_at = new Date();

        const lead = await ExpertLead.findOneAndUpdate(
            query,
            { $set: filteredUpdates },
            { returnDocument: 'after', runValidators: false }
        ).lean();

        if (!lead) {
            const error = new Error("Lead not found.");
            error.statusCode = 404;
            throw error;
        }

        return formatLead(lead);
    }

    /**
     * Admin - Delete lead
     */
    async deleteLead(id) {
        const query = buildLeadQuery(id);
        const lead = await ExpertLead.findOneAndDelete(query).lean();
        if (!lead) {
            const error = new Error("Lead not found.");
            error.statusCode = 404;
            throw error;
        }
        return formatLead(lead);
    }
}

module.exports = new ExpertLeadService();
