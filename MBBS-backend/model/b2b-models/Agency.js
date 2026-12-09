"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const AGENCY_VERIFICATION_STATUS = {
    PENDING_VERIFICATION: "pending_verification",
    UNDER_REVIEW: "under_review",
    VERIFIED: "verified",
    REJECTED: "rejected",
    SUSPENDED: "suspended"
};

const AGENCY_STATUS = {
    ACTIVE: "active",
    SUSPENDED: "suspended",
    INACTIVE: "inactive"
};

const kycDocumentSchema = new mongoose.Schema({
    document_type: {
        type: String,
        required: true,
        enum: ["BUSINESS_LICENSE", "CERTIFICATE_OF_INCORPORATION", "TAX_REGISTRATION", "DIRECTOR_ID", "ACCREDITATION_CERTIFICATE", "OTHER"]
    },
    title: { type: String, required: true, trim: true },
    file_url: { type: String, required: true },
    file_name: { type: String, default: "" },
    file_size_bytes: { type: Number, default: 0 },
    mime_type: { type: String, default: "application/pdf" },
    uploaded_at: { type: Date, default: Date.now },
    verified_at: { type: Date, default: null },
    verified_by: { type: String, default: null }
}, { _id: true });

const agencySchema = new mongoose.Schema({
    agency_id: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    legal_business_name: {
        type: String,
        required: [true, "Legal business name is required"],
        trim: true
    },
    brand_name: {
        type: String,
        required: [true, "Brand or trading name is required"],
        trim: true
    },
    registration_number: {
        type: String,
        trim: true,
        sparse: true,
        index: true
    },
    tax_id: {
        type: String,
        trim: true,
        default: ""
    },
    country: {
        type: String,
        required: [true, "Country is required"],
        trim: true,
        index: true
    },
    city: {
        type: String,
        required: [true, "City is required"],
        trim: true
    },
    address: {
        type: String,
        trim: true,
        default: ""
    },
    website: {
        type: String,
        trim: true,
        default: ""
    },
    logo_url: {
        type: String,
        default: ""
    },
    primary_contact: {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, lowercase: true, trim: true },
        phone: { type: String, required: true, trim: true },
        designation: { type: String, default: "Director / Owner" }
    },
    verification_status: {
        type: String,
        enum: Object.values(AGENCY_VERIFICATION_STATUS),
        default: AGENCY_VERIFICATION_STATUS.PENDING_VERIFICATION,
        index: true
    },
    kyc_documents: [kycDocumentSchema],
    status: {
        type: String,
        enum: Object.values(AGENCY_STATUS),
        default: AGENCY_STATUS.ACTIVE,
        index: true
    },
    rejection_reason: {
        type: String,
        default: null
    },
    suspension_reason: {
        type: String,
        default: null
    },
    verified_at: {
        type: Date,
        default: null
    },
    verified_by: {
        type: String,
        default: null
    }
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    autoIndex: false,
    autoCreate: false
});

// Compound indexes for performant query isolation
agencySchema.index({ verification_status: 1, status: 1 });
agencySchema.index({ country: 1, city: 1 });

const Agency = cseConnection.model("Agency", agencySchema, "agencies");

module.exports = {
    Agency,
    AGENCY_VERIFICATION_STATUS,
    AGENCY_STATUS
};

