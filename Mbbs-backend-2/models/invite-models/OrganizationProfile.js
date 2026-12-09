"use strict";

const mongoose = require("mongoose");
const { inviteConnection } = require("../../config/database");

const organizationProfileSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.ObjectId,
        default: () => new mongoose.Types.ObjectId()
    },
    organizationId: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        unique: true,
        index: true
    },
    loginEmail: {
        type: String,
        lowercase: true,
        trim: true,
        sparse: true,
        index: true
    },
    role: {
        type: String,
        enum: ["UNIVERSITY_ADMIN", "UNIVERSITY_USER"],
        default: "UNIVERSITY_ADMIN",
        index: true
    },
    status: {
        type: String,
        enum: ["ACTIVE", "SUSPENDED", "PENDING"],
        default: "ACTIVE",
        index: true
    },
    isPortalAccessEnabled: {
        type: Boolean,
        default: true,
        index: true
    },
    name: {
        type: String,
        default: ""
    },
    code: {
        type: String,
        default: ""
    },
    country: {
        type: String,
        default: ""
    },
    city: {
        type: String,
        default: ""
    },
    logo: {
        type: String,
        default: ""
    },
    bannerImage: {
        type: String,
        default: ""
    },
    description: {
        type: String,
        default: ""
    },
    website: {
        type: String,
        default: ""
    },
    contactEmail: {
        type: String,
        default: ""
    },
    contactPhone: {
        type: String,
        default: ""
    },
    address: {
        type: String,
        default: ""
    },
    accreditations: {
        type: [String],
        default: []
    },
    worldRanking: {
        type: Number,
        default: null
    },
    tuitionFeeMinUsd: {
        type: Number,
        default: null
    },
    tuitionFeeMaxUsd: {
        type: Number,
        default: null
    },
    scholarshipAmount: {
        type: Number,
        default: null
    },
    otherFees: {
        type: Number,
        default: null
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = inviteConnection.model("OrganizationProfile", organizationProfileSchema, "OrganizationProfile");
