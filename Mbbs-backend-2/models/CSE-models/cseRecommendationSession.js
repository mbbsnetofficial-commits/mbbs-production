"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const recommendedUniversitySchema = new mongoose.Schema({
    university_id: {
        type: mongoose.Schema.Types.Mixed
    },
    rank: {
        type: Number,
        default: 1
    },
    match_score: {
        type: Number,
        default: 50
    },
    is_eligible: {
        type: Boolean,
        default: true
    },
    eligibility_status: {
        type: String,
        default: "ELIGIBLE"
    },
    match_reasons: [{
        type: String
    }],
    total_package_usd: {
        type: Number,
        default: 0
    }
}, { _id: false });

const cseRecommendationSessionSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    session_id: {
        type: String,
        required: true,
        unique: true
    },
    student_id: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    student_info: {
        name: { type: String, default: "" },
        email: { type: String, default: "" },
        phone: { type: String, default: "" }
    },
    country_id: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    answers: {
        pcb_percentage: { type: Number, default: 0 },
        neet_score: { type: Number, default: 0 },
        budget_usd: { type: Number, default: 0 },
        preferred_language: { type: String, default: "English" },
        preferred_intake: { type: String, default: "September" }
    },
    recommended_universities: [recommendedUniversitySchema],
    total_matches_count: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = cseConnection.model("CseRecommendationSession", cseRecommendationSessionSchema, "recommendation_sessions");
