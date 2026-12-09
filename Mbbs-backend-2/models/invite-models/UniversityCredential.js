"use strict";

const mongoose = require("mongoose");
const { inviteConnection } = require("../../config/database");

const universityCredentialSchema = new mongoose.Schema({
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
    universityId: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
        index: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    code: {
        type: String,
        default: "",
        trim: true
    },
    loginEmail: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        unique: true,
        index: true
    },
    contactEmail: {
        type: String,
        lowercase: true,
        trim: true,
        default: ""
    },
    passwordHash: {
        type: String,
        required: true,
        select: false // Never returned in default queries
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
    token_version: {
        type: Number,
        default: 0
    },
    resetPasswordToken: {
        type: String,
        default: null,
        select: false
    },
    resetPasswordExpires: {
        type: Date,
        default: null,
        select: false
    },
    lastLoginAt: {
        type: Date,
        default: null
    }
}, {
    collection: "university-credentials",
    timestamps: true
});

module.exports = inviteConnection.model("UniversityCredential", universityCredentialSchema);
