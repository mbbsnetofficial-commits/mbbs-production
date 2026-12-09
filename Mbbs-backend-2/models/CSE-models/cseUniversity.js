"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const cseUniversitySchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    slug: {
        type: String,
        lowercase: true,
        trim: true
    },
    country_id: {
        type: mongoose.Schema.Types.Mixed
    },
    city: {
        type: String,
        trim: true
    },
    established_year: {
        type: Number
    },
    world_rank: {
        type: Number,
        default: 9999
    },
    country_rank: {
        type: Number,
        default: 999
    },
    recognition: [{
        type: String
    }],
    medium_of_instruction: [{
        type: String,
        default: ["English"]
    }],
    duration_years: {
        type: Number,
        default: 6
    },
    min_pcb_percentage: {
        type: Number,
        default: 50
    },
    neet_mandatory: {
        type: Boolean,
        default: true
    },
    min_neet_score: {
        type: Number,
        default: 117
    },
    annual_tuition_fee_usd: {
        type: Number
    },
    annual_hostel_fee_usd: {
        type: Number,
        default: 0
    },
    estimated_annual_living_usd: {
        type: Number,
        default: 0
    },
    total_package_usd: {
        type: Number
    },
    banner_image: {
        type: String,
        default: ""
    },
    logo: {
        type: String,
        default: ""
    },
    images: [{
        type: String
    }],
    description: {
        type: String,
        default: ""
    },
    highlights: [{
        type: String
    }],
    facilities: [{
        type: String
    }],
    is_active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = cseConnection.model("CseUniversity", cseUniversitySchema, "universities");
