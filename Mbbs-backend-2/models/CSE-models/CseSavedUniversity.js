"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const cseSavedUniversitySchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    student_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    session_id: {
        type: String,
        default: null,
        index: true
    },
    university_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    university_info: {
        name: { type: String, default: "" },
        country_name: { type: String, default: "" },
        city: { type: String, default: "" },
        image_url: { type: String, default: "" },
        tuition_fee_per_year_usd: { type: Number, default: 0 },
        hostel_fee_per_year_usd: { type: Number, default: 0 },
        world_ranking: { type: Number, default: null },
        slug: { type: String, default: "" }
    },
    notes: {
        type: String,
        default: ""
    }
}, {
    timestamps: true,
    strict: false
});

// Composite unique index to prevent duplicate likes per user/session for the same university
cseSavedUniversitySchema.index({ student_id: 1, university_id: 1 }, { unique: true });

module.exports = cseConnection.model("CseSavedUniversity", cseSavedUniversitySchema, "cse_saved_universities");
