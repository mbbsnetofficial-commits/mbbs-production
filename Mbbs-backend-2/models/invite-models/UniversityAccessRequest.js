"use strict";

const mongoose = require("mongoose");
const { inviteConnection } = require("../../config/database");

const universityAccessRequestSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.ObjectId,
        default: () => new mongoose.Types.ObjectId()
    },
    universityName: {
        type: String,
        required: true,
        trim: true
    },
    code: {
        type: String,
        trim: true,
        default: ""
    },
    officialEmail: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        index: true
    },
    contactPersonName: {
        type: String,
        required: true,
        trim: true
    },
    contactPhone: {
        type: String,
        required: true,
        trim: true
    },
    country: {
        type: String,
        required: true,
        trim: true
    },
    city: {
        type: String,
        required: true,
        trim: true
    },
    website: {
        type: String,
        trim: true,
        default: ""
    },
    notes: {
        type: String,
        default: ""
    },
    status: {
        type: String,
        enum: ["PENDING", "APPROVED", "REJECTED"],
        default: "PENDING",
        index: true
    },
    organizationId: {
        type: String,
        default: null
    },
    reviewedBy: {
        type: String,
        default: null
    },
    reviewedAt: {
        type: Date,
        default: null
    },
    rejectionReason: {
        type: String,
        default: null
    },
    credentialsIssued: {
        loginEmail: { type: String, default: null },
        initialPassword: { type: String, default: null },
        generatedAt: { type: Date, default: null }
    }
}, {
    timestamps: true,
    collection: "UniversityAccessRequests"
});

module.exports = inviteConnection.model(
    "UniversityAccessRequest",
    universityAccessRequestSchema,
    "UniversityAccessRequests"
);
