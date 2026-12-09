"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const expertLeadSchema = new mongoose.Schema({
    phone: {
        type: String,
        required: [true, "Phone number is required"],
        trim: true,
        index: true
    },
    country_code: {
        type: String,
        default: "+91",
        trim: true
    },
    full_phone: {
        type: String,
        trim: true,
        index: true
    },
    source: {
        type: String,
        default: "landing-expert-callback-banner",
        trim: true
    },
    status: {
        type: String,
        enum: [
            "pending",
            "contacted",
            "in_progress",
            "in_discussion",
            "converted",
            "closed",
            "junk",
            "spam",
            "archived",
            "reviewed"
        ],
        default: "pending",
        lowercase: true,
        trim: true,
        index: true
    },
    notes: {
        type: String,
        default: ""
    },
    ip_address: {
        type: String,
        default: ""
    },
    user_agent: {
        type: String,
        default: ""
    }
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    strict: false
});

module.exports = cseConnection.model("ExpertLead", expertLeadSchema, "expert_leads");
